/*!
 * Kiln · core · slider helpers
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/slider/slider.tsx @ 8302b52 (the rolling digits and the physical springs).
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), lib/hooks/use-slider.ts, components/motion/wheel-picker.tsx and components/motion/arc-picker.tsx @ 76c1804 (step snapping, the drum and the arc). Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: one copy for Slider, Ruler slider, Wheel picker and Arc picker; inline styles instead of
 * utilities, since core is not a Tailwind source; the geometry as pure functions so it is tested on its own.
 */
"use client";

// Shared by Porcelain's Slider, Ruler slider, Wheel picker and Arc picker. The pure helpers are tested in
// packages/kiln/test/sliders.test.ts.

import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useTransform, type MotionValue, type Variants } from "motion/react";
import { clamp } from "./controls.js";
import { splitNumber } from "./letters.js";
import { durations, easings, springs } from "./motion.js";

/**
 * A spring written as stiffness and damping that settles in about `visualDuration` seconds. Motion drops a
 * gesture's velocity on time-defined springs, so anything a drag or flick hands off to runs as one of these.
 * `bounce` (0 to 1) lets it overshoot; `restDelta` is how close counts as there, in the animated value's units.
 */
export function physicalSpring(visualDuration: number, bounce = 0, restDelta = 0.002) {
  const root = (2 * Math.PI) / (visualDuration * 1.2);
  return { type: "spring" as const, stiffness: root * root, damping: 2 * (1 - bounce) * root, restDelta, restSpeed: restDelta * 10 };
}

/**
 * The nearest value on the grid from `min` in steps of `step`, kept inside [min, max]. When the step does not divide
 * the range (0 to 10 by 4), `max` is a stop of its own, so a pointer near the end does not fall back to 8.
 */
export function snapToStep(value: number, min: number, max: number, step: number): number {
  if (!(max > min)) return min;
  if (!(step > 0)) return clamp(value, min, max);
  const whole = Math.floor(Number(((max - min) / step).toFixed(6)));
  const lastWhole = Number((min + whole * step).toFixed(6));
  const onGrid = clamp(Math.round((value - min) / step) * step + min, min, lastWhole);
  const snapped = lastWhole < max && Math.abs(value - max) <= Math.abs(value - onGrid) ? max : onGrid;
  return Number(snapped.toFixed(6));
}

/**
 * Where a key press of `delta` lands from `value`, on the same stops as snapToStep. From an end stop off the grid (10,
 * on 0 to 10 by 3), a step down goes to the last stop on the grid (9) rather than the one nearest 10 - 3 (6).
 */
export function stepFrom(value: number, delta: number, min: number, max: number, step: number): number {
  if (!(max > min) || !(step > 0)) return snapToStep(value + delta, min, max, step);
  const lastWhole = Number((min + Math.floor(Number(((max - min) / step).toFixed(6))) * step).toFixed(6));
  const from = delta < 0 && value > lastWhole ? lastWhole + step : value;
  return snapToStep(from + delta, min, max, step);
}

/** One sample of a gesture: when (ms, as in event.timeStamp) and where (in whatever unit the gesture moves). */
export interface SliderSample {
  t: number;
  p: number;
}

/**
 * The speed a gesture let go with, in units per second, from its last few samples. A pointer that paused before
 * letting go (more than 60 ms since the last sample) carries none, and so does a gesture shorter than 8 ms.
 */
export function releaseVelocity(samples: readonly SliderSample[], now: number): number {
  const first = samples[0];
  const last = samples[samples.length - 1];
  if (!first || !last) return 0;
  const elapsed = (last.t - first.t) / 1000;
  if (elapsed <= 0.008 || now - last.t >= 60) return 0;
  return (last.p - first.p) / elapsed;
}

/**
 * A wheel picker's drum: `visibleCount` rows (odd) of `itemHeight` px seated on a cylinder. Each row turns
 * `itemAngle` degrees, `radius` puts them on the drum, rows more than `hideBeyond` from the centre are behind the
 * horizon, and `height` is the window that shows the visible rows.
 */
export function drumGeometry(visibleCount: number, itemHeight: number) {
  const rowsEachSide = Math.max(1, Math.floor(visibleCount / 2));
  const hideBeyond = rowsEachSide + 1;
  const itemAngle = 90 / hideBeyond;
  const radius = itemHeight / Math.tan((itemAngle * Math.PI) / 180);
  const height = Math.round(2 * radius * Math.sin((rowsEachSide * itemAngle * Math.PI) / 180) + itemHeight);
  return { itemAngle, radius, height, hideBeyond };
}

/** The row a press lands on, counted from the centre row (negative above), on a drum from `drumGeometry`. */
export function drumRowAt(offsetY: number, radius: number, itemAngle: number): number {
  const ratio = clamp(offsetY / radius, -1, 1);
  return Math.round((Math.asin(ratio) * 180) / Math.PI / itemAngle);
}

export type ArcSide = "top" | "bottom" | "left" | "right";

/**
 * Where an arc picker's option sits: `offset` rows from the selected one, `spacing` px apart along an arc of
 * `radius` px that bows toward `side`. Returns its shift from the anchor in px and its tilt in degrees. Options far
 * along the arc stop at 1.5 radians, so they never fold back over the others.
 */
export function arcPlacement(offset: number, spacing: number, radius: number, side: ArcSide) {
  const horizontal = side === "top" || side === "bottom";
  const angle = clamp((offset * spacing) / radius, -1.5, 1.5);
  const bend = radius * (1 - Math.cos(angle));
  const along = radius * Math.sin(angle);
  const x = horizontal ? along : side === "left" ? bend : -bend;
  const y = horizontal ? (side === "top" ? bend : -bend) : along;
  const rotate = ((side === "left" || side === "bottom" ? -angle : angle) * 180) / Math.PI;
  return { x, y, rotate };
}

/* Rolling digits: a formatted value whose digits turn like an odometer's, the way the value moved. */

type Part = { key: string; digit: number } | { key: string; text: string };
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const isDigit = (char: string) => char >= "0" && char <= "9";
const out = [...easings.out] as [number, number, number, number];
const wheelSpring = physicalSpring(0.26);
/** How far the wheel's window reaches past the line box, where a turning digit fades out. */
const FEATHER = "0.2em";

/** Digits are keyed by place value and the marks between them by the place they follow, so 950 to 1,000 opens a column and a comma while the rest roll. */
function partsOf(number: string): Part[] {
  const chars = [...number];
  let place = chars.filter(isDigit).length;
  return chars.map((char): Part => (isDigit(char) ? { key: `d${--place}`, digit: Number(char) } : { key: `g${place}${char}`, text: char }));
}

/* A new column opens its width while it rises the way the value moved; a leaving one closes. */
const slot: Variants = {
  enter: (dir: number) => ({ width: 0, opacity: 0, y: `${dir * 0.3}em` }),
  center: { width: "auto", opacity: 1, y: 0, transition: { width: springs.glide, opacity: { duration: durations.fast }, y: springs.snap } },
  exit: (dir: number) => ({ width: 0, opacity: 0, y: `${dir * -0.3}em`, transition: { width: springs.glide, y: { duration: durations.fast, ease: out }, opacity: { duration: durations.instant } } }),
};
/* Reduced motion: a short fade, no travel. */
const still: Variants = {
  enter: { width: "auto", opacity: 0, y: 0 },
  center: { width: "auto", opacity: 1, y: 0, transition: { duration: durations.instant } },
  exit: { width: 0, opacity: 0, transition: { duration: 0 } },
};

const rowStyle: CSSProperties = { display: "inline-flex", alignItems: "center", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" };
const textStyle: CSSProperties = { display: "inline-block", overflowX: "clip", whiteSpace: "pre" };
// The wheel's window reaches a little past the line box and feathers out, so a turning digit fades at its edge.
const columnStyle: CSSProperties = {
  position: "relative",
  display: "inline-block",
  overflowY: "clip",
  marginBlock: `-${FEATHER}`,
  paddingBlock: FEATHER,
  maskImage: `linear-gradient(to bottom, transparent, var(--kiln-ink) calc(${FEATHER} * 1.5), var(--kiln-ink) calc(100% - ${FEATHER} * 1.5), transparent)`,
};
const glyphStyle: CSSProperties = { position: "absolute", left: 0, right: 0, top: FEATHER, textAlign: "center" };

/** One digit on a wheel: its distance from the wheel position sets where it sits, how clear it is and whether it shows. */
function Glyph({ position, digit }: { position: MotionValue<number>; digit: number }) {
  const offset = (current: number) => ((((digit - current) % 10) + 15) % 10) - 5;
  const y = useTransform(position, (current) => `${offset(current) * 1.05}em`);
  const opacity = useTransform(position, (current) => Math.max(0, 1 - Math.abs(offset(current)) ** 1.5 * 1.1));
  const visibility = useTransform(position, (current) => (Math.abs(offset(current)) >= 1 ? "hidden" : "visible"));
  return <motion.span style={{ ...glyphStyle, y, opacity, visibility }}>{digit}</motion.span>;
}

/** An odometer wheel: it turns the way the value moved, wraps 9 to 0, and retargets mid spin while a drag keeps it busy. */
function Wheel({ digit, dir, reduce }: { digit: number; dir: number; reduce: boolean }) {
  const position = useMotionValue(digit);
  const wheel = useRef({ digit, target: digit });
  useLayoutEffect(() => {
    const state = wheel.current;
    if (state.digit === digit) return;
    state.target += dir > 0 ? (digit - state.digit + 10) % 10 : -((state.digit - digit + 10) % 10);
    state.digit = digit;
    if (reduce) position.jump(state.target);
    else animate(position, state.target, wheelSpring);
  }, [digit, dir, position, reduce]);
  return (
    <>
      <span style={{ visibility: "hidden" }}>0</span>
      {DIGITS.map((d) => (
        <Glyph key={d} position={position} digit={d} />
      ))}
    </>
  );
}

export interface RollingDigitsProps {
  /** The number shown, which sets the way the digits turn. */
  value: number;
  /** The same number as text, e.g. "$1,250" or "72.5". */
  text: string;
  /** Reduced motion: digits swap with a short fade instead of turning. */
  reduce: boolean;
}

/**
 * A formatted value whose digits roll the way it moved. Decorative: the control's aria-valuetext carries the value.
 * Digits read left to right in every language; the currency or unit around them stands where its own script puts it.
 */
export function RollingDigits({ value, text, reduce }: RollingDigitsProps) {
  const [trail, setTrail] = useState({ value, dir: 1 });
  if (trail.value !== value) setTrail({ value, dir: value > trail.value ? 1 : -1 });
  const dir = trail.value === value ? trail.dir : value > trail.value ? 1 : -1;
  const { before, number, after } = splitNumber(text);
  const row = (parts: Part[]) => (
    <AnimatePresence initial={false} custom={dir}>
      {parts.map((part) => (
        <motion.span key={part.key} custom={dir} variants={reduce ? still : slot} initial="enter" animate="center" exit="exit" style={"digit" in part ? columnStyle : textStyle}>
          {"digit" in part ? <Wheel digit={part.digit} dir={dir} reduce={reduce} /> : part.text}
        </motion.span>
      ))}
    </AnimatePresence>
  );
  const around = (part: string) => row(part ? [{ key: part, text: part }] : []);
  return (
    <span dir="auto" style={rowStyle}>
      {around(before)}
      <span dir="ltr" style={rowStyle}>
        {row(partsOf(number))}
      </span>
      {around(after)}
    </span>
  );
}
