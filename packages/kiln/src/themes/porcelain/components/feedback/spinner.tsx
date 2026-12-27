/*!
 * Kiln · Porcelain · Spinner
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/loader.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: named Spinner, with "ring" as the default variant; Kiln's size axis (16 to 48 px) or a number;
 * a `tone` from the tokens (or the current text colour); one label, read once (the visuals are hidden from screen
 * readers), and an empty label for a spinner inside a control that already says it is busy; the five terminal glyph
 * sets are one "glyphs" variant with a `glyphs` choice; only the loops a product would use are kept, and the fake
 * "percent" one is out too (use Progress for real progress); Kiln's motion tokens and reduced-motion hook (a calm
 * opacity pulse, and no movement).
 */
"use client";

import { useEffect, useState, type ComponentProps, type Ref } from "react";
import { motion } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings } from "../../../../core/motion.js";

export type SpinnerVariant = "ring" | "dots" | "bars" | "dot-matrix" | "glyphs";
export type SpinnerSize = "xs" | "sm" | "md" | "lg" | "xl";
export type SpinnerTone = "current" | "neutral" | "accent" | "ai";
export type SpinnerGlyphs = "braille" | "dots" | "line" | "blocks" | "bounce";

export interface SpinnerProps extends Omit<ComponentProps<"span">, "children" | "ref"> {
  /** The animation: "ring" (the default), "dots", "bars", "dot-matrix", or "glyphs" (a character loop, as command-line AI agents show). */
  variant?: SpinnerVariant;
  /** 16, 20, 24, 32 or 48 px ("xs" to "xl"), or a number of px, e.g. 64. Everything scales from it. */
  size?: SpinnerSize | number;
  /** "current" follows the text colour (inside a button, say), "neutral" is muted ink, "accent" the signal colour, "ai" for model activity. */
  tone?: SpinnerTone;
  /** Seconds per cycle, e.g. 0.8 for a quicker beat. Default 1. */
  speed?: number;
  /** Which characters the "glyphs" variant cycles through. */
  glyphs?: SpinnerGlyphs;
  /**
   * Read by screen readers, e.g. "Loading orders". Pass "" when the spinner sits in a control that already says it
   * is busy (a button with aria-busy, say): it is then decorative.
   */
  label?: string;
  ref?: Ref<HTMLSpanElement>;
}

const SIZES: Record<SpinnerSize, number> = { xs: 16, sm: 20, md: 24, lg: 32, xl: 48 };
const TONES: Record<SpinnerTone, string> = { current: "", neutral: "text-ink-muted", accent: "text-signal", ai: "text-ai" };

// Terminal-style frame sets: the loaders command-line AI agents cycle through.
const GLYPH_SETS: Record<SpinnerGlyphs, string[]> = {
  braille: ["⣾", "⣽", "⣻", "⢿", "⡿", "⣟", "⣯", "⣷"],
  dots: ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"],
  line: ["|", "/", "-", "\\"],
  blocks: ["▁", "▂", "▃", "▄", "▅", "▆", "▇", "█", "▇", "▆", "▅", "▄", "▃", "▂"],
  bounce: ["⠁", "⠂", "⠄", "⡀", "⢀", "⠠", "⠐", "⠈"],
};

// Reduced motion keeps a calm opacity pulse and drops every transform.
const PULSE = { opacity: [1, 0.4, 1] };
const PULSE_TIMING = { duration: 1.4, ease: easings.inOut, repeat: Infinity };

/** A loading indicator for work of unknown length: a ring by default, or dots, bars, a dot matrix or terminal glyphs. */
export function Spinner({ variant = "ring", size = "md", tone = "current", speed = 1, glyphs = "braille", label = "Loading", className = "", ref, ...rest }: SpinnerProps) {
  const reduce = useReduceMotion();
  const px = typeof size === "number" ? size : SIZES[size];
  const part = { size: px, speed: Math.max(0.1, speed), reduce };
  const decorative = label === "";
  return (
    <span
      {...rest}
      ref={ref}
      role={decorative ? undefined : "status"}
      aria-hidden={decorative || undefined}
      data-slot="spinner"
      className={`inline-flex shrink-0 items-center justify-center align-middle ${TONES[tone]} ${className}`}
    >
      <span aria-hidden="true" className="inline-flex items-center justify-center">
        {variant === "ring" && <Ring {...part} />}
        {variant === "dots" && <Dots {...part} />}
        {variant === "bars" && <Bars {...part} />}
        {variant === "dot-matrix" && <DotMatrix {...part} />}
        {variant === "glyphs" && <Glyphs {...part} frames={GLYPH_SETS[glyphs]} />}
      </span>
      {!decorative && <span className="sr-only">{label}</span>}
    </span>
  );
}

interface PartProps {
  size: number;
  speed: number;
  reduce: boolean;
}

function Ring({ size, speed, reduce }: PartProps) {
  const stroke = Math.max(2, size * 0.09);
  const r = (size - stroke) / 2;
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      animate={reduce ? PULSE : { rotate: 360 }}
      transition={reduce ? PULSE_TIMING : { duration: speed, ease: "linear", repeat: Infinity }}
    >
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeOpacity={0.2} strokeWidth={stroke} />
      <path d={`M ${size / 2} ${size / 2 - r} A ${r} ${r} 0 0 1 ${size / 2 + r} ${size / 2}`} fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" />
    </motion.svg>
  );
}

function Dots({ size, speed, reduce }: PartProps) {
  const dot = size * 0.24;
  return (
    <span className="flex items-center" style={{ gap: size * 0.14, height: size }}>
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="rounded-full bg-current"
          style={{ width: dot, height: dot }}
          animate={reduce ? { opacity: [0.4, 1, 0.4] } : { y: [0, -size * 0.3, 0], opacity: [0.5, 1, 0.5] }}
          transition={{ duration: speed, ease: easings.inOut, repeat: Infinity, delay: i * speed * 0.16 }}
        />
      ))}
    </span>
  );
}

function Bars({ size, speed, reduce }: PartProps) {
  const bar = size * 0.16;
  return (
    <span className="flex items-center" style={{ gap: size * 0.1, height: size }}>
      {[0, 1, 2, 3].map((i) => (
        <motion.span
          key={i}
          className="rounded-full bg-current"
          style={{ width: bar, height: size, originY: 1 }}
          animate={reduce ? { opacity: [0.4, 1, 0.4] } : { scaleY: [0.3, 1, 0.3] }}
          transition={{ duration: speed, ease: easings.inOut, repeat: Infinity, delay: i * speed * 0.12 }}
        />
      ))}
    </span>
  );
}

function DotMatrix({ size, speed, reduce }: PartProps) {
  const n = 3;
  const gap = size * 0.14;
  const dot = (size - gap * (n - 1)) / n;
  return (
    <span className="grid" style={{ gap, gridTemplateColumns: `repeat(${n}, ${dot}px)` }}>
      {Array.from({ length: n * n }, (_, idx) => {
        const x = idx % n;
        const y = Math.floor(idx / n);
        // A diagonal wave: cells light in order of their distance from the corner.
        const delay = ((x + y) / (2 * (n - 1))) * speed;
        return (
          <motion.span
            key={idx}
            className="rounded-full bg-current"
            style={{ width: dot, height: dot }}
            animate={reduce ? { opacity: [0.3, 1, 0.3] } : { opacity: [0.2, 1, 0.2], scale: [0.7, 1, 0.7] }}
            transition={{ duration: speed, ease: easings.inOut, repeat: Infinity, delay }}
          />
        );
      })}
    </span>
  );
}

function Glyphs({ frames, size, speed, reduce }: PartProps & { frames: string[] }) {
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    // Reduced motion slows the cycle rather than stopping it: it is a glyph swap, not movement across the screen.
    const step = ((reduce ? speed * 2.5 : speed) / frames.length) * 1000;
    const id = window.setInterval(() => setFrame((f) => (f + 1) % frames.length), step);
    return () => window.clearInterval(id);
  }, [frames.length, speed, reduce]);
  return (
    <span className="inline-block text-center font-mono tabular-nums" style={{ fontSize: size, lineHeight: 1, width: size }}>
      {frames[frame % frames.length]}
    </span>
  );
}
