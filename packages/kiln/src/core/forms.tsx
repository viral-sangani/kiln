/*!
 * Kiln · core · form helpers
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/password-strength/password-strength.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from Arc (https://github.com/kuratlielia/uiarc), registry/components/chip-group/chip-group.tsx and
 * registry/components/radio-cards/radio-cards.tsx @ 8302b52. Copyright (c) 2026 Elia Kuratli.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/password-reveal.tsx and
 * components/motion/theme-toggle.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: one copy of each for the form components that fold them in; Kiln's motion tokens; the theme
 * transitions run on the View Transitions API with Web Animations instead of injected keyframes; no Tailwind classes,
 * since core is not a Tailwind source (the eyes draw with SVG attributes, the rest with inline styles).
 */
"use client";

// Shared by Porcelain's form controls: Theme toggle (themeTransition), Filter chips (useFollowHeight), Radio group
// (useGlideRing) and Password input (the eyes and useShake). The pure parts are tested in
// packages/kiln/test/forms.test.ts.

import { useEffect, useId, useLayoutEffect, useRef, type RefObject } from "react";
import { flushSync } from "react-dom";
import { animate, motion, useMotionValue, useSpring, type AnimationPlaybackControls, type MotionValue, type Transition } from "motion/react";
import { durations, easings, springs } from "./motion.js";

/* Theme transitions ---------------------------------------------------------------------------------------------- */

/**
 * How the page changes to the next theme. "none": at once. "fade": the browser's cross-fade. "reveal": a circle grows
 * from the control. "eclipse": the next theme's disc crosses the page. "split": it opens from a seam down the middle.
 * "rise": it rises from the bottom edge.
 */
export type ThemeTransitionEffect = "none" | "fade" | "reveal" | "eclipse" | "split" | "rise";

const VT_ATTR = "data-kiln-theme-transition";
const VT_STYLE = "kiln-theme-transition";
// Only the shaped effects turn off the browser's cross-fade; the shape itself runs as a Web Animation.
const VT_CSS = `html[${VT_ATTR}]::view-transition-old(root),html[${VT_ATTR}]::view-transition-new(root){animation:none;mix-blend-mode:normal}`;

interface ViewTransitionLike {
  ready: Promise<void>;
  finished: Promise<void>;
}
type StartViewTransition = (update: () => void) => ViewTransitionLike;

/** The keyframes and timing of a shaped effect, for a viewport `w` × `h` and a control centred at `x`, `y`. */
export function themeTransitionFrames(
  effect: Exclude<ThemeTransitionEffect, "none" | "fade">,
  { w, h, x, y, forward }: { w: number; h: number; x: number; y: number; forward: boolean },
): { keyframes: Keyframe[]; duration: number; easing: string } {
  const inOut = `cubic-bezier(${easings.inOut.join(",")})`;
  const out = `cubic-bezier(${easings.out.join(",")})`;
  if (effect === "reveal") {
    // Far enough to reach the corner furthest from the control.
    const r = Math.ceil(Math.hypot(Math.max(x, w - x), Math.max(y, h - y)));
    return { keyframes: [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${r}px at ${x}px ${y}px)` }], duration: 560, easing: inOut };
  }
  if (effect === "eclipse") {
    // A disc as wide as the diagonal enters from one side (the left into Dark, the right back to Light) and stops
    // centred, covering the page.
    const r = Math.ceil(Math.hypot(w, h));
    const from = forward ? -r : w + r;
    return { keyframes: [{ clipPath: `circle(${r}px at ${from}px ${h / 2}px)` }, { clipPath: `circle(${r}px at ${w / 2}px ${h / 2}px)` }], duration: 680, easing: inOut };
  }
  if (effect === "split") {
    return { keyframes: [{ clipPath: "inset(0 50% 0 50%)" }, { clipPath: "inset(0 0 0 0)" }], duration: 520, easing: out };
  }
  return {
    keyframes: [
      { clipPath: "inset(100% 0 0 0)", transform: "translateY(3%)" },
      { clipPath: "inset(0 0 0 0)", transform: "none" },
    ],
    duration: 560,
    easing: out,
  };
}

/**
 * Changes the theme with a page-wide transition. `apply` must change the page synchronously (it runs inside
 * flushSync, so setting React state that adds or removes a `.dark` class works). Without the View Transitions API,
 * with reduced motion or with "none", it just calls `apply`.
 */
export function themeTransition(
  apply: () => void,
  { effect, from, forward = true, reduce = false }: { effect: ThemeTransitionEffect; from?: Element | null; forward?: boolean; reduce?: boolean },
): void {
  const doc = typeof document === "undefined" ? null : document;
  const start = doc && "startViewTransition" in doc ? ((doc as unknown as { startViewTransition: StartViewTransition }).startViewTransition.bind(doc) as StartViewTransition) : null;
  if (!doc || !start || reduce || effect === "none") {
    apply();
    return;
  }
  const root = doc.documentElement;
  const shaped = effect !== "fade";
  if (shaped) {
    if (!doc.getElementById(VT_STYLE)) {
      const tag = doc.createElement("style");
      tag.id = VT_STYLE;
      tag.textContent = VT_CSS;
      doc.head.appendChild(tag);
    }
    root.setAttribute(VT_ATTR, effect);
  }
  const box = from?.getBoundingClientRect();
  const w = window.innerWidth;
  const h = window.innerHeight;
  const point = { w, h, x: box ? box.left + box.width / 2 : w / 2, y: box ? box.top + box.height / 2 : h / 2, forward };
  let transition: ViewTransitionLike;
  try {
    transition = start(() => flushSync(apply));
  } catch {
    root.removeAttribute(VT_ATTR);
    apply();
    return;
  }
  if (shaped) {
    transition.ready
      .then(() => {
        const { keyframes, duration, easing } = themeTransitionFrames(effect, point);
        root.animate(keyframes, { duration, easing, pseudoElement: "::view-transition-new(root)" });
      })
      .catch(() => {});
  }
  transition.finished.catch(() => {}).finally(() => root.removeAttribute(VT_ATTR));
}

/* A frame that follows its content's height ---------------------------------------------------------------------- */

/**
 * Springs `frame`'s height to `content`'s new height for a short while after `key` changes (a selection, a list
 * folding open), then hands the height back to the layout. It clips only while it moves. Other resizes, and every
 * resize under reduced motion, land at once.
 */
export function useFollowHeight(frame: RefObject<HTMLElement | null>, content: RefObject<HTMLElement | null>, key: string, reduce: boolean) {
  const last = useRef<number | undefined>(undefined);
  const changedAt = useRef(0);
  const running = useRef<AnimationPlaybackControls | null>(null);

  // Pin the old height in the same commit as the change, before the content's new size paints.
  useLayoutEffect(() => {
    changedAt.current = performance.now();
    const node = frame.current;
    if (reduce || !node || last.current === undefined || running.current) return;
    node.style.height = `${last.current}px`;
    node.style.overflow = "clip";
    // When the change leaves the height alone, no resize follows: let go after two frames.
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => {
        if (!running.current && frame.current) Object.assign(frame.current.style, { height: "", overflow: "" });
      });
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, [frame, key, reduce]);

  useEffect(() => {
    const node = content.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const release = () => {
      running.current = null;
      if (frame.current) Object.assign(frame.current.style, { height: "", overflow: "" });
    };
    const observer = new ResizeObserver(() => {
      const next = node.offsetHeight;
      const pinned = parseFloat(frame.current?.style.height ?? "");
      const from = Number.isFinite(pinned) ? pinned : last.current;
      last.current = next;
      running.current?.stop();
      if (reduce || from === undefined || Math.abs(from - next) < 0.5 || performance.now() - changedAt.current > 160) return release();
      if (frame.current) Object.assign(frame.current.style, { height: `${from}px`, overflow: "clip" });
      running.current = animate(from, next, {
        ...springs.glide,
        onUpdate: (v) => {
          if (frame.current) frame.current.style.height = `${v}px`;
        },
        onComplete: release,
      });
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
      running.current?.stop();
      running.current = null;
    };
  }, [content, frame, reduce]);
}

/* A ring that glides from card to card --------------------------------------------------------------------------- */

/**
 * Places one ring over the item at `index` among `container`'s `[data-glide-item]` children, and springs it to the
 * next item when the index changes. A resize snaps it into place without replaying the glide. Returns the style for an
 * absolutely placed element in `container` (which must be positioned).
 */
export function useGlideRing(container: RefObject<HTMLElement | null>, index: number, reduce: boolean, enabled = true) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const width = useMotionValue(0);
  const height = useMotionValue(0);
  const opacity = useMotionValue(0);
  const placed = useRef(false);

  const place = useRef((_spring: boolean) => {});
  place.current = (spring: boolean) => {
    const node = enabled && index >= 0 ? container.current?.querySelectorAll<HTMLElement>("[data-glide-item]")[index] : undefined;
    if (!node) {
      opacity.jump(0);
      placed.current = false;
      return;
    }
    const box = [node.offsetLeft, node.offsetTop, node.offsetWidth, node.offsetHeight] as const;
    if (!spring || !placed.current || reduce) {
      x.jump(box[0]);
      y.jump(box[1]);
      width.jump(box[2]);
      height.jump(box[3]);
      opacity.jump(1);
      placed.current = true;
      return;
    }
    animate(x, box[0], springs.glide);
    animate(y, box[1], springs.glide);
    animate(width, box[2], springs.glide);
    animate(height, box[3], springs.glide);
    opacity.jump(1);
  };

  useLayoutEffect(() => {
    place.current(true);
  }, [index, enabled, reduce]);

  useLayoutEffect(() => {
    const node = container.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => place.current(false));
    observer.observe(node);
    return () => observer.disconnect();
  }, [container]);

  return { x, y, width, height, opacity };
}

/* Eyes for a show-password toggle -------------------------------------------------------------------------------- */

/** An eye that a slash draws across, cutting the outline beneath it, instead of swapping two icons (Arc). */
export function EyeSlashGlyph({ slashed, reduce, size = 16 }: { slashed: boolean; reduce: boolean; size?: number }) {
  const mask = `eye-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const slash = { pathLength: slashed ? 1 : 0, opacity: slashed ? 1 : 0 };
  const transition: Transition = reduce ? { duration: 0 } : { pathLength: { duration: durations.base, ease: easings.inOut }, opacity: { duration: durations.instant } };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
        <rect width="24" height="24" fill="white" stroke="none" />
        <motion.path d="M3 3l18 18" stroke="black" strokeWidth={5} initial={false} animate={slash} transition={transition} />
      </mask>
      <g mask={`url(#${mask})`}>
        <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
        <circle cx="12" cy="12" r="3" />
      </g>
      <motion.path d="M3 3l18 18" initial={false} animate={slash} transition={transition} />
    </svg>
  );
}

// beUI's lids: matching cubic curves, so `d` morphs point for point. Open is a full almond; shut drops the upper lid
// onto the lower one as a closed-eye arc, with lashes fanning down from it.
const LID_UPPER_OPEN = "M1.5 12C5 2.5 19 2.5 22.5 12";
const LID_LOWER_OPEN = "M1.5 12C5 21.5 19 21.5 22.5 12";
const LID_SHUT = "M1.5 12C5 17 19 17 22.5 12";
const LASHES = ["M6 15.3 4.6 17.8", "M12 16.8v2.8", "M18 15.3 19.4 17.8"];
const LID_SPRING = { type: "spring", stiffness: 480, damping: 17, mass: 0.6 } as const;
const PUPIL_SPRING = { type: "spring", stiffness: 600, damping: 14, mass: 0.5 } as const;
const LOOK_SPRING = { stiffness: 300, damping: 30 };
const QUICK = { duration: 0.12, ease: easings.out } as const;
// How far the pupil looks from the centre, in units of the 24-unit icon (wider than tall, so it stays in the almond),
// and how far away the pointer must be for it to reach the edge.
const LOOK_X = 2.8;
const LOOK_Y = 1.6;
const LOOK_REACH = 160;

/** Where the caret sits along the text, 0 at the start to 1 at the end. */
export function caretRatio(length: number, caret: number | null): number {
  return length ? Math.min(1, Math.max(0, (caret ?? length) / length)) : 0;
}

/**
 * An eye whose lids open and shut (beUI): shut, the upper lid falls and lashes fan out; open, the pupil pops back and
 * glances along the text as the caret moves, and toward the pointer on devices that hover.
 */
export function EyeLidsGlyph({ open, reduce, input, size = 16 }: { open: boolean; reduce: boolean; input?: RefObject<HTMLInputElement | null>; size?: number }) {
  const svg = useRef<SVGSVGElement>(null);
  const lookX = useMotionValue(0);
  const lookY = useMotionValue(0);
  const pupilX = useSpring(lookX, LOOK_SPRING);
  const pupilY = useSpring(lookY, LOOK_SPRING);
  const follow = open && !reduce;

  // The pointer, on devices that hover: further away, the pupil looks further.
  useEffect(() => {
    if (!follow || typeof window === "undefined" || !window.matchMedia?.("(hover: hover)").matches) return;
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const box = svg.current?.getBoundingClientRect();
      if (!box) return;
      const dx = event.clientX - (box.left + box.width / 2);
      const dy = event.clientY - (box.top + box.height / 2);
      const distance = Math.hypot(dx, dy);
      if (distance < 1) return;
      const reach = Math.min(1, distance / LOOK_REACH);
      lookX.set((dx / distance) * LOOK_X * reach);
      lookY.set((dy / distance) * LOOK_Y * reach);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [follow, lookX, lookY]);

  // Typing or moving the caret draws the eye along the text to its left: far left at the start, near centre at the end.
  useEffect(() => {
    const field = input?.current;
    if (!follow || !field) return;
    const glance = () => {
      if (document.activeElement !== field) return;
      lookX.set(-LOOK_X + (LOOK_X - 0.6) * caretRatio(field.value.length, field.selectionEnd));
      lookY.set(0);
    };
    document.addEventListener("selectionchange", glance);
    field.addEventListener("input", glance);
    return () => {
      document.removeEventListener("selectionchange", glance);
      field.removeEventListener("input", glance);
    };
  }, [follow, input, lookX, lookY]);

  useEffect(() => {
    if (follow) return;
    lookX.set(0);
    lookY.set(0);
  }, [follow, lookX, lookY]);

  const lid = reduce ? { duration: 0 } : LID_SPRING;
  return (
    <svg ref={svg} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden style={{ overflow: "visible" }}>
      <motion.path initial={false} animate={{ d: open ? LID_UPPER_OPEN : LID_SHUT }} transition={lid} />
      <motion.path initial={false} animate={{ d: open ? LID_LOWER_OPEN : LID_SHUT }} transition={lid} />
      <motion.g style={{ x: pupilX, y: pupilY }}>
        <motion.circle
          cx="12"
          cy="12"
          r="3.4"
          style={{ transformBox: "fill-box", originX: 0.5, originY: 0.5 }}
          initial={false}
          animate={reduce ? { opacity: open ? 1 : 0 } : open ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
          transition={reduce ? { duration: 0 } : open ? { scale: { ...PUPIL_SPRING, delay: 0.08 }, opacity: { ...QUICK, delay: 0.08 } } : { scale: QUICK, opacity: QUICK }}
        />
      </motion.g>
      {LASHES.map((d, i) => (
        <motion.path
          key={d}
          d={d}
          initial={false}
          animate={open ? { pathLength: reduce ? 1 : 0, opacity: 0 } : { pathLength: 1, opacity: 1 }}
          transition={reduce ? { duration: 0 } : open ? QUICK : { pathLength: { duration: 0.2, ease: easings.out, delay: 0.1 + i * 0.04 }, opacity: { ...QUICK, delay: 0.1 + i * 0.04 } }}
        />
      ))}
    </svg>
  );
}

/* A refused field shakes ----------------------------------------------------------------------------------------- */

/** What counts as a new error: a new string or number, or anything else appearing after nothing. */
export function shakeKey(error: unknown): string {
  if (typeof error === "string" || typeof error === "number") return String(error);
  return error ? "\u0000node" : "";
}

/**
 * A sideways offset that rings out once each time a new error appears, the way a refused field shakes on a phone.
 * Bind it to the field's `x`. Nothing moves under reduced motion.
 */
export function useShake(error: unknown, reduce: boolean): MotionValue<number> {
  const x = useMotionValue(0);
  const key = shakeKey(error);
  const last = useRef(key);
  useEffect(() => {
    const previous = last.current;
    last.current = key;
    if (!key || key === previous || reduce) return;
    // A spring released with sideways speed rings out on its own.
    const run = animate(x, 0, { type: "spring", velocity: -240, stiffness: 900, damping: 57, restDelta: 0.1 });
    return () => run.stop();
  }, [key, reduce, x]);
  return x;
}
