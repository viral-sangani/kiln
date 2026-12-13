/* Kiln's stand-in for @radix-ui/react-tooltip: the parts Arc uses. See core.tsx. */
import { createContext, useContext, useEffect, useRef, useState, type HTMLAttributes, type ReactNode, type Ref } from "react";
import { compose, composeRefs, Placed, Portal as BasePortal, PopperContent, Primitive, useControllable, useDismiss, useId, usePresence, type DismissProps, type PopperProps } from "./core";

const ProviderContext = createContext({ delayDuration: 700, skipDelayDuration: 300 });

export function Provider({ delayDuration = 700, skipDelayDuration = 300, children }: { delayDuration?: number; skipDelayDuration?: number; disableHoverableContent?: boolean; children?: ReactNode }) {
  return <ProviderContext.Provider value={{ delayDuration, skipDelayDuration }}>{children}</ProviderContext.Provider>;
}

/** Shared like Radix's provider: right after a tooltip closes, the next opens without the delay. */
let lastClosed = 0;

interface Ctx {
  open: boolean;
  state: "closed" | "delayed-open" | "instant-open";
  contentId: string;
  trigger: { current: HTMLElement | null };
  enter: () => void;
  leave: () => void;
  openNow: () => void;
  close: () => void;
}
const TooltipContext = createContext<Ctx | null>(null);
const useTooltip = () => {
  const ctx = useContext(TooltipContext);
  if (!ctx) throw new Error("Tooltip parts must be inside Tooltip.Root");
  return ctx;
};

export interface TooltipProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  delayDuration?: number;
  disableHoverableContent?: boolean;
  children?: ReactNode;
}

export function Root({ open: openProp, defaultOpen = false, onOpenChange, delayDuration, children }: TooltipProps) {
  const provider = useContext(ProviderContext);
  const delay = delayDuration ?? provider.delayDuration;
  const [open, setOpen] = useControllable(openProp, defaultOpen, onOpenChange);
  const [delayed, setDelayed] = useState(false);
  const timer = useRef(0);
  const trigger = useRef<HTMLElement | null>(null);
  const contentId = useId("tooltip");
  useEffect(() => () => clearTimeout(timer.current), []);
  const openNow = () => {
    clearTimeout(timer.current);
    setDelayed(false);
    setOpen(true);
  };
  const enter = () => {
    clearTimeout(timer.current);
    if (delay <= 0 || performance.now() - lastClosed < provider.skipDelayDuration) return openNow();
    timer.current = window.setTimeout(() => {
      setDelayed(true);
      setOpen(true);
    }, delay);
  };
  const close = () => {
    clearTimeout(timer.current);
    if (open) lastClosed = performance.now();
    setOpen(false);
  };
  const state = open ? (delayed ? "delayed-open" : "instant-open") : "closed";
  return <TooltipContext.Provider value={{ open, state, contentId, trigger, enter, leave: close, openNow, close }}>{children}</TooltipContext.Provider>;
}

type Props = HTMLAttributes<HTMLElement> & { asChild?: boolean; ref?: Ref<any>; type?: "button" | "submit" | "reset"; disabled?: boolean };

export function Trigger({ ref, onPointerEnter, onPointerLeave, onPointerDown, onFocus, onBlur, onClick, ...props }: Props) {
  const ctx = useTooltip();
  const pressed = useRef(false);
  return (
    <Primitive
      as="button"
      type="button"
      aria-describedby={ctx.open ? ctx.contentId : undefined}
      data-state={ctx.state}
      {...props}
      ref={composeRefs(ref, (node: HTMLElement | null) => { ctx.trigger.current = node; })}
      onPointerEnter={compose(onPointerEnter, (event: React.PointerEvent) => event.pointerType !== "touch" && ctx.enter())}
      onPointerLeave={compose(onPointerLeave, () => ctx.leave())}
      onPointerDown={compose(onPointerDown, () => {
        pressed.current = true;
        ctx.close();
      })}
      onFocus={compose(onFocus, () => {
        if (!pressed.current) ctx.openNow();
        pressed.current = false;
      })}
      onBlur={compose(onBlur, () => ctx.close())}
      onClick={compose(onClick, () => ctx.close())}
    />
  );
}

export function Portal({ children, container, forceMount }: { children?: ReactNode; container?: Element | DocumentFragment | null; forceMount?: true }) {
  const ctx = useTooltip();
  const presence = usePresence(ctx.open, true);
  if (!ctx.open && !forceMount && !presence.isPresent) return null;
  return <BasePortal container={container}>{children}</BasePortal>;
}

export type ContentProps = HTMLAttributes<HTMLDivElement> & DismissProps & PopperProps & { asChild?: boolean; forceMount?: true; ref?: Ref<HTMLDivElement>; "aria-label"?: string };

export function Content({ forceMount, ref, side = "top", sideOffset, align, alignOffset, collisionPadding, avoidCollisions, sticky: _s, hideWhenDetached: _h, arrowPadding: _a, collisionBoundary: _b, updatePositionStrategy: _u, onEscapeKeyDown, onPointerDownOutside, onFocusOutside: _f, onInteractOutside: _i, ...props }: ContentProps) {
  const ctx = useTooltip();
  const presence = usePresence(ctx.open, forceMount);
  const node = useRef<HTMLElement | null>(null);
  useDismiss(node, presence.isPresent && ctx.open, { onEscapeKeyDown, onPointerDownOutside }, () => ctx.close(), () => [ctx.trigger.current]);
  if (!presence.isPresent) return null;
  return (
    <PopperContent name="tooltip" anchor={() => ctx.trigger.current} side={side} sideOffset={sideOffset} align={align} alignOffset={alignOffset} collisionPadding={collisionPadding} avoidCollisions={avoidCollisions}>
      <Placed role="tooltip" id={ctx.contentId} data-state={ctx.state} {...props} ref={composeRefs(ref, presence.ref, node)} />
    </PopperContent>
  );
}

export { Arrow } from "./popover";
export { Provider as TooltipProvider, Root as Tooltip, Trigger as TooltipTrigger, Portal as TooltipPortal, Content as TooltipContent };
