/* Kiln's stand-in for @radix-ui/react-popover: the parts Arc uses. See core.tsx. */
import { createContext, useContext, useRef, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode, type Ref, type SVGAttributes } from "react";
import { compose, composeRefs, Placed, Portal as BasePortal, PopperContent, Primitive, useControllable, useDismiss, useFocusScope, useId, usePlacement, usePresence, type AutoFocusProps, type DismissProps, type PopperProps } from "./core";

interface Ctx {
  open: boolean;
  setOpen: (open: boolean) => void;
  modal: boolean;
  contentId: string;
  trigger: { current: HTMLElement | null };
  anchor: { current: HTMLElement | null };
}
const PopoverContext = createContext<Ctx | null>(null);
const usePopover = () => {
  const ctx = useContext(PopoverContext);
  if (!ctx) throw new Error("Popover parts must be inside Popover.Root");
  return ctx;
};

export interface PopoverProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  modal?: boolean;
  children?: ReactNode;
}

export function Root({ open: openProp, defaultOpen = false, onOpenChange, modal = false, children }: PopoverProps) {
  const [open, setOpen] = useControllable(openProp, defaultOpen, onOpenChange);
  const trigger = useRef<HTMLElement | null>(null);
  const anchor = useRef<HTMLElement | null>(null);
  const contentId = useId("popover");
  return <PopoverContext.Provider value={{ open, setOpen, modal, contentId, trigger, anchor }}>{children}</PopoverContext.Provider>;
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { asChild?: boolean; ref?: Ref<HTMLButtonElement> };
type DivProps = HTMLAttributes<HTMLDivElement> & { asChild?: boolean; ref?: Ref<HTMLDivElement> };

export function Trigger({ ref, onClick, ...props }: ButtonProps) {
  const ctx = usePopover();
  return (
    <Primitive
      as="button"
      type="button"
      aria-haspopup="dialog"
      aria-expanded={ctx.open}
      aria-controls={ctx.open ? ctx.contentId : undefined}
      data-state={ctx.open ? "open" : "closed"}
      {...props}
      ref={composeRefs(ref, (node: HTMLElement | null) => { ctx.trigger.current = node; })}
      onClick={compose(onClick, () => ctx.setOpen(!ctx.open))}
    />
  );
}

export function Anchor({ ref, ...props }: DivProps & { virtualRef?: unknown }) {
  const ctx = usePopover();
  return <Primitive {...props} ref={composeRefs(ref, (node: HTMLElement | null) => { ctx.anchor.current = node; })} />;
}

export function Portal({ children, container, forceMount }: { children?: ReactNode; container?: Element | DocumentFragment | null; forceMount?: true }) {
  const ctx = usePopover();
  const presence = usePresence(ctx.open, true);
  if (!ctx.open && !forceMount && !presence.isPresent) return null;
  return <BasePortal container={container}>{children}</BasePortal>;
}

export type ContentProps = DivProps & DismissProps & AutoFocusProps & PopperProps & { forceMount?: true };

export function Content({
  forceMount, ref, side, sideOffset, align, alignOffset, collisionPadding, avoidCollisions, sticky: _sticky, hideWhenDetached: _hide, arrowPadding: _arrowPadding, collisionBoundary: _boundary, updatePositionStrategy: _strategy,
  onEscapeKeyDown, onPointerDownOutside, onFocusOutside, onInteractOutside, onOpenAutoFocus, onCloseAutoFocus, ...props
}: ContentProps) {
  const ctx = usePopover();
  const presence = usePresence(ctx.open, forceMount);
  const node = useRef<HTMLElement | null>(null);
  const live = presence.isPresent && ctx.open;
  useDismiss(node, live, { onEscapeKeyDown, onPointerDownOutside, onFocusOutside, onInteractOutside }, () => ctx.setOpen(false), () => [ctx.trigger.current]);
  useFocusScope(node, live, { onOpenAutoFocus, onCloseAutoFocus }, { trap: ctx.modal, returnTo: () => ctx.trigger.current });
  if (!presence.isPresent) return null;
  return (
    <PopperContent name="popover" anchor={() => ctx.anchor.current ?? ctx.trigger.current} side={side} sideOffset={sideOffset} align={align} alignOffset={alignOffset} collisionPadding={collisionPadding} avoidCollisions={avoidCollisions}>
      <Placed role="dialog" id={ctx.contentId} data-state={ctx.open ? "open" : "closed"} {...props} ref={composeRefs(ref, presence.ref, node)} />
    </PopperContent>
  );
}

export function Close({ onClick, ...props }: ButtonProps) {
  const ctx = usePopover();
  return <Primitive as="button" type="button" {...props} onClick={compose(onClick, () => ctx.setOpen(false))} />;
}

export function Arrow({ width = 10, height = 5, asChild: _asChild, ...props }: SVGAttributes<SVGSVGElement> & { width?: number; height?: number; asChild?: boolean }) {
  const { side } = usePlacement();
  const rotate = { top: 0, bottom: 180, left: -90, right: 90 }[side];
  const pos = { top: { top: "100%" }, bottom: { bottom: "100%" }, left: { left: "100%" }, right: { right: "100%" } }[side];
  return (
    <svg width={width} height={height} viewBox="0 0 30 10" preserveAspectRatio="none" {...props} style={{ position: "absolute", left: side === "top" || side === "bottom" ? `calc(50% - ${width / 2}px)` : undefined, ...pos, transform: `rotate(${rotate}deg)`, ...props.style }}>
      <polygon points="0,0 30,0 15,10" />
    </svg>
  );
}

export { Root as Popover, Trigger as PopoverTrigger, Anchor as PopoverAnchor, Portal as PopoverPortal, Content as PopoverContent, Close as PopoverClose, Arrow as PopoverArrow };
