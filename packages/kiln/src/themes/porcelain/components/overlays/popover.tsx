/*!
 * Kiln · Porcelain · Popover
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/overlays/popover.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 * Also: with `portal`, the panel mounts in the open modal dialog that holds the trigger, so it stays clickable there,
 * and the trigger's wrapper takes no box; `padding` and `anchor` props; with reduced motion it leaves at once.
 */
"use client";

import {
  cloneElement,
  useCallback,
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FocusEvent,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { FloatingNode, useFloatingTree } from "@floating-ui/react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { useSkin } from "../../../../core/skin.js";
import { inLayerScope, layerContainer, layerFrame, useLayerHost } from "../../../../core/layer.js";
import { LayerTree, hasOpenChild, inChildLayer, useLayerNode } from "../../../../core/layer-tree.js";

const noSubscribe = () => () => {};

export type PopoverPlacement = "top" | "bottom";
export type PopoverAlign = "start" | "center" | "end";
/** Space around the body: "md" is 16 px; "sm" is 6 px, the inset of Porcelain's menus; "none" leaves it to the content. */
export type PopoverPadding = "md" | "sm" | "none";

export interface PopoverApi {
  /** Closes the popover and hands focus back to the trigger. */
  close: () => void;
}

export interface PopoverProps {
  /** One button that opens and closes it. It gets aria-expanded, aria-haspopup and aria-controls. */
  trigger: ReactElement<HTMLAttributes<HTMLElement>>;
  /** The panel body. Pass a function to get `close`, e.g. for a button that finishes the task. */
  children: ReactNode | ((api: PopoverApi) => ReactNode);
  /** Heading at the top of the panel; it also names the dialog. */
  title?: ReactNode;
  description?: ReactNode;
  /** A round close button in the top corner. */
  showClose?: boolean;
  /** Preferred side; it flips when the viewport has no room there. */
  placement?: PopoverPlacement;
  /** How the panel lines up with the trigger; it also shifts to stay 8 px inside the viewport. */
  align?: PopoverAlign;
  /** Flip and shift to stay inside the viewport. Turn it off for a panel that is always open in a fixed frame. */
  avoidCollisions?: boolean;
  /** Render the panel in `document.body` with fixed positioning, so a parent with `overflow: hidden` or its own
   *  stacking context can't clip or cover it. Tab still walks trigger → panel → the control after the trigger, and a
   *  trigger inside `.dark` keeps the panel dark. In an open modal dialog it mounts in that dialog, so it stays clickable.
   *  The trigger's wrapper takes no box then, so a trigger in a grid cell or positioned absolutely keeps its layout. */
  portal?: boolean;
  /** Panel width in px, never wider than the viewport minus 16. */
  width?: number;
  /** Space around the body: "md" (16 px) for text and forms, "sm" (6 px, the inset of Porcelain's menus) for a list of
   *  rows such as snooze times, or "none" for content that brings its own, e.g. a full-bleed image. */
  padding?: PopoverPadding;
  /** Place the panel against this element instead of the trigger, e.g. the table row whose menu button opens it. The
   *  trigger still opens and closes it and gets focus back; placement, flip, shift and the arrow follow the anchor. */
  anchor?: RefObject<Element | null>;
  arrow?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Where focus lands when someone opens it. Defaults to the first field or button inside. */
  initialFocus?: RefObject<HTMLElement | null>;
  /** Move focus in when it opens from the trigger. A controlled `open` never moves focus. */
  autoFocus?: boolean;
  /** Names the dialog when there is no title. */
  "aria-label"?: string;
  disabled?: boolean;
  /** Classes for the panel. */
  className?: string;
}

const GAP = 10; // trigger to panel, arrow included
const EDGE = 8; // kept free at the viewport edge
/** The body's padding, alone and under a title. */
const BODY: Record<PopoverPadding, readonly [string, string]> = {
  md: ["p-4", "px-4 pb-4 pt-3"],
  sm: ["p-1.5", "px-1.5 pb-1.5 pt-3"],
  none: ["", ""],
};
const spring = springs.snap;
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";
const FOCUSABLE = 'button:not([disabled]), a[href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** The kit's rounded tip in the panel colour, with the panel's 1 px edge on its two sides. */
function Arrow({ side, x }: { side: PopoverPlacement; x: number }) {
  const up = side === "bottom"; // panel under the trigger: the tip points up
  return (
    <svg
      aria-hidden
      data-popover-arrow=""
      width="16"
      height="8"
      viewBox="0 0 16 8"
      style={{ left: x - 8 }}
      className={`pointer-events-none absolute ${up ? "-top-[7px]" : "-bottom-[7px] rotate-180"}`}
    >
      <path d="M0 8 6.3 1.2c.9-1 2.5-1 3.4 0L16 8Z" className="fill-panel dark:fill-float" />
      <path d="M0 8 6.3 1.2c.9-1 2.5-1 3.4 0L16 8" fill="none" stroke="var(--kiln-line-faint)" strokeWidth="1" />
    </svg>
  );
}

export function Popover(props: PopoverProps) {
  // Layers opened inside the panel (a date picker, a menu, another popover) join its tree, so they count as inside.
  return (
    <LayerTree>
      <PopoverLayer {...props} />
    </LayerTree>
  );
}

function PopoverLayer({
  trigger,
  children,
  title,
  description,
  showClose = false,
  placement = "bottom",
  align = "center",
  avoidCollisions = true,
  portal = false,
  width = 320,
  padding = "md",
  anchor,
  arrow = true,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  initialFocus,
  autoFocus = true,
  "aria-label": ariaLabel,
  disabled = false,
  className = "",
}: PopoverProps) {
  const id = useId();
  const reduce = useReduceMotion();
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  const [inner, setInner] = useState(defaultOpen);
  const open = !disabled && (openProp ?? inner);
  // `y` is the gap from the wrapper's top (panel below) or bottom (panel above) edge to the panel,
  // measured from the trigger, so a wrapper stretched by its parent still places it right.
  const [pos, setPos] = useState({ side: placement, left: 0, y: GAP, arrow: width / 2, dark: false, ready: false, max: 0 });
  const wrap = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement | null>(null);
  const [engaged, setEngaged] = useState(false); // opened from the trigger: focus moves in and Escape belongs to it
  // A ref, not state: the presence that calls `restore` keeps the callback from the render where the exit began.
  const restoreOnExit = useRef(false);

  const triggerEl = () => wrap.current?.firstElementChild as HTMLElement | null;
  const [panelEl, setPanelEl] = useState<HTMLDivElement | null>(null);
  const tree = useFloatingTree();
  const nodeId = useLayerNode({ open, floating: panelEl });
  /** In the trigger, the panel, or a layer open inside the panel, wherever each is rendered. */
  const holds = (node: Node | null) => {
    if (!node) return false;
    return !!wrap.current?.contains(node) || !!panel.current?.contains(node) || inChildLayer(tree, nodeId, node);
  };

  const setOpen = useCallback(
    (next: boolean) => {
      if (openProp === undefined) setInner(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange]
  );

  /** Closes; `restore` sends focus back to the trigger once the panel has faded. */
  const close = useCallback(
    (restore: boolean) => {
      setEngaged(false);
      restoreOnExit.current = restore;
      setOpen(false);
    },
    [setOpen]
  );

  // Preferred side unless only the other has room, aligned to the trigger (or `anchor`) and shifted to stay
  // on screen; the arrow keeps pointing at its centre.
  const place = useCallback(() => {
    const w = wrap.current;
    const c = panel.current;
    const t0 = anchor?.current ?? w?.firstElementChild;
    if (!w || !c || !t0) return;
    const t = t0.getBoundingClientRect();
    // The box it stays in: the viewport, or the layer container around it.
    const frame = layerFrame(w);
    // Portalled, the panel is fixed, so it is placed from that box's edges instead of the wrapper's.
    const rect = w.getBoundingClientRect();
    const box = portal ? { left: frame.left, top: frame.top, bottom: frame.top + frame.height } : rect;
    const k = !portal && w.offsetWidth ? rect.width / w.offsetWidth : 1; // a zoomed or scaled parent
    const dark = portal && !!w.closest(".dark"); // the body is outside a nested dark scope
    const cw = c.offsetWidth * k;
    const ch = c.offsetHeight * k;
    const below = frame.top + frame.height - t.bottom - GAP;
    const above = t.top - frame.top - GAP;
    const flip = avoidCollisions && (placement === "bottom" ? below < ch && above > below : above < ch && below > above);
    const side: PopoverPlacement = flip ? (placement === "bottom" ? "top" : "bottom") : placement;
    const want = align === "start" ? t.left : align === "end" ? t.right - cw : t.left + t.width / 2 - cw / 2;
    const max = Math.max(frame.left + EDGE, frame.left + frame.width - EDGE - cw);
    const left = ((avoidCollisions ? Math.min(Math.max(want, frame.left + EDGE), max) : want) - box.left) / k;
    // In a container it is never wider than the container; in the page its style caps it at the viewport.
    const maxWidth = layerContainer(w) ? (frame.width - EDGE * 2) / k : 0;
    const arrowX = Math.min(Math.max((t.left + t.width / 2 - box.left) / k - left, 18), c.offsetWidth - 18);
    const y = side === "bottom" ? (t.bottom - box.top) / k + GAP : (box.bottom - t.top) / k + GAP;
    setPos((p) =>
      p.side === side && Math.abs(p.left - left) < 0.5 && Math.abs(p.y - y) < 0.5 && Math.abs(p.arrow - arrowX) < 0.5 && p.dark === dark && p.max === maxWidth && p.ready
        ? p
        : { side, left, y, arrow: arrowX, dark, ready: true, max: maxWidth }
    );
  }, [placement, align, avoidCollisions, portal, anchor]);

  const panelRef = useCallback(
    (node: HTMLDivElement | null) => {
      panel.current = node;
      setPanelEl(node);
      if (node) place();
    },
    [place]
  );

  // React delivers the events of layers rendered inside the panel (a picker, a menu, a dialog) through the wrapper,
  // wherever their own portals sit in the DOM. The wrapper marks them, and the page-wide listeners below, which run
  // later, treat a marked press as inside and leave a marked key to the layer it came from.
  const fromTree = useRef<Event | null>(null);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(blurTimer.current), []);

  // Escape closes it when someone opened it or focus is inside (a popover opened by `open` alone
  // leaves the key to the page); a press outside both the trigger and the panel closes it too.
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    // In a layer container, only keys pressed inside it count.
    if (e.key !== "Escape" || e.defaultPrevented || !inLayerScope(wrap.current, e.target)) return;
    // A layer open inside this one (a menu, a picker, another popover) takes the key first.
    if (fromTree.current === e || hasOpenChild(tree, nodeId)) return;
    const inside = holds(document.activeElement);
    if (!inside && !engaged) return;
    e.preventDefault();
    close(inside);
  });
  const onOutside = useEffectEvent((e: PointerEvent, focusInside: boolean) => {
    const target = e.target as Element | null;
    if (!open || !target || fromTree.current === e || holds(target) || !inLayerScope(wrap.current, target)) return;
    // Clicking another control lets it keep the focus; clicking empty page sends focus home.
    close(focusInside && !target.closest(FOCUSABLE));
  });
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => onKey(e);
    // Decided once the press has reached React too, so the wrapper has marked it if it came from inside.
    const down = (e: PointerEvent) => {
      const focusInside = !!panel.current?.contains(document.activeElement);
      setTimeout(() => onOutside(e, focusInside));
    };
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", down, true);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", down, true);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, place]);

  // The panel can change height (a row added, a message shown): keep it placed.
  useEffect(() => {
    const c = panel.current;
    if (!open || !c || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => place());
    ro.observe(c);
    return () => ro.disconnect();
  }, [open, place]);

  // Opened from the trigger: move focus in once the panel is on screen.
  useEffect(() => {
    if (!open || !engaged || !autoFocus) return;
    const raf = requestAnimationFrame(() => {
      const c = panel.current;
      if (!c) return;
      const target = initialFocus?.current ?? c.querySelector<HTMLElement>(FOCUSABLE) ?? c;
      target.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(raf);
  }, [open, engaged, autoFocus, initialFocus]);

  // Closed by the parent (`open` set to false, say by a Save button inside): if focus is in the panel, it would drop to
  // the page's body when the panel goes, so it goes back to the trigger too.
  const wasOpen = useRef(open);
  useLayoutEffect(() => {
    if (wasOpen.current === open) return;
    wasOpen.current = open;
    if (open) return;
    setEngaged(false);
    if (holds(document.activeElement)) restoreOnExit.current = true;
    // Only the change of `open` matters here; `holds` reads refs.
  }, [open]);

  const restore = () => {
    if (!restoreOnExit.current) return;
    restoreOnExit.current = false;
    const t = triggerEl();
    // Unless someone has moved focus somewhere else meanwhile.
    const now = document.activeElement;
    if (t?.isConnected && (!now || now === document.body || !now.isConnected)) t.focus({ preventScroll: true });
  };

  // Tab past the last control (or Shift+Tab out of the trigger) closes it without pulling focus back.
  // Focus moving into a layer opened inside (its own portal, elsewhere in the DOM) reaches the wrapper as a focus event
  // right after this blur, and cancels the close.
  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    const next = e.relatedTarget as Node | null;
    if (open && next && !holds(next) && inLayerScope(wrap.current, next)) blurTimer.current = setTimeout(() => close(false));
  };
  const onFocus = () => clearTimeout(blurTimer.current);
  const markPress = (e: ReactPointerEvent<HTMLDivElement>) => {
    fromTree.current = e.nativeEvent;
  };
  const markKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const t = e.target as Node;
    if (!wrap.current?.contains(t) && !panel.current?.contains(t)) fromTree.current = e.nativeEvent;
  };

  // The panel in the body is out of the tab order's reach: Tab from the trigger steps in, Tab past the last
  // control goes on from the trigger, and Shift+Tab from the first one returns to it.
  const onTab = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const c = panel.current;
    const t = triggerEl();
    if (e.key !== "Tab" || e.defaultPrevented || !open || !c || !t) return;
    const target = e.target as HTMLElement;
    const items = Array.from(c.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.tabIndex >= 0 && el.getClientRects().length > 0);
    if (t.contains(target)) {
      if (e.shiftKey) return;
      e.preventDefault();
      (items[0] ?? c).focus({ preventScroll: true });
    } else if (c.contains(target)) {
      // By position, so focus on a control outside the Tab order (tabindex -1) still finds the panel's edge.
      const side = e.shiftKey ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING;
      const edge = !items.some((el) => el !== target && target.compareDocumentPosition(el) & side);
      if (!edge) return;
      // Forward: the browser's own Tab moves on from the trigger. The panel is inert for that one step, so Tab
      // can't land back in it when the trigger is the last stop on the page.
      if (e.shiftKey) e.preventDefault();
      else {
        c.inert = true;
        setTimeout(() => (c.inert = false));
        close(false);
      }
      t.focus({ preventScroll: true });
    }
  };

  // Clicks on the trigger bubble here, after its own onClick (which can preventDefault to keep it shut).
  const toggle = (e: MouseEvent<HTMLDivElement>) => {
    if (!triggerEl()?.contains(e.target as Node) || e.defaultPrevented || disabled) return;
    if (open) close(true);
    else {
      setEngaged(true);
      setPos((p) => ({ ...p, ready: false }));
      setOpen(true);
    }
  };

  // The body only exists after hydration; until then a portalled panel is not rendered. It mounts in the open dialog or
  // layer container around the trigger, else in the body, worked out each time it opens.
  const host = useLayerHost(wrap, open && portal);
  const layer = (node: ReactNode) => (portal ? hydrated && host.root && createPortal(node, host.root) : node);
  const top = pos.side === "top";
  // With reduced motion it only fades in, and it leaves at once.
  const from = reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: top ? 6 : -6 };
  const api: PopoverApi = { close: () => close(true) };
  // A theme that draws its material (Liquid Glass) puts it in the panel, and hears when the panel moves.
  const skin = useSkin("popover", "panel");
  const moved = skin?.moved;
  useLayoutEffect(() => {
    if (moved && panel.current) moved(panel.current);
  }, [moved, pos.left, pos.y, pos.side]);

  return (
    // With `portal` the wrapper takes no box (display: contents): the panel is placed from the viewport, and the
    // trigger keeps its own place in a grid or an absolute layout. Inline, the panel is placed in the wrapper.
    <FloatingNode id={nodeId}>
      <div ref={wrap} onBlur={onBlur} onFocus={onFocus} onPointerDownCapture={markPress} onKeyDownCapture={markKey} onClick={toggle} onKeyDown={portal ? onTab : undefined} className={portal ? "contents" : "relative inline-flex"}>
        {cloneElement(trigger, {
          "aria-haspopup": "dialog",
          "aria-expanded": open,
          "aria-controls": open ? id : undefined,
        })}
        {layer(
        <AnimatePresence onExitComplete={restore}>
          {open && (
            <motion.div
              {...skin?.host}
              ref={panelRef}
              id={id}
              data-popover-panel=""
              role="dialog"
              aria-labelledby={title ? `${id}-title` : undefined}
              aria-describedby={description ? `${id}-desc` : undefined}
              aria-label={title ? undefined : ariaLabel}
              tabIndex={-1}
              initial={from}
              animate={{ opacity: pos.ready ? 1 : 0, scale: 1, y: 0 }}
              exit={{ ...from, transition: reduce ? { duration: 0 } : { duration: 0.12 } }}
              transition={spring}
              onAnimationStart={moved && (() => panel.current && moved(panel.current))}
              style={{ width, maxWidth: pos.max ? pos.max : `calc(100vw - ${EDGE * 2}px)`, left: pos.left, [top ? "bottom" : "top"]: pos.y, transformOrigin: `${pos.arrow}px ${top ? "100%" : "0%"}` }}
              className={`${portal ? `fixed ${pos.dark ? "dark" : ""}` : "absolute"} z-50 rounded-menu bg-panel text-left text-body leading-5 text-ink shadow-floating outline-none dark:bg-float ${className}`}
            >
              {skin?.layer}
              {arrow && <Arrow side={pos.side} x={pos.arrow} />}
              {(title || description) && (
                <div className={`px-4 pt-4 ${showClose ? "pr-12" : ""}`}>
                  {title && (
                    <h2 id={`${id}-title`} className="text-body-lg font-medium leading-[22px] tracking-[-0.005em] text-ink">
                      {title}
                    </h2>
                  )}
                  {description && (
                    <p id={`${id}-desc`} className="mt-0.5 text-label leading-5 text-ink-muted">
                      {description}
                    </p>
                  )}
                </div>
              )}
              <div className={BODY[padding][title || description ? 1 : 0]}>{typeof children === "function" ? children(api) : children}</div>
              {/* Last in the DOM, so the first field gets focus when it opens. */}
              {showClose && (
                <button
                  type="button"
                  aria-label="Close"
                  onClick={() => close(true)}
                  className={`absolute right-3 top-3 grid size-8 place-items-center rounded-full text-ink-muted transition-colors hover:bg-tint hover:text-ink ${focusRing}`}
                >
                  <X size={20} strokeWidth={1.5} />
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
        )}
      </div>
    </FloatingNode>
  );
}
