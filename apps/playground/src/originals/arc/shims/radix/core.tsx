/*
 * The shared parts of Kiln's Radix stand-in. Arc's free components import nine Radix primitives (dialog, dropdown
 * menu, popover, tooltip, tabs, switch, checkbox, select, accordion). The playground does not depend on Radix, so
 * these files re-implement the slice of each API Arc uses: the same part names and props, the same data-state,
 * data-side and data-highlighted attributes, the same --radix-* CSS variables, and the keyboard, focus and dismiss
 * behaviour Arc's styles and code rely on. Written for Kiln from Radix's documented behaviour; no Radix code is copied.
 */
import {
  Children,
  cloneElement,
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefCallback,
} from "react";
import { ArcPortal } from "../portal";

/* ---------- refs and props ---------- */

export function composeRefs<T>(...refs: (Ref<T> | undefined)[]): RefCallback<T> {
  return (node) => {
    for (const ref of refs) {
      if (typeof ref === "function") ref(node);
      else if (ref && typeof ref === "object") (ref as { current: T | null }).current = node;
    }
  };
}

type AnyProps = Record<string, any>;

/** Merges a Slot's props onto its child the way Radix does: both handlers run (child first), classes join, styles merge. */
function mergeProps(slot: AnyProps, child: AnyProps): AnyProps {
  const merged: AnyProps = { ...slot, ...child };
  for (const key of Object.keys(slot)) {
    const a = slot[key];
    const b = child[key];
    if (/^on[A-Z]/.test(key) && typeof a === "function" && typeof b === "function") {
      merged[key] = (...args: unknown[]) => {
        b(...args);
        a(...args);
      };
    } else if (key === "className" && a && b) merged[key] = `${a} ${b}`;
    else if (key === "style" && a && b) merged[key] = { ...a, ...b };
  }
  return merged;
}

/** Radix's `asChild`: renders the single child element with these props merged in. */
export function Slot({ children, ref, ...props }: AnyProps & { children?: ReactNode; ref?: Ref<any> }) {
  const child = Children.only(children);
  if (!isValidElement(child)) return null;
  const childProps = child.props as AnyProps;
  return cloneElement(child as ReactElement<AnyProps>, { ...mergeProps(props, childProps), ref: composeRefs(ref, childProps.ref) });
}

/** Renders `tag`, or the child element when `asChild` is set. */
export function Primitive({ as: Tag = "div", asChild, ...props }: AnyProps & { as?: any; asChild?: boolean }) {
  if (asChild) return <Slot {...props} />;
  return <Tag {...props} />;
}

/** Calls a user handler, then ours unless the user handler called preventDefault. */
export function compose<E extends { defaultPrevented: boolean }>(user: ((event: E) => void) | undefined, ours: (event: E) => void) {
  return (event: E) => {
    user?.(event);
    if (!event.defaultPrevented) ours(event);
  };
}

/* ---------- state ---------- */

/** A controlled-or-uncontrolled value, like Radix's useControllableState. */
export function useControllable<T>(value: T | undefined, defaultValue: T, onChange?: (next: T) => void): [T, (next: T) => void] {
  const [inner, setInner] = useState(defaultValue);
  const controlled = value !== undefined;
  const current = controlled ? value : inner;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const set = useCallback(
    (next: T) => {
      if (!controlled) setInner(next);
      onChangeRef.current?.(next);
    },
    [controlled],
  );
  return [current as T, set];
}

/* ---------- presence ---------- */

/**
 * Keeps an element mounted while it animates out, like Radix's Presence: when `present` turns false the child stays
 * with data-state="closed" until its CSS animation or transition ends. `forceMount` leaves mounting to the caller.
 */
export function usePresence(present: boolean, forceMount?: boolean) {
  const [mounted, setMounted] = useState(present);
  const node = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (present) {
      setMounted(true);
      return;
    }
    if (!mounted || forceMount) return;
    const el = node.current;
    if (!el) {
      setMounted(false);
      return;
    }
    let done = false;
    let timer = 0;
    const finish = () => {
      if (done) return;
      done = true;
      setMounted(false);
    };
    const frame = requestAnimationFrame(() => {
      const style = getComputedStyle(el);
      const longest = (list: string) => Math.max(0, ...list.split(",").map((part) => parseFloat(part) * (part.includes("ms") ? 1 : 1000) || 0));
      const animated = style.animationName !== "none" ? longest(style.animationDuration) + longest(style.animationDelay) : 0;
      const transitioned = longest(style.transitionDuration) + longest(style.transitionDelay);
      const wait = Math.max(animated, transitioned);
      if (wait <= 0) finish();
      else timer = window.setTimeout(finish, wait + 40);
    });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [present, forceMount, mounted]);
  return { isPresent: forceMount ? true : present || mounted, ref: node };
}

/* ---------- portals ---------- */

export function Portal({ children, container, forceMount: _forceMount }: { children?: ReactNode; container?: Element | DocumentFragment | null; forceMount?: true | boolean }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready ? <ArcPortal container={container}>{children}</ArcPortal> : null;
}

/* ---------- dismissable layers ---------- */

const layers: HTMLElement[] = [];

export type PointerDownOutsideEvent = CustomEvent<{ originalEvent: PointerEvent }>;
export type FocusOutsideEvent = CustomEvent<{ originalEvent: FocusEvent }>;

export interface DismissProps {
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  onPointerDownOutside?: (event: PointerDownOutsideEvent) => void;
  onFocusOutside?: (event: FocusOutsideEvent) => void;
  onInteractOutside?: (event: PointerDownOutsideEvent | FocusOutsideEvent) => void;
}

/**
 * Escape and outside presses close the topmost layer, like Radix's DismissableLayer. Presses inside a layer stacked
 * above this one, or on any element in `ignore`, are not outside.
 */
export function useDismiss(node: { current: HTMLElement | null }, active: boolean, props: DismissProps, dismiss: () => void, ignore: () => (Element | null)[] = () => []) {
  const latest = useRef({ props, dismiss, ignore });
  latest.current = { props, dismiss, ignore };
  useEffect(() => {
    const el = node.current;
    if (!active || !el) return;
    layers.push(el);
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || layers[layers.length - 1] !== el) return;
      latest.current.props.onEscapeKeyDown?.(event);
      if (!event.defaultPrevented) {
        event.preventDefault();
        latest.current.dismiss();
      }
    };
    const inside = (target: EventTarget | null) => {
      if (!(target instanceof Node)) return true;
      if (el.contains(target)) return true;
      const index = layers.indexOf(el);
      if (layers.slice(index + 1).some((layer) => layer.contains(target))) return true;
      return latest.current.ignore().some((other) => other?.contains(target));
    };
    const onPointer = (originalEvent: PointerEvent) => {
      if (inside(originalEvent.target)) return;
      const event = new CustomEvent("dismissableLayer.pointerDownOutside", { cancelable: true, detail: { originalEvent } }) as PointerDownOutsideEvent;
      latest.current.props.onPointerDownOutside?.(event);
      latest.current.props.onInteractOutside?.(event);
      if (!event.defaultPrevented) latest.current.dismiss();
    };
    const onFocus = (originalEvent: FocusEvent) => {
      if (inside(originalEvent.target)) return;
      const event = new CustomEvent("dismissableLayer.focusOutside", { cancelable: true, detail: { originalEvent } }) as FocusOutsideEvent;
      latest.current.props.onFocusOutside?.(event);
      latest.current.props.onInteractOutside?.(event);
      if (!event.defaultPrevented) latest.current.dismiss();
    };
    // Registered a tick late so the press that opened the layer does not close it.
    const timer = window.setTimeout(() => {
      document.addEventListener("pointerdown", onPointer, true);
      document.addEventListener("focusin", onFocus);
    }, 0);
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(timer);
      layers.splice(layers.indexOf(el), 1);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer, true);
      document.removeEventListener("focusin", onFocus);
    };
  }, [active, node]);
}

/* ---------- focus ---------- */

const TABBABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

export function tabbables(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(TABBABLE)].filter((el) => !el.hasAttribute("inert") && el.getClientRects().length > 0);
}

export interface AutoFocusProps {
  onOpenAutoFocus?: (event: Event) => void;
  onCloseAutoFocus?: (event: Event) => void;
}

/**
 * Moves focus into the layer when it opens and back to `returnTo` (or what had focus) when it closes, like Radix's
 * FocusScope. `trap` keeps Tab inside, for modal dialogs. `initial` picks what to focus on open.
 */
export function useFocusScope(
  node: { current: HTMLElement | null },
  active: boolean,
  props: AutoFocusProps,
  options: { trap?: boolean; initial?: (root: HTMLElement) => HTMLElement | null | undefined; returnTo?: () => HTMLElement | null },
) {
  const latest = useRef({ props, options });
  latest.current = { props, options };
  useEffect(() => {
    if (!active) return;
    const previous = document.activeElement as HTMLElement | null;
    let frame = requestAnimationFrame(() => {
      const el = node.current;
      if (!el) return;
      const event = new Event("focusScope.autoFocusOnMount", { cancelable: true });
      latest.current.props.onOpenAutoFocus?.(event);
      if (event.defaultPrevented) return;
      const target = latest.current.options.initial?.(el) ?? tabbables(el)[0] ?? el;
      if (target === el && !el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
    });
    const onKey = (event: KeyboardEvent) => {
      const el = node.current;
      if (!latest.current.options.trap || event.key !== "Tab" || !el) return;
      const list = tabbables(el);
      if (!list.length) {
        event.preventDefault();
        return;
      }
      const first = list[0]!;
      const last = list[list.length - 1]!;
      if (event.shiftKey && (document.activeElement === first || document.activeElement === el)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      frame = 0;
      document.removeEventListener("keydown", onKey);
      const event = new Event("focusScope.autoFocusOnUnmount", { cancelable: true });
      latest.current.props.onCloseAutoFocus?.(event);
      if (event.defaultPrevented) return;
      const back = latest.current.options.returnTo?.() ?? previous;
      // Only pull focus back if it was inside the layer or got lost on the body.
      const now = document.activeElement;
      if (back && (!now || now === document.body || node.current?.contains(now) || !document.contains(now))) back.focus({ preventScroll: true });
    };
  }, [active, node]);
}

/* ---------- popper ---------- */

export type Side = "top" | "right" | "bottom" | "left";
export type Align = "start" | "center" | "end";

export interface PopperProps {
  side?: Side;
  sideOffset?: number;
  align?: Align;
  alignOffset?: number;
  collisionPadding?: number | Partial<Record<Side, number>>;
  avoidCollisions?: boolean;
  sticky?: "partial" | "always";
  hideWhenDetached?: boolean;
  arrowPadding?: number;
  collisionBoundary?: Element | null | (Element | null)[];
  updatePositionStrategy?: "optimized" | "always";
}

const PopperPlacement = createContext<{ side: Side; align: Align }>({ side: "bottom", align: "center" });
export const usePlacement = () => useContext(PopperPlacement);

const opposite: Record<Side, Side> = { top: "bottom", bottom: "top", left: "right", right: "left" };

/**
 * Positions floating content against an anchor, like Radix's Popper: a fixed wrapper (data-radix-popper-content-wrapper)
 * holds the content, flips to the other side when it does not fit, shifts inside the viewport, and sets the
 * --radix-<name>-* variables (transform origin, available size, trigger size) that Arc's styles read.
 */
export function PopperContent({
  name,
  anchor,
  children,
  side: preferred = "bottom",
  sideOffset = 0,
  align: preferredAlign = "center",
  alignOffset = 0,
  collisionPadding = 0,
  avoidCollisions = true,
}: PopperProps & { name: string; anchor: () => Element | null; children: ReactNode }) {
  const wrapper = useRef<HTMLDivElement | null>(null);
  const [placement, setPlacement] = useState<{ side: Side; align: Align }>({ side: preferred, align: preferredAlign });
  const [style, setStyle] = useState<CSSProperties>({ position: "fixed", left: 0, top: 0, visibility: "hidden" });
  const latest = useRef({ anchor, preferred, sideOffset, preferredAlign, alignOffset, collisionPadding, avoidCollisions });
  latest.current = { anchor, preferred, sideOffset, preferredAlign, alignOffset, collisionPadding, avoidCollisions };

  useLayoutEffect(() => {
    let frame = 0;
    let last = "";
    const update = () => {
      frame = requestAnimationFrame(update);
      const { anchor, preferred, sideOffset, preferredAlign, alignOffset, collisionPadding, avoidCollisions } = latest.current;
      const a = anchor();
      const w = wrapper.current;
      const content = w?.firstElementChild as HTMLElement | null;
      if (!a || !w || !content) return;
      const r = a.getBoundingClientRect();
      const width = content.offsetWidth;
      const height = content.offsetHeight;
      const vw = document.documentElement.clientWidth;
      const vh = window.innerHeight;
      const pad = (s: Side) => (typeof collisionPadding === "number" ? collisionPadding : (collisionPadding[s] ?? 0));
      const room: Record<Side, number> = { top: r.top - pad("top"), bottom: vh - r.bottom - pad("bottom"), left: r.left - pad("left"), right: vw - r.right - pad("right") };
      let side = preferred;
      const need = (s: Side) => (s === "top" || s === "bottom" ? height : width) + sideOffset;
      if (avoidCollisions && room[side] < need(side) && room[opposite[side]] > room[side]) side = opposite[side];
      const vertical = side === "top" || side === "bottom";
      let x = 0;
      let y = 0;
      if (vertical) {
        y = side === "bottom" ? r.bottom + sideOffset : r.top - sideOffset - height;
        x = preferredAlign === "start" ? r.left + alignOffset : preferredAlign === "end" ? r.right - width - alignOffset : r.left + r.width / 2 - width / 2;
        if (avoidCollisions) x = Math.min(Math.max(x, pad("left")), vw - pad("right") - width);
      } else {
        x = side === "right" ? r.right + sideOffset : r.left - sideOffset - width;
        y = preferredAlign === "start" ? r.top + alignOffset : preferredAlign === "end" ? r.bottom - height - alignOffset : r.top + r.height / 2 - height / 2;
        if (avoidCollisions) y = Math.min(Math.max(y, pad("top")), vh - pad("bottom") - height);
      }
      const ox = vertical ? (preferredAlign === "start" ? "0%" : preferredAlign === "end" ? "100%" : "50%") : side === "right" ? "0%" : "100%";
      const oy = vertical ? (side === "bottom" ? "0%" : "100%") : preferredAlign === "start" ? "0%" : preferredAlign === "end" ? "100%" : "50%";
      const availableWidth = vertical ? vw - pad("left") - pad("right") : room[side] - sideOffset;
      const availableHeight = vertical ? room[side] - sideOffset : vh - pad("top") - pad("bottom");
      const key = [x, y, side, ox, oy, availableWidth, availableHeight, r.width, r.height].map((n) => (typeof n === "number" ? Math.round(n) : n)).join();
      if (key === last) return;
      last = key;
      setPlacement({ side, align: preferredAlign });
      setStyle({
        position: "fixed",
        left: 0,
        top: 0,
        transform: `translate(${Math.round(x)}px, ${Math.round(y)}px)`,
        minWidth: "max-content",
        zIndex: 60,
        [`--radix-${name}-content-transform-origin` as string]: `${ox} ${oy}`,
        [`--radix-${name}-content-available-width` as string]: `${Math.max(0, availableWidth)}px`,
        [`--radix-${name}-content-available-height` as string]: `${Math.max(0, availableHeight)}px`,
        [`--radix-${name}-trigger-width` as string]: `${r.width}px`,
        [`--radix-${name}-trigger-height` as string]: `${r.height}px`,
      });
    };
    update();
    return () => cancelAnimationFrame(frame);
  }, [name]);

  return (
    <PopperPlacement.Provider value={placement}>
      <div ref={wrapper} data-radix-popper-content-wrapper="" style={style}>
        {children}
      </div>
    </PopperPlacement.Provider>
  );
}

/* ---------- roving focus ---------- */

/** Arrow-key movement between items in a container (tabs, accordion triggers, menu items). */
export function moveFocus(container: HTMLElement | null, selector: string, key: string, orientation: "horizontal" | "vertical" | "both", loop = true): HTMLElement | null {
  if (!container) return null;
  const items = [...container.querySelectorAll<HTMLElement>(selector)].filter((el) => !el.hasAttribute("data-disabled") && !(el as HTMLButtonElement).disabled);
  if (!items.length) return null;
  const index = items.indexOf(document.activeElement as HTMLElement);
  const rtl = getComputedStyle(container).direction === "rtl";
  const next = orientation !== "vertical" ? (rtl ? "ArrowLeft" : "ArrowRight") : "ArrowDown";
  const prev = orientation !== "vertical" ? (rtl ? "ArrowRight" : "ArrowLeft") : "ArrowUp";
  let target: number | null = null;
  if (key === next || (orientation === "both" && key === "ArrowDown")) target = index + 1;
  else if (key === prev || (orientation === "both" && key === "ArrowUp")) target = index < 0 ? items.length - 1 : index - 1;
  else if (key === "Home") target = 0;
  else if (key === "End") target = items.length - 1;
  if (target === null) return null;
  if (loop) target = (target + items.length) % items.length;
  else target = Math.min(Math.max(target, 0), items.length - 1);
  const el = items[target]!;
  el.focus();
  return el;
}

export function useId(prefix: string, given?: string) {
  const [id] = useState(() => given ?? `${prefix}-${Math.random().toString(36).slice(2, 9)}`);
  return given ?? id;
}

/** Content inside a popper, with data-side and data-align from where it landed. */
export function Placed(props: AnyProps) {
  const { side, align } = usePlacement();
  return <Primitive data-side={side} data-align={align} {...props} />;
}
