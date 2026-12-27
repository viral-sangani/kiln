"use client";

// Shared by Kiln's gesture and morphing components: Swipe actions, Pull to refresh, Morphing tabs, Expandable tabs,
// Dynamic island, Action bar, Preview rail, Bloom menu and Morphing search. The pure functions are tested in
// packages/kiln/test/gestures.test.ts. iOS-style edge resistance is `rubberBand` in controls.ts.

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import { inLayerScope } from "./layer.js";

/** One pointer reading during a drag: the event's timeStamp in ms and the position along the drag axis in px. */
export type GestureSample = readonly [time: number, position: number];

/**
 * The speed of a drag at release, in px per second, from the readings of its last `window` ms. Positive when the
 * position grew. Zero with fewer than two readings in that window, so a press that never moved is never a flick.
 */
export function releaseVelocity(samples: readonly GestureSample[], window = 80): number {
  const last = samples[samples.length - 1];
  if (!last) return 0;
  const first = samples.find((s) => last[0] - s[0] <= window) ?? last;
  const elapsed = (last[0] - first[0]) / 1000;
  return elapsed > 0 ? (last[1] - first[1]) / elapsed : 0;
}

/**
 * A pull that gets heavier the further it goes: it follows the finger at first and approaches `limit` but never
 * reaches it. Negative distances pull nothing.
 */
export function resistPull(distance: number, limit: number): number {
  if (limit <= 0) return 0;
  return limit * (1 - Math.exp(-Math.max(0, distance) / limit));
}

/** A copy of `list` with the item at `from` moved to `to`. Out-of-range indexes return an unchanged copy. */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const next = list.slice();
  if (from === to || from < 0 || from >= list.length || to < 0 || to >= list.length) return next;
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item as T);
  return next;
}

/** True when two lists hold the same items in the same order. */
export function sameOrder(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((id, i) => id === b[i]);
}

/**
 * Keeps an order the person chose while the set of items changes: ids that are gone drop out, ids that are new join
 * at the end, and the rest keep their places. Returns `current` itself when nothing changed.
 */
export function reconcileOrder(current: readonly string[], ids: readonly string[]): readonly string[] {
  const available = new Set(ids);
  const kept = current.filter((id) => available.has(id));
  const known = new Set(kept);
  const next = [...kept, ...ids.filter((id) => !known.has(id))];
  return sameOrder(current, next) ? current : next;
}

/** True when a key press landed where people type: a field, a select or editable content. Shortcuts skip those. */
export function isEditableTarget(target: EventTarget | null): boolean {
  if (!target || typeof (target as HTMLElement).tagName !== "string") return false;
  const el = target as HTMLElement;
  return el.isContentEditable || el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT";
}

/**
 * Where an item sits along a rail while another is dragged from `from` to `to`: the dragged one takes `to`, and the
 * ones it passed shift one place toward where it came from.
 */
export function displacedIndex(index: number, from: number, to: number): number {
  if (from < 0 || to < 0) return index;
  if (index === from) return to;
  if (to > from && index > from && index <= to) return index - 1;
  if (to < from && index >= to && index < from) return index + 1;
  return index;
}

/** The natural size of an element, measured before paint and again whenever it changes. Null until measured. */
export function useElementSize<E extends HTMLElement = HTMLDivElement>(): readonly [RefObject<E | null>, { width: number; height: number } | null] {
  const ref = useRef<E | null>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const next = { width: el.offsetWidth, height: el.offsetHeight };
    // jsdom and a hidden subtree measure 0: keep "unmeasured" so callers fall back to their natural size.
    if (next.width === 0 && next.height === 0) return;
    setSize((was) => (was && was.width === next.width && was.height === next.height ? was : next));
  }, []);
  useLayoutEffect(measure, [measure]);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [measure]);
  return [ref, size] as const;
}

/**
 * Calls `onOutside` when a press lands outside `ref` while `active`, the way an open menu closes. Listens in the
 * capture phase, so a control that stops the event still counts as outside.
 */
export function usePressOutside(active: boolean, ref: RefObject<Element | null>, onOutside: () => void): void {
  const latest = useRef(onOutside);
  useLayoutEffect(() => {
    latest.current = onOutside;
  });
  useEffect(() => {
    if (!active) return;
    const onDown = (event: PointerEvent) => {
      const root = ref.current;
      if (root && event.target instanceof Node && root.contains(event.target)) return;
      // In a layer container, only presses inside it count.
      if (!inLayerScope(root, event.target)) return;
      latest.current();
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [active, ref]);
}

/**
 * Remembers what kind of pointer started a press, for controls that act differently on a tap: a finger cannot hover,
 * so its first tap reveals what a hover would have (a label, a preview) and the second one acts. Call `start` from
 * onPointerDown and `take` from onClick: it returns "mouse", "pen" or "touch", or null for a key press or a press
 * the platform cancelled.
 */
export function useTapIntent(): { start: (event: ReactPointerEvent) => void; take: () => string | null; drop: () => void } {
  const kind = useRef<string | null>(null);
  const start = useCallback((event: ReactPointerEvent) => {
    kind.current = event.pointerType || "mouse";
  }, []);
  const take = useCallback(() => {
    const was = kind.current;
    kind.current = null;
    return was;
  }, []);
  const drop = useCallback(() => {
    kind.current = null;
  }, []);
  return { start, take, drop };
}

/**
 * The theme's roundness dial where `element` sits (1 by default, 0 for square), for shapes drawn or animated in px,
 * which cannot use the radius tokens directly: an SVG path, or a corner that Motion keeps true while a box morphs.
 */
export function roundnessOf(element: Element): number {
  const dial = Number.parseFloat(getComputedStyle(element).getPropertyValue("--kiln-roundness"));
  return Number.isFinite(dial) ? Math.max(dial, 0) : 1;
}
