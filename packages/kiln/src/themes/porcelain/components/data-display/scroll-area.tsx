/*!
 * Kiln · Porcelain · Scroll area
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/scroll-area/scroll-area.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: token utilities instead of CSS modules (the thumb is ink at a low alpha); `ref` and `viewportRef`
 * are props (React 19, no forwardRef); the viewport is a focusable region only when it is named, and a Tab stop only
 * while its content overflows and holds nothing focusable (accessibility fix: no unnamed tab stops); paging the track
 * honours reduced motion through the shared hook.
 */
"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ComponentProps, CSSProperties, PointerEvent as ReactPointerEvent, ReactNode, Ref, UIEvent } from "react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";

type Axis = "y" | "x";

/** Which edges still have content beyond them. */
export interface ScrollAreaEdges {
  top: boolean;
  bottom: boolean;
  left: boolean;
  right: boolean;
}

export type ScrollAreaOrientation = "vertical" | "horizontal" | "both";

export interface ScrollAreaProps extends Omit<ComponentProps<"div">, "onScroll" | "ref"> {
  children?: ReactNode;
  /** The axes that scroll: "vertical" (the default), "horizontal" for a strip of cards, or "both" for a wide table. */
  orientation?: ScrollAreaOrientation;
  /** Length of the edge fades in px, e.g. 28. 0 turns them off. */
  fade?: number;
  /** "auto" shows the scrollbars while scrolling or hovering; "always" keeps them visible while the content overflows. */
  scrollbars?: "auto" | "always";
  /** How long the scrollbars linger after scrolling stops, in ms, e.g. 900. */
  hideDelay?: number;
  /** Maximum height of the viewport, e.g. 320 or "40vh", for a vertical area that grows with its content up to a point. */
  maxHeight?: CSSProperties["maxHeight"];
  /** The viewport's `scroll-snap-type`, e.g. "x mandatory". Children set their own `scroll-snap-align`. */
  snap?: CSSProperties["scrollSnapType"];
  /** Names the area, e.g. "Release notes". The viewport becomes a labelled region that arrow and page keys scroll. */
  label?: string;
  /** Turns vertical wheel movement into sideways scrolling for a horizontal area, while there is room to move. Default true. */
  wheelToHorizontal?: boolean;
  /** Classes for the viewport, e.g. padding: "px-4 py-3". */
  viewportClassName?: string;
  /** Inline styles for the viewport. */
  viewportStyle?: CSSProperties;
  /** The element that scrolls, e.g. to call `scrollTo` on it. */
  viewportRef?: Ref<HTMLDivElement>;
  /** Called on every scroll of the viewport. */
  onScroll?: (event: UIEvent<HTMLDivElement>) => void;
  /** Called when content starts or stops extending past an edge, e.g. to show a "More below" hint. */
  onEdgeChange?: (edges: ScrollAreaEdges) => void;
  /** The outer element. */
  ref?: Ref<HTMLDivElement>;
}

const MIN_THUMB = 28;
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

const FADES: Record<ScrollAreaOrientation, string> = {
  vertical: "linear-gradient(to bottom, transparent, #000 var(--fade-top), #000 calc(100% - var(--fade-bottom)), transparent)",
  horizontal: "linear-gradient(to right, transparent, #000 var(--fade-left), #000 calc(100% - var(--fade-right)), transparent)",
  both: "linear-gradient(to bottom, transparent, #000 var(--fade-top), #000 calc(100% - var(--fade-bottom)), transparent), linear-gradient(to right, transparent, #000 var(--fade-left), #000 calc(100% - var(--fade-right)), transparent)",
};

const OVERFLOW: Record<ScrollAreaOrientation, string> = {
  vertical: "overflow-x-hidden overflow-y-auto",
  horizontal: "overflow-x-auto overflow-y-hidden",
  both: "overflow-auto",
};

function assign<T>(ref: Ref<T> | undefined, node: T | null) {
  if (typeof ref === "function") ref(node);
  else if (ref) ref.current = node;
}

/**
 * A native scroll container with thin overlay scrollbars that appear while scrolling or on hover and fade away at rest.
 * Each edge fades only while there is more content beyond it, in proportion to how much. Scrolling stays native, so
 * keyboard, touch momentum and scroll snap behave as the platform expects.
 */
export function ScrollArea({
  children,
  orientation = "vertical",
  fade = 28,
  scrollbars = "auto",
  hideDelay = 900,
  maxHeight,
  snap,
  label,
  wheelToHorizontal = true,
  viewportClassName = "",
  viewportStyle,
  viewportRef,
  onScroll,
  onEdgeChange,
  className = "",
  ref,
  ...rest
}: ScrollAreaProps) {
  const reduce = useReduceMotion();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const viewport = useRef<HTMLDivElement | null>(null);
  const tracks = useRef<Record<Axis, HTMLDivElement | null>>({ x: null, y: null });
  const thumbs = useRef<Record<Axis, HTMLDivElement | null>>({ x: null, y: null });
  const hideTimer = useRef<number | undefined>(undefined);
  const lastEdges = useRef("");
  const onEdgeRef = useRef(onEdgeChange);
  // A Tab stop only while there is something to scroll and nothing inside to Tab to, so keyboard people can still scroll.
  const [tabStop, setTabStop] = useState(false);
  useEffect(() => {
    onEdgeRef.current = onEdgeChange;
  }, [onEdgeChange]);

  const vertical = orientation !== "horizontal";
  const horizontal = orientation !== "vertical";

  const setRoot = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      assign(ref, node);
    },
    [ref],
  );
  const setViewport = useCallback(
    (node: HTMLDivElement | null) => {
      viewport.current = node;
      assign(viewportRef, node);
    },
    [viewportRef],
  );

  /* Everything visual is written straight to the DOM on each scroll frame, so scrolling never re-renders React. */
  const sync = useCallback(() => {
    const node = viewport.current;
    const root = rootRef.current;
    if (!node || !root) return;
    const { scrollTop, scrollLeft, scrollHeight, scrollWidth, clientHeight, clientWidth } = node;
    const maxY = Math.max(0, scrollHeight - clientHeight);
    const maxX = Math.max(0, scrollWidth - clientWidth);
    // Right-to-left layouts report a negative scrollLeft; the distance from the start edge is its size.
    const left = Math.abs(scrollLeft);
    const edges: ScrollAreaEdges = { top: vertical && scrollTop > 0.5, bottom: vertical && maxY - scrollTop > 0.5, left: horizontal && left > 0.5, right: horizontal && maxX - left > 0.5 };

    if (fade > 0) {
      node.style.setProperty("--fade-top", `${vertical ? Math.min(fade, scrollTop) : 0}px`);
      node.style.setProperty("--fade-bottom", `${vertical ? Math.min(fade, maxY - scrollTop) : 0}px`);
      node.style.setProperty("--fade-left", `${horizontal ? Math.min(fade, left) : 0}px`);
      node.style.setProperty("--fade-right", `${horizontal ? Math.min(fade, maxX - left) : 0}px`);
    }

    const place = (axis: Axis, scroll: number, max: number, client: number, total: number) => {
      const track = tracks.current[axis];
      const thumb = thumbs.current[axis];
      if (!track || !thumb) return;
      const overflowing = max > 0.5;
      track.toggleAttribute("data-hidden", !overflowing);
      if (!overflowing) return;
      const length = axis === "y" ? track.clientHeight : track.clientWidth;
      const size = Math.max(MIN_THUMB, (length * client) / total);
      const offset = (length - size) * (scroll / max);
      thumb.style[axis === "y" ? "height" : "width"] = `${size}px`;
      thumb.style.transform = axis === "y" ? `translate3d(0, ${offset}px, 0)` : `translate3d(${offset}px, 0, 0)`;
    };
    if (vertical) place("y", scrollTop, maxY, clientHeight, scrollHeight);
    if (horizontal) place("x", left, maxX, clientWidth, scrollWidth);
    const overflow = maxY > 0.5 || maxX > 0.5;
    root.toggleAttribute("data-overflow", overflow);
    const stop = overflow && !node.querySelector(FOCUSABLE);
    setTabStop((was) => (was === stop ? was : stop));

    const key = `${edges.top}${edges.bottom}${edges.left}${edges.right}`;
    if (key !== lastEdges.current) {
      lastEdges.current = key;
      onEdgeRef.current?.(edges);
    }
  }, [fade, horizontal, vertical]);

  useLayoutEffect(() => {
    const node = viewport.current;
    if (!node) return;
    sync();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => sync());
    const watch = () => {
      observer.disconnect();
      observer.observe(node);
      Array.from(node.children).forEach((child) => observer.observe(child));
    };
    watch();
    const mutations = typeof MutationObserver === "undefined" ? null : new MutationObserver(() => {
      watch();
      sync();
    });
    mutations?.observe(node, { childList: true });
    return () => {
      observer.disconnect();
      mutations?.disconnect();
    };
  }, [sync]);

  useEffect(() => () => window.clearTimeout(hideTimer.current), []);

  const wake = () => {
    const root = rootRef.current;
    if (!root) return;
    root.setAttribute("data-scrolling", "");
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => root.removeAttribute("data-scrolling"), hideDelay);
  };

  const handleScroll = (event: UIEvent<HTMLDivElement>) => {
    sync();
    wake();
    onScroll?.(event);
  };

  // A mouse wheel over a horizontal strip moves it sideways, but only while there is room, so the page still scrolls at the ends.
  useEffect(() => {
    const node = viewport.current;
    if (!node || orientation !== "horizontal" || !wheelToHorizontal) return;
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
      const max = node.scrollWidth - node.clientWidth;
      const at = Math.abs(node.scrollLeft);
      if (max <= 0 || (event.deltaY < 0 && at <= 0) || (event.deltaY > 0 && at >= max - 0.5)) return;
      event.preventDefault();
      node.scrollLeft += event.deltaY * (getComputedStyle(node).direction === "rtl" ? -1 : 1);
    };
    node.addEventListener("wheel", wheel, { passive: false });
    return () => node.removeEventListener("wheel", wheel);
  }, [orientation, wheelToHorizontal]);

  /* Dragging a thumb maps pointer travel to scroll distance; pressing the track pages toward the pointer. */
  const drag = useRef<{ axis: Axis; start: number; scroll: number; ratio: number } | null>(null);
  const onThumbDown = (event: ReactPointerEvent<HTMLDivElement>, axis: Axis) => {
    const node = viewport.current;
    const track = tracks.current[axis];
    const thumb = thumbs.current[axis];
    if (!node || !track || !thumb || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const length = axis === "y" ? track.clientHeight : track.clientWidth;
    const size = axis === "y" ? thumb.offsetHeight : thumb.offsetWidth;
    const max = axis === "y" ? node.scrollHeight - node.clientHeight : node.scrollWidth - node.clientWidth;
    drag.current = { axis, start: axis === "y" ? event.clientY : event.clientX, scroll: axis === "y" ? node.scrollTop : node.scrollLeft, ratio: max / Math.max(1, length - size) };
    rootRef.current?.setAttribute("data-dragging", axis);
    node.style.scrollSnapType = "none";
  };
  const onThumbMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    const node = viewport.current;
    if (!state || !node) return;
    const delta = ((state.axis === "y" ? event.clientY : event.clientX) - state.start) * state.ratio;
    if (state.axis === "y") node.scrollTop = state.scroll + delta;
    else node.scrollLeft = state.scroll + delta;
  };
  const onThumbUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    drag.current = null;
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    rootRef.current?.removeAttribute("data-dragging");
    if (viewport.current) viewport.current.style.scrollSnapType = "";
    wake();
  };
  const onTrackDown = (event: ReactPointerEvent<HTMLDivElement>, axis: Axis) => {
    const node = viewport.current;
    const thumb = thumbs.current[axis];
    if (!node || !thumb || event.button !== 0 || event.target !== event.currentTarget) return;
    const rect = thumb.getBoundingClientRect();
    const before = axis === "y" ? event.clientY < rect.top : event.clientX < rect.left;
    const page = (axis === "y" ? node.clientHeight : node.clientWidth) * 0.9 * (before ? -1 : 1);
    node.scrollBy({ [axis === "y" ? "top" : "left"]: page, behavior: reduce ? "auto" : "smooth" });
  };

  // Overlay scrollbars: a generous hit area around a thin pill that thickens under the pointer. They show while
  // scrolling, while the pointer is over the area, and always when asked; appearing is quick, leaving lingers.
  const bar = (axis: Axis) => (
    <div
      ref={(node) => {
        tracks.current[axis] = node;
      }}
      data-axis={axis}
      data-hidden=""
      aria-hidden="true"
      onPointerDown={(event) => onTrackDown(event, axis)}
      className={`group/track absolute z-[1] touch-none opacity-0 transition-opacity duration-500 ease-glide pointer-events-none data-[hidden]:hidden group-hover/scroll:pointer-events-auto group-hover/scroll:opacity-100 group-hover/scroll:duration-150 group-data-[dragging]/scroll:pointer-events-auto group-data-[dragging]/scroll:opacity-100 group-data-[dragging]/scroll:duration-150 group-data-[scrolling]/scroll:pointer-events-auto group-data-[scrolling]/scroll:opacity-100 group-data-[scrolling]/scroll:duration-150 motion-reduce:transition-none ${scrollbars === "always" ? "pointer-events-auto opacity-100" : ""} ${
        axis === "y" ? `top-[3px] right-px w-[11px] ${orientation === "both" ? "bottom-[13px]" : "bottom-[3px]"}` : `bottom-px left-[3px] h-[11px] ${orientation === "both" ? "right-[13px]" : "right-[3px]"}`
      }`}
    >
      <div
        ref={(node) => {
          thumbs.current[axis] = node;
        }}
        onPointerDown={(event) => onThumbDown(event, axis)}
        onPointerMove={onThumbMove}
        onPointerUp={onThumbUp}
        onPointerCancel={onThumbUp}
        className={`absolute left-0 top-0 will-change-transform after:absolute after:rounded-full after:bg-ink/30 after:transition-[width,height,background-color] after:duration-150 group-hover/track:after:bg-ink/45 group-data-[dragging]/scroll:after:bg-ink/45 motion-reduce:after:transition-none ${
          axis === "y"
            ? "w-full after:inset-y-0 after:right-[3px] after:w-[5px] group-hover/track:after:right-[2px] group-hover/track:after:w-[7px] group-data-[dragging=y]/scroll:after:right-[2px] group-data-[dragging=y]/scroll:after:w-[7px]"
            : "h-full after:inset-x-0 after:bottom-[3px] after:h-[5px] group-hover/track:after:bottom-[2px] group-hover/track:after:h-[7px] group-data-[dragging=x]/scroll:after:bottom-[2px] group-data-[dragging=x]/scroll:after:h-[7px]"
        }`}
      />
    </div>
  );

  const masked = fade > 0 ? { maskImage: FADES[orientation], WebkitMaskImage: FADES[orientation], ...(orientation === "both" ? { maskComposite: "intersect", WebkitMaskComposite: "source-in" } : null) } : null;

  return (
    <div {...rest} ref={setRoot} data-orientation={orientation} data-scrollbars={scrollbars} className={`group/scroll relative flex min-h-0 min-w-0 flex-col overflow-hidden ${className}`}>
      <div
        ref={setViewport}
        role={label ? "region" : undefined}
        aria-label={label}
        tabIndex={label || tabStop ? 0 : undefined}
        onScroll={handleScroll}
        style={{ maxHeight, scrollSnapType: snap, ...(masked as CSSProperties | null), ...viewportStyle }}
        className={`min-h-0 min-w-0 flex-auto overscroll-x-contain rounded-[inherit] outline-none [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal [&::-webkit-scrollbar]:hidden ${OVERFLOW[orientation]} ${viewportClassName}`}
      >
        {children}
      </div>
      {vertical && bar("y")}
      {horizontal && bar("x")}
    </div>
  );
}
