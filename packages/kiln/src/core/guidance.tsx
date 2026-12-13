/*!
 * Kiln · core · guidance helpers
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/cookie-consent/cookie-consent.tsx and
 * announcement-bar/announcement-bar.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: one surface-size spring, one size observer, one storage wrapper and one tab-visibility hook for the
 * whole family, in place of each component's own copy; Kiln's springs instead of Arc's duration springs.
 */
"use client";

// Shared by Porcelain's guidance components: Morph dialog, Morph popover, Feedback widget, Cookie consent, Announcement
// bar, Countdown, Onboarding checklist, Usage meter, Stepper and Timeline scrubber. Pure helpers are tested in
// packages/kiln/test/guidance.test.ts. No Tailwind classes here: core is not a Tailwind source.

import { useCallback, useLayoutEffect, useRef, useSyncExternalStore, type CSSProperties, type RefObject } from "react";
import { AnimatePresence, animate, motion, useMotionValue, type MotionValue } from "motion/react";
import { durations, easings, springs } from "./motion.js";

/* Hydration and the tab ------------------------------------------------------------------------------------------ */

const noSubscribe = () => () => {};

/** False on the server and during hydration, true after: for state that only the browser knows (storage, time, size). */
export function useGuidanceHydrated(): boolean {
  return useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );
}

const subscribeVisibility = (notify: () => void) => {
  document.addEventListener("visibilitychange", notify);
  return () => document.removeEventListener("visibilitychange", notify);
};

/** Whether the page is visible: false while the tab is in the background, so clocks and rotations can rest. */
export function useGuidancePageVisible(): boolean {
  return useSyncExternalStore(
    subscribeVisibility,
    () => document.visibilityState !== "hidden",
    () => true,
  );
}

/* Storage ------------------------------------------------------------------------------------------------------- */

/** Reads a string from localStorage, or null when it is missing, on the server, or storage is blocked. */
export function guidanceStorageGet(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Writes a string to localStorage, or removes the key for null. Blocked storage is ignored: the callbacks still report. */
export function guidanceStorageSet(key: string, value: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Storage can be blocked (private windows, strict settings); nothing to remember then.
  }
}

/* A surface that springs to its content ------------------------------------------------------------------------- */

export interface GuidanceSize {
  /** The surface's width: "auto" until the first report, then pixels. */
  width: MotionValue<number | "auto">;
  /** The surface's height: "auto" until the first report, then pixels. */
  height: MotionValue<number | "auto">;
  /** Reports the size of what the surface should now fit. The first report, and every report under reduced motion, lands at once. */
  report: (width: number, height: number) => void;
  /** Forgets the last size, so the next report lands at once (a surface that left and comes back). */
  reset: () => void;
}

/**
 * One surface whose width and height spring to whatever it holds: a dialog moving between views, a corner button
 * growing into a form, a bar whose message wraps. The content keeps its own size (it is never scaled), so text stays
 * crisp while the surface around it moves. Feed it with `useGuidanceObserveSize`.
 */
export function useGuidanceSize(reduce: boolean): GuidanceSize {
  const width = useMotionValue<number | "auto">("auto");
  const height = useMotionValue<number | "auto">("auto");
  const last = useRef<{ w: number; h: number } | null>(null);
  const reduceRef = useRef(reduce);
  useLayoutEffect(() => {
    reduceRef.current = reduce;
  });
  const report = useCallback(
    (w: number, h: number) => {
      const was = last.current;
      if (was && Math.abs(was.w - w) < 0.5 && Math.abs(was.h - h) < 0.5) return;
      last.current = { w, h };
      if (!was || reduceRef.current) {
        width.jump(w);
        height.jump(h);
        return;
      }
      // A new animation on the same value takes over from the one in flight and keeps its velocity.
      animate(width, w, springs.glide);
      animate(height, h, springs.glide);
    },
    [width, height],
  );
  const reset = useCallback(() => {
    last.current = null;
  }, []);
  return { width, height, report, reset };
}

/**
 * Calls `onSize(width, height)` with the element's layout size now and whenever it changes, while `active`. Uses the
 * offset size, so transforms (a face sliding in) don't count. jsdom has no layout: nothing is reported there.
 */
export function useGuidanceObserveSize(ref: RefObject<HTMLElement | null>, onSize: (width: number, height: number) => void, active = true): void {
  const latest = useRef(onSize);
  useLayoutEffect(() => {
    latest.current = onSize;
  });
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node || !active) return;
    const read = () => {
      if (node.offsetWidth === 0 && node.offsetHeight === 0) return;
      latest.current(node.offsetWidth, node.offsetHeight);
    };
    read();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(read);
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, active]);
}

/* Text --------------------------------------------------------------------------------------------------------- */

/** Wraps an index into 0 … length - 1, so stepping past either end comes round: (-1, 4) → 3. */
export function guidanceWrap(index: number, length: number): number {
  if (length <= 0) return 0;
  return ((index % length) + length) % length;
}

/** Clamps a number into [min, max]. */
export function guidanceClamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/* Depth that follows a clip ------------------------------------------------------------------------------------ */

/**
 * The shadow of a surface revealed through a clip-path (an unfolding dialog, a popover opening from its corner), as a
 * drop shadow for the element around it: a box-shadow on the surface would be cut by its own clip. Cast in the theme's
 * shade colour, so it suits Light and Dark.
 */
export const guidanceDepth: CSSProperties = {
  filter:
    "drop-shadow(0 2px 4px color-mix(in srgb, var(--kiln-shade) 10%, transparent)) drop-shadow(0 16px 32px color-mix(in srgb, var(--kiln-shade) 22%, transparent))",
};

/* Text that swaps in place -------------------------------------------------------------------------------------- */

export interface GuidanceSwapProps {
  /** The text on show. When it changes the old text leaves and the new one rises in. */
  text: string;
  /** Reduced motion: a plain cross-fade, and the old text leaves at once. */
  reduce: boolean;
  /** 1: new text rises from below (a count going up, a step forward); -1 the other way. */
  direction?: 1 | -1;
  /** Every text the slot can show, laid invisibly underneath, so a swap never changes the slot's size (e.g. ["Hide", "Show"]). */
  sizers?: readonly string[];
  /** Keep to one line and end with "…" when it runs out of room. */
  truncate?: boolean;
}

const swapSlot: CSSProperties = { position: "relative", display: "inline-grid", minWidth: 0, maxWidth: "100%" };
const swapCell: CSSProperties = { gridArea: "1 / 1", minWidth: 0 };
const swapLine: CSSProperties = { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" };

/**
 * A label that swaps in place: the old text drifts out under a soft blur and the new one rises in, keeping the
 * surrounding font and colour. It is drawn for the eye; give screen readers the text another way (it is aria-hidden).
 */
export function GuidanceSwap({ text, reduce, direction = 1, sizers, truncate = false }: GuidanceSwapProps) {
  const cell = truncate ? { ...swapCell, ...swapLine } : swapCell;
  return (
    <span aria-hidden style={swapSlot}>
      {sizers?.map((option) => (
        <span key={option} style={{ ...cell, visibility: "hidden" }}>
          {option}
        </span>
      ))}
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={text}
          style={cell}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: `${0.3 * direction}em`, filter: "blur(4px)" }}
          animate={{ opacity: 1, y: "0em", filter: "blur(0px)", transition: { duration: reduce ? durations.fast : durations.base, ease: easings.out } }}
          exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: `${-0.3 * direction}em`, filter: "blur(2px)", transition: { duration: durations.fast, ease: easings.out } }}
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
