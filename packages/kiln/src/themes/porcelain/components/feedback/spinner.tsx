/*!
 * Kiln · Porcelain · Spinner
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/loader.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: named Spinner, with "ring" as the default variant; Kiln's size axis (16 to 48 px) or a number;
 * a `tone` from the tokens (or the current text colour); one label, read once (the visuals are hidden from screen
 * readers), and an empty label for a spinner inside a control that already says it is busy; the five terminal glyph
 * sets are one "glyphs" variant with a `glyphs` choice; the fake "percent" loop is left out (use Progress for real
 * progress); Kiln's motion tokens and reduced-motion hook (a calm opacity pulse, and no movement).
 */
"use client";

import { useEffect, useId, useState, type ComponentProps, type Ref } from "react";
import { motion } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings } from "../../../../core/motion.js";

export type SpinnerVariant = "ring" | "dots" | "bars" | "dot-matrix" | "dither" | "glyphs" | "morph" | "comet" | "scramble" | "metaballs" | "newton" | "helix";
export type SpinnerSize = "xs" | "sm" | "md" | "lg" | "xl";
export type SpinnerTone = "current" | "neutral" | "accent" | "ai";
export type SpinnerGlyphs = "braille" | "dots" | "line" | "blocks" | "bounce";

export interface SpinnerProps extends Omit<ComponentProps<"span">, "children" | "ref"> {
  /** The animation: "ring" (the default), "dots", "bars", "dot-matrix", "dither", "glyphs" (a terminal-style character loop), "morph", "comet", "scramble", "metaballs", "newton" or "helix". */
  variant?: SpinnerVariant;
  /** 16, 20, 24, 32 or 48 px ("xs" to "xl"), or a number of px, e.g. 64. Everything scales from it. */
  size?: SpinnerSize | number;
  /** "current" follows the text colour (inside a button, say), "neutral" is muted ink, "accent" the signal colour, "ai" for model activity. */
  tone?: SpinnerTone;
  /** Seconds per cycle, e.g. 0.8 for a quicker beat. Default 1. */
  speed?: number;
  /** Which characters the "glyphs" variant cycles through. */
  glyphs?: SpinnerGlyphs;
  /** The word "scramble" resolves to, e.g. "SYNCING". */
  word?: string;
  /**
   * Read by screen readers, e.g. "Loading invoices". Pass "" when the spinner sits in a control that already says it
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

/** A loading indicator for work of unknown length: a ring by default, or one of eleven other loops. */
export function Spinner({ variant = "ring", size = "md", tone = "current", speed = 1, glyphs = "braille", word = "LOADING", label = "Loading", className = "", ref, ...rest }: SpinnerProps) {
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
        {variant === "dither" && <Dither {...part} />}
        {variant === "glyphs" && <Glyphs {...part} frames={GLYPH_SETS[glyphs]} />}
        {variant === "morph" && <Morph {...part} />}
        {variant === "comet" && <Comet {...part} />}
        {variant === "scramble" && <Scramble {...part} target={word} />}
        {variant === "metaballs" && <Metaballs {...part} />}
        {variant === "newton" && <Newton {...part} />}
        {variant === "helix" && <Helix {...part} />}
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

// The ordered 4x4 Bayer matrix, the classic dithering threshold pattern: cells light in this order, so the fill
// shimmers like a dissolving halftone.
const BAYER_4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function Dither({ size, speed, reduce }: PartProps) {
  const n = 4;
  const gap = Math.max(1, size * 0.05);
  const cell = (size - gap * (n - 1)) / n;
  return (
    <span className="grid" style={{ gap, gridTemplateColumns: `repeat(${n}, ${cell}px)` }}>
      {BAYER_4.map((order, idx) => (
        <motion.span
          key={idx}
          className="rounded-micro bg-current"
          style={{ width: cell, height: cell }}
          animate={reduce ? { opacity: [0.3, 1, 0.3] } : { opacity: [0.1, 1, 0.1] }}
          transition={{ duration: speed, ease: easings.inOut, repeat: Infinity, delay: (order / BAYER_4.length) * speed }}
        />
      ))}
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

// Each shape is sampled at the same number of points and written as a path with the same commands, so Motion tweens
// the `d` attribute point to point: a real morph, not a snap.
const MORPH_POINTS = 24;

function ngonRadius(angle: number, sides: number, phase = 0) {
  const seg = (2 * Math.PI) / sides;
  const a = angle - phase;
  const local = (((a % seg) + seg) % seg) - seg / 2;
  return Math.cos(Math.PI / sides) / Math.cos(local);
}

function morphPath(radiusAt: (angle: number) => number) {
  const parts: string[] = [];
  for (let i = 0; i < MORPH_POINTS; i++) {
    const angle = (i / MORPH_POINTS) * 2 * Math.PI - Math.PI / 2;
    const r = Math.min(1.05, radiusAt(angle));
    const x = (50 + Math.cos(angle) * 46 * r).toFixed(2);
    const y = (50 + Math.sin(angle) * 46 * r).toFixed(2);
    parts.push(`${i === 0 ? "M" : "L"}${x} ${y}`);
  }
  return `${parts.join(" ")} Z`;
}

const MORPH_PATHS = [
  morphPath(() => 1), // circle
  morphPath((a) => ngonRadius(a, 4, Math.PI / 4)), // square
  morphPath((a) => ngonRadius(a, 3)), // triangle
  morphPath((a) => ngonRadius(a, 6)), // hexagon
  morphPath((a) => ngonRadius(a, 4)), // diamond
];
// Each shape appears twice in a row, so it forms fully and holds before the next morph.
const MORPH_SEQ = [...MORPH_PATHS.flatMap((p) => [p, p]), MORPH_PATHS[0]!];
// Rotation and scale change only across the morphs, so a settled shape sits still.
const MORPH_ROT = [0, 0, 72, 72, 144, 144, 216, 216, 288, 288, 360];
const MORPH_SCALE = [1, 1, 0.88, 0.88, 1, 1, 0.88, 0.88, 1, 1, 1];

function Morph({ size, speed, reduce }: PartProps) {
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      animate={reduce ? PULSE : { rotate: MORPH_ROT, scale: MORPH_SCALE }}
      transition={reduce ? PULSE_TIMING : { duration: speed * 5, ease: easings.inOut, repeat: Infinity }}
    >
      <motion.path
        fill="currentColor"
        d={MORPH_PATHS[0]}
        // Seeds the value, so Motion never writes d="undefined" before the keyframes start.
        initial={{ d: MORPH_PATHS[0] }}
        animate={reduce ? undefined : { d: MORPH_SEQ }}
        transition={reduce ? undefined : { duration: speed * 5, ease: easings.inOut, repeat: Infinity }}
      />
    </motion.svg>
  );
}

const COMET_TRAIL = [0, 1, 2, 3, 4, 5];

function Comet({ size, speed, reduce }: PartProps) {
  const head = size * 0.2;
  const r = size / 2 - head / 2;
  return (
    <span className="relative block" style={{ width: size, height: size }}>
      <motion.span className="absolute inset-0" animate={reduce ? PULSE : { rotate: 360 }} transition={reduce ? PULSE_TIMING : { duration: speed, ease: "linear", repeat: Infinity }}>
        {COMET_TRAIL.map((i) => {
          const sz = head * (1 - i * 0.13);
          return (
            <span
              key={i}
              className="absolute left-1/2 top-1/2 rounded-full bg-current"
              style={{ width: sz, height: sz, marginLeft: -sz / 2, marginTop: -sz / 2, opacity: 1 - i * 0.16, transform: `rotate(${-i * 15}deg) translateY(${-r}px)` }}
            />
          );
        })}
      </motion.span>
    </span>
  );
}

const SCRAMBLE_GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<>/*#@";

function Scramble({ size, speed, reduce, target }: PartProps & { target: string }) {
  const [text, setText] = useState(target);
  useEffect(() => {
    if (reduce) {
      setText(target);
      return;
    }
    let tick = 0;
    const total = target.length + 4;
    const id = window.setInterval(
      () => {
        const reveal = tick % total;
        let next = "";
        for (let i = 0; i < target.length; i++) next += i < reveal ? target[i] : SCRAMBLE_GLYPHS[Math.floor(Math.random() * SCRAMBLE_GLYPHS.length)];
        setText(next);
        tick++;
      },
      (speed / Math.max(1, target.length)) * 1000 * 0.55,
    );
    return () => window.clearInterval(id);
  }, [speed, reduce, target]);
  // Never under 12 px, so the word stays readable at the small sizes.
  return (
    <span className="font-mono font-medium tracking-[0.2em] tabular-nums" style={{ fontSize: Math.max(12, size * 0.42), lineHeight: 1 }}>
      {text}
    </span>
  );
}

function Metaballs({ size, speed, reduce }: PartProps) {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <defs>
        <filter id={id}>
          <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="b" />
          <feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8" />
        </filter>
      </defs>
      <g filter={`url(#${id})`} fill="currentColor">
        <motion.circle
          cy="50"
          r="15"
          // Seeds the value, so Motion never writes cx="undefined" before the keyframes start.
          initial={{ cx: reduce ? 40 : 30 }}
          animate={reduce ? { opacity: [0.4, 1, 0.4] } : { cx: [30, 70, 30] }}
          transition={{ duration: speed * 1.6, ease: easings.inOut, repeat: Infinity }}
        />
        <motion.circle
          cy="50"
          r="15"
          initial={{ cx: reduce ? 60 : 70 }}
          animate={reduce ? { opacity: [0.4, 1, 0.4] } : { cx: [70, 30, 70] }}
          transition={{ duration: speed * 1.6, ease: easings.inOut, repeat: Infinity }}
        />
      </g>
    </svg>
  );
}

const NEWTON_BALLS = [0, 1, 2, 3, 4];

function Newton({ size, speed, reduce }: PartProps) {
  const d = size * 0.18;
  const out = d * 1.1;
  // Only the end balls move: the left slides out and back on the first half, then the right on the second half.
  const moves: Record<number, { x: number[]; times: number[] }> = {
    0: { x: [0, -out, 0, 0], times: [0, 0.28, 0.5, 1] },
    4: { x: [0, 0, out, 0], times: [0, 0.5, 0.78, 1] },
  };
  return (
    <span className="flex items-center justify-center" style={{ height: size, width: size * 1.4 }}>
      {NEWTON_BALLS.map((i) => {
        const move = moves[i];
        return (
          <motion.span
            key={i}
            className="rounded-full bg-current"
            style={{ width: d, height: d }}
            animate={reduce ? (i === 0 || i === 4 ? { opacity: [0.4, 1, 0.4] } : undefined) : move ? { x: move.x } : undefined}
            transition={reduce ? PULSE_TIMING : move ? { duration: speed * 1.5, ease: easings.inOut, repeat: Infinity, times: move.times } : undefined}
          />
        );
      })}
    </span>
  );
}

function Helix({ size, speed, reduce }: PartProps) {
  const rows = 7;
  const dot = size * 0.14;
  const amp = size * 0.32;
  return (
    <span className="relative block" style={{ width: size, height: size }}>
      {Array.from({ length: rows }, (_, r) => {
        const top = (r / (rows - 1)) * (size - dot);
        const delay = (r / rows) * speed;
        const base = { width: dot, height: dot, left: size / 2 - dot / 2, top };
        return (
          <span key={r}>
            <motion.span
              className="absolute rounded-full bg-current"
              style={base}
              animate={reduce ? { opacity: [0.4, 1, 0.4] } : { x: [amp, -amp, amp], scale: [1, 0.5, 1], opacity: [1, 0.45, 1] }}
              transition={{ duration: speed, ease: easings.inOut, repeat: Infinity, delay }}
            />
            <motion.span
              className="absolute rounded-full bg-current"
              style={base}
              animate={reduce ? { opacity: [0.4, 1, 0.4] } : { x: [-amp, amp, -amp], scale: [0.5, 1, 0.5], opacity: [0.45, 1, 0.45] }}
              transition={{ duration: speed, ease: easings.inOut, repeat: Infinity, delay }}
            />
          </span>
        );
      })}
    </span>
  );
}
