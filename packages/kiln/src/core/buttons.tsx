/*!
 * Kiln · core · button helpers
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/action-swap/action-swap.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from Arc (https://github.com/kuratlielia/uiarc), registry/components/button-group/button-group.tsx and
 * registry/components/hold-to-confirm/hold-to-confirm.tsx @ 8302b52. Copyright (c) 2026 Elia Kuratli.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/button/base.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: one copy of the width morph, the letter diff, the travelling highlight, the press-and-hold timeline
 * and the ripple for every button that had its own; Kiln's motion tokens; no Tailwind classes, since core is not a
 * Tailwind source (the check and the spinner draw with SVG attributes only).
 */
"use client";

// Shared by Porcelain's buttons: Action swap (and its ActionSwapText, which Action button, Hold to confirm and the
// three button groups use), Button group, Floating button group, Hold to confirm, Confirm button and Button's ripple.
// The pure parts are tested in packages/kiln/test/buttons.test.ts.

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type Ref, type RefObject } from "react";
import { animate, motion, useMotionValue, useTransform, type AnimationPlaybackControls, type MotionValue } from "motion/react";
import { durations, easings, springs } from "./motion.js";

/** How far a pressed button sinks: a little less for a wide one, so its edges don't travel further than a small one's. */
export const pressScaleFor = (width: number) => (width > 220 ? 0.985 : 0.97);

/** True for a promise or anything else with a `then`, so a handler can be awaited only when it returned one. */
export function isThenable(value: unknown): value is PromiseLike<unknown> {
  return typeof value === "object" && value !== null && typeof (value as { then?: unknown }).then === "function";
}

/** Hands a node to a caller's ref as well as the component's own, e.g. ref={(node) => { own.current = node; assignRef(ref, node); }}. */
export function assignRef<T>(ref: Ref<T> | undefined, node: T | null) {
  if (typeof ref === "function") ref(node);
  else if (ref) (ref as RefObject<T | null>).current = node;
}

/** Spoken length of a hold, e.g. 1200 -> "1.2 seconds". */
export function holdSeconds(ms: number): string {
  const s = Math.round(ms / 100) / 10;
  return `${s.toLocaleString("en-US", { maximumFractionDigits: 1 })} ${s === 1 ? "second" : "seconds"}`;
}

/* Width that follows new text ----------------------------------------------------------------------------------- */

/**
 * The width of `content` as a motion value that springs to the new width when `key` changes (new text), so a label
 * never snaps the layout. Any other resize (a late web font, a parent reflow) and every resize under reduced motion
 * jumps straight there, so nothing wobbles on first paint. While it springs, the content's parent carries
 * `data-morphing`, for a clip that lets letters run ahead of the edge.
 */
export function useMorphWidth(content: RefObject<HTMLElement | null>, key: string, reduced: boolean): MotionValue<number | "auto"> {
  const width = useMotionValue<number | "auto">("auto");
  const lastKey = useRef(key);
  const armedUntil = useRef(0);
  useLayoutEffect(() => {
    if (lastKey.current === key) return;
    lastKey.current = key;
    armedUntil.current = performance.now() + 700;
  }, [key]);
  useEffect(() => {
    const node = content.current;
    const slot = node?.parentElement;
    if (!node || !slot || typeof ResizeObserver === "undefined") return;
    let measured = false;
    let flight: AnimationPlaybackControls | null = null;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const next = entry.borderBoxSize?.[0]?.inlineSize ?? node.offsetWidth;
      flight?.stop();
      if (!measured || reduced || performance.now() > armedUntil.current) {
        measured = next > 0;
        width.jump(next || "auto");
        delete slot.dataset.morphing;
        return;
      }
      slot.dataset.morphing = "";
      flight = animate(width, next, { ...springs.glide, onComplete: () => delete slot.dataset.morphing });
    });
    observer.observe(node, { box: "border-box" });
    return () => {
      observer.disconnect();
      flight?.stop();
    };
  }, [content, reduced, width]);
  // The spring may dip below zero as it settles on an empty label; a negative width would be dropped and pop it back.
  return useTransform(width, (value) => (typeof value === "number" ? Math.max(0, value) : value));
}

/* Letters that keep their place ----------------------------------------------------------------------------------- */

/**
 * How much of the start and the end two labels share, in characters, so a morph replaces only the run that changed:
 * "Following" to "Follow" keeps "Follow". A shared run shorter than two characters doesn't count, so "Save" to "Sent"
 * replaces the whole word instead of keeping a lone "S".
 */
export function glyphRuns(prev: string, next: string): { start: number; end: number } {
  const a = [...prev];
  const b = [...next];
  let start = 0;
  let end = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  while (end < a.length - start && end < b.length - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end++;
  return { start: start < 2 ? 0 : start, end: end < 2 ? 0 : end };
}

export interface Glyph {
  /** Stable across morphs for a kept letter, new for a replaced one. */
  id: string;
  char: string;
  /** Position among the letters that arrived together, for a stagger. */
  order: number;
  /** Extra delay in seconds: letters that grow out of an empty label wait a beat for the shape to open. */
  lead: number;
}

const toGlyphs = (chars: string[], seq: number, lead = 0): Glyph[] => chars.map((char, order) => ({ id: `${seq}:${order}`, char, order, lead }));

/** The letters of `text`, keeping the identity of the ones it shares with the text before it (see glyphRuns). */
export function useGlyphs(text: string): Glyph[] {
  const [state, setState] = useState(() => ({ text, seq: 0, glyphs: toGlyphs([...text], 0) }));
  if (state.text === text) return state.glyphs;
  const prev = [...state.text];
  const next = [...text];
  const { start, end } = glyphRuns(state.text, text);
  const seq = state.seq + 1;
  const glyphs = [...state.glyphs.slice(0, start), ...toGlyphs(next.slice(start, next.length - end), seq, prev.length ? 0 : 0.1), ...state.glyphs.slice(state.glyphs.length - end)];
  setState({ text, seq, glyphs });
  return glyphs;
}

/* The highlight that travels between buttons ---------------------------------------------------------------------- */

/** The box of `node` inside `root`, at sub-pixel precision, undoing any scale an ancestor applies: [x, y, width, height]. */
export function boxIn(root: HTMLElement, node: HTMLElement): [number, number, number, number] {
  const outer = root.getBoundingClientRect();
  const inner = node.getBoundingClientRect();
  // offsetWidth rounds to whole pixels, so only a real transform (more than a pixel apart) counts as scale.
  const scale = root.offsetWidth && Math.abs(outer.width - root.offsetWidth) > 1 ? outer.width / root.offsetWidth : 1;
  return [
    (inner.left - outer.left) / scale - root.clientLeft + root.scrollLeft,
    (inner.top - outer.top) / scale - root.clientTop + root.scrollTop,
    inner.width / scale,
    inner.height / scale,
  ];
}

/** The element under `root` whose `data-key` is `key`. */
export function keyedIn(root: HTMLElement | null, key: string | null): HTMLElement | undefined {
  if (!root || key === null) return undefined;
  return Array.from(root.querySelectorAll<HTMLElement>("[data-key]")).find((node) => node.dataset.key === key);
}

export interface TravellingHighlight {
  x: MotionValue<number>;
  y: MotionValue<number>;
  width: MotionValue<number>;
  height: MotionValue<number>;
  opacity: MotionValue<number>;
  /** 1 at rest; a highlight that appears from nothing grows out of 0.94 when `pop` is on. */
  scale: MotionValue<number>;
}

/**
 * One soft highlight for a row of buttons: it sits under the button whose `data-key` is `active`, travels to the next
 * on a spring, appears in place when it comes from nothing (and on every move under reduced motion), and fades when
 * `active` is null. It stays locked to its button when labels morph or the row reflows. `watch` lists the keys, so a
 * new set of buttons is observed again.
 */
export function useTravellingHighlight(root: RefObject<HTMLElement | null>, active: string | null, reduced: boolean, watch: string, pop = false): TravellingHighlight {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const width = useMotionValue(0);
  const height = useMotionValue(0);
  const opacity = useMotionValue(0);
  const scale = useMotionValue(1);
  const shown = useRef<string | null>(null);
  const fade = reduced ? { duration: durations.instant } : { duration: durations.fast, ease: easings.out };

  useLayoutEffect(() => {
    const group = root.current;
    const node = keyedIn(group, active);
    if (!group || !node) {
      if (shown.current) animate(opacity, 0, fade);
      shown.current = null;
      return;
    }
    const target = boxIn(group, node);
    const values = [x, y, width, height];
    if (!shown.current || reduced) {
      values.forEach((value, i) => value.jump(target[i]!));
      if (!shown.current && pop && !reduced) {
        scale.jump(0.94);
        animate(scale, 1, springs.snap);
      }
    } else values.forEach((value, i) => animate(value, target[i]!, springs.snap));
    animate(opacity, 1, fade);
    shown.current = active;
    // fade is derived from reduced.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, reduced, root, x, y, width, height, opacity, scale, pop]);

  useEffect(() => {
    const group = root.current;
    if (!group || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      const node = keyedIn(group, shown.current);
      if (!node) return;
      const target = boxIn(group, node);
      [x, y, width, height].forEach((value, i) => {
        if (Math.abs(value.get() - target[i]!) < 0.01) return;
        if (value.isAnimating() && !reduced) animate(value, target[i]!, springs.snap);
        else value.jump(target[i]!);
      });
    });
    observer.observe(group);
    group.querySelectorAll("[data-key]").forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [watch, reduced, root, x, y, width, height]);

  return { x, y, width, height, opacity, scale };
}

/* Press and hold ------------------------------------------------------------------------------------------------- */

export interface HoldOptions {
  /** Hold length in ms. */
  duration: number;
  /** Ignore presses. */
  disabled?: boolean;
  reduced: boolean;
  /** Called once when the fill completes while still held, with the pointer type ("keyboard" for a key). */
  onComplete: (pointerType: string) => void;
  /** Called when a hold starts and ends. */
  onHoldChange?: (holding: boolean) => void;
}

export interface Hold {
  /** 0 to 1 along the hold. It fills linearly while held and springs back when let go early. */
  progress: MotionValue<number>;
  holding: boolean;
  /** Spread these on the button: pointer, Space and Enter holds, sliding off or blurring lets go. */
  handlers: {
    onPointerDown: (event: PointerEvent<HTMLElement>) => void;
    onPointerMove: (event: PointerEvent<HTMLElement>) => void;
    onPointerUp: () => void;
    onPointerCancel: () => void;
    onLostPointerCapture: () => void;
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
    onKeyUp: (event: KeyboardEvent<HTMLElement>) => void;
    onBlur: () => void;
    onContextMenu: (event: { preventDefault: () => void }) => void;
  };
  /** Sets the fill without a hold: 1 to show it done, 0 to empty it (a spring, or a jump under reduced motion). */
  settle: (to: 0 | 1) => void;
}

/**
 * The press-and-hold timeline behind Hold to confirm and Confirm button's hold mode. A pointer or Space or Enter
 * starts the fill, or resumes it from where it is, so a quick re-press carries on; letting go, sliding well off the
 * button, blurring it or a cancelled pointer rewinds it.
 */
export function useHold({ duration, disabled, reduced, onComplete, onHoldChange }: HoldOptions): Hold {
  const progress = useMotionValue(0);
  const [holding, setHolding] = useState(false);
  const source = useRef<string | null>(null);
  const fill = useRef<AnimationPlaybackControls | null>(null);
  const latest = useRef({ duration, disabled, reduced, onComplete, onHoldChange });
  useLayoutEffect(() => {
    latest.current = { duration, disabled, reduced, onComplete, onHoldChange };
  });
  useEffect(() => () => fill.current?.stop(), []);

  const settle = useCallback(
    (to: 0 | 1) => {
      fill.current?.stop();
      if (latest.current.reduced) progress.jump(to);
      else fill.current = animate(progress, to, { ...springs.glide, velocity: 0 });
    },
    [progress],
  );

  const stop = useCallback(() => {
    source.current = null;
    setHolding(false);
    latest.current.onHoldChange?.(false);
  }, []);

  const begin = useCallback(
    (from: string) => {
      if (latest.current.disabled || source.current) return;
      source.current = from;
      setHolding(true);
      latest.current.onHoldChange?.(true);
      fill.current?.stop();
      fill.current = animate(progress, 1, {
        duration: ((1 - progress.get()) * latest.current.duration) / 1000,
        ease: "linear",
        onComplete: () => {
          const type = source.current;
          if (!type) return;
          stop();
          latest.current.onComplete(type);
        },
      });
    },
    [progress, stop],
  );

  const release = useCallback(() => {
    if (!source.current) return;
    stop();
    settle(0);
  }, [settle, stop]);

  const handlers: Hold["handlers"] = {
    onPointerDown: (event) => {
      if (!event.isPrimary || event.button !== 0) return;
      // Start first: capture is a convenience, and a browser that refuses it must not take the hold down with it.
      begin(event.pointerType || "mouse");
      try {
        event.currentTarget.setPointerCapture?.(event.pointerId);
      } catch {
        /* jsdom and some embedded browsers */
      }
    },
    onPointerMove: (event) => {
      if (!source.current || source.current === "keyboard") return;
      // Sliding well off the button lets go, the way a native press cancels.
      const box = event.currentTarget.getBoundingClientRect();
      const slack = 24;
      if (event.clientX < box.left - slack || event.clientX > box.right + slack || event.clientY < box.top - slack || event.clientY > box.bottom + slack) release();
    },
    onPointerUp: release,
    onPointerCancel: release,
    onLostPointerCapture: () => {
      if (source.current !== "keyboard") release();
    },
    onKeyDown: (event) => {
      if (event.key !== " " && event.key !== "Enter") return;
      event.preventDefault();
      if (!event.repeat) begin("keyboard");
    },
    onKeyUp: (event) => {
      if (event.key !== " " && event.key !== "Enter") return;
      event.preventDefault();
      if (source.current === "keyboard") release();
    },
    onBlur: release,
    onContextMenu: (event) => event.preventDefault(),
  };

  return { progress, holding, handlers, settle };
}

/* Ripple --------------------------------------------------------------------------------------------------------- */

export interface Ripple {
  id: number;
  /** Centre, in px from the button's top left corner. */
  x: number;
  y: number;
  /** Diameter in px: twice the button's longer side, so it covers every corner. */
  size: number;
}

/** Ripples spawned from where a pointer pressed: spawn on pointerdown, and drop each one when its animation ends. */
export function useRipples(enabled: boolean): readonly [Ripple[], (event: PointerEvent<HTMLElement>) => void, (id: number) => void] {
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const next = useRef(0);
  const spawn = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      if (!enabled || event.button !== 0) return;
      const rect = event.currentTarget.getBoundingClientRect();
      const id = next.current++;
      setRipples((list) => [...list, { id, x: event.clientX - rect.left, y: event.clientY - rect.top, size: Math.max(rect.width, rect.height) * 2 }]);
    },
    [enabled],
  );
  const done = useCallback((id: number) => setRipples((list) => list.filter((r) => r.id !== id)), []);
  return [ripples, spawn, done] as const;
}

/* Small marks ---------------------------------------------------------------------------------------------------- */

/** A tick that draws itself from its short stroke, the way a hand writes it. Sized by `size` or the caller's CSS. */
export function DrawnCheck({ reduced, size = 16, delay = 0.05, strokeWidth = 2 }: { reduced: boolean; size?: number; delay?: number; strokeWidth?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <motion.path
        d="M4 12.5l5 5L20 6.5"
        initial={reduced ? false : { pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ pathLength: { duration: durations.base, ease: easings.out, delay }, opacity: { duration: 0.05, delay } }}
      />
    </svg>
  );
}

/** A quiet ring with one bright arc turning around it; under reduced motion it pulses instead of turning. */
export function ButtonSpinner({ reduced, size = 16 }: { reduced: boolean; size?: number }) {
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
      animate={reduced ? { opacity: [1, 0.4, 1] } : { rotate: 360 }}
      transition={reduced ? { duration: 1.4, repeat: Infinity, ease: "easeInOut" } : { duration: 0.75, repeat: Infinity, ease: "linear" }}
    >
      <circle cx="10" cy="10" r="7.25" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
      <path d="M17.25 10A7.25 7.25 0 0 0 10 2.75" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </motion.svg>
  );
}
