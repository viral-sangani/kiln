/*
 * Stands in for @tanstack/react-virtual's useVirtualizer, which beUI's command palette, table and masonry use. It lays
 * items out the same way (estimated sizes replaced by measured ones, padding, gap, and lanes that each take the next
 * item while shortest), tracks the scroll offset and viewport, and scrolls to an index or offset. Unlike TanStack it
 * draws every item instead of only those in view: the previews hold dozens of rows, not thousands.
 */
import { useCallback, useEffect, useLayoutEffect, useReducer, useRef } from "react";

export interface Rect {
  width: number;
  height: number;
}

export interface VirtualItem {
  key: string | number;
  index: number;
  start: number;
  end: number;
  size: number;
  lane: number;
}

interface Options {
  count: number;
  getScrollElement: () => HTMLElement | null;
  estimateSize: (index: number) => number;
  getItemKey?: (index: number) => string | number;
  gap?: number;
  lanes?: number;
  overscan?: number;
  paddingStart?: number;
  paddingEnd?: number;
  initialRect?: Rect;
  enabled?: boolean;
  observeElementRect?: (instance: Instance, cb: (rect: Rect) => void) => void | (() => void);
}

interface Instance {
  scrollElement: HTMLElement | null;
}

/** Calls cb with the element's size now and whenever it changes. */
export function observeElementRect(instance: Instance, cb: (rect: Rect) => void) {
  const el = instance.scrollElement;
  if (!el) return;
  const report = () => cb({ width: el.clientWidth, height: el.clientHeight });
  report();
  if (typeof ResizeObserver === "undefined") return;
  const observer = new ResizeObserver(report);
  observer.observe(el);
  return () => observer.disconnect();
}

export function useVirtualizer(options: Options) {
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  const opts = useRef(options);
  opts.current = options;
  const sizes = useRef(new Map<string | number, number>());
  const rect = useRef<Rect>(options.initialRect ?? { width: 0, height: 0 });
  const offset = useRef(0);
  const elements = useRef(new Map<Element, string | number>());
  const resize = useRef<ResizeObserver | null>(null);
  const enabled = options.enabled !== false;

  const keyOf = (index: number) => opts.current.getItemKey?.(index) ?? index;

  // Layout: every item, placed in the lane that ends first.
  const { count, gap = 0, lanes = 1, paddingStart = 0, paddingEnd = 0 } = options;
  const items: VirtualItem[] = [];
  const laneEnds = Array.from({ length: Math.max(1, lanes) }, () => paddingStart);
  for (let index = 0; index < count; index++) {
    const key = keyOf(index);
    const size = sizes.current.get(key) ?? options.estimateSize(index);
    let lane = 0;
    for (let l = 1; l < laneEnds.length; l++) if (laneEnds[l] < laneEnds[lane]) lane = l;
    const start = laneEnds[lane] + (laneEnds[lane] > paddingStart ? gap : 0);
    items.push({ key, index, start, end: start + size, size, lane });
    laneEnds[lane] = start + size;
  }
  const totalSize = Math.max(paddingStart, ...laneEnds) + paddingEnd;

  // The scroll element's offset and size.
  useEffect(() => {
    if (!enabled) return;
    const el = opts.current.getScrollElement();
    if (!el) return;
    const onScroll = () => {
      offset.current = el.scrollTop;
      rerender();
    };
    onScroll();
    el.addEventListener("scroll", onScroll, { passive: true });
    const observe = opts.current.observeElementRect ?? observeElementRect;
    const stop = observe({ scrollElement: el }, (next) => {
      rect.current = next;
      rerender();
    });
    return () => {
      el.removeEventListener("scroll", onScroll);
      if (typeof stop === "function") stop();
    };
  }, [enabled]);

  // Measured items replace their estimates.
  useLayoutEffect(() => {
    if (typeof ResizeObserver === "undefined") return;
    resize.current = new ResizeObserver((entries) => {
      let changed = false;
      for (const entry of entries) {
        const key = elements.current.get(entry.target);
        if (key === undefined) continue;
        const size = (entry.target as HTMLElement).offsetHeight;
        if (size > 0 && sizes.current.get(key) !== size) {
          sizes.current.set(key, size);
          changed = true;
        }
      }
      if (changed) rerender();
    });
    for (const el of elements.current.keys()) resize.current.observe(el);
    return () => resize.current?.disconnect();
  }, []);

  const measureElement = useCallback((el: Element | null) => {
    if (!el) return;
    const index = Number((el as HTMLElement).dataset.index);
    if (Number.isNaN(index)) return;
    const key = keyOf(index);
    elements.current.set(el, key);
    resize.current?.observe(el);
    const size = (el as HTMLElement).offsetHeight;
    if (size > 0 && sizes.current.get(key) !== size) {
      sizes.current.set(key, size);
      queueMicrotask(rerender);
    }
  }, []);

  const scrollToOffset = (top: number) => opts.current.getScrollElement()?.scrollTo({ top });
  const scrollToIndex = (index: number, { align = "auto" }: { align?: "auto" | "start" | "center" | "end" } = {}) => {
    const el = opts.current.getScrollElement();
    const item = items[index];
    if (!el || !item) return;
    const view = el.clientHeight;
    const top = el.scrollTop;
    if (align === "start") el.scrollTo({ top: item.start });
    else if (align === "end") el.scrollTo({ top: item.end - view });
    else if (align === "center") el.scrollTo({ top: item.start - (view - item.size) / 2 });
    else if (item.start < top) el.scrollTo({ top: item.start });
    else if (item.end > top + view) el.scrollTo({ top: item.end - view });
  };

  return {
    getVirtualItems: () => (enabled ? items : []),
    getTotalSize: () => totalSize,
    measureElement,
    scrollToIndex,
    scrollToOffset,
    scrollOffset: offset.current,
    scrollRect: rect.current,
    measure: () => {
      sizes.current.clear();
      rerender();
    },
  };
}
