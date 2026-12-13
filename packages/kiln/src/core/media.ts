"use client";

// Helpers shared by the media family: Carousel, Swipe deck, Card dealer, Image compare, Lightbox, Bookshelf, Project
// folder, Card folder and Masonry. They read pointers (how fast a drag let go, how far a pull past an edge gives), the
// size of an element, and whether the reader's pointer can hover. Tested in packages/kiln/test/media.test.ts.

import { useLayoutEffect, useState, useSyncExternalStore, type RefObject } from "react";

/** `value` kept between `min` and `max`. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** One pointer reading during a drag: its event time stamp in ms and its client position. */
export interface PointerSample {
  t: number;
  x: number;
  y: number;
}

/**
 * How fast a drag was moving when it let go, in px per second on each axis, from the samples of the last `window` ms.
 * A pointer that paused for more than `rest` ms before letting go reads as still, so a careful drop never throws.
 */
export function releaseVelocity(samples: readonly PointerSample[], now: number, window = 90, rest = 50): { x: number; y: number } {
  const recent = samples.filter((sample) => now - sample.t <= window);
  const first = recent[0];
  const last = recent[recent.length - 1];
  if (!first || !last || first === last || now - last.t > rest || last.t <= first.t) return { x: 0, y: 0 };
  const seconds = (last.t - first.t) / 1000;
  return { x: (last.x - first.x) / seconds, y: (last.y - first.y) / seconds };
}

/** Keeps the last `max` samples of a drag, oldest first. */
export function pushSample(samples: PointerSample[], sample: PointerSample, max = 16): void {
  samples.push(sample);
  if (samples.length > max) samples.shift();
}

/**
 * Travel past an edge, iOS style: each pixel pulled gives less than the last and the total never reaches `dimension`.
 * `overshoot` is how far the pointer went past the edge; the result is how far the content follows.
 */
export function rubberBand(overshoot: number, dimension: number, stiffness = 0.55): number {
  if (dimension <= 0) return 0;
  const distance = Math.abs(overshoot);
  return Math.sign(overshoot) * ((distance * dimension * stiffness) / (dimension + stiffness * distance));
}

/** The inverse of `rubberBand`: how far the pointer must have gone past the edge for the content to show `distance`. */
export function rubberBandInverse(distance: number, dimension: number, stiffness = 0.55): number {
  if (dimension <= 0) return 0;
  const shown = Math.min(Math.abs(distance), dimension - 1);
  return Math.sign(distance) * ((shown * dimension) / (stiffness * (dimension - shown)));
}

/** The nearest copy of `index - position` on a ring of `count` slots: from -count/2 to count/2. */
export function ringOffset(index: number, position: number, count: number): number {
  if (count <= 0) return 0;
  const offset = index - position;
  return offset - Math.round(offset / count) * count;
}

/** Where `position` lands on a ring of `count` slots, as a whole slot from 0 to count - 1. */
export function ringIndex(position: number, count: number): number {
  if (count <= 0) return 0;
  return ((Math.round(position) % count) + count) % count;
}

/** How many columns of at least `minWidth` px, `gap` px apart, fit in `width`: from 1 to `max`. */
export function masonryColumns(width: number, minWidth: number, max: number, gap: number): number {
  if (width <= 0) return 1;
  return clamp(Math.floor((width + gap) / (minWidth + gap)), 1, Math.max(1, max));
}

/** Where one masonry card sits: its column, and its left and top edges in px. */
export interface MasonrySlot {
  lane: number;
  x: number;
  y: number;
}

/**
 * Places cards of the given heights, in order, each in the shortest column so far (the leftmost on a tie), with
 * `gap` px between them. Returns each card's slot and the height of the tallest column.
 */
export function masonryLayout(heights: readonly number[], columns: number, columnWidth: number, gap: number): { slots: MasonrySlot[]; height: number } {
  const lanes = Array.from({ length: Math.max(1, columns) }, () => 0);
  const slots = heights.map((height) => {
    let lane = 0;
    for (let i = 1; i < lanes.length; i++) if (lanes[i]! < lanes[lane]!) lane = i;
    const y = lanes[lane]!;
    lanes[lane] = y + Math.max(0, height) + gap;
    return { lane, x: lane * (columnWidth + gap), y };
  });
  const tallest = Math.max(...lanes);
  return { slots, height: heights.length ? tallest - gap : 0 };
}

/** The size of an element's content box, kept up to date. Zero before it mounts, on the server and in jsdom. */
export function useElementSize(ref: RefObject<HTMLElement | null>): { width: number; height: number } {
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const next = { width: el.clientWidth, height: el.clientHeight };
      setSize((was) => (was.width === next.width && was.height === next.height ? was : next));
    };
    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return size;
}

const HOVER_QUERY = "(hover: hover) and (pointer: fine)";
function subscribeHover(onChange: () => void) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const query = window.matchMedia(HOVER_QUERY);
  query.addEventListener?.("change", onChange);
  return () => query.removeEventListener?.("change", onChange);
}

/** True when the main pointer can hover precisely (a mouse or trackpad), false on touch screens and on the server. */
export function useHoverCapable(): boolean {
  return useSyncExternalStore(
    subscribeHover,
    () => (typeof window !== "undefined" && !!window.matchMedia ? window.matchMedia(HOVER_QUERY).matches : false),
    () => false,
  );
}
