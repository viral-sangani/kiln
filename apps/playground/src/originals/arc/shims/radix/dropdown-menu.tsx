/* Kiln's stand-in for @radix-ui/react-dropdown-menu: the parts Arc uses. See core.tsx. */
import { createContext, useContext, useRef, useState, type ButtonHTMLAttributes, type HTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type Ref } from "react";
import { compose, composeRefs, moveFocus, Placed, Portal as BasePortal, PopperContent, Primitive, useControllable, useDismiss, useFocusScope, useId, usePresence, type AutoFocusProps, type DismissProps, type PopperProps } from "./core";

interface Ctx {
  open: boolean;
  setOpen: (open: boolean) => void;
  contentId: string;
  triggerId: string;
  trigger: { current: HTMLElement | null };
  /** How the menu opened: from the keyboard, focus goes to the first item; from a pointer, to the menu. */
  viaKeyboard: { current: boolean };
}
const MenuContext = createContext<Ctx | null>(null);
const useMenu = () => {
  const ctx = useContext(MenuContext);
  if (!ctx) throw new Error("DropdownMenu parts must be inside DropdownMenu.Root");
  return ctx;
};

export interface DropdownMenuProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  modal?: boolean;
  dir?: "ltr" | "rtl";
  children?: ReactNode;
}

export function Root({ open: openProp, defaultOpen = false, onOpenChange, children }: DropdownMenuProps) {
  const [open, setOpen] = useControllable(openProp, defaultOpen, onOpenChange);
  const trigger = useRef<HTMLElement | null>(null);
  const viaKeyboard = useRef(false);
  const contentId = useId("menu");
  return <MenuContext.Provider value={{ open, setOpen, contentId, triggerId: `${contentId}-trigger`, trigger, viaKeyboard }}>{children}</MenuContext.Provider>;
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { asChild?: boolean; ref?: Ref<HTMLButtonElement> };

export function Trigger({ ref, onPointerDown, onKeyDown, disabled, ...props }: ButtonProps) {
  const ctx = useMenu();
  return (
    <Primitive
      as="button"
      type="button"
      id={ctx.triggerId}
      aria-haspopup="menu"
      aria-expanded={ctx.open}
      aria-controls={ctx.open ? ctx.contentId : undefined}
      data-state={ctx.open ? "open" : "closed"}
      data-disabled={disabled ? "" : undefined}
      disabled={disabled}
      {...props}
      ref={composeRefs(ref, (node: HTMLElement | null) => { ctx.trigger.current = node; })}
      onPointerDown={compose(onPointerDown, (event: React.PointerEvent) => {
        if (disabled || event.button !== 0 || event.ctrlKey) return;
        ctx.viaKeyboard.current = false;
        ctx.setOpen(!ctx.open);
        if (!ctx.open) event.preventDefault();
      })}
      onKeyDown={compose(onKeyDown, (event: ReactKeyboardEvent) => {
        if (disabled) return;
        if (event.key === "Enter" || event.key === " " || event.key === "ArrowDown") {
          event.preventDefault();
          ctx.viaKeyboard.current = true;
          ctx.setOpen(event.key === "ArrowDown" ? true : !ctx.open);
        }
      })}
    />
  );
}

export function Portal({ children, container, forceMount }: { children?: ReactNode; container?: Element | DocumentFragment | null; forceMount?: true }) {
  const ctx = useMenu();
  const presence = usePresence(ctx.open, true);
  if (!ctx.open && !forceMount && !presence.isPresent) return null;
  return <BasePortal container={container}>{children}</BasePortal>;
}

export type ContentProps = HTMLAttributes<HTMLDivElement> & DismissProps & AutoFocusProps & PopperProps & { asChild?: boolean; forceMount?: true; loop?: boolean; ref?: Ref<HTMLDivElement> };

const ITEM = '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]';

export function Content({
  forceMount, ref, loop = false, side, sideOffset, align = "start", alignOffset, collisionPadding, avoidCollisions, sticky: _s, hideWhenDetached: _h, arrowPadding: _a, collisionBoundary: _b, updatePositionStrategy: _u,
  onEscapeKeyDown, onPointerDownOutside, onFocusOutside, onInteractOutside, onOpenAutoFocus, onCloseAutoFocus, onKeyDown, ...props
}: ContentProps) {
  const ctx = useMenu();
  const presence = usePresence(ctx.open, forceMount);
  const node = useRef<HTMLElement | null>(null);
  const live = presence.isPresent && ctx.open;
  const typed = useRef({ text: "", at: 0 });
  useDismiss(node, live, { onEscapeKeyDown, onPointerDownOutside, onFocusOutside, onInteractOutside }, () => ctx.setOpen(false), () => [ctx.trigger.current]);
  useFocusScope(node, live, { onOpenAutoFocus, onCloseAutoFocus }, {
    initial: (root) => (ctx.viaKeyboard.current ? [...root.querySelectorAll<HTMLElement>(ITEM)].find((el) => !el.hasAttribute("data-disabled")) : root),
    returnTo: () => ctx.trigger.current,
  });
  if (!presence.isPresent) return null;
  const keys = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.key === "Tab") {
      event.preventDefault();
      ctx.setOpen(false);
      return;
    }
    if (moveFocus(node.current, ITEM, event.key, "vertical", loop)) {
      event.preventDefault();
      return;
    }
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const now = performance.now();
      typed.current = { text: (now - typed.current.at < 800 ? typed.current.text : "") + event.key.toLowerCase(), at: now };
      const match = [...(node.current?.querySelectorAll<HTMLElement>(ITEM) ?? [])].find((el) => !el.hasAttribute("data-disabled") && (el.textContent ?? "").trim().toLowerCase().startsWith(typed.current.text));
      match?.focus();
    }
  };
  return (
    <PopperContent name="dropdown-menu" anchor={() => ctx.trigger.current} side={side} sideOffset={sideOffset} align={align} alignOffset={alignOffset} collisionPadding={collisionPadding} avoidCollisions={avoidCollisions}>
      <Placed role="menu" aria-orientation="vertical" id={ctx.contentId} aria-labelledby={ctx.triggerId} data-state={ctx.open ? "open" : "closed"} tabIndex={-1} {...props} ref={composeRefs(ref, presence.ref, node)} onKeyDown={compose(onKeyDown, keys)} />
    </PopperContent>
  );
}

export type ItemProps = Omit<HTMLAttributes<HTMLDivElement>, "onSelect"> & { asChild?: boolean; disabled?: boolean; textValue?: string; onSelect?: (event: Event) => void; ref?: Ref<HTMLDivElement> };

export function Item({ ref, disabled, textValue: _text, onSelect, onClick, onKeyDown, onPointerMove, onPointerLeave, onFocus, onBlur, ...props }: ItemProps) {
  const ctx = useMenu();
  const [highlighted, setHighlighted] = useState(false);
  const select = () => {
    if (disabled) return;
    const event = new Event("menu.itemSelect", { bubbles: true, cancelable: true });
    onSelect?.(event);
    if (!event.defaultPrevented) ctx.setOpen(false);
  };
  return (
    <Primitive
      role="menuitem"
      tabIndex={disabled ? undefined : -1}
      aria-disabled={disabled || undefined}
      data-disabled={disabled ? "" : undefined}
      data-highlighted={highlighted ? "" : undefined}
      {...props}
      ref={ref}
      onClick={compose(onClick, select)}
      onKeyDown={compose(onKeyDown, (event: ReactKeyboardEvent) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          select();
        }
      })}
      onPointerMove={compose(onPointerMove, (event: React.PointerEvent<HTMLElement>) => {
        if (disabled) return;
        if (document.activeElement !== event.currentTarget) event.currentTarget.focus({ preventScroll: true });
      })}
      onPointerLeave={compose(onPointerLeave, (event: React.PointerEvent<HTMLElement>) => {
        if (document.activeElement === event.currentTarget) (event.currentTarget.closest('[role="menu"]') as HTMLElement | null)?.focus({ preventScroll: true });
      })}
      onFocus={compose(onFocus, () => setHighlighted(true))}
      onBlur={compose(onBlur, () => setHighlighted(false))}
    />
  );
}

export function Separator(props: HTMLAttributes<HTMLDivElement> & { asChild?: boolean }) {
  return <Primitive role="separator" aria-orientation="horizontal" {...props} />;
}

export function Group(props: HTMLAttributes<HTMLDivElement> & { asChild?: boolean }) {
  return <Primitive role="group" {...props} />;
}

export function Label(props: HTMLAttributes<HTMLDivElement> & { asChild?: boolean }) {
  return <Primitive {...props} />;
}

export { Arrow } from "./popover";
export { Root as DropdownMenu, Trigger as DropdownMenuTrigger, Portal as DropdownMenuPortal, Content as DropdownMenuContent, Item as DropdownMenuItem, Separator as DropdownMenuSeparator };
