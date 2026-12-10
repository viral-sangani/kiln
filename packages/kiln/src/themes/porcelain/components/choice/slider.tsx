/*!
 * Kiln · Porcelain · Slider
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/slider/slider.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from Arc (https://github.com/kuratlielia/uiarc), registry/components/range-histogram-slider/range-histogram-slider.tsx @ 8302b52. Copyright (c) 2026 Elia Kuratli.
 * Changed for Kiln: tokens and utilities instead of the CSS modules; the two sliders merged into one, with the
 * histogram as an option; Kiln's API (native props, `aria-label` for a slider without a visible label, `bubble`);
 * pointer focus no longer shows the keyboard ring; the shared reduced-motion hook and helpers.
 */
"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { AnimatePresence, animate, motion, useMotionValue, useTransform, type MotionStyle, type MotionValue, type Variants } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { clamp, decimalsOf, isFocusVisible, rubberBand } from "../../../../core/controls.js";

export type SliderValue = number | [number, number];

export interface SliderMark {
  /** Where the mark sits, in the slider's units, e.g. 50. */
  value: number;
  /** Printed under the track, e.g. "50%". A labelled mark is also a shortcut: pressing it moves the nearest thumb there. */
  label?: string;
}

export type SliderBubble = "auto" | "always" | "never";

export interface SliderProps<T extends SliderValue = number> extends Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "children"> {
  /** The visible label, e.g. "Volume". Range thumbs are named from it ("Price, minimum") unless `thumbLabels` says otherwise. */
  label?: ReactNode;
  /** A number for one thumb, a pair for a range, when you control it: `40` or `[120, 480]`. */
  value?: T;
  /** The starting value when uncontrolled. A pair makes it a range slider: `[120, 480]`. */
  defaultValue?: T;
  /** Called on every step while dragging or pressing keys, with a number or a pair. */
  onValueChange?: (value: T) => void;
  /** Called once a drag is released or a key changes the value: for work too heavy for every step, like a fetch. */
  onValueCommit?: (value: T) => void;
  /** The lowest value (default 0). */
  min?: number;
  /** The highest value (default 100). */
  max?: number;
  /** The grid values snap to (default 1), e.g. 0.5 or 25. */
  step?: number;
  /** How far Page Up, Page Down and Shift with an arrow move. Defaults to a tenth of the range, or one histogram bar. */
  largeStep?: number;
  /** Ticks on the track: `[0, 25, 50, 75, 100]`, or with labels: `[{ value: 0, label: "Off" }, { value: 100, label: "Max" }]`. */
  marks?: (number | SliderMark)[];
  /** Range only: how close the thumbs may get, in steps (default 0, so they may meet). */
  minStepsBetweenThumbs?: number;
  /** Turns a value into the text shown and read out, e.g. `(v) => `$${v}`` or `(v) => `${v}%``. */
  format?: (value: number) => string;
  /** Shows the value (or "low – high") beside the label. Default true. */
  showValue?: boolean;
  /** The value bubble over the thumb: while dragging or keyboard focused (auto, default), always, or never. */
  bubble?: SliderBubble;
  /** Accessible names for the two range thumbs, e.g. `["Minimum price", "Maximum price"]`. */
  thumbLabels?: [string, string];
  /** Raw data values to count into a histogram behind the track, e.g. every listing's nightly price. Bars in range light up. */
  histogram?: number[];
  /** How many bars the histogram draws (default 32). */
  histogramBins?: number;
  /** Content before the track, such as a quiet volume icon. */
  start?: ReactNode;
  /** Content after the track, such as a loud volume icon. */
  end?: ReactNode;
  /** Posts the value with a form: one hidden input per thumb, both with this name. */
  name?: string;
  /** Greys the slider out and ignores input. */
  disabled?: boolean;
  /** Names the slider when there is no visible label, e.g. "Volume". */
  "aria-label"?: string;
}

type Drag = { pointer: number; index: number | null; grab: number; x: number; raw: number; samples: { t: number; p: number }[] };
type Part = { key: string; digit: number } | { key: string; text: string };

/** Motion drops velocity on time-defined springs, so whatever a gesture hands off to runs as stiffness and damping.
 *  Positions are percentages of the track, so the rest thresholds sit far below a pixel. */
const physical = (visualDuration: number) => {
  const root = (2 * Math.PI) / (visualDuration * 1.2);
  return { type: "spring" as const, stiffness: root * root, damping: 2 * root, restDelta: 0.002, restSpeed: 0.02 };
};
const thumbSpring = physical(0.26);
const kickSpring = physical(0.42);
/** Pixels of rubber-band travel past a limit, the speed of a key press at a limit, and the step size release momentum may pick. */
const STRETCH = 9;
const BUMP_PX = 150;
const SNAP_PX = 12;
/** Where a release is heading, from a scroll-like deceleration, in the units of the velocity. */
const project = (velocity: number) => velocity * 0.099;
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const isDigit = (char: string) => char >= "0" && char <= "9";
const out = [...easings.out] as [number, number, number, number];

/** Counts values into equal bars between `min` and `max`; the last bar keeps `max` itself. */
function countBins(data: number[], min: number, max: number, bins: number) {
  const counts = new Array<number>(bins).fill(0);
  const width = (max - min) / bins || 1;
  for (const item of data) if (item >= min && item <= max) counts[Math.min(bins - 1, Math.floor((item - min) / width))]!++;
  return counts;
}

/** Digits are keyed by place value and the text around them by side, so $950 to $1,000 opens a column and a comma while the rest roll. */
function partsOf(text: string): Part[] {
  const chars = [...text];
  const first = chars.findIndex(isDigit);
  const last = chars.length - 1 - [...chars].reverse().findIndex(isDigit);
  let place = chars.filter(isDigit).length;
  return chars.map((char, index): Part => {
    if (first < 0 || index < first) return { key: `p${index}${char}`, text: char };
    if (index > last) return { key: `s${chars.length - index}${char}`, text: char };
    if (isDigit(char)) return { key: `d${--place}`, digit: Number(char) };
    return { key: `g${place}${char}`, text: char };
  });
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

/** One digit on a wheel: its distance from the wheel position sets where it sits, how clear it is and whether it shows. */
function Glyph({ position, digit }: { position: MotionValue<number>; digit: number }) {
  const offset = (current: number) => ((((digit - current) % 10) + 15) % 10) - 5;
  const y = useTransform(position, (current) => `${offset(current) * 1.05}em`);
  const opacity = useTransform(position, (current) => Math.max(0, 1 - Math.abs(offset(current)) ** 1.5 * 1.1));
  const visibility = useTransform(position, (current) => (Math.abs(offset(current)) >= 1 ? "hidden" : "visible"));
  return (
    <motion.span className="absolute inset-x-0 top-[var(--feather)] text-center" style={{ y, opacity, visibility }}>
      {digit}
    </motion.span>
  );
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
    else animate(position, state.target, thumbSpring);
  }, [digit, dir, position, reduce]);
  return (
    <>
      <span className="invisible">0</span>
      {DIGITS.map((d) => (
        <Glyph key={d} position={position} digit={d} />
      ))}
    </>
  );
}

// The wheel's window reaches a little past the line box and feathers out, so a turning digit fades at its edge.
const column =
  "relative inline-block overflow-y-clip [--feather:0.2em] -my-[var(--feather)] py-[var(--feather)] [mask-image:linear-gradient(to_bottom,transparent,var(--kiln-ink)_calc(var(--feather)*1.5),var(--kiln-ink)_calc(100%-var(--feather)*1.5),transparent)]";

/** A formatted value whose digits roll the way it moved. Decorative: the thumb's aria-valuetext carries the value. */
function Digits({ value, text, reduce }: { value: number; text: string; reduce: boolean }) {
  const [trail, setTrail] = useState({ value, dir: 1 });
  if (trail.value !== value) setTrail({ value, dir: value > trail.value ? 1 : -1 });
  const dir = trail.value === value ? trail.dir : value > trail.value ? 1 : -1;
  return (
    <span className="inline-flex items-center whitespace-nowrap tabular-nums">
      <AnimatePresence initial={false} custom={dir}>
        {partsOf(text).map((part) => (
          <motion.span
            key={part.key}
            custom={dir}
            variants={reduce ? still : slot}
            initial="enter"
            animate="center"
            exit="exit"
            className={"digit" in part ? column : "inline-block overflow-x-clip whitespace-pre"}
          >
            {"digit" in part ? <Wheel digit={part.digit} dir={dir} reduce={reduce} /> : part.text}
          </motion.span>
        ))}
      </AnimatePresence>
    </span>
  );
}

interface ThumbProps {
  index: number;
  shown: MotionValue<number>;
  value: number;
  text: string;
  low: number;
  high: number;
  name?: string;
  labelledBy?: string;
  active: boolean;
  lifted: boolean;
  /** Moved with the keyboard since it took focus: the ring shows even when a pointer focused it first. */
  keyboard: boolean;
  bubble: boolean;
  guide: boolean;
  disabled: boolean;
  reduce: boolean;
  onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
  onFocus: (event: FocusEvent<HTMLDivElement>) => void;
  onBlur: () => void;
}

const bubbleIn = { opacity: 0, scale: 0.6, y: 6 };
const bubbleRest = { opacity: 1, scale: 1, y: 0 };
const bubbleOut = { opacity: 0, scale: 0.8, y: 4, transition: { duration: durations.instant, ease: out } };

/** A thumb rides a layer as wide as the track, so a percentage transform places it without measuring. */
function Thumb({ index, shown, value, text, low, high, name, labelledBy, active, lifted, keyboard, bubble, guide, disabled, reduce, onKeyDown, onFocus, onBlur }: ThumbProps) {
  const x = useTransform(shown, (at) => `${at - 100}%`);
  return (
    <motion.div className="absolute inset-0" style={{ x, zIndex: active ? 2 : 1 }}>
      {/* While a thumb is held over a histogram, a hairline rises from it to show exactly where the range cuts. */}
      {guide && (
        <span
          aria-hidden
          className={`absolute bottom-1/2 right-0 h-[calc(4rem+50%+4px)] w-px translate-x-1/2 origin-bottom bg-ink/40 ${reduce ? "" : "transition-[opacity,scale] duration-200"} ${
            lifted ? "opacity-100" : "scale-y-50 opacity-0"
          }`}
        />
      )}
      <motion.div
        role="slider"
        data-thumb=""
        data-index={index}
        tabIndex={disabled ? -1 : 0}
        aria-label={name}
        aria-labelledby={name ? undefined : labelledBy}
        aria-valuemin={low}
        aria-valuemax={high}
        aria-valuenow={value}
        aria-valuetext={text}
        aria-orientation="horizontal"
        aria-disabled={disabled || undefined}
        data-keyboard={keyboard || undefined}
        initial={false}
        animate={{ scale: lifted ? 1.16 : 1 }}
        transition={reduce ? { duration: 0 } : springs.snap}
        onKeyDown={onKeyDown}
        onFocus={onFocus}
        onBlur={onBlur}
        className={`pointer-events-auto absolute right-0 top-1/2 size-5 -translate-y-1/2 translate-x-1/2 rounded-full bg-on-spotlight shadow-button outline-none ring-1 ring-ink/15 after:absolute after:-inset-1 after:rounded-full after:content-[''] focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page data-keyboard:ring-2 data-keyboard:ring-signal data-keyboard:ring-offset-2 data-keyboard:ring-offset-page ${
          disabled ? "cursor-not-allowed" : lifted ? "cursor-grabbing" : "cursor-grab"
        }`}
      />
      {/* The bubble centres on the thumb until it would pass the slider's edge, then holds there: --at is the thumb's
          place in percent of the track and cqw measures the track, so the clamp needs no measuring. */}
      <motion.span
        aria-hidden
        className="pointer-events-none absolute bottom-[calc(50%+18px)] right-0 flex [--edge:10px] [--x:calc(var(--at,0)*1cqw)] [translate:clamp(calc(100%-var(--edge)-var(--x)),50%,calc(100cqw+var(--edge)-var(--x)))_0] pointer-coarse:bottom-[calc(50%+28px)]"
        style={{ "--at": shown } as MotionStyle}
      >
        <AnimatePresence>
          {bubble && (
            <motion.span
              key="bubble"
              initial={reduce ? { opacity: 0 } : bubbleIn}
              animate={bubbleRest}
              exit={reduce ? { opacity: 0, transition: { duration: durations.instant } } : bubbleOut}
              transition={reduce ? { duration: durations.instant } : { ...springs.snap, opacity: { duration: durations.fast } }}
              className="inline-flex h-7 origin-bottom items-center whitespace-nowrap rounded-full bg-contrast px-2.5 text-label font-medium leading-5 text-on-contrast shadow-floating"
            >
              <Digits value={value} text={text} reduce={reduce} />
            </motion.span>
          )}
        </AnimatePresence>
      </motion.span>
    </motion.div>
  );
}

/**
 * A value or a range on a track. The thumb follows the pointer one to one, stretches a little past its limits and
 * settles on the step grid with the release's speed; pressing the track springs the nearest thumb there. A bubble with
 * rolling digits rides the thumb while it is dragged or keyboard focused. Arrows, Shift with an arrow, Page Up, Page
 * Down, Home and End work as on a native range input. For a short scale of named levels, use Step slider instead.
 */
export function Slider<T extends SliderValue = number>({
  label,
  value,
  defaultValue,
  onValueChange,
  onValueCommit,
  min = 0,
  max = 100,
  step: stepProp = 1,
  largeStep,
  marks,
  minStepsBetweenThumbs = 0,
  format,
  showValue = true,
  bubble: bubbleMode = "auto",
  thumbLabels,
  histogram,
  histogramBins = 32,
  start,
  end,
  name,
  disabled = false,
  "aria-label": ariaLabel,
  className = "",
  ...rest
}: SliderProps<T>) {
  const reduce = useReduceMotion();
  const labelId = useId();
  const step = stepProp > 0 ? stepProp : 1;
  const span = max - min || 1;
  const isRange = Array.isArray(value ?? defaultValue);
  const toArray = (input: SliderValue | undefined): number[] =>
    input === undefined ? (isRange ? [min, max] : [min]) : Array.isArray(input) ? [input[0], input[1]] : [input];
  const [internal, setInternal] = useState(() => toArray(defaultValue));
  const values = value === undefined ? internal : toArray(value);
  const decimals = Math.max(decimalsOf(step), decimalsOf(min));
  const formatValue = format ?? ((input: number) => input.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }));
  const gap = isRange ? minStepsBetweenThumbs * step : 0;
  const bins = histogram ? Math.max(1, Math.round(histogramBins)) : 0;
  const binSpan = bins ? span / bins : 0;
  const counts = useMemo(() => (histogram ? countBins(histogram, min, max, bins) : []), [histogram, min, max, bins]);
  const tallest = Math.max(1, ...counts);

  const pct = (input: number) => ((input - min) / span) * 100;
  const valueAt = (percent: number) => min + (percent / 100) * span;
  const snap = (input: number) => Number((min + Math.round((input - min) / step) * step).toFixed(decimals));
  const lowOf = (index: number, current: number[]) => (index === 1 ? current[0]! + gap : min);
  const highOf = (index: number, current: number[]) => (index === 0 && isRange ? current[1]! - gap : max);
  const settle = (index: number, input: number, current: number[]) => clamp(snap(clamp(input, min, max)), lowOf(index, current), highOf(index, current));

  const trackRef = useRef<HTMLDivElement>(null);
  const thumbsRef = useRef<HTMLDivElement>(null);
  const latest = useRef(values);
  const goal = useRef(values.map(pct));
  const drag = useRef<Drag | null>(null);
  const lingerTimer = useRef<number | undefined>(undefined);
  const [dragging, setDragging] = useState<number | null>(null);
  const [keyFocus, setKeyFocus] = useState<number | null>(null);
  const [linger, setLinger] = useState<number | null>(null);
  const [lastActive, setLastActive] = useState(isRange ? 1 : 0);

  // Each thumb is a committed position plus a catch-up offset: a pressed track springs the offset to zero while the
  // pointer moves the position one to one, so the thumb glides to the finger and never lags behind it.
  const pos0 = useMotionValue(pct(values[0]!));
  const pos1 = useMotionValue(pct(values[1] ?? values[0]!));
  const lag0 = useMotionValue(0);
  const lag1 = useMotionValue(0);
  const shown0 = useTransform(() => pos0.get() + lag0.get());
  const shown1 = useTransform(() => pos1.get() + lag1.get());
  // One clip reveals the fill, its ticks and the lit histogram bars, so all of them cut at the thumb on the same frame.
  const clipPath = useTransform(() => {
    const from = isRange ? clamp(shown0.get(), 0, 100) : 0;
    const to = clamp((isRange ? shown1 : shown0).get(), 0, 100);
    return `inset(0 ${(100 - to).toFixed(3)}% 0 ${from.toFixed(3)}%)`;
  });
  const thumbs = [
    { pos: pos0, lag: lag0, shown: shown0 },
    { pos: pos1, lag: lag1, shown: shown1 },
  ];

  const emit = (next: number[]) => (isRange ? [next[0], next[1]] : next[0]) as T;
  function commit(index: number, next: number) {
    const current = latest.current;
    if (current[index] === next) return;
    const updated = current.map((item, at) => (at === index ? next : item));
    latest.current = updated;
    if (value === undefined) setInternal(updated);
    onValueChange?.(emit(updated));
  }

  // Values that arrive from outside a drag (keys, props, a pressed mark) spring the thumb to their place.
  useLayoutEffect(() => {
    latest.current = values;
    values.forEach((item, index) => {
      const target = pct(item);
      const thumb = thumbs[index]!;
      if (drag.current?.index === index || goal.current[index] === target) return;
      goal.current[index] = target;
      const from = thumb.pos.get() + thumb.lag.get();
      thumb.lag.jump(0);
      thumb.pos.jump(from);
      if (reduce) thumb.pos.jump(target);
      else animate(thumb.pos, target, thumbSpring);
    });
  });
  useEffect(() => () => window.clearTimeout(lingerTimer.current), []);

  const thumbNode = (index: number) => thumbsRef.current?.querySelector<HTMLElement>(`[data-index="${index}"]`);
  /** A pointer focuses the thumb without the keyboard ring or the bubble (focusVisible is newer than the DOM types). */
  function focusFromPointer(index: number) {
    const node = thumbNode(index);
    if (!node || document.activeElement === node) return;
    node.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
  }
  const trackWidth = () => trackRef.current?.getBoundingClientRect().width || 1;
  function nearest(at: number, current: number[]) {
    if (!isRange) return 0;
    const low = Math.abs(at - pct(current[0]!));
    const high = Math.abs(at - pct(current[1]!));
    return low === high ? (at < pct(current[0]!) ? 0 : 1) : low < high ? 0 : 1;
  }
  function holdBubble(index: number) {
    window.clearTimeout(lingerTimer.current);
    setLinger(index);
    lingerTimer.current = window.setTimeout(() => setLinger(null), 700);
  }

  /** Starts tracking one thumb. A press on the track springs it over from where it was; a grabbed thumb keeps its grab offset. */
  function begin(state: Drag, index: number, at: number, press: boolean) {
    const thumb = thumbs[index]!;
    const from = thumb.pos.get() + thumb.lag.get();
    state.index = index;
    state.grab = press ? 0 : at - from;
    thumb.lag.jump(0);
    thumb.pos.jump(from);
    setDragging(index);
    setLastActive(index);
    window.clearTimeout(lingerTimer.current);
    setLinger(null);
    focusFromPointer(index);
    if (press) follow(state, at, 0, true);
  }
  /** Puts the dragged thumb under the pointer, with resistance past its limits, and commits the stepped value under it. */
  function follow(state: Drag, at: number, time: number, press = false) {
    const index = state.index;
    if (index === null) return;
    const thumb = thumbs[index]!;
    const current = latest.current;
    const width = trackWidth();
    const raw = at - state.grab;
    const edge = clamp(raw, pct(lowOf(index, current)), pct(highOf(index, current)));
    const placed = reduce ? edge : edge + (rubberBand(((raw - edge) / 100) * width, STRETCH) / width) * 100;
    if (press && !reduce) {
      const from = thumb.pos.get();
      thumb.pos.jump(placed);
      thumb.lag.jump(from - placed);
      animate(thumb.lag, 0, thumbSpring);
    } else thumb.pos.set(placed);
    state.raw = raw;
    state.samples.push({ t: time, p: placed });
    if (state.samples.length > 6) state.samples.shift();
    commit(index, settle(index, valueAt(raw), current));
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (disabled || event.button !== 0 || !event.isPrimary) return;
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect) return;
    const at = ((event.clientX - rect.left) / (rect.width || 1)) * 100;
    const grabbed = (event.target as HTMLElement).closest<HTMLElement>("[data-thumb]");
    const current = latest.current;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const state: Drag = { pointer: event.pointerId, index: null, grab: 0, x: event.clientX, raw: at, samples: [] };
    drag.current = state;
    // Stacked range thumbs wait for the first movement to decide which one the pointer means.
    if (grabbed && isRange && current[1]! - current[0]! <= gap) {
      focusFromPointer(Number(grabbed.dataset.index));
      return;
    }
    begin(state, grabbed ? Number(grabbed.dataset.index) : nearest(at, current), at, !grabbed);
    state.samples = [{ t: event.timeStamp, p: thumbs[state.index ?? 0]!.pos.get() }];
  }
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const state = drag.current;
    if (!state || state.pointer !== event.pointerId) return;
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect) return;
    const at = ((event.clientX - rect.left) / (rect.width || 1)) * 100;
    if (state.index === null) {
      const dx = event.clientX - state.x;
      if (Math.abs(dx) < 2) return;
      begin(state, dx < 0 ? 0 : 1, at - (dx / (rect.width || 1)) * 100, false);
    }
    follow(state, at, event.timeStamp);
  }
  function onPointerEnd(event: PointerEvent<HTMLDivElement>) {
    const state = drag.current;
    if (!state || state.pointer !== event.pointerId) return;
    drag.current = null;
    const index = state.index;
    if (index === null) return;
    const thumb = thumbs[index]!;
    const current = latest.current;
    const width = trackWidth();
    // Velocity from the last few frames, in percent per second; a pointer that paused before letting go carries none.
    const samples = state.samples;
    const first = samples[0];
    const last = samples[samples.length - 1];
    const elapsed = last && first ? (last.t - first.t) / 1000 : 0;
    const velocity = (last && first && elapsed > 0.008 && event.timeStamp - last.t < 60 ? (last.p - first.p) / elapsed : 0) + thumb.lag.getVelocity();
    // On a coarse grid the release may carry the thumb one step further, never more.
    const stepPct = (step / span) * 100;
    const carry = event.type === "pointerup" && (stepPct / 100) * width >= SNAP_PX ? clamp(project(velocity), -stepPct, stepPct) : 0;
    const next = settle(index, valueAt(state.raw + carry), current);
    const from = thumb.pos.get() + thumb.lag.get();
    const target = pct(next);
    thumb.lag.jump(0);
    thumb.pos.jump(from);
    goal.current[index] = target;
    if (reduce) thumb.pos.jump(target);
    else animate(thumb.pos, target, { ...thumbSpring, velocity });
    commit(index, next);
    setDragging(null);
    holdBubble(index);
    onValueCommit?.(emit(latest.current));
  }

  function onKeyDown(index: number, event: KeyboardEvent<HTMLDivElement>) {
    if (disabled) return;
    const current = latest.current;
    const now = current[index]!;
    const large = largeStep ?? Math.max(step, snap(min + (binSpan || span / 10)) - min);
    const moves: Record<string, number> = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: large, PageDown: -large };
    let wanted: number;
    if (event.key === "Home") wanted = lowOf(index, current);
    else if (event.key === "End") wanted = highOf(index, current);
    else if (event.key in moves) wanted = now + (event.shiftKey && event.key.startsWith("Arrow") ? Math.sign(moves[event.key]!) * large : moves[event.key]!);
    else return;
    event.preventDefault();
    setKeyFocus(index);
    setLastActive(index);
    const next = settle(index, wanted, current);
    // At a limit the thumb strains toward the press and springs home, so the key still answers.
    if (next === now) {
      const toward = Math.sign(wanted - now);
      if (toward && !reduce) animate(thumbs[index]!.pos, goal.current[index]!, { ...kickSpring, velocity: ((toward * BUMP_PX) / trackWidth()) * 100 });
      return;
    }
    commit(index, next);
    onValueCommit?.(emit(latest.current));
  }

  function jumpTo(target: number) {
    if (disabled) return;
    const current = latest.current;
    const index = nearest(pct(target), current);
    const next = settle(index, target, current);
    setLastActive(index);
    focusFromPointer(index);
    if (next === current[index]) return;
    commit(index, next);
    onValueCommit?.(emit(latest.current));
  }

  const markList = (marks ?? []).map((m) => (typeof m === "number" ? ({ value: m } as SliderMark) : m)).filter((m) => m.value >= min && m.value <= max);
  const ticks = markList.filter((m) => m.value > min && m.value < max);
  const labelled = markList.filter((m) => m.label);
  const inRange = (mark: number) => (isRange ? mark >= values[0]! && mark <= values[1]! : mark <= values[0]!);
  const base = typeof label === "string" ? label : (ariaLabel ?? "Range");
  const names = thumbLabels ?? [`${base}, minimum`, `${base}, maximum`];
  const bars = counts.map((count, i) => (
    <span key={i} className="min-w-0 flex-1 rounded-t-micro rounded-b-[1px]" style={{ height: `${count ? Math.max(4, (count / tallest) * 100) : 0}%` }} />
  ));

  return (
    <div
      {...rest}
      data-disabled={disabled || undefined}
      className={`flex w-full min-w-0 select-none flex-col gap-2 ${disabled ? "opacity-50" : ""} ${dragging !== null ? "cursor-grabbing" : ""} ${className}`}
    >
      {(label || showValue) && (
        <div className="flex min-w-0 items-baseline justify-between gap-4">
          {label ? (
            <span id={labelId} className="min-w-0 truncate text-body font-medium leading-5 tracking-[-0.006em] text-ink">
              {label}
            </span>
          ) : (
            <span />
          )}
          {/* The readout repeats each thumb's aria-valuetext, so screen readers skip it. */}
          {showValue && (
            <span aria-hidden className="inline-flex shrink-0 items-center gap-[0.3em] whitespace-nowrap text-body leading-5 tabular-nums text-ink-muted">
              <Digits value={values[0]!} text={formatValue(values[0]!)} reduce={reduce} />
              {isRange && (
                <>
                  <span className="text-ink-faint">–</span>
                  <Digits value={values[1]!} text={formatValue(values[1]!)} reduce={reduce} />
                </>
              )}
            </span>
          )}
        </div>
      )}
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center">
        {start && <div className="col-start-1 row-start-1 mr-3 flex text-ink-muted [&_svg]:size-4">{start}</div>}
        {/* The whole row takes the press; vertical pans still scroll the page on touch. */}
        <div
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onLostPointerCapture={onPointerEnd}
          onMouseDown={(e) => e.preventDefault()}
          className={`relative col-start-2 row-start-1 grid touch-pan-y [-webkit-tap-highlight-color:transparent] ${disabled ? "cursor-not-allowed" : "cursor-pointer"}`}
        >
          {bins > 0 && (
            // The chart and the track share an inset of half a thumb, so every bar sits over the values it counts.
            <div aria-hidden className="relative mx-2.5 mb-1 h-16">
              <div className="absolute inset-0 flex items-end gap-0.5 [&>span]:bg-rail-strong">{bars}</div>
              <motion.div className="absolute inset-0 flex items-end gap-0.5 [&>span]:bg-ink-muted" style={{ clipPath }}>
                {bars}
              </motion.div>
            </div>
          )}
          <div className="relative h-7">
            <div ref={trackRef} className="absolute inset-x-2.5 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-rail">
              {ticks.map((m) => (
                <span key={m.value} className="absolute top-1/2 size-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink/30" style={{ left: `${pct(m.value)}%` }} />
              ))}
              <motion.div className="absolute inset-0 rounded-full bg-contrast" style={{ clipPath }}>
                {ticks.map((m) => (
                  <span key={m.value} className="absolute top-1/2 size-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-on-contrast/60" style={{ left: `${pct(m.value)}%` }} />
                ))}
              </motion.div>
            </div>
            <div ref={thumbsRef} className="pointer-events-none absolute inset-y-0 inset-x-2.5 [container-type:inline-size]">
              {values.map((item, index) => (
                <Thumb
                  key={index}
                  index={index}
                  shown={thumbs[index]!.shown}
                  value={item}
                  text={formatValue(item)}
                  low={lowOf(index, values)}
                  high={highOf(index, values)}
                  name={isRange ? names[index] : label ? undefined : (ariaLabel ?? "Value")}
                  labelledBy={label ? labelId : undefined}
                  active={lastActive === index}
                  lifted={dragging === index}
                  keyboard={keyFocus === index}
                  bubble={bubbleMode === "always" || (bubbleMode === "auto" && (dragging === index || keyFocus === index || linger === index))}
                  guide={bins > 0}
                  disabled={disabled}
                  reduce={reduce}
                  onKeyDown={(event) => onKeyDown(index, event)}
                  onFocus={(event) => {
                    if (isFocusVisible(event.currentTarget)) setKeyFocus(index);
                  }}
                  onBlur={() => setKeyFocus((was) => (was === index ? null : was))}
                />
              ))}
            </div>
          </div>
        </div>
        {end && <div className="col-start-3 row-start-1 ml-3 flex text-ink-muted [&_svg]:size-4">{end}</div>}
        {labelled.length > 0 && (
          // Mark labels sit on their ticks; one at a limit keeps its outer edge inside the slider.
          <div aria-hidden className="relative col-start-2 row-start-2 mx-2.5 h-5 text-caption leading-5 tabular-nums text-ink-faint">
            {labelled.map((m) => (
              <span
                key={m.value}
                onClick={() => jumpTo(m.value)}
                style={{ left: `${pct(m.value)}%` }}
                className={`absolute top-0 whitespace-nowrap transition-colors duration-150 ${
                  m.value === min ? "-translate-x-2.5" : m.value === max ? "-translate-x-[calc(100%-10px)]" : "-translate-x-1/2"
                } ${inRange(m.value) ? "text-ink-muted" : ""} ${disabled ? "cursor-not-allowed" : "cursor-pointer hover:text-ink"}`}
              >
                {m.label}
              </span>
            ))}
          </div>
        )}
      </div>
      {name && values.map((item, index) => <input key={index} type="hidden" name={name} value={item} disabled={disabled} />)}
    </div>
  );
}
