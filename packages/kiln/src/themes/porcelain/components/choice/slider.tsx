/*!
 * Kiln · Porcelain · Slider
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/slider/slider.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from Arc (https://github.com/kuratlielia/uiarc), registry/components/range-histogram-slider/range-histogram-slider.tsx @ 8302b52. Copyright (c) 2026 Elia Kuratli.
 * Also from Arc (https://github.com/kuratlielia/uiarc), registry/components/elastic-slider/elastic-slider.tsx @ 8302b52. Copyright (c) 2026 Elia Kuratli.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/range-slider.tsx, range-slider-inline.tsx, range-slider-fluid.tsx, range-slider-wave.tsx and range-slider-bubble.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: tokens and utilities instead of the CSS modules; the two sliders merged into one, with the
 * histogram as an option; Kiln's API (native props, `aria-label` for a slider without a visible label, `bubble`);
 * pointer focus no longer shows the keyboard ring; the shared reduced-motion hook and helpers. Arc's elastic slider
 * is the `elastic` option (a band that stretches past either end, detents at marks, a tag that trails the thumb) and
 * beUI's bubble slider lends that tag its lean and squash. beUI's range, inline, fluid and wave sliders are the
 * `inset`, `fluid` and `wave` variants, on the same keyboard, pointer physics and form support; each gets a visible
 * focus ring and a name, which some lacked.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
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
import { AnimatePresence, animate, motion, useMotionValue, useSpring, useTransform, useVelocity, type MotionStyle, type MotionValue } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { clamp, decimalsOf, fillLabel, isFocusVisible, rubberBand } from "../../../../core/controls.js";
import { RollingDigits, physicalSpring, releaseVelocity } from "../../../../core/sliders.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { FormValue, useFieldsetDisabled, useFormReset } from "../../../../core/form-fields.js";

export type SliderValue = number | [number, number];

export interface SliderMark {
  /** Where the mark sits, in the slider's units, e.g. 50. */
  value: number;
  /** Printed under the track, e.g. "50%". A labelled mark is also a shortcut: pressing it moves the nearest thumb there. */
  label?: string;
}

export type SliderBubble = "auto" | "always" | "never";

/** track: a thin track with round thumbs. inset: a well with the label and value inside. fluid: a pill that fills. wave: bars that crest at the value. */
export type SliderVariant = "track" | "inset" | "fluid" | "wave";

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
  /** Shows the value (or "low – high") beside the label, or inside the well for `inset` and `fluid`. Default true. */
  showValue?: boolean;
  /** Track only: the value bubble over the thumb, while dragging or keyboard focused (auto, default), always, or never. */
  bubble?: SliderBubble;
  /** Accessible names for the two range thumbs, e.g. `["Minimum price", "Maximum price"]`. */
  thumbLabels?: [string, string];
  /** Track only: raw data values to count into a histogram behind the track, e.g. every listing's nightly price. Bars in range light up. */
  histogram?: number[];
  /** How many bars the histogram draws (default 32). */
  histogramBins?: number;
  /**
   * How it looks: a thin track with round thumbs (`track`, the default); a 40 px well with the label and value inside
   * and a bar handle that parts around them (`inset`, for compact settings rows); a thumbless pill whose fill inverts
   * the text it covers (`fluid`, for volume or brightness); or bars that rise into a crest at the value (`wave`, for
   * audio). Inset, fluid and wave take one value: a range always uses the track.
   */
  variant?: SliderVariant;
  /**
   * Track only: makes the slider feel like rubber. Pulled past either end, the track stretches and snaps back with the
   * release; the thumb swells under the finger; the value tag trails the thumb and leans with its speed; and marks
   * become detents the thumb clicks into, e.g. `<Slider elastic marks={[0, 50, 100]} />`.
   */
  elastic?: boolean;
  /** Wave only: how many bars it draws (default 32). */
  bars?: number;
  /** Content before the track, such as a quiet volume icon. */
  start?: ReactNode;
  /** Content after the track, such as a loud volume icon. */
  end?: ReactNode;
  /** Posts the value under this name: one value per thumb, low first. A disabled slider posts nothing. */
  name?: string;
  /** The id of the form to post with, when the slider sits outside it. */
  form?: string;
  /** BCP 47 locale for the numbers it writes, e.g. "de-DE" for 2,5. Default "en-US". Ignored with `format`. */
  locale?: string;
  /** Greys the slider out and ignores input. */
  disabled?: boolean;
  /** Names the slider when there is no visible label, e.g. "Volume". */
  "aria-label"?: string;
  /** The words it writes itself, to translate them, e.g. `{ minimum: "{name}, Minimum" }`. `thumbLabels` wins. */
  labels?: Partial<SliderLabels>;
}

/** Every word Slider writes itself. */
export interface SliderLabels {
  /** Names a one-thumb slider with no label or `aria-label`: "Value". */
  value: string;
  /** Names a range with no label or `aria-label`, before the thumbs' names are made from it: "Range". */
  range: string;
  /** Names a range's low thumb; `{name}` is the slider's: "{name}, minimum". */
  minimum: string;
  /** Names a range's high thumb: "{name}, maximum". */
  maximum: string;
}

const DEFAULT_LABELS: SliderLabels = {
  value: "Value",
  range: "Range",
  minimum: "{name}, minimum",
  maximum: "{name}, maximum",
};

type Drag = { pointer: number; index: number | null; grab: number; x: number; raw: number; samples: { t: number; p: number }[]; detent: number | null; touch: boolean };

/** The props that make one element the slider a screen reader and the keyboard use: a thumb, or a variant's whole surface. */
type SliderAria = {
  role: "slider";
  "data-index": number;
  tabIndex: number;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-valuemin": number;
  "aria-valuemax": number;
  "aria-valuenow": number;
  "aria-valuetext": string;
  "aria-orientation": "horizontal";
  "aria-disabled"?: true;
  "data-keyboard"?: true;
  onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
  onFocus: (event: FocusEvent<HTMLDivElement>) => void;
  onBlur: () => void;
};

/** Positions are percentages of the track, so the rest thresholds sit far below a pixel. */
const thumbSpring = physicalSpring(0.26);
const kickSpring = physicalSpring(0.42);
/** The elastic band lets go with more life than anything else here: it is the one thing the user threw. Its unit is px. */
const snapBack = physicalSpring(0.5, 0.42, 0.05);
/** Pixels of rubber-band travel past a limit, the speed of a key press at a limit, and the step size release momentum may pick. */
const STRETCH = 9;
const BUMP_PX = 150;
const SNAP_PX = 12;
/** Elastic: how far the band may stretch, the reach of a detent, and how hard a key press at an end hits the wall, in px. */
const BAND_STRETCH = 26;
const DETENT_PX = 7;
const BAND_BUMP = 260;
/** The elastic tag: how loosely it trails, and the speed (percent of the track per second) that leans it all the way. */
const TRAIL = { stiffness: 420, damping: 30, mass: 0.7 };
const TILT = { stiffness: 260, damping: 22, mass: 0.4 };
const FULL_TILT = 320;
/** Wave: how wide the crest is, in bars. */
const SPREAD = 2.6;
/** Where a release is heading, from a scroll-like deceleration, in the units of the velocity. */
const project = (velocity: number) => velocity * 0.099;
const out = [...easings.out] as [number, number, number, number];
/** A variant's surface takes the press; its well shows the focus ring, as the surface fills it. */
const SURFACE_RING =
  "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-signal has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-page has-[[data-keyboard]]:ring-2 has-[[data-keyboard]]:ring-signal has-[[data-keyboard]]:ring-offset-2 has-[[data-keyboard]]:ring-offset-page";

/** Counts values into equal bars between `min` and `max`; the last bar keeps `max` itself. */
function countBins(data: number[], min: number, max: number, bins: number) {
  const counts = new Array<number>(bins).fill(0);
  const width = (max - min) / bins || 1;
  for (const item of data) if (item >= min && item <= max) counts[Math.min(bins - 1, Math.floor((item - min) / width))]!++;
  return counts;
}

interface ThumbProps {
  shown: MotionValue<number>;
  /** The elastic band's stretch in px, signed by side. */
  over: MotionValue<number>;
  value: number;
  text: string;
  aria: SliderAria;
  active: boolean;
  lifted: boolean;
  bubble: boolean;
  guide: boolean;
  elastic: boolean;
  disabled: boolean;
  reduce: boolean;
}

const bubbleIn = { opacity: 0, scale: 0.6, y: 6 };
const bubbleRest = { opacity: 1, scale: 1, y: 0 };
const bubbleOut = { opacity: 0, scale: 0.8, y: 4, transition: { duration: durations.instant, ease: out } };

/** A thumb rides a layer as wide as the track, so a percentage transform places it without measuring. */
function Thumb({ shown, over, value, text, aria, active, lifted, bubble, guide, elastic, disabled, reduce }: ThumbProps) {
  const lensSkin = useSkin("lens", "thumb");
  const lens = useRef<HTMLDivElement>(null);
  const x = useTransform(shown, (at) => `${at - 100}%`);
  // While the elastic band stretches, a thumb rides the point of the band it sits on.
  const shift = useTransform(() => {
    const pull = over.get();
    const at = clamp(shown.get(), 0, 100) / 100;
    return pull < 0 ? pull * (1 - at) : pull * at;
  });
  // The elastic tag trails the thumb on a soft spring, leans into the way it moves and squashes with the speed.
  const sway = elastic && !reduce;
  const trailed = useSpring(shown, TRAIL);
  const tagAt = sway ? trailed : shown;
  const tagX = useTransform(tagAt, (at) => `${at - 100}%`);
  const lean = useSpring(useTransform(useVelocity(trailed), [-FULL_TILT, 0, FULL_TILT], [1, 0, -1], { clamp: true }), TILT);
  const rotate = useTransform(lean, (v) => v * 12);
  const scaleX = useTransform(lean, (v) => 1 + Math.abs(v) * 0.16);
  const scaleY = useTransform(lean, (v) => 1 - Math.abs(v) * 0.1);
  return (
    <>
      <motion.div className="absolute inset-0" style={{ x, zIndex: active ? 2 : 1 }} onUpdate={lensSkin?.moved && (() => lens.current && lensSkin.moved?.(lens.current))}>
        <motion.div className="absolute inset-0" style={elastic ? { x: shift } : undefined}>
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
            {...lensSkin?.host}
            ref={lens}
            {...aria}
            data-thumb=""
            initial={false}
            animate={lensSkin && !reduce ? { scaleX: lifted ? 1.55 : 1, scaleY: lifted ? 1.24 : 1 } : { scale: lifted ? (elastic ? 1.28 : 1.16) : 1 }}
            transition={reduce ? { duration: 0 } : springs.snap}
            className={`pointer-events-auto absolute right-0 top-1/2 size-5 -translate-y-1/2 translate-x-1/2 rounded-full bg-on-spotlight shadow-button outline-none ring-1 ring-ink/15 after:absolute after:-inset-1 after:rounded-full after:content-[''] focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page data-keyboard:ring-2 data-keyboard:ring-signal data-keyboard:ring-offset-2 data-keyboard:ring-offset-page ${
              disabled ? "cursor-not-allowed" : lifted ? "cursor-grabbing" : "cursor-grab"
            }`}
          >{lensSkin?.layer}</motion.div>
        </motion.div>
      </motion.div>
      {/* The bubble centres on the thumb until it would pass the slider's edge, then holds there: --at is the thumb's
          place in percent of the track and cqw measures the track, so the clamp needs no measuring. */}
      <motion.div aria-hidden className="pointer-events-none absolute inset-0" style={{ x: tagX, zIndex: active ? 4 : 3 }}>
        <motion.span
          className="pointer-events-none absolute bottom-[calc(50%+18px)] right-0 flex [--edge:10px] [--x:calc(var(--at,0)*1cqw)] [translate:clamp(calc(100%-var(--edge)-var(--x)),50%,calc(100cqw+var(--edge)-var(--x)))_0] pointer-coarse:bottom-[calc(50%+28px)]"
          style={{ "--at": tagAt, x: elastic ? shift : 0 } as MotionStyle}
        >
          <AnimatePresence>
            {bubble && (
              <motion.span
                key="bubble"
                initial={reduce ? { opacity: 0 } : bubbleIn}
                animate={bubbleRest}
                exit={reduce ? { opacity: 0, transition: { duration: durations.instant } } : bubbleOut}
                transition={reduce ? { duration: durations.instant } : { ...springs.snap, opacity: { duration: durations.fast } }}
                style={sway ? { rotate, scaleX, scaleY } : undefined}
                className={`inline-flex h-7 items-center whitespace-nowrap rounded-full bg-contrast px-2.5 text-label font-medium leading-5 text-on-contrast shadow-floating ${sway ? "origin-[50%_130%]" : "origin-bottom"}`}
              >
                <RollingDigits value={value} text={text} reduce={reduce} />
              </motion.span>
            )}
          </AnimatePresence>
        </motion.span>
      </motion.div>
    </>
  );
}

/**
 * A value or a range on a track. The thumb follows the pointer one to one, stretches a little past its limits and
 * settles on the step grid with the release's speed; pressing the track springs the nearest thumb there. A bubble with
 * rolling digits rides the thumb while it is dragged or keyboard focused. Arrows, Shift with an arrow, Page Up, Page
 * Down, Home and End work as on a native range input. `elastic` makes it rubbery, and `variant` swaps the track for a
 * well with the label inside, a filling pill or a wave of bars. For a short scale of named levels, use Step slider.
 */
/** One thumb: `value`, `defaultValue` and `onValueChange` take a number, so `defaultValue={40}` is not the type `40`. */
export function Slider(props: SliderProps<number>): ReactNode;
/** Two thumbs: a pair, `[120, 480]`. */
export function Slider(props: SliderProps<[number, number]>): ReactNode;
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
  variant = "track",
  elastic = false,
  bars: barsProp = 32,
  start,
  end,
  name,
  form,
  locale = "en-US",
  disabled: disabledProp = false,
  "aria-label": ariaLabel,
  labels,
  className = "",
  ref,
  ...rest
}: SliderProps<T>): ReactNode {
  const t = { ...DEFAULT_LABELS, ...labels };
  const reduce = useReduceMotion();
  const labelId = useId();
  const step = stepProp > 0 ? stepProp : 1;
  const span = max - min || 1;
  const isRange = Array.isArray(value ?? defaultValue);
  const look: SliderVariant = isRange ? "track" : variant;
  const stretchy = elastic && look === "track";
  const toArray = (input: SliderValue | undefined): number[] =>
    input === undefined ? (isRange ? [min, max] : [min]) : Array.isArray(input) ? [input[0], input[1]] : [input];
  const [internal, setInternal] = useState(() => toArray(defaultValue));
  const values = value === undefined ? internal : toArray(value);
  const decimals = Math.max(decimalsOf(step), decimalsOf(min));
  const formatValue = format ?? ((input: number) => input.toLocaleString(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }));
  const gap = isRange ? minStepsBetweenThumbs * step : 0;
  const bins = histogram && look === "track" ? Math.max(1, Math.round(histogramBins)) : 0;
  const binSpan = bins ? span / bins : 0;
  const counts = useMemo(() => (histogram && bins ? countBins(histogram, min, max, bins) : []), [histogram, min, max, bins]);
  const tallest = Math.max(1, ...counts);

  // Rounded, as positions are written into the page and Node and browsers disagree in the last digits.
  const pct = (input: number) => Number((((input - min) / span) * 100).toFixed(4));
  const valueAt = (percent: number) => min + (percent / 100) * span;
  const snap = (input: number) => Number((min + Math.round((input - min) / step) * step).toFixed(decimals));
  const lowOf = (index: number, current: number[]) => (index === 1 ? current[0]! + gap : min);
  const highOf = (index: number, current: number[]) => (index === 0 && isRange ? current[1]! - gap : max);
  const settle = (index: number, input: number, current: number[]) => clamp(snap(clamp(input, min, max)), lowOf(index, current), highOf(index, current));
  const markList = (marks ?? []).map((m) => (typeof m === "number" ? ({ value: m } as SliderMark) : m)).filter((m) => m.value >= min && m.value <= max);

  const trackRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const disabled = useFieldsetDisabled(rootRef) || disabledProp;
  const setRoot = useMergedRefs(rootRef, ref);
  useFormReset(rootRef, () => {
    if (value !== undefined) return;
    const start = toArray(defaultValue);
    latest.current = start;
    setInternal(start);
  }, form);
  const controlRef = useRef<HTMLDivElement>(null);
  const latest = useRef(values);
  const goal = useRef(values.map(pct));
  const drag = useRef<Drag | null>(null);
  const lingerTimer = useRef<number | undefined>(undefined);
  const width = useRef(1);
  const tickNodes = useRef(new Map<number, Set<HTMLElement>>());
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

  // Elastic: `over` is the band's stretch in px, signed by side; `press` thickens it while held. The band grows away
  // from its anchored end and thins as it does, like rubber pulled tight.
  const over = useMotionValue(0);
  const press = useMotionValue(0);
  const bandScaleX = useTransform(over, (px) => 1 + Math.abs(px) / width.current);
  const bandOrigin = useTransform(over, (px) => (px < 0 ? 1 : 0));
  const bandScaleY = useTransform(() => (1 + press.get() * 0.45) * (1 - (Math.abs(over.get()) / BAND_STRETCH) * 0.32));
  const startShift = useTransform(over, (px) => Math.min(0, px));
  const endShift = useTransform(over, (px) => Math.max(0, px));
  const band = stretchy ? { scaleX: bandScaleX, scaleY: bandScaleY, originX: bandOrigin } : undefined;

  // Inset: the label and value sit inside the well, and the handle parts around them as it passes: the stem fades
  // and its two caps step apart, so the text stays readable. Widths come from a ResizeObserver.
  const insetLabelRef = useRef<HTMLSpanElement>(null);
  const insetReadoutRef = useRef<HTMLSpanElement>(null);
  const wellRef = useRef<HTMLDivElement>(null);
  const [geometry, setGeometry] = useState({ width: 0, label: 0, readout: 0 });
  const geometryValue = useMotionValue(geometry);
  useLayoutEffect(() => {
    const well = wellRef.current;
    if (look !== "inset" || !well || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const next = {
        width: well.getBoundingClientRect().width,
        label: insetLabelRef.current?.getBoundingClientRect().width ?? 0,
        readout: insetReadoutRef.current?.getBoundingClientRect().width ?? 0,
      };
      geometryValue.set(next);
      setGeometry((was) => (was.width === next.width && was.label === next.label && was.readout === next.readout ? was : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    for (const node of [well, insetLabelRef.current, insetReadoutRef.current]) if (node) observer.observe(node);
    return () => observer.disconnect();
  }, [look, geometryValue]);
  const split = useTransform(() => {
    const g = geometryValue.get();
    if (!g.width) return 0;
    // The handle's left edge; its 4 px stem runs 10 px inside each end of the well, and the text 20 px inside.
    const x = 8 + (clamp(shown0.get(), 0, 100) / 100) * (g.width - 20);
    const overlap = (from: number, to: number) => clamp(Math.min((x + 4 - from) / 6, (to - x) / 6), 0, 1);
    return Math.max(g.label ? overlap(20, 20 + g.label) : 0, g.readout ? overlap(g.width - 20 - g.readout, g.width - 20) : 0);
  });
  const stemOpacity = useTransform(split, (s) => 1 - s);
  const capTop = useTransform(split, (s) => -1.5 * s);
  const capBottom = useTransform(split, (s) => 1.5 * s);
  // The fill ends 6 px past the handle: a full-size rounded fill slides inside a 2 px inset window, so its corner never stretches.
  const insetFillX = useTransform(shown0, (raw) => {
    const at = clamp(raw, 0, 100);
    return at >= 100 ? "0%" : `calc(${at - 100}% + ${14 - 0.16 * at}px)`;
  });
  const handleX = useTransform(shown0, (at) => `${at - 100}%`);
  // Fluid: the fill and an inverted copy of the text are clipped to the value; the clip's round end is the liquid cap.
  const fluidClip = useTransform(shown0, (raw) => `inset(0 ${(100 - clamp(raw, 0, 100)).toFixed(3)}% 0 0 round 9999px)`);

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

  const thumbNode = (index: number) => controlRef.current?.querySelector<HTMLElement>(`[role="slider"][data-index="${index}"]`);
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
  /** Elastic: a detent answers with a pop of its tick and, on a phone held by touch, a short tap of vibration. */
  function pulse(mark: number, haptic: boolean) {
    if (!reduce) for (const node of tickNodes.current.get(mark) ?? []) animate(node, { scale: [1, 2.1, 1] }, { duration: 0.34, ease: out });
    if (haptic && typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(6);
  }
  /** Elastic: the mark within a detent's reach of a position (percent), among those the thumb may reach. */
  function detentAt(percent: number, low: number, high: number) {
    if (!stretchy) return null;
    let best: number | null = null;
    let closest = DETENT_PX + 1;
    for (const mark of markList) {
      const at = pct(mark.value);
      if (at < low || at > high) continue;
      const distance = Math.abs(((percent - at) / 100) * width.current);
      if (distance <= DETENT_PX && distance < closest) {
        best = mark.value;
        closest = distance;
      }
    }
    return best;
  }

  /** Starts tracking one thumb. A press on the track springs it over from where it was; a grabbed thumb keeps its grab offset. */
  function begin(state: Drag, index: number, at: number, pressed: boolean) {
    const thumb = thumbs[index]!;
    const from = thumb.pos.get() + thumb.lag.get();
    state.index = index;
    state.grab = pressed ? 0 : at - from;
    thumb.lag.jump(0);
    thumb.pos.jump(from);
    setDragging(index);
    setLastActive(index);
    window.clearTimeout(lingerTimer.current);
    setLinger(null);
    focusFromPointer(index);
    if (pressed) follow(state, at, 0, true);
  }
  /**
   * Puts the dragged thumb under the pointer and commits the stepped value under it. Past its limits the thumb gives a
   * little; elastic, the band stretches instead past either end, and a mark in reach pulls the thumb into it.
   */
  function follow(state: Drag, at: number, time: number, pressed = false) {
    const index = state.index;
    if (index === null) return;
    const thumb = thumbs[index]!;
    const current = latest.current;
    const size = trackWidth();
    const raw = at - state.grab;
    const low = pct(lowOf(index, current));
    const high = pct(highOf(index, current));
    const edge = clamp(raw, low, high);
    let placed: number;
    let detent: number | null = null;
    if (stretchy) {
      const inside = clamp(raw, 0, 100);
      over.set(reduce ? 0 : rubberBand(((raw - inside) / 100) * size, BAND_STRETCH));
      detent = detentAt(edge, low, high);
      placed = detent !== null ? pct(detent) : reduce ? edge : edge + (rubberBand(((inside - edge) / 100) * size, STRETCH) / size) * 100;
    } else placed = reduce ? edge : edge + (rubberBand(((raw - edge) / 100) * size, STRETCH) / size) * 100;
    const entered = stretchy && detent !== state.detent;
    if ((pressed || entered) && !reduce) {
      const from = thumb.pos.get() + thumb.lag.get();
      thumb.pos.jump(placed);
      thumb.lag.jump(from - placed);
      animate(thumb.lag, 0, thumbSpring);
    } else thumb.pos.set(placed);
    if (entered && detent !== null && !pressed) pulse(detent, state.touch);
    state.detent = detent;
    state.raw = raw;
    state.samples.push({ t: time, p: placed });
    if (state.samples.length > 6) state.samples.shift();
    commit(index, detent ?? settle(index, valueAt(raw), current));
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (disabled || event.button !== 0 || !event.isPrimary) return;
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect) return;
    width.current = rect.width || 1;
    const at = ((event.clientX - rect.left) / (rect.width || 1)) * 100;
    const grabbed = (event.target as HTMLElement).closest<HTMLElement>("[data-thumb]");
    const current = latest.current;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const state: Drag = { pointer: event.pointerId, index: null, grab: 0, x: event.clientX, raw: at, samples: [], detent: null, touch: event.pointerType === "touch" };
    drag.current = state;
    if (stretchy) {
      if (reduce) press.jump(1);
      else animate(press, 1, springs.snap);
    }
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
    if (stretchy) {
      if (reduce) {
        over.jump(0);
        press.jump(0);
      } else {
        animate(over, 0, { ...snapBack, velocity: over.getVelocity() });
        animate(press, 0, springs.snap);
      }
    }
    const index = state.index;
    if (index === null) return;
    const thumb = thumbs[index]!;
    const current = latest.current;
    const size = trackWidth();
    // Velocity from the last few frames, in percent per second; a pointer that paused before letting go carries none.
    const velocity = releaseVelocity(state.samples, event.timeStamp) + thumb.lag.getVelocity();
    // On a coarse grid the release may carry the thumb one step further, never more. A detent holds it.
    const stepPct = (step / span) * 100;
    const carry = event.type === "pointerup" && (stepPct / 100) * size >= SNAP_PX ? clamp(project(velocity), -stepPct, stepPct) : 0;
    const next = state.detent ?? settle(index, valueAt(state.raw + carry), current);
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
    // At a limit the thumb strains toward the press and springs home, so the key still answers. Elastic, at either
    // end of the slider the band stretches toward the press instead.
    if (next === now) {
      const toward = Math.sign(wanted - now);
      if (!toward || reduce) return;
      if (stretchy && ((toward < 0 && now === min) || (toward > 0 && now === max))) {
        width.current = trackWidth();
        animate(over, 0, { ...snapBack, velocity: toward * BAND_BUMP });
      } else animate(thumbs[index]!.pos, goal.current[index]!, { ...kickSpring, velocity: ((toward * BUMP_PX) / trackWidth()) * 100 });
      return;
    }
    commit(index, next);
    if (stretchy && markList.some((m) => m.value === next)) pulse(next, false);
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
    if (stretchy) pulse(next, false);
    onValueCommit?.(emit(latest.current));
  }

  const ticks = markList.filter((m) => m.value > min && m.value < max);
  const labelled = markList.filter((m) => m.label);
  const inRange = (mark: number) => (isRange ? mark >= values[0]! && mark <= values[1]! : mark <= values[0]!);
  const base = typeof label === "string" ? label : (ariaLabel ?? t.range);
  const names = thumbLabels ?? [fillLabel(t.minimum, { name: base }), fillLabel(t.maximum, { name: base })];
  const bars = counts.map((count, i) => (
    <span key={i} className="min-w-0 flex-1 rounded-t-micro rounded-b-[1px]" style={{ height: `${count ? Math.max(4, Math.round((count / tallest) * 1000) / 10) : 0}%` }} />
  ));
  const bubbleOn = (index: number) => bubbleMode === "always" || (bubbleMode === "auto" && (dragging === index || keyFocus === index || linger === index));
  // Elastic: while the tag rides the thumb it carries the value, so the readout steps back instead of competing with it.
  const tagOut = stretchy && look === "track" && values.some((_, index) => bubbleOn(index));
  /** Collects a mark's tick nodes, so a detent can pop them. */
  const tickRef = (mark: number) => (node: HTMLSpanElement | null) => {
    if (!node) return;
    const set = tickNodes.current.get(mark) ?? new Set<HTMLElement>();
    tickNodes.current.set(mark, set.add(node));
    return () => {
      set.delete(node);
    };
  };
  const ariaFor = (index: number): SliderAria => {
    const thumbName = isRange ? names[index] : label ? undefined : (ariaLabel ?? t.value);
    return {
      role: "slider",
      "data-index": index,
      tabIndex: disabled ? -1 : 0,
      "aria-label": thumbName,
      "aria-labelledby": thumbName ? undefined : label ? labelId : undefined,
      "aria-valuemin": lowOf(index, values),
      "aria-valuemax": highOf(index, values),
      "aria-valuenow": values[index]!,
      "aria-valuetext": formatValue(values[index]!),
      "aria-orientation": "horizontal",
      "aria-disabled": disabled || undefined,
      "data-keyboard": keyFocus === index || undefined,
      onKeyDown: (event) => onKeyDown(index, event),
      onFocus: (event) => {
        if (isFocusVisible(event.currentTarget)) setKeyFocus(index);
      },
      onBlur: () => setKeyFocus((was) => (was === index ? null : was)),
    };
  };

  // Inset: marks under the label or the value are left out, so the text keeps clear.
  const insetTicks = ticks.filter((m) => {
    const { width: w, label: lw, readout: rw } = geometry;
    if (!w) return true;
    const x = 10 + (pct(m.value) / 100) * (w - 20);
    const clear = (from: number, to: number) => x + 2 < from || x - 2 > to;
    return clear(20, 20 + lw) && clear(w - 20 - rw, w - 20);
  });
  const barCount = Math.max(4, Math.round(barsProp));
  const head = (pct(values[0]!) / 100) * (barCount - 1);

  const readout = showValue && (
    // The readout repeats each thumb's aria-valuetext, so screen readers skip it.
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center gap-[0.3em] whitespace-nowrap text-body leading-5 tabular-nums text-ink-muted ${stretchy ? `transition-opacity duration-150 ${tagOut ? "opacity-0" : ""}` : ""}`}
    >
      <RollingDigits value={values[0]!} text={formatValue(values[0]!)} reduce={reduce} />
      {isRange && (
        <>
          <span className="text-ink-faint">–</span>
          <RollingDigits value={values[1]!} text={formatValue(values[1]!)} reduce={reduce} />
        </>
      )}
    </span>
  );
  const fluidRow = (inverted: boolean) => (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-0 flex items-center justify-between gap-3 px-5 text-body font-medium leading-5 ${inverted ? "text-on-contrast" : "text-ink"}`}
    >
      {label ? (
        <span id={inverted ? undefined : labelId} className="min-w-0 truncate">
          {label}
        </span>
      ) : (
        <span />
      )}
      {showValue && <span className="shrink-0 tabular-nums">{formatValue(values[0]!)}</span>}
    </div>
  );
  const edgeInset = look === "track" || look === "inset";

  return (
    <div
      {...rest}
      ref={setRoot}
      data-disabled={disabled || undefined}
      data-variant={look}
      className={`relative flex w-full min-w-0 select-none flex-col gap-2 ${disabled ? "opacity-50" : ""} ${dragging !== null ? "cursor-grabbing" : ""} ${className}`}
    >
      {(look === "track" || look === "wave") && (label || showValue) && (
        <div className="flex min-w-0 items-baseline justify-between gap-4">
          {label ? (
            <span id={labelId} className="min-w-0 truncate text-body font-medium leading-5 tracking-[-0.006em] text-ink">
              {label}
            </span>
          ) : (
            <span />
          )}
          {readout}
        </div>
      )}
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center">
        {start && (
          <motion.div className="col-start-1 row-start-1 me-3 flex text-ink-muted [&_svg]:size-4" style={stretchy ? { x: startShift } : undefined}>
            {start}
          </motion.div>
        )}
        {/* The whole row takes the press; vertical pans still scroll the page on touch. */}
        <div
          ref={controlRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onLostPointerCapture={onPointerEnd}
          onMouseDown={(e) => e.preventDefault()}
          className={`relative col-start-2 row-start-1 grid touch-pan-y [-webkit-tap-highlight-color:transparent] ${disabled ? "cursor-not-allowed" : look === "track" ? "cursor-pointer" : "cursor-grab"}`}
        >
          {look === "track" && (
            <>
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
                {/* Only the band and its fill stretch when elastic; the ticks and thumbs ride along undistorted. */}
                <div ref={trackRef} className="absolute inset-x-2.5 top-1/2 h-1.5 -translate-y-1/2">
                  <motion.div aria-hidden className="absolute inset-0 rounded-full bg-rail" style={band} />
                  {ticks.map((m) => (
                    <span
                      key={m.value}
                      ref={tickRef(m.value)}
                      className="absolute top-1/2 size-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink/30"
                      style={{ left: `${pct(m.value)}%` }}
                    />
                  ))}
                  <motion.div aria-hidden className="absolute inset-0" style={band}>
                    <motion.div className="absolute inset-0 rounded-full bg-contrast" style={{ clipPath }} />
                  </motion.div>
                  <motion.div aria-hidden className="absolute inset-0" style={{ clipPath }}>
                    {ticks.map((m) => (
                      <span
                        key={m.value}
                        ref={tickRef(m.value)}
                        className="absolute top-1/2 size-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-on-contrast/60"
                        style={{ left: `${pct(m.value)}%` }}
                      />
                    ))}
                  </motion.div>
                </div>
                <div className="pointer-events-none absolute inset-y-0 inset-x-2.5 [container-type:inline-size]">
                  {values.map((item, index) => (
                    <Thumb
                      key={index}
                      shown={thumbs[index]!.shown}
                      over={over}
                      value={item}
                      text={formatValue(item)}
                      aria={ariaFor(index)}
                      active={lastActive === index}
                      lifted={dragging === index}
                      bubble={bubbleOn(index)}
                      guide={bins > 0}
                      elastic={stretchy}
                      disabled={disabled}
                      reduce={reduce}
                    />
                  ))}
                </div>
              </div>
            </>
          )}

          {look === "inset" && (
            <div ref={wellRef} className={`relative h-10 overflow-hidden rounded-control bg-tint ${SURFACE_RING}`}>
              <div aria-hidden className="pointer-events-none absolute inset-x-0.5 inset-y-0 overflow-hidden rounded-control">
                <motion.div className="absolute inset-0 rounded-control bg-rail-strong" style={{ x: insetFillX }} />
              </div>
              <div aria-hidden className="pointer-events-none absolute inset-0 text-body font-medium leading-5 text-ink">
                {label && (
                  <span ref={insetLabelRef} id={labelId} className="absolute left-5 top-1/2 max-w-[40%] -translate-y-1/2 truncate">
                    {label}
                  </span>
                )}
                {showValue && (
                  <span ref={insetReadoutRef} className="absolute right-5 top-1/2 max-w-[40%] -translate-y-1/2 truncate tabular-nums">
                    <RollingDigits value={values[0]!} text={formatValue(values[0]!)} reduce={reduce} />
                  </span>
                )}
                <div className="absolute inset-y-0 inset-x-2.5">
                  {insetTicks.map((m) => (
                    <span key={m.value} className="absolute top-1/2 size-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink/25" style={{ left: `${pct(m.value)}%` }} />
                  ))}
                </div>
              </div>
              <div ref={trackRef} aria-hidden className="pointer-events-none absolute inset-y-0 inset-x-2.5" />
              <div {...ariaFor(0)} className="absolute inset-0 rounded-control outline-none" />
              <div className="pointer-events-none absolute inset-y-0 inset-x-2.5">
                <motion.div className="absolute inset-0" style={{ x: handleX }}>
                  {/* A grab near the handle keeps the grab point; anywhere else on the well springs the handle there. */}
                  <span aria-hidden data-thumb="" data-index={0} className={`pointer-events-auto absolute inset-y-0 right-0 w-6 translate-x-1/2 ${disabled ? "" : "cursor-grab"}`} />
                  <motion.div
                    aria-hidden
                    initial={false}
                    animate={{ scaleY: dragging === 0 && !reduce ? 1.35 : 1 }}
                    transition={reduce ? { duration: 0 } : springs.wobble}
                    className="absolute right-0 top-2 h-6 w-1 translate-x-1/2"
                  >
                    <motion.span className="absolute top-0 size-1 rounded-full bg-ink" style={{ y: reduce ? 0 : capTop }} />
                    <motion.span className="absolute inset-y-0 w-1 rounded-full bg-ink" style={{ opacity: stemOpacity }} />
                    <motion.span className="absolute bottom-0 size-1 rounded-full bg-ink" style={{ y: reduce ? 0 : capBottom }} />
                  </motion.div>
                </motion.div>
              </div>
            </div>
          )}

          {look === "fluid" && (
            <motion.div
              initial={false}
              animate={{ scale: dragging !== null && !reduce ? 1.03 : 1 }}
              transition={reduce ? { duration: 0 } : springs.snap}
              className={`relative h-12 overflow-hidden rounded-full bg-tint ${SURFACE_RING}`}
            >
              <div ref={trackRef} aria-hidden className="pointer-events-none absolute inset-0" />
              {fluidRow(false)}
              <motion.div aria-hidden className="pointer-events-none absolute inset-0 bg-contrast" style={{ clipPath: fluidClip }}>
                {fluidRow(true)}
              </motion.div>
              <div {...ariaFor(0)} className="absolute inset-0 rounded-full outline-none" />
            </motion.div>
          )}

          {look === "wave" && (
            <div className={`relative flex h-16 items-center justify-between gap-1 rounded-control ${SURFACE_RING}`}>
              <div ref={trackRef} aria-hidden className="pointer-events-none absolute inset-0" />
              {Array.from({ length: barCount }, (_, i) => {
                const distance = Math.abs(i - head);
                const crest = Math.exp(-(distance ** 2) / (2 * SPREAD ** 2));
                return (
                  <motion.span
                    key={i}
                    aria-hidden
                    initial={false}
                    animate={{ scaleY: reduce ? 0.3 + crest * 0.6 : 0.22 + crest * (dragging !== null ? 0.78 : 0.6) }}
                    transition={reduce ? { duration: 0 } : { ...springs.wobble, delay: Math.min(distance * 0.012, 0.12) }}
                    className={`h-14 min-w-0 flex-1 origin-center rounded-full ${i <= Math.round(head) ? "bg-contrast" : "bg-rail-strong"}`}
                  />
                );
              })}
              <div {...ariaFor(0)} className="absolute inset-0 rounded-control outline-none" />
            </div>
          )}
        </div>
        {end && (
          <motion.div className="col-start-3 row-start-1 ms-3 flex text-ink-muted [&_svg]:size-4" style={stretchy ? { x: endShift } : undefined}>
            {end}
          </motion.div>
        )}
        {labelled.length > 0 && (
          // Mark labels sit on their ticks; one at a limit keeps its outer edge inside the slider.
          <div aria-hidden className={`relative col-start-2 row-start-2 h-5 text-caption leading-5 tabular-nums text-ink-faint ${edgeInset ? "mx-2.5" : ""} ${look === "track" ? "" : "mt-1.5"}`}>
            {labelled.map((m) => (
              <span
                key={m.value}
                onClick={() => jumpTo(m.value)}
                style={{ left: `${pct(m.value)}%` }}
                className={`absolute top-0 whitespace-nowrap transition-colors duration-150 ${
                  m.value === min ? (edgeInset ? "-translate-x-2.5" : "") : m.value === max ? (edgeInset ? "-translate-x-[calc(100%-10px)]" : "-translate-x-full") : "-translate-x-1/2"
                } ${inRange(m.value) ? "text-ink-muted" : ""} ${disabled ? "cursor-not-allowed" : "cursor-pointer hover:text-ink"}`}
              >
                {m.label}
              </span>
            ))}
          </div>
        )}
      </div>
      <FormValue name={name} value={values.map(String)} form={form} disabled={disabled} />
    </div>
  );
}
