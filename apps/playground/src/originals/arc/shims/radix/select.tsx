/* Kiln's stand-in for @radix-ui/react-select: the parts Arc uses. See core.tsx. */
import { createContext, useContext, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type HTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type Ref } from "react";
import { compose, composeRefs, Placed, Portal as BasePortal, PopperContent, Primitive, useControllable, useDismiss, useFocusScope, useId, usePresence, type DismissProps, type PopperProps } from "./core";

interface Ctx {
  value: string;
  setValue: (value: string) => void;
  open: boolean;
  setOpen: (open: boolean) => void;
  disabled: boolean;
  contentId: string;
  trigger: { current: HTMLElement | null };
  labels: Map<string, ReactNode>;
  setLabel: (value: string, label: ReactNode) => void;
}
const SelectContext = createContext<Ctx | null>(null);
const useSelect = () => {
  const ctx = useContext(SelectContext);
  if (!ctx) throw new Error("Select parts must be inside Select.Root");
  return ctx;
};
/** While closed, the content renders hidden so each item's text can reach Select.Value. */
const CollectContext = createContext(false);
const ItemContext = createContext<{ value: string; selected: boolean }>({ value: "", selected: false });

export interface SelectProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  dir?: "ltr" | "rtl";
  autoComplete?: string;
  form?: string;
  children?: ReactNode;
}

export function Root({ value: valueProp, defaultValue = "", onValueChange, open: openProp, defaultOpen = false, onOpenChange, disabled = false, name, required, children }: SelectProps) {
  const [value, setValue] = useControllable(valueProp, defaultValue, onValueChange);
  const [open, setOpen] = useControllable(openProp, defaultOpen, onOpenChange);
  const [labels, setLabels] = useState(() => new Map<string, ReactNode>());
  const trigger = useRef<HTMLElement | null>(null);
  const contentId = useId("select");
  const setLabel = (v: string, label: ReactNode) =>
    setLabels((prev) => {
      if (prev.get(v) === label) return prev;
      const next = new Map(prev);
      next.set(v, label);
      return next;
    });
  return (
    <SelectContext.Provider value={{ value, setValue, open, setOpen, disabled, contentId, trigger, labels, setLabel }}>
      {children}
      {name ? <select aria-hidden="true" tabIndex={-1} hidden name={name} value={value} required={required} disabled={disabled} onChange={() => undefined}><option value={value}>{value}</option></select> : null}
    </SelectContext.Provider>
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { asChild?: boolean; ref?: Ref<HTMLButtonElement> };

export function Trigger({ ref, onPointerDown, onKeyDown, disabled: disabledProp, ...props }: ButtonProps) {
  const ctx = useSelect();
  const disabled = disabledProp || ctx.disabled;
  return (
    <Primitive
      as="button"
      type="button"
      role="combobox"
      aria-controls={ctx.contentId}
      aria-expanded={ctx.open}
      aria-autocomplete="none"
      data-state={ctx.open ? "open" : "closed"}
      data-disabled={disabled ? "" : undefined}
      data-placeholder={ctx.value ? undefined : ""}
      disabled={disabled}
      {...props}
      ref={composeRefs(ref, (node: HTMLElement | null) => { ctx.trigger.current = node; })}
      onPointerDown={compose(onPointerDown, (event: React.PointerEvent) => {
        if (disabled || event.button !== 0 || event.ctrlKey) return;
        event.preventDefault();
        ctx.setOpen(!ctx.open);
      })}
      onKeyDown={compose(onKeyDown, (event: ReactKeyboardEvent) => {
        if (disabled) return;
        if ([" ", "Enter", "ArrowDown", "ArrowUp"].includes(event.key)) {
          event.preventDefault();
          ctx.setOpen(true);
        }
      })}
    />
  );
}

export function Value({ placeholder, children, ...props }: HTMLAttributes<HTMLSpanElement> & { placeholder?: ReactNode; asChild?: boolean }) {
  const ctx = useSelect();
  return (
    <Primitive as="span" style={{ pointerEvents: "none" }} {...props}>
      {children ?? (ctx.value ? (ctx.labels.get(ctx.value) ?? ctx.value) : placeholder)}
    </Primitive>
  );
}

export function Icon({ children, ...props }: HTMLAttributes<HTMLSpanElement> & { asChild?: boolean }) {
  return (
    <Primitive as="span" aria-hidden="true" {...props}>
      {children ?? "▼"}
    </Primitive>
  );
}

export function Portal({ children, container }: { children?: ReactNode; container?: Element | DocumentFragment | null }) {
  const ctx = useSelect();
  const presence = usePresence(ctx.open, true);
  if (!ctx.open && !presence.isPresent) {
    return (
      <CollectContext.Provider value={true}>
        <div hidden>{children}</div>
      </CollectContext.Provider>
    );
  }
  return <BasePortal container={container}>{children}</BasePortal>;
}

export type ContentProps = HTMLAttributes<HTMLDivElement> & DismissProps & PopperProps & { asChild?: boolean; position?: "item-aligned" | "popper"; ref?: Ref<HTMLDivElement>; onCloseAutoFocus?: (event: Event) => void };

const OPTION = '[role="option"]:not([data-disabled])';

export function Content({
  ref, position: _position, side, sideOffset, align = "start", alignOffset, collisionPadding, avoidCollisions, sticky: _s, hideWhenDetached: _h, arrowPadding: _a, collisionBoundary: _b, updatePositionStrategy: _u,
  onEscapeKeyDown, onPointerDownOutside, onFocusOutside: _f, onInteractOutside, onCloseAutoFocus, onKeyDown, ...props
}: ContentProps) {
  const ctx = useSelect();
  const collecting = useContext(CollectContext);
  const presence = usePresence(ctx.open, false);
  const node = useRef<HTMLElement | null>(null);
  const typed = useRef({ text: "", at: 0 });
  const live = !collecting && presence.isPresent && ctx.open;
  useDismiss(node, live, { onEscapeKeyDown, onPointerDownOutside, onInteractOutside }, () => ctx.setOpen(false), () => [ctx.trigger.current]);
  useFocusScope(node, live, { onCloseAutoFocus }, {
    trap: true,
    initial: (root) => root.querySelector<HTMLElement>('[role="option"][data-state="checked"]') ?? root.querySelector<HTMLElement>(OPTION),
    returnTo: () => ctx.trigger.current,
  });
  if (collecting) return <>{props.children}</>;
  if (!presence.isPresent) return null;
  const keys = (event: ReactKeyboardEvent) => {
    const options = [...(node.current?.querySelectorAll<HTMLElement>(OPTION) ?? [])];
    const index = options.indexOf(document.activeElement as HTMLElement);
    let target: HTMLElement | undefined;
    if (event.key === "ArrowDown") target = options[Math.min(index + 1, options.length - 1)];
    else if (event.key === "ArrowUp") target = options[Math.max(index - 1, 0)];
    else if (event.key === "Home") target = options[0];
    else if (event.key === "End") target = options[options.length - 1];
    else if (event.key === "Tab") event.preventDefault();
    else if (event.key.length === 1 && event.key !== " " && !event.metaKey && !event.ctrlKey) {
      const now = performance.now();
      typed.current = { text: (now - typed.current.at < 800 ? typed.current.text : "") + event.key.toLowerCase(), at: now };
      target = options.find((el) => (el.textContent ?? "").trim().toLowerCase().startsWith(typed.current.text));
    }
    if (target) {
      event.preventDefault();
      target.focus();
      target.scrollIntoView({ block: "nearest" });
    }
  };
  return (
    <PopperContent name="select" anchor={() => ctx.trigger.current} side={side} sideOffset={sideOffset} align={align} alignOffset={alignOffset} collisionPadding={collisionPadding} avoidCollisions={avoidCollisions}>
      <Placed role="listbox" id={ctx.contentId} data-state={ctx.open ? "open" : "closed"} {...props} style={{ display: "flex", flexDirection: "column", outline: "none", boxSizing: "border-box", ...props.style }} ref={composeRefs(ref, presence.ref, node)} onKeyDown={compose(onKeyDown, keys)} />
    </PopperContent>
  );
}

export function Viewport({ style, ...props }: HTMLAttributes<HTMLDivElement> & { asChild?: boolean; nonce?: string }) {
  const collecting = useContext(CollectContext);
  if (collecting) return <>{props.children}</>;
  return <Primitive role="presentation" {...props} style={{ position: "relative", flex: 1, overflow: "hidden auto", ...style }} />;
}

/** Radix shows these only when the list overflows; the previews' lists are short, so they stay out. */
export function ScrollUpButton(_props: HTMLAttributes<HTMLDivElement> & { asChild?: boolean }) {
  return null;
}
export function ScrollDownButton(_props: HTMLAttributes<HTMLDivElement> & { asChild?: boolean }) {
  return null;
}

export type ItemProps = HTMLAttributes<HTMLDivElement> & { asChild?: boolean; value: string; disabled?: boolean; textValue?: string; ref?: Ref<HTMLDivElement> };

export function Item({ value, disabled, textValue: _text, onClick, onKeyDown, onPointerMove, onFocus, onBlur, ...props }: ItemProps) {
  const ctx = useSelect();
  const collecting = useContext(CollectContext);
  const selected = ctx.value === value;
  const [highlighted, setHighlighted] = useState(false);
  if (collecting) return <ItemContext.Provider value={{ value, selected }}>{props.children}</ItemContext.Provider>;
  const choose = () => {
    if (disabled) return;
    ctx.setValue(value);
    ctx.setOpen(false);
  };
  return (
    <ItemContext.Provider value={{ value, selected }}>
      <Primitive
        role="option"
        aria-selected={selected && highlighted}
        aria-disabled={disabled || undefined}
        data-state={selected ? "checked" : "unchecked"}
        data-disabled={disabled ? "" : undefined}
        data-highlighted={highlighted ? "" : undefined}
        tabIndex={disabled ? undefined : -1}
        {...props}
        onClick={compose(onClick, choose)}
        onKeyDown={compose(onKeyDown, (event: ReactKeyboardEvent) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            choose();
          }
        })}
        onPointerMove={compose(onPointerMove, (event: React.PointerEvent<HTMLElement>) => {
          if (!disabled && document.activeElement !== event.currentTarget) event.currentTarget.focus({ preventScroll: true });
        })}
        onFocus={compose(onFocus, () => setHighlighted(true))}
        onBlur={compose(onBlur, () => setHighlighted(false))}
      />
    </ItemContext.Provider>
  );
}

export function ItemText({ children, ...props }: HTMLAttributes<HTMLSpanElement> & { asChild?: boolean }) {
  const ctx = useSelect();
  const item = useContext(ItemContext);
  const collecting = useContext(CollectContext);
  useLayoutEffect(() => {
    ctx.setLabel(item.value, children);
  });
  if (collecting) return null;
  return (
    <Primitive as="span" id={`${ctx.contentId}-${item.value}`} {...props}>
      {children}
    </Primitive>
  );
}

export function ItemIndicator({ forceMount, ...props }: HTMLAttributes<HTMLSpanElement> & { asChild?: boolean; forceMount?: true }) {
  const item = useContext(ItemContext);
  if (!item.selected && !forceMount) return null;
  return <Primitive as="span" aria-hidden="true" {...props} />;
}

export function Group(props: HTMLAttributes<HTMLDivElement> & { asChild?: boolean }) {
  return <Primitive role="group" {...props} />;
}
export function Label(props: HTMLAttributes<HTMLDivElement> & { asChild?: boolean }) {
  return <Primitive {...props} />;
}
export function Separator(props: HTMLAttributes<HTMLDivElement> & { asChild?: boolean }) {
  return <Primitive aria-hidden="true" {...props} />;
}

export { Root as Select, Trigger as SelectTrigger, Value as SelectValue, Content as SelectContent, Item as SelectItem };
