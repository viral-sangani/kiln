/*!
 * Kiln · Porcelain · Morphing tabs
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/morphing-tabs.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: Porcelain's tokens for the sunken rail, the panel and the liquid surface, whose corners follow
 * the roundness dial; Kiln's sizes; a controllable order (`order` / `defaultOrder` / `onOrderChange`); Home, End and
 * Delete on the tabs; closing the open tab selects its neighbour; the close buttons stay out of the tab list's
 * accessibility tree; a dragged tab drops from where it was let go; Kiln's motion tokens and reduced-motion hook.
 */
"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useTransform, type MotionValue } from "motion/react";
import { X } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { isRtl, logicalKey, rovingIndex } from "../../../../core/controls.js";
import { displacedIndex, moveItem, reconcileOrder, roundnessOf } from "../../../../core/gestures.js";

export interface MorphingTabsItem {
  /** Unique key, used in `value` and `order`, e.g. "overview". */
  id: string;
  /** The tab's text, also used to name its close button, e.g. "Overview". */
  label: string;
  /** A 16 px glyph before the label, e.g. `<LayoutGrid />`. */
  icon?: ReactNode;
  /** The panel shown under the tabs while this tab is open. */
  content: ReactNode;
  /** Greys the tab out: it cannot be opened or moved. */
  disabled?: boolean;
}

type NativeDiv = Omit<ComponentProps<"div">, "children" | "defaultValue" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface MorphingTabsProps extends NativeDiv {
  /** The tabs, each with an id, a label and a panel. */
  items: MorphingTabsItem[];
  /** The open tab's id, when you control it. */
  value?: string | null;
  /** The tab open at first when uncontrolled. Defaults to the first enabled tab. */
  defaultValue?: string | null;
  /** Called with a tab's id when it opens. */
  onValueChange?: (value: string | null) => void;
  /** The tabs' order by id, when you control it, e.g. ["overview", "activity", "files"]. */
  order?: string[];
  /** The order at first when uncontrolled. Defaults to the order of `items`. */
  defaultOrder?: string[];
  /** Called with the new order once a drag, or Alt+← / Alt+→, moves a tab. */
  onOrderChange?: (order: string[]) => void;
  /** Shows a close button on every tab and lets Delete close the focused one. Remove the item here. */
  onClose?: (id: string) => void;
  /** Lets tabs be dragged into a new order. On by default. */
  reorderable?: boolean;
  /** Names the tab list, e.g. "Project views". */
  "aria-label"?: string;
  /** The words it writes itself, e.g. { close: (label) => `Fermer ${label}` }. */
  labels?: Partial<MorphingTabsLabels>;
}

/** The words Morphing tabs writes itself. */
export interface MorphingTabsLabels {
  /** The hint on a tab's close button, e.g. (label) => `Close ${label}`. */
  close: (label: string) => string;
}

const LABELS: MorphingTabsLabels = { close: (label) => `Close ${label}` };

const DRAG_SLOP = 5;
/** The design width of a tab, and the narrowest it may get before its label stops reading. */
const MAX_TAB = 168;
const MIN_TAB = 88;
const TAB_HEIGHT = 44;
const RAIL = 56;
const INSET = 12;
const JOIN = 18;
const GAP = 8;
/** Porcelain's menu and panel radii at roundness 1; the dial scales both. */
const TAB_RADIUS = 14;
const PANEL_RADIUS = 18;
const glide = { type: "spring", stiffness: 700, damping: 50, mass: 0.5 } as const;

interface Geometry {
  width: number;
  tab: number;
  tabRadius: number;
  panelRadius: number;
}

/** Far below any panel: the outline shapes the top only, and the panel's own radius rounds its bottom corners. */
const FAR = 9999;

/** The surface's outline: the panel's top edge rising into the active tab with soft fillets either side. */
export function morphingTabsPath(tabLeft: number, { width, tab, tabRadius, panelRadius }: Geometry): string {
  const panelLeft = INSET;
  const panelRight = width - INSET;
  const left = Math.max(panelLeft, Math.min(panelRight - tab, tabLeft));
  const right = left + tab;
  const top = RAIL - TAB_HEIGHT;
  const bottom = RAIL;
  const r = Math.min(tabRadius, tab / 2, TAB_HEIGHT / 2);
  const leftJoin = Math.max(panelLeft, left - JOIN);
  const rightJoin = Math.min(panelRight, right + JOIN);
  const leftDepth = Math.min(JOIN, left - leftJoin);
  const rightDepth = Math.min(JOIN, rightJoin - right);
  const leftPanel = Math.min(panelRadius, leftJoin - panelLeft);
  const rightPanel = Math.min(panelRadius, panelRight - rightJoin);
  return [
    `M${panelLeft} ${FAR}`,
    `V${bottom + leftPanel}`,
    `Q${panelLeft} ${bottom} ${panelLeft + leftPanel} ${bottom}`,
    `H${leftJoin}`,
    `C${leftJoin + leftDepth * 0.55} ${bottom} ${left} ${bottom - leftDepth * 0.45} ${left} ${bottom - leftDepth}`,
    `V${top + r}`,
    `Q${left} ${top} ${left + r} ${top}`,
    `H${right - r}`,
    `Q${right} ${top} ${right} ${top + r}`,
    `V${bottom - rightDepth}`,
    `C${right} ${bottom - rightDepth * 0.45} ${rightJoin - rightDepth * 0.55} ${bottom} ${rightJoin} ${bottom}`,
    `H${panelRight - rightPanel}`,
    `Q${panelRight} ${bottom} ${panelRight} ${bottom + rightPanel}`,
    `V${FAR}`,
    "Z",
  ].join(" ");
}

interface Drag {
  id: string;
  pointer: number;
  originX: number;
  startLeft: number;
  startIndex: number;
  target: number;
  moved: boolean;
  slots: number[];
}

/**
 * Tabs whose open tab rises out of the panel as one liquid shape that flows to the next tab, like a browser's tab
 * strip. Tabs can be dragged (or moved with Alt+arrows) into a new order and closed.
 */
export function MorphingTabs({
  items,
  value,
  defaultValue,
  onValueChange,
  order: orderProp,
  defaultOrder,
  onOrderChange,
  onClose,
  reorderable = true,
  "aria-label": label = "Tabs",
  labels,
  className = "",
  ref,
  ...rest
}: MorphingTabsProps) {
  const uid = useId();
  const reduce = useReduceMotion();
  const ids = useMemo(() => items.map((item) => item.id), [items]);
  const byId = useMemo(() => new Map(items.map((item) => [item.id, item])), [items]);
  const [orderState, setOrder] = useControllableState<string[]>(orderProp, () => defaultOrder ?? ids, onOrderChange);
  const order = reconcileOrder(orderState, ids) as string[];
  const ordered = order.map((id) => byId.get(id)!);
  const firstEnabled = ordered.find((item) => !item.disabled) ?? null;
  const [current, setCurrent] = useControllableState<string | null>(value, () => defaultValue ?? firstEnabled?.id ?? null, onValueChange);
  const picked = current ? byId.get(current) : undefined;
  const active = picked && !picked.disabled ? picked : firstEnabled;
  const activeId = active?.id ?? null;

  const root = useRef<HTMLDivElement>(null);

  const rootRef = useMergedRefs(root, ref);
  const tabs = useRef(new Map<string, HTMLButtonElement>());
  const positions = useRef(new Map<string, MotionValue<number>>());
  const drag = useRef<Drag | null>(null);
  const swallowClick = useRef(false);
  const [geometry, setGeometry] = useState<Omit<Geometry, "tab"> & { gap: number }>({ width: 0, tabRadius: TAB_RADIUS, panelRadius: PANEL_RADIUS, gap: GAP });
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragTarget, setDragTarget] = useState(-1);
  const dragLeft = useMotionValue(INSET);
  const surfaceX = useMotionValue(INSET);

  // The rail never scrolls (the surface is one shape across the panel), so tabs narrow to fit: first down to the
  // narrowest readable width, then the gaps close, then they go narrower still. Every tab stays reachable.
  const { tab, gap } = useMemo(() => {
    const count = order.length;
    if (!geometry.width || count === 0) return { tab: MAX_TAB, gap: geometry.gap };
    const inner = geometry.width - INSET * 2;
    const at = (g: number) => Math.floor((inner - g * (count - 1)) / count);
    if (at(geometry.gap) >= MIN_TAB) return { tab: Math.min(MAX_TAB, at(geometry.gap)), gap: geometry.gap };
    if (count > 1 && at(0) >= MIN_TAB) return { tab: MIN_TAB, gap: Math.max(0, Math.floor((inner - MIN_TAB * count) / (count - 1))) };
    return { tab: Math.max(0, at(0)), gap: 0 };
  }, [order.length, geometry.width, geometry.gap]);
  const slots = order.map((_, i) => INSET + i * (tab + gap));
  const dragFrom = draggingId ? order.indexOf(draggingId) : -1;
  const shape: Geometry = { width: geometry.width, tab, tabRadius: geometry.tabRadius, panelRadius: geometry.panelRadius };

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = () => {
      const roundness = roundnessOf(el);
      setGeometry((was) => {
        const next = { width: el.clientWidth, tabRadius: TAB_RADIUS * roundness, panelRadius: PANEL_RADIUS * roundness, gap: el.clientWidth < 480 ? 4 : GAP };
        return was.width === next.width && was.tabRadius === next.tabRadius && was.gap === next.gap ? was : next;
      });
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // The surface glides to the open tab's slot whenever no drag is moving it.
  const activeSlot = activeId ? slots[displacedIndex(order.indexOf(activeId), dragFrom, dragTarget)] : undefined;
  useLayoutEffect(() => {
    if (draggingId || activeSlot === undefined) return;
    if (reduce) {
      surfaceX.jump(activeSlot);
      return;
    }
    const controls = animate(surfaceX, activeSlot, glide);
    return () => controls.stop();
  }, [activeSlot, draggingId, reduce, surfaceX]);

  const register = useCallback((id: string, position: MotionValue<number> | null) => {
    if (position) positions.current.set(id, position);
    else positions.current.delete(id);
  }, []);

  const select = (id: string, focus = false) => {
    if (byId.get(id)?.disabled) return;
    setCurrent(id);
    if (focus) tabs.current.get(id)?.focus();
  };

  const close = (id: string) => {
    if (!onClose) return;
    if (id === activeId) {
      // Like a browser: the next tab opens, or the previous one when it was the last.
      const at = order.indexOf(id);
      const neighbour = [...order.slice(at + 1), ...order.slice(0, at).reverse()].find((other) => !byId.get(other)?.disabled);
      if (neighbour) select(neighbour, root.current?.contains(document.activeElement) ?? false);
      else setCurrent(null);
    } else if (tabs.current.get(id) === document.activeElement && activeId) {
      tabs.current.get(activeId)?.focus();
    }
    onClose(id);
  };

  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, id: string) => {
    const at = order.indexOf(id);
    // Left and right follow the writing direction.
    const key = logicalKey(event.key, isRtl(event.currentTarget));
    if (event.altKey && (key === "ArrowLeft" || key === "ArrowRight")) {
      event.preventDefault();
      const to = at + (key === "ArrowLeft" ? -1 : 1);
      if (!reorderable || to < 0 || to >= order.length || byId.get(id)?.disabled) return;
      setOrder(moveItem(order, at, to));
      return;
    }
    if ((event.key === "Delete" || event.key === "Backspace") && onClose) {
      event.preventDefault();
      close(id);
      return;
    }
    const to = rovingIndex(key, at, order.length, (i) => !byId.get(order[i]!)?.disabled);
    if (to < 0 || event.key === "ArrowUp" || event.key === "ArrowDown") return;
    event.preventDefault();
    select(order[to]!, true);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>, id: string) => {
    swallowClick.current = false;
    if (!reorderable || event.button !== 0 || byId.get(id)?.disabled || drag.current) return;
    if ((event.target as Element).closest("[data-close]")) return;
    const startIndex = order.indexOf(id);
    drag.current = { id, pointer: event.pointerId, originX: event.clientX, startLeft: slots[startIndex]!, startIndex, target: startIndex, moved: false, slots: slots.slice() };
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.pointer !== event.pointerId) return;
    const delta = event.clientX - d.originX;
    if (!d.moved && Math.abs(delta) < DRAG_SLOP) return;
    event.preventDefault();
    if (!d.moved) {
      d.moved = true;
      event.currentTarget.setPointerCapture?.(event.pointerId);
      dragLeft.set(d.startLeft);
      setDraggingId(d.id);
      setDragTarget(d.startIndex);
    }
    const left = Math.max(d.slots[0]!, Math.min(d.slots[d.slots.length - 1]!, d.startLeft + delta));
    // The tab whose slot the dragged tab's middle has crossed gives way.
    let target = d.startIndex;
    if (left >= d.startLeft) d.slots.forEach((slot, i) => i > d.startIndex && left + tab / 2 >= slot && (target = i));
    else for (let i = d.startIndex - 1; i >= 0; i--) if (left <= d.slots[i]! + tab / 2) target = i;
    dragLeft.set(left);
    if (target !== d.target) {
      d.target = target;
      setDragTarget(target);
    }
  };

  const onPointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.pointer !== event.pointerId) return;
    drag.current = null;
    if (!d.moved) return;
    swallowClick.current = true;
    // The surface carries on from where it is, so it never jumps when the drag hands it back.
    const driver = d.id === activeId ? dragLeft : activeId ? positions.current.get(activeId) : undefined;
    if (driver) surfaceX.jump(driver.get());
    if (d.target !== d.startIndex) setOrder(moveItem(order, d.startIndex, d.target));
    setDraggingId(null);
    setDragTarget(-1);
  };

  // While a drag runs the surface rides the dragged tab, or the open tab as it gives way.
  const driverKind = draggingId ? (draggingId === activeId ? "dragged" : "displaced") : "idle";
  const driver = driverKind === "dragged" ? dragLeft : driverKind === "displaced" && activeId ? (positions.current.get(activeId) ?? surfaceX) : surfaceX;

  if (ordered.length === 0) return null;

  return (
    <div {...rest} ref={rootRef} className={`relative isolate min-w-0 overflow-hidden rounded-panel-lg bg-inset shadow-[inset_0_0_0_1px_var(--kiln-line-soft)] ${className}`}>
      {active && <Surface key={driverKind} left={driver} shape={shape} lifted={draggingId === activeId} />}
      <div role="tablist" aria-label={label} aria-orientation="horizontal" className="relative z-30" style={{ height: RAIL }}>
        {ordered.map((item, index) => {
          const on = item.id === activeId;
          const dragging = item.id === draggingId;
          const left = slots[displacedIndex(index, dragFrom, dragTarget)] ?? INSET;
          return (
            <SpringTab
              key={item.id}
              id={item.id}
              left={left}
              dragging={dragging}
              dragLeft={dragLeft}
              reduce={reduce}
              register={register}
              z={dragging ? 30 : on ? 20 : 1}
              onPointerDown={(event) => onPointerDown(event, item.id)}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerEnd}
              onPointerCancel={onPointerEnd}
              className={`group absolute left-0 flex touch-pan-y select-none [-webkit-touch-callout:none] ${item.disabled ? "cursor-not-allowed" : reorderable ? (dragging ? "cursor-grabbing" : "pointer-fine:cursor-grab") : ""}`}
            >
              <div style={{ width: tab, height: TAB_HEIGHT, marginTop: RAIL - TAB_HEIGHT }} className="relative flex">
                {!on && (
                  <span
                    aria-hidden
                    className={`absolute inset-x-0 bottom-1.5 top-0 rounded-menu transition-colors duration-200 ${dragging ? "bg-panel shadow-floating" : item.disabled ? "" : "group-hover:bg-ink/5"}`}
                  />
                )}
                <button
                  ref={(el) => {
                    if (el) tabs.current.set(item.id, el);
                    else tabs.current.delete(item.id);
                  }}
                  type="button"
                  role="tab"
                  id={`${uid}-tab-${index}`}
                  data-tab={item.id}
                  aria-selected={on}
                  aria-controls={on ? `${uid}-panel` : undefined}
                  aria-keyshortcuts={[reorderable ? "Alt+ArrowLeft Alt+ArrowRight" : "", onClose ? "Delete" : ""].filter(Boolean).join(" ") || undefined}
                  tabIndex={on ? 0 : -1}
                  disabled={item.disabled}
                  onClick={() => {
                    if (swallowClick.current) {
                      swallowClick.current = false;
                      return;
                    }
                    select(item.id);
                  }}
                  onKeyDown={(event) => onTabKeyDown(event, item.id)}
                  className={`relative z-10 flex h-full w-full min-w-0 items-center gap-2 rounded-t-menu px-3 text-start outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal disabled:opacity-45 ${
                    on ? "text-ink" : "pb-1.5 text-ink-muted enabled:hover:text-ink"
                  } ${onClose ? "pe-9" : ""} ${on ? "" : "rounded-b-menu"}`}
                >
                  {item.icon && <span className="grid size-4 shrink-0 place-items-center [&_svg]:size-4">{item.icon}</span>}
                  <span className="min-w-0 truncate whitespace-nowrap text-body font-medium leading-5">{item.label}</span>
                </button>
                {onClose && (
                  // Pointer only: it cannot sit in the tab list's accessibility tree, so Delete closes from the keyboard.
                  <button
                    type="button"
                    data-close=""
                    tabIndex={-1}
                    aria-hidden="true"
                    title={(labels?.close ?? LABELS.close)(item.label)}
                    onClick={(event) => {
                      event.stopPropagation();
                      close(item.id);
                    }}
                    className={`absolute end-2 z-20 grid size-7 place-items-center rounded-full text-ink-muted transition-colors hover:bg-ink/10 hover:text-ink ${on ? "top-1/2 -translate-y-1/2" : "top-[calc(50%-3px)] -translate-y-1/2"}`}
                  >
                    <X className="size-3.5" strokeWidth={1.75} />
                  </button>
                )}
              </div>
            </SpringTab>
          );
        })}
      </div>
      <div
        id={`${uid}-panel`}
        role="tabpanel"
        aria-labelledby={active ? `${uid}-tab-${order.indexOf(active.id)}` : undefined}
        className="relative z-20 mx-3 mb-3 min-h-40 overflow-hidden rounded-b-panel text-ink"
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {active && (
            <motion.div
              key={active.id}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -5, filter: "blur(5px)", transition: { duration: 0.12, ease: easings.out } }}
              transition={reduce ? { duration: durations.instant } : springs.snap}
              className="min-h-40"
            >
              {active.content}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/**
 * The open tab and the panel as one piece of the panel colour, cut to shape. One piece, not a shape laid over a box, so
 * a see-through panel (Liquid Glass) is the same all over. Until the rail is measured, on the server too, it is the panel alone.
 */
function Surface({ left, shape, lifted }: { left: MotionValue<number>; shape: Geometry; lifted: boolean }) {
  const measured = shape.width > INSET * 2;
  const clipPath = useTransform(left, (value) => (measured ? `path("${morphingTabsPath(value, shape)}")` : "none"));
  return (
    <motion.div aria-hidden className={`pointer-events-none absolute inset-x-0 bottom-3 ${lifted ? "z-20" : "z-0"}`} style={{ clipPath, top: measured ? 0 : RAIL }}>
      <div className="absolute inset-x-3 inset-y-0 rounded-b-panel bg-panel" />
    </motion.div>
  );
}

interface SpringTabProps {
  id: string;
  left: number;
  dragging: boolean;
  dragLeft: MotionValue<number>;
  reduce: boolean;
  register: (id: string, position: MotionValue<number> | null) => void;
  z: number;
  className: string;
  children: ReactNode;
  onPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerMove: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerUp: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerCancel: (event: ReactPointerEvent<HTMLDivElement>) => void;
}

/** One tab on the rail: it springs to its slot, or follows the pointer while dragged and drops from where it was let go. */
function SpringTab({ id, left, dragging, dragLeft, reduce, register, z, className, children, ...handlers }: SpringTabProps) {
  const position = useMotionValue(left);
  const wasDragging = useRef(false);
  useLayoutEffect(() => {
    register(id, position);
    return () => register(id, null);
  }, [id, position, register]);
  useLayoutEffect(() => {
    if (dragging) {
      wasDragging.current = true;
      return;
    }
    if (wasDragging.current) {
      wasDragging.current = false;
      position.jump(dragLeft.get());
    }
    if (reduce) {
      position.jump(left);
      return;
    }
    const controls = animate(position, left, glide);
    return () => controls.stop();
  }, [left, dragging, reduce, position, dragLeft]);
  useEffect(() => () => register(id, null), [id, register]);
  return (
    <motion.div {...handlers} style={{ zIndex: z, x: dragging ? dragLeft : position }} className={className}>
      {children}
    </motion.div>
  );
}
