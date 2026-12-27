/*!
 * Kiln · Porcelain · Countdown
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/countdown/countdown.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities instead of a CSS module; digits roll with the kit's shared roll instead of
 * Arc's own wheels; an "inline" variant for sentences and bars (Announcement bar uses it); it ticks whenever the tab is
 * visible rather than only while scrolled into view; the shell springs with the shared surface size; type sizes come
 * from Kiln's scale; under reduced motion the live dot does not pulse.
 */
"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { fillLabel } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { MicroActionsRoll } from "../../../../core/micro-actions.js";
import { useGuidanceHydrated, useGuidanceObserveSize, useGuidancePageVisible, useGuidanceSize } from "../../../../core/guidance.js";

export type CountdownUnit = "days" | "hours" | "minutes" | "seconds";
/** large: big digits with unit names under them; compact: one line in a pill; inline: one line of text that takes the
 *  surrounding font, for a sentence or a bar. */
export type CountdownVariant = "large" | "compact" | "inline";

export interface CountdownPart {
  unit: CountdownUnit;
  value: number;
}

export interface CountdownProps extends Omit<ComponentProps<"span">, "children" | "role"> {
  /**
   * The moment to count down to, e.g. "2026-10-06T10:00:00-07:00". A number is epoch milliseconds and a Date is used
   * as is. A string without an offset, e.g. "2026-10-06T10:00", is wall time in `timeZone`, or UTC without one, so the
   * result never depends on the visitor's own time zone.
   */
  target: Date | number | string;
  /** IANA zone for a target string without an offset, e.g. "America/Los_Angeles". Daylight saving is resolved for the target date. */
  timeZone?: string;
  /** Units to show, e.g. ["hours", "minutes", "seconds"]. The largest absorbs the rest, so hours pass 24 when days are left out. */
  units?: CountdownUnit[];
  /** Big digits for a launch page, a pill for a card or a table cell, or plain inline text for a sentence or a bar. */
  variant?: CountdownVariant;
  /** Shown once the target passes; the digits give way to it, e.g. "Live now". */
  completeLabel?: ReactNode;
  /** Fires once, the moment the countdown reaches zero while mounted, e.g. to swap in the live stream. */
  onComplete?: () => void;
  /** The timer's accessible name, e.g. "Keynote starts in". */
  label?: string;
  /** Clock in epoch milliseconds, e.g. a server-synced one when the visitor's device time can't be trusted. */
  clock?: () => number;
  /** Writes the digits, e.g. "ar-EG" for Arabic-Indic digits (default "en-US"). */
  locale?: string;
  /** Replace any built-in word, e.g. for another language: `{ days: "Tage", dayOther: "{count} Tage" }`. */
  labels?: Partial<CountdownLabels>;
}

/** Every word the countdown shows or reads out. `{count}` is filled in. */
export const countdownLabels = {
  /** The timer's accessible name, unless `label` gives one. */
  label: "Time remaining",
  /** Shown once the target passes, unless `completeLabel` gives something else. */
  complete: "Live now",
  /** Under the large digits. */
  days: "Days",
  hours: "Hours",
  minutes: "Minutes",
  seconds: "Seconds",
  /** After the compact and inline digits. */
  daysShort: "d",
  hoursShort: "h",
  minutesShort: "m",
  secondsShort: "s",
  /** Read out. */
  dayOne: "{count} day",
  dayOther: "{count} days",
  hourOne: "{count} hour",
  hourOther: "{count} hours",
  minuteOne: "{count} minute",
  minuteOther: "{count} minutes",
  secondOne: "{count} second",
  secondOther: "{count} seconds",
  /** Between the spoken units. */
  separator: ", ",
};

export type CountdownLabels = typeof countdownLabels;

const DEFAULT_UNITS: CountdownUnit[] = ["days", "hours", "minutes", "seconds"];
const SECONDS: Record<CountdownUnit, number> = { days: 86_400, hours: 3_600, minutes: 60, seconds: 1 };
/** How far each unit counts before it carries into the next, when a larger unit is shown. */
const LIMIT: Record<CountdownUnit, number> = { days: Infinity, hours: 24, minutes: 60, seconds: 60 };
/** Each unit's spoken label, one and many. */
const SPOKEN = {
  days: ["dayOne", "dayOther"],
  hours: ["hourOne", "hourOther"],
  minutes: ["minuteOne", "minuteOther"],
  seconds: ["secondOne", "secondOther"],
} as const satisfies Record<CountdownUnit, readonly [keyof CountdownLabels, keyof CountdownLabels]>;
const MAX_TIMEOUT = 2_147_483_647;
const systemClock = () => Date.now();

/** A zone's offset from UTC at an instant, in milliseconds. */
function zoneOffset(epoch: number, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(new Date(epoch));
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0);
  return Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second")) - Math.floor(epoch / 1000) * 1000;
}

/**
 * A countdown target as epoch milliseconds, without ever reading the device's time zone: a number or Date as is, an
 * ISO string with Z or an offset exactly, and a wall time without one in `timeZone` (UTC when there is none).
 */
export function countdownToEpoch(target: Date | number | string, timeZone?: string): number {
  if (typeof target === "number") return target;
  if (target instanceof Date) return target.getTime();
  const wall = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?)?$/.exec(target.trim());
  if (!wall) return Date.parse(target);
  const utc = Date.UTC(+wall[1]!, +wall[2]! - 1, +wall[3]!, +(wall[4] ?? 0), +(wall[5] ?? 0), +(wall[6] ?? 0));
  if (!timeZone) return utc;
  // Two passes settle the offset across a daylight saving change.
  const guess = utc - zoneOffset(utc, timeZone);
  return utc - zoneOffset(guess, timeZone);
}

/** Whole seconds split across the units shown, largest first; the largest absorbs the rest. */
export function countdownParts(seconds: number, units: readonly CountdownUnit[] = DEFAULT_UNITS): CountdownPart[] {
  const sorted = [...(units.length ? units : DEFAULT_UNITS)].sort((a, b) => SECONDS[b] - SECONDS[a]);
  const total = Math.max(0, Math.floor(seconds));
  return sorted.map((unit, index) => ({ unit, value: index === 0 ? Math.floor(total / SECONDS[unit]) : Math.floor(total / SECONDS[unit]) % LIMIT[unit] }));
}

/**
 * The time left as words, e.g. "2 days, 4 hours, 12 minutes"; seconds are spoken only in the last minute. Pass `words`
 * and `locale` for another language.
 */
export function countdownSpoken(parts: readonly CountdownPart[], seconds: number, words: CountdownLabels = countdownLabels, locale = "en-US"): string {
  const said = parts.filter((part, index) => part.value > 0 || index === parts.length - 1).filter((part) => seconds < 60 || part.unit !== "seconds");
  const plural = new Intl.PluralRules(locale);
  const number = new Intl.NumberFormat(locale);
  return (said.length ? said : parts.slice(-1))
    .map((part) => fillLabel(words[SPOKEN[part.unit][plural.select(part.value) === "one" ? 0 : 1]], { count: number.format(part.value) }))
    .join(words.separator);
}

const SHELL = {
  large: "",
  compact: "overflow-hidden rounded-full bg-panel shadow-control transition-colors duration-200 dark:bg-float",
  inline: "",
} as const;

export function Countdown({
  target,
  timeZone,
  units = DEFAULT_UNITS,
  variant = "large",
  completeLabel,
  onComplete,
  label,
  clock = systemClock,
  locale = "en-US",
  labels,
  className = "",
  ...rest
}: CountdownProps) {
  const words = { ...countdownLabels, ...labels };
  const finished = completeLabel ?? words.complete;
  const pad = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false });
  const plain = new Intl.NumberFormat(locale, { useGrouping: false });
  const reduce = useReduceMotion();
  const hydrated = useGuidanceHydrated();
  const visible = useGuidancePageVisible();
  const end = countdownToEpoch(target, timeZone);
  const valid = Number.isFinite(end);
  const running = hydrated && visible && valid;

  const [now, setNow] = useState<number | null>(null);
  const clockRef = useRef(clock);
  useLayoutEffect(() => {
    clockRef.current = clock;
  });
  // Wakes just after each whole second, counted from the target rather than from page load, so digits turn together.
  useEffect(() => {
    if (!running) return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const time = clockRef.current();
      setNow(time);
      const left = end - time;
      if (left > 0) timer = setTimeout(tick, (left % 1000 || 1000) + 8);
    };
    timer = setTimeout(tick, 0);
    return () => clearTimeout(timer);
  }, [end, running]);
  // Completion is armed on its own, so it lands on time even while a hidden tab rests the clock.
  useEffect(() => {
    if (!valid || !hydrated) return;
    const left = end - clockRef.current();
    if (left <= 0) return;
    const timer = setTimeout(() => setNow(clockRef.current()), Math.min(MAX_TIMEOUT, left + 8));
    return () => clearTimeout(timer);
  }, [end, valid, hydrated]);

  const left = now === null || !valid ? null : Math.max(0, end - now);
  const complete = left === 0;
  const pending = left === null;
  const seconds = left === null ? 0 : Math.ceil(left / 1000);
  const parts = countdownParts(seconds, units);

  // onComplete fires for a countdown that ran to zero here, not for one mounted after its moment had passed.
  const onCompleteRef = useRef(onComplete);
  useLayoutEffect(() => {
    onCompleteRef.current = onComplete;
  });
  const ranFor = useRef<number | null>(null);
  useEffect(() => {
    if (left === null) return;
    if (left > 0) {
      ranFor.current = end;
      return;
    }
    if (ranFor.current === end) {
      ranFor.current = null;
      onCompleteRef.current?.();
    }
  }, [end, left]);

  // The shell springs to whatever it holds, so the digits give way to the finished label without a jump.
  const content = useRef<HTMLSpanElement>(null);
  const size = useGuidanceSize(reduce);
  useGuidanceObserveSize(content, size.report, variant !== "inline");

  const spoken = complete ? (typeof finished === "string" ? finished : words.complete) : pending ? "" : countdownSpoken(parts, seconds, words, locale);
  const swap = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0, transition: { duration: 0 } }, transition: { duration: durations.fast } }
    : {
        initial: { opacity: 0, scale: 0.92, filter: "blur(4px)" },
        animate: { opacity: 1, scale: 1, filter: "blur(0px)" },
        exit: { opacity: 0, scale: 0.92, filter: "blur(4px)", transition: { duration: durations.fast, ease: easings.out } },
        transition: springs.glide,
      };
  const large = variant === "large";
  const digits = large
    ? "text-display-sm leading-none font-medium tracking-[-0.02em] @[22rem]:text-display @[30rem]:text-display-lg"
    : variant === "compact"
      ? "text-label leading-5 font-medium"
      : "font-medium";
  const dot = <span aria-hidden className="relative inline-flex size-2 shrink-0 rounded-full bg-positive">{!reduce && <span className="absolute inset-0 animate-ping rounded-full bg-positive opacity-60" />}</span>;

  const ticking = (
    <motion.span key="running" className={`inline-flex whitespace-nowrap ${large ? "items-start" : "items-baseline gap-1.5"}`} {...swap}>
      {parts.map((part, group) => {
        // A clock pads every unit; a line of text pads all but the first, so it reads "4m 07s".
        const text = large || group > 0 ? pad.format(part.value) : plain.format(part.value);
        return (
          <span key={part.unit} className={`inline-flex ${large ? "items-start" : "items-baseline"}`}>
            {large && group > 0 && <span className={`${digits} px-[0.12em] text-ink-faint`}>:</span>}
            <span className={large ? "inline-grid justify-items-center gap-1.5" : "inline-flex items-baseline gap-px"}>
              <span className={`inline-flex tabular-nums transition-opacity duration-300 ${digits} ${pending ? "opacity-30" : ""}`}>
                <MicroActionsRoll text={text} direction="down" align="end" reduce={reduce} />
              </span>
              <span className={large ? "text-caption leading-4 text-ink-muted" : variant === "compact" ? "text-label leading-5 font-normal text-ink-muted" : "font-normal"}>{words[large ? part.unit : (`${part.unit}Short` as const)]}</span>
            </span>
          </span>
        );
      })}
    </motion.span>
  );
  const done = (
    <motion.span
      key="done"
      className={`inline-flex items-center gap-2 whitespace-nowrap ${large ? "text-display-sm leading-tight font-medium tracking-[-0.02em] text-ink @[22rem]:text-display" : variant === "compact" ? "text-label leading-5 font-medium text-positive-ink" : "font-medium"}`}
      {...swap}
    >
      {dot}
      {finished}
    </motion.span>
  );

  return (
    <span
      {...rest}
      role="timer"
      aria-label={label ?? rest["aria-label"] ?? words.label}
      data-variant={variant}
      data-complete={complete || undefined}
      data-pending={pending || undefined}
      className={`relative min-w-0 ${variant === "inline" ? "inline-flex" : "text-ink"} ${large ? "@container flex w-full justify-center" : variant === "compact" ? "inline-flex align-middle" : ""} ${className}`}
    >
      <motion.span
        className={`relative flex justify-center ${SHELL[variant]} ${variant === "compact" && complete ? "bg-positive-wash" : ""}`}
        style={variant === "inline" ? undefined : { width: size.width, height: size.height }}
      >
        <span ref={content} aria-hidden className={`relative inline-flex flex-none items-center justify-center ${variant === "compact" ? "min-h-8 px-3" : ""}`}>
          <AnimatePresence mode="popLayout" initial={false}>
            {complete ? done : ticking}
          </AnimatePresence>
        </span>
      </motion.span>
      <span className="sr-only">{spoken}</span>
    </span>
  );
}
