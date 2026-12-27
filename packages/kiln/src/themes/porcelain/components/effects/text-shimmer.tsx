/*!
 * Kiln · Porcelain · Text shimmer
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/text-shimmer/text-shimmer.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/text-shimmer.tsx and lib/text-shimmer.ts
 * @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: the band is the text colour over a base mixed toward Kiln's muted ink, so every part of the line
 * stays at body-text contrast; beUI's `as` and duration; `text` like Kiln's other text effects; utilities instead of a
 * CSS module; the shared reduced-motion hook (plain text, no sweep) and Kiln's motion tokens; the band sweeps the way
 * the line reads.
 */
"use client";

import { useEffect, useLayoutEffect, useRef, type HTMLAttributes, type Ref } from "react";
import { AnimatePresence, animate, motion, useInView, useMotionValue, usePageInView, useTransform, type AnimationPlaybackControls } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";

export type TextShimmerElement = "span" | "p" | "div" | "h2" | "h3" | "h4";

export interface TextShimmerProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
  /** The status line, e.g. "Generating summary". Keep it to one short line; a new text rises in place. */
  text: string;
  /** Sweep while work is going on (default). False lets a band in flight glide off and the text settle to solid. */
  active?: boolean;
  /** Seconds for one sweep across the text, e.g. 2.4 for a calmer pace. */
  duration?: number;
  /** The element it renders as, e.g. "p". */
  as?: TextShimmerElement;
  ref?: Ref<HTMLElement>;
}

/** Half the band's width in em, and a bell-shaped falloff as [offset, strength] stops. */
const BAND = 2.2;
const FALLOFF = [
  [-1, 0],
  [-0.5, 0.5],
  [-0.2, 0.9],
  [0, 1],
  [0.2, 0.9],
  [0.5, 0.5],
  [1, 0],
] as const;
const percent = (value: number) => `${(value * 100).toFixed(1)}%`;

/** The band at sweep position `t` (0 sits before the text, 1 after it, in reading direction) over a base `settle` of the way to solid. */
function shimmerImage(t: number, settle: number) {
  const base = `color-mix(in oklab, currentColor ${percent(settle)}, var(--text-shimmer-base))`;
  const stops = FALLOFF.map(([offset, strength]) => `color-mix(in oklab, currentColor ${percent(strength)}, ${base}) calc(${(t * 100).toFixed(2)}% + ${((2 * t - 1 + offset) * BAND).toFixed(3)}em)`);
  return `linear-gradient(var(--text-shimmer-angle), ${base}, ${stops.join(", ")}, ${base})`;
}

/**
 * A calm light sweeping across a short status line, such as "Thinking" or "Generating summary", to show that work is
 * going on. The band is the text colour over a muted base; it pauses off screen and while the tab is hidden. When
 * `active` turns false the band glides off and the text settles to solid. It sets `aria-busy`; announce the result
 * from your own live region.
 */
export function TextShimmer({ text, active = true, duration = 1.8, as = "span", className = "", ref, ...rest }: TextShimmerProps) {
  const reduce = useReduceMotion();
  const stage = useRef<HTMLSpanElement>(null);
  const inView = useInView(stage, { margin: "64px" });
  const pageVisible = usePageInView();
  const sweep = useMotionValue(0);
  const settle = useMotionValue(active ? 0 : 1);
  const backgroundImage = useTransform(() => shimmerImage(sweep.get(), settle.get()));
  const running = active && !reduce && inView && pageVisible;
  const restWidth = useRef(0);
  const Tag = as as "span";

  // Loop the sweep only while work goes on, the line is visible and motion is allowed. A paused band resumes where it stopped.
  useEffect(() => {
    if (reduce) sweep.jump(0);
    if (!running) return;
    let controls: AnimationPlaybackControls | undefined;
    const pass = (delay: number) => {
      if (sweep.get() >= 1) sweep.jump(0);
      controls = animate(sweep, 1, { duration: duration * (1 - sweep.get()), delay, ease: "linear", onComplete: () => pass(duration * 0.32) });
    };
    pass(sweep.get() > 0 ? 0 : 0.12);
    return () => controls?.stop();
  }, [running, reduce, duration, sweep]);

  // Finishing lets a band in flight glide off while the base resolves to solid, so the text never cuts hard.
  useEffect(() => {
    if (active) {
      const dim = animate(settle, 0, { duration: reduce ? 0 : durations.base, ease: easings.out });
      return () => dim.stop();
    }
    const t = sweep.get();
    const glide = !reduce && t > 0 && t < 1 ? animate(sweep, 1, { duration: Math.min(0.42, duration * (1 - t) * 0.5), ease: easings.out }) : undefined;
    const solid = animate(settle, 1, { duration: reduce ? 0 : 0.36, ease: easings.out });
    return () => {
      glide?.stop();
      solid.stop();
    };
  }, [active, reduce, duration, sweep, settle]);

  // A new text springs the line to its width instead of resizing in one frame, so what follows never jumps.
  useLayoutEffect(() => {
    const node = stage.current;
    if (!node) return;
    const sizing = Boolean(node.style.width);
    const now = node.getBoundingClientRect().width;
    node.style.width = "";
    const next = node.getBoundingClientRect().width;
    const from = sizing ? now : restWidth.current;
    restWidth.current = next;
    if (reduce || !from || Math.abs(from - next) < 0.5) {
      delete node.dataset.sizing;
      return;
    }
    node.dataset.sizing = "";
    const controls = animate(node, { width: [from, next] }, { ...springs.glide, onComplete: () => ((node.style.width = ""), delete node.dataset.sizing) });
    return () => controls.stop();
  }, [text, reduce]);

  // Keep the resting width current when fonts load or the container resizes.
  useEffect(() => {
    const node = stage.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      if (!node.style.width) restWidth.current = node.getBoundingClientRect().width;
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag
      {...rest}
      ref={ref as Ref<HTMLSpanElement>}
      data-state={active ? "active" : "idle"}
      aria-busy={active || undefined}
      className={`text-ink [--text-shimmer-angle:90deg] [--text-shimmer-base:color-mix(in_oklab,currentColor_12%,var(--kiln-ink-muted))] rtl:[--text-shimmer-angle:270deg] ${className}`}
    >
      <span ref={stage} className="group/shimmer relative inline-block max-w-full">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={text}
            // While the line springs to a new width the text keeps its own line, so it never rewraps mid-morph. Selected
            // text and forced colours drop the gradient and read in the plain text colour.
            className="inline-block max-w-full bg-clip-text bg-no-repeat [-webkit-text-fill-color:transparent] selection:[-webkit-text-fill-color:currentColor] group-data-[sizing]/shimmer:max-w-none group-data-[sizing]/shimmer:whitespace-nowrap forced-colors:bg-none forced-colors:[-webkit-text-fill-color:currentColor]"
            style={reduce ? { backgroundImage: "none", WebkitTextFillColor: "currentColor" } : { backgroundImage }}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: "0.3em", filter: "blur(4px)" }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, y: "0em", filter: "blur(0px)" }}
            exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: "-0.24em", filter: "blur(2px)", transition: { duration: durations.fast, ease: easings.out } }}
            transition={{ duration: reduce ? 0 : durations.base, ease: easings.out }}
          >
            {text}
          </motion.span>
        </AnimatePresence>
      </span>
    </Tag>
  );
}
