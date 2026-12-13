/* Kiln's stand-in for @radix-ui/react-accordion: the parts Arc uses. See core.tsx. */
import { createContext, useContext, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type HTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type Ref } from "react";
import { compose, composeRefs, moveFocus, Primitive, useControllable, useId, usePresence } from "./core";

interface RootCtx {
  isOpen: (value: string) => boolean;
  toggle: (value: string) => void;
  collapsible: boolean;
  root: { current: HTMLElement | null };
}
const RootContext = createContext<RootCtx | null>(null);
interface ItemCtx {
  value: string;
  open: boolean;
  disabled: boolean;
  triggerId: string;
  contentId: string;
}
const ItemContext = createContext<ItemCtx | null>(null);
const useRoot = () => useContext(RootContext)!;
const useItem = () => useContext(ItemContext)!;

type Base = Omit<HTMLAttributes<HTMLDivElement>, "defaultValue" | "dir"> & { asChild?: boolean; ref?: Ref<HTMLDivElement>; children?: ReactNode; disabled?: boolean; orientation?: "vertical" | "horizontal"; dir?: "ltr" | "rtl" };
export type RootProps =
  | (Base & { type: "single"; value?: string; defaultValue?: string; onValueChange?: (value: string) => void; collapsible?: boolean })
  | (Base & { type: "multiple"; value?: string[]; defaultValue?: string[]; onValueChange?: (value: string[]) => void; collapsible?: never });

export function Root(props: RootProps) {
  const { type, value, defaultValue, onValueChange, collapsible = false, ref, disabled: _disabled, orientation = "vertical", ...rest } = props as Base & {
    type: "single" | "multiple";
    value?: string | string[];
    defaultValue?: string | string[];
    onValueChange?: (value: any) => void;
    collapsible?: boolean;
  };
  const [current, setCurrent] = useControllable<string | string[]>(value, defaultValue ?? (type === "multiple" ? [] : ""), onValueChange);
  const root = useRef<HTMLElement | null>(null);
  const isOpen = (v: string) => (Array.isArray(current) ? current.includes(v) : current === v);
  const toggle = (v: string) => {
    if (type === "multiple") {
      const list = Array.isArray(current) ? current : [];
      setCurrent(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
    } else if (current === v) {
      if (collapsible) setCurrent("");
    } else setCurrent(v);
  };
  return (
    <RootContext.Provider value={{ isOpen, toggle, collapsible, root }}>
      <Primitive data-orientation={orientation} {...rest} ref={composeRefs(ref, root)} />
    </RootContext.Provider>
  );
}

export type ItemProps = HTMLAttributes<HTMLDivElement> & { asChild?: boolean; value: string; disabled?: boolean; ref?: Ref<HTMLDivElement> };

export function Item({ value, disabled = false, ...props }: ItemProps) {
  const root = useRoot();
  const open = root.isOpen(value);
  const id = useId("accordion");
  return (
    <ItemContext.Provider value={{ value, open, disabled, triggerId: `${id}-trigger`, contentId: `${id}-content` }}>
      <Primitive data-state={open ? "open" : "closed"} data-disabled={disabled ? "" : undefined} data-orientation="vertical" {...props} />
    </ItemContext.Provider>
  );
}

export function Header(props: HTMLAttributes<HTMLHeadingElement> & { asChild?: boolean; ref?: Ref<HTMLHeadingElement> }) {
  const item = useItem();
  return <Primitive as="h3" data-state={item.open ? "open" : "closed"} data-disabled={item.disabled ? "" : undefined} data-orientation="vertical" {...props} />;
}

export function Trigger({ onClick, onKeyDown, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { asChild?: boolean; ref?: Ref<HTMLButtonElement> }) {
  const root = useRoot();
  const item = useItem();
  return (
    <Primitive
      as="button"
      type="button"
      id={item.triggerId}
      aria-controls={item.contentId}
      aria-expanded={item.open}
      aria-disabled={(item.open && !root.collapsible) || undefined}
      data-state={item.open ? "open" : "closed"}
      data-disabled={item.disabled ? "" : undefined}
      data-orientation="vertical"
      data-radix-collection-item=""
      disabled={item.disabled}
      {...props}
      onClick={compose(onClick, () => root.toggle(item.value))}
      onKeyDown={compose(onKeyDown, (event: ReactKeyboardEvent) => {
        if (moveFocus(root.root.current, "[data-radix-collection-item]", event.key, "vertical", true)) event.preventDefault();
      })}
    />
  );
}

export function Content({ forceMount, ref, style, ...props }: HTMLAttributes<HTMLDivElement> & { asChild?: boolean; forceMount?: true; ref?: Ref<HTMLDivElement> }) {
  const item = useItem();
  const presence = usePresence(item.open, forceMount);
  const node = useRef<HTMLElement | null>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  useLayoutEffect(() => {
    const el = node.current;
    if (!el || !item.open) return;
    setSize({ width: el.scrollWidth, height: el.scrollHeight });
  }, [item.open]);
  if (!presence.isPresent) return null;
  return (
    <Primitive
      role="region"
      id={item.contentId}
      aria-labelledby={item.triggerId}
      data-state={item.open ? "open" : "closed"}
      data-disabled={item.disabled ? "" : undefined}
      data-orientation="vertical"
      hidden={!item.open && !forceMount ? true : undefined}
      {...props}
      style={{ ["--radix-accordion-content-height" as string]: size ? `${size.height}px` : undefined, ["--radix-accordion-content-width" as string]: size ? `${size.width}px` : undefined, ...style }}
      ref={composeRefs(ref, presence.ref, node)}
    />
  );
}

export { Root as Accordion, Item as AccordionItem, Header as AccordionHeader, Trigger as AccordionTrigger, Content as AccordionContent };
