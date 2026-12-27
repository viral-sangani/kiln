/*!
 * Kiln · Porcelain · Calendar
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/calendar/calendar.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from Arc (https://github.com/kuratlielia/uiarc), registry/components/date-range-picker/date-range-picker.tsx @ 8302b52 (the range bars and ends). Copyright (c) 2026 Elia Kuratli.
 * Changed for Kiln: tokens and utilities instead of CSS modules; Kiln's API (a value pair for each of the single,
 * multiple and range modes, a month pair); the first day of the week from the locale; several months side by side;
 * month and year grids; weekday column headers; disabled days skipped by the keyboard and never spanned by a range;
 * shared date math (core/dates.ts), motion tokens and the reduced-motion hook. Every word is in `labels`, a caller's
 * `ref` joins the calendar's own, and the layout mirrors in right-to-left text.
 */
"use client";

import { useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion, useIsPresent, type Variants } from "motion/react";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useToday } from "../../../../core/date-time.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { fillLabel } from "../../../../core/controls.js";
import {
  addDays,
  addMonths,
  clampDay,
  compareDays,
  formatDate,
  daysBetween,
  formatDayRange,
  formatNumber,
  isDayInRange,
  isSameDay,
  monthGrid,
  monthNames,
  monthsBetween,
  normalizeRange,
  rangeHasBlockedDay,
  rangeLength,
  startOfDay,
  startOfMonth,
  toISODate,
  weekdayColumn,
  weekdayNames,
  weekStartOf,
  type Weekday,
} from "../../../../core/dates.js";
import { Button } from "../actions/button.js";
import { IconButton } from "../actions/icon-button.js";

export type CalendarMode = "single" | "multiple" | "range";
export type CalendarWeekday = Weekday;

/** An inclusive range of days. `to` is missing while only the start has been picked. */
export interface CalendarRange {
  from: Date;
  to?: Date;
}

/** Every word Calendar writes or reads out. `{date}`, `{month}`, `{year}`, `{from}`, `{to}`, `{range}`, `{count}` and `{days}` are filled in. */
export const calendarLabels = {
  calendar: "Calendar",
  previousMonth: "Previous month",
  nextMonth: "Next month",
  previousYear: "Previous year",
  nextYear: "Next year",
  previousYears: "Previous years",
  nextYears: "Next years",
  chooseMonth: "{month}, choose month and year",
  chooseYear: "{year}, choose year",
  today: "Today",
  todayFull: "Today, {date}",
  months: "Months of {year}",
  years: "Years {from} to {to}",
  oneDay: "{count} day",
  days: "{count} days",
  added: "{date} added, {days} picked",
  removed: "{date} removed, {days} picked",
  start: "Start date {date}. Choose an end date.",
  blocked: "That range includes unavailable days. Start date {date}. Choose an end date.",
  range: "{range}, {days}",
};

export type CalendarLabels = typeof calendarLabels;

export interface CalendarOwnProps {
  /** The month on screen (any day in it), for controlled use; with several months, the first. */
  month?: Date;
  /** The month shown first when uncontrolled, e.g. `new Date(2026, 2, 1)`. Defaults to the selection's month, else today's. */
  defaultMonth?: Date;
  /** Called with the 1st of the month whenever someone moves to another month. */
  onMonthChange?: (month: Date) => void;
  /** The earliest day that can be picked, e.g. `new Date()` for no past dates. */
  min?: Date;
  /** The latest day that can be picked, e.g. a year from today. */
  max?: Date;
  /** Days that can't be picked, e.g. `(d) => d.getDay() === 0 || d.getDay() === 6` for weekends. The keyboard skips them and a range can't span them. */
  isDateDisabled?: (date: Date) => boolean;
  /** The first column: 0 Sunday … 6 Saturday. Defaults to the locale's first day (Sunday in "en-US", Monday in "en-GB"). */
  weekStartsOn?: CalendarWeekday;
  /** BCP 47 locale for month and weekday names, digits and the dates read to screen readers, e.g. "de-DE". Default "en-US". */
  locale?: string;
  /** Months side by side, e.g. 2 for a booking range. They wrap onto new rows when the space is narrow. Default 1. */
  numberOfMonths?: number;
  /** Fill the first and last weeks with the neighbouring months' days, dimmed. Only with one month. Default true. */
  showOutsideDays?: boolean;
  /** A Today button in the header that jumps back to the current month (and picks today in single mode). */
  showToday?: boolean;
  /** Make the month title a button that opens month and year grids, for jumping far (birthdays). Only with one month. Default true. */
  monthYearPicker?: boolean;
  /** Today, marked with a dot. Defaults to the viewer's clock, read after hydration and rolled over at midnight. */
  today?: Date;
  /** Turns off every day and control. */
  disabled?: boolean;
  /** Focus the selected day (or today) when the calendar mounts, e.g. as a picker's panel opens. */
  autoFocus?: boolean;
  /** Names the calendar. Default `labels.calendar`. */
  "aria-label"?: string;
  /** Words to replace, e.g. `{ previousMonth: "Vorheriger Monat", today: "Heute" }`. Names come from `locale`. */
  labels?: Partial<CalendarLabels>;
}

export interface CalendarSingleProps {
  /** Single: one day is picked at a time. */
  mode?: "single";
  /** The picked day (local midnight), or null for none. */
  value?: Date | null;
  defaultValue?: Date | null;
  /** Called with the day someone picks. */
  onValueChange?: (value: Date | null) => void;
}

export interface CalendarMultipleProps {
  /** Multiple: each day toggles on and off, e.g. days off or shift dates. */
  mode: "multiple";
  /** The picked days, earliest first. */
  value?: Date[];
  defaultValue?: Date[];
  /** Called with every picked day, earliest first, after each toggle. */
  onValueChange?: (value: Date[]) => void;
}

export interface CalendarRangeProps {
  /** Range: the first press sets the start, the second the end; the range previews under the pointer in between. */
  mode: "range";
  /** The range, with `to` missing while only the start is picked; null for none. */
  value?: CalendarRange | null;
  defaultValue?: CalendarRange | null;
  /** Called with `{ from }` after the first press and `{ from, to }` (in order) after the second. */
  onValueChange?: (value: CalendarRange | null) => void;
}

type CalendarNative = Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "children" | "aria-label">;

export type CalendarProps = CalendarNative & CalendarOwnProps & (CalendarSingleProps | CalendarMultipleProps | CalendarRangeProps);

type AnyValue = Date | Date[] | CalendarRange | null;
type View = "days" | "months" | "years";

/** One day cell, in px (size-9). Days sit on a fixed grid so the selection can glide between them. */
const CELL = 36;
const focusRing = "outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal";

const slide: Variants = {
  enter: (dir: number) => ({ opacity: 0, x: dir * 40 }),
  center: { opacity: 1, x: 0, transition: { x: springs.glide, opacity: { duration: durations.base, ease: easings.out } } },
  exit: (dir: number) => ({ opacity: 0, x: dir * -32, transition: { x: springs.glide, opacity: { duration: durations.fast, ease: easings.out } } }),
};
const fade: Variants = {
  enter: { opacity: 0, scale: 0.98 },
  center: { opacity: 1, scale: 1, transition: { duration: durations.base, ease: easings.out } },
  exit: { opacity: 0, scale: 0.98, transition: { duration: durations.instant } },
};
const instant: Variants = { enter: { opacity: 0 }, center: { opacity: 1, transition: { duration: 0 } }, exit: { opacity: 0, transition: { duration: 0 } } };

/** A pane of the viewport: a set of months, or the month or year grid. A leaving pane is inert, so focus and queries find only the new one. */
function Pane({ children, variants, direction }: { children: ReactNode; variants: Variants; direction: number }) {
  const present = useIsPresent();
  return (
    <motion.div
      custom={direction}
      variants={variants}
      initial="enter"
      animate="center"
      exit="exit"
      data-present={present || undefined}
      aria-hidden={present ? undefined : true}
      inert={!present || undefined}
      className="grid min-w-0 [grid-area:1/1]"
    >
      {children}
    </motion.div>
  );
}

interface Disc {
  key: string;
  x: number;
  y: number;
}

/** The selection under one month's days: a disc per picked day (gliding between days), and for a range a bar per week. */
function Highlights({ discs, bars, reduce }: { discs: Disc[]; bars: { left: number; width: number; on: boolean }[] | null; reduce: boolean }) {
  const move = reduce ? { duration: 0 } : springs.glide;
  return (
    // Placed from the left; mirrored whole in right-to-left text, where the days run from the right.
    <span aria-hidden className="pointer-events-none absolute inset-0 rtl:-scale-x-100">
      {bars?.map((b, row) => (
        <motion.span
          key={row}
          className="absolute h-8 rounded-full bg-signal-wash"
          style={{ top: row * CELL + 2 }}
          initial={false}
          animate={{ left: b.left, width: b.width, opacity: b.on ? 1 : 0 }}
          transition={{ left: move, width: move, opacity: { duration: reduce ? 0 : durations.fast } }}
        />
      ))}
      <AnimatePresence initial={false}>
        {discs.map((d) => (
          <motion.span
            key={d.key}
            className="absolute left-0 top-0 size-9 p-0.5"
            initial={reduce ? { x: d.x, y: d.y, opacity: 0 } : { x: d.x, y: d.y, opacity: 0, scale: 0.6 }}
            animate={{ x: d.x, y: d.y, opacity: 1, scale: 1 }}
            exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.6, transition: { duration: durations.fast } }}
            transition={reduce ? { duration: 0 } : { ...springs.glide, opacity: { duration: durations.fast } }}
          >
            <span className="block size-full rounded-full bg-signal-ink" />
          </motion.span>
        ))}
      </AnimatePresence>
    </span>
  );
}

export function Calendar(props: CalendarProps) {
  const {
    mode = "single",
    value,
    defaultValue,
    onValueChange,
    month: monthProp,
    defaultMonth,
    onMonthChange,
    min,
    max,
    isDateDisabled,
    weekStartsOn,
    locale = "en-US",
    numberOfMonths = 1,
    showOutsideDays = true,
    showToday = false,
    monthYearPicker = true,
    today: todayProp,
    disabled = false,
    autoFocus = false,
    labels,
    "aria-label": ariaLabelProp,
    className = "",
    ref,
    ...rest
  } = props as CalendarNative & CalendarOwnProps & { mode?: CalendarMode; value?: AnyValue; defaultValue?: AnyValue; onValueChange?: (value: never) => void };

  const reduce = useReduceMotion();
  const today = useToday(todayProp);
  const weekStart = weekStartsOn ?? weekStartOf(locale);
  const count = Math.max(1, Math.floor(numberOfMonths));
  const outside = showOutsideDays && count === 1;
  const picker = monthYearPicker && count === 1;
  const root = useRef<HTMLDivElement>(null);
  const setRoot = useMergedRefs(root, ref);
  const text = { ...calendarLabels, ...labels };
  const ariaLabel = ariaLabelProp ?? text.calendar;
  const dayCount = (n: number) => fillLabel(n === 1 ? text.oneDay : text.days, { count: formatNumber(n, locale) });

  // ---- Value ----
  const [own, setOwn] = useState<AnyValue>(() => defaultValue ?? (mode === "multiple" ? [] : null));
  const current: AnyValue = value !== undefined ? value : own;
  const single = mode === "single" && current instanceof Date ? current : null;
  const many = mode === "multiple" && Array.isArray(current) ? current : [];
  const range = mode === "range" && current && !(current instanceof Date) && !Array.isArray(current) ? current : null;
  const emit = (next: AnyValue) => {
    if (value === undefined) setOwn(next);
    (onValueChange as ((v: AnyValue) => void) | undefined)?.(next);
  };

  const blocked = (d: Date) => disabled || Boolean((min && compareDays(d, min) < 0) || (max && compareDays(d, max) > 0) || isDateDisabled?.(d));

  // ---- The month on screen ----
  const intoRange = (d: Date) => startOfMonth(clampDay(d, min && startOfMonth(min), max));
  const firstPicked = single ?? many[0] ?? range?.from ?? null;
  const [ownMonth, setOwnMonth] = useState<Date | undefined>(() => {
    const start = defaultMonth ?? firstPicked ?? today;
    return start ? intoRange(start) : undefined;
  });
  // Without a value or month, the calendar waits for the client's today, then settles on that month once.
  const fallback = firstPicked ?? today;
  const view = monthProp ? startOfMonth(monthProp) : (ownMonth ?? (fallback ? intoRange(fallback) : undefined));
  if (!monthProp && !ownMonth && view) setOwnMonth(view);
  const viewKey = view ? toISODate(view) : "";
  // Months slide in the direction of travel, whether arrows, keys, Today or a controlled month moved them.
  const [seenView, setSeenView] = useState(viewKey);
  const [direction, setDirection] = useState(0);
  if (seenView !== viewKey) {
    setSeenView(viewKey);
    setDirection(!seenView || !viewKey ? 0 : viewKey > seenView ? 1 : -1);
  }
  const months = view ? Array.from({ length: count }, (_, i) => addMonths(view, i)) : [];

  const titleFormat = { format: (date: Date) => formatDate(date, locale, { month: "long", year: "numeric" }) };
  const fullFormat = { format: (date: Date) => formatDate(date, locale, { weekday: "long", year: "numeric", month: "long", day: "numeric" }) };
  const weekdays = weekdayNames(locale, weekStart);
  const [say, setSay] = useState("");

  const changeMonth = (next: Date) => {
    const m = startOfMonth(next);
    if (view && monthsBetween(view, m) === 0) return;
    if (!monthProp) setOwnMonth(m);
    onMonthChange?.(m);
    setSay(Array.from({ length: count }, (_, i) => titleFormat.format(addMonths(m, i))).join(", "));
  };
  const prevMonth = view && addMonths(view, -1);
  const nextMonth = view && addMonths(view, 1);
  const prevOff = disabled || Boolean(prevMonth && min && monthsBetween(min, prevMonth) < 0);
  const nextOff = disabled || Boolean(view && max && monthsBetween(max, addMonths(view, count)) > 0);

  // ---- Focus: one day holds the tab stop ----
  const [focusDay, setFocusDay] = useState<Date | null>(null);
  const [hover, setHover] = useState<Date | null>(null);
  const pending = useRef<string | null>(null);
  // The tab stop: the day last focused, else the selection, else today, else the first open day on screen.
  const tabbable = (() => {
    const open = (d: Date | null | undefined) => (d && view && monthsBetween(view, d) >= 0 && monthsBetween(view, d) < count && !blocked(d) ? toISODate(d) : "");
    const picked = open(focusDay) || open(single) || open(range?.from) || many.map(open).find(Boolean) || open(today);
    if (picked) return picked;
    const firstOpen = months.flatMap((m) => monthGrid(m, weekStart).flat().filter((d) => monthsBetween(m, d) === 0)).find((d) => !blocked(d));
    return firstOpen ? toISODate(firstOpen) : "";
  })();

  // Keyboard focus lands on the new day in the same frame the months start to slide.
  useLayoutEffect(() => {
    const target = pending.current;
    if (!target) return;
    const el = root.current?.querySelector<HTMLElement>(`[data-present] ${target}`);
    if (el) {
      pending.current = null;
      el.focus({ preventScroll: true });
    }
  });
  useLayoutEffect(() => {
    if (autoFocus) root.current?.querySelector<HTMLElement>('[data-present] [data-date][tabindex="0"]')?.focus({ preventScroll: true });
    // Only as it mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Brings a day onto the screen: the months move only when it is outside them. */
  const reveal = (d: Date) => {
    if (!view) return;
    const offset = monthsBetween(view, d);
    if (offset < 0) changeMonth(d);
    else if (offset > count - 1) changeMonth(addMonths(startOfMonth(d), -(count - 1)));
  };

  // While a range has a start and no end, the day under the pointer or keyboard previews the end.
  const anchoring = Boolean(range && !range.to);
  const shownRange = (() => {
    if (!range) return null;
    if (range.to || !hover) return range;
    if (isDateDisabled && rangeHasBlockedDay(range.from, hover, blocked)) return range;
    return normalizeRange(range.from, hover);
  })();

  /** Moves the keyboard to `target`, clamped to min/max and stepping past blocked days in the direction of travel. */
  const moveFocus = (from: Date, target: Date, step: 1 | -1) => {
    let next = clampDay(target, min, max);
    for (let i = 0; i < 400 && blocked(next); i++) {
      const after = addDays(next, step);
      if ((min && compareDays(after, min) < 0) || (max && compareDays(after, max) > 0)) break;
      next = after;
    }
    if (blocked(next) || isSameDay(next, from)) return;
    setFocusDay(next);
    pending.current = `[data-date="${toISODate(next)}"]`;
    if (anchoring) setHover(next);
    reveal(next);
  };

  const pick = (d: Date) => {
    if (blocked(d)) return;
    const day = startOfDay(d);
    setFocusDay(day);
    if (mode === "single") {
      emit(day);
    } else if (mode === "multiple") {
      const on = many.some((x) => isSameDay(x, day));
      const next = on ? many.filter((x) => !isSameDay(x, day)) : [...many, day].sort(compareDays);
      emit(next);
      setSay(fillLabel(on ? text.removed : text.added, { date: fullFormat.format(day), days: dayCount(next.length) }));
    } else {
      setHover(null);
      if (!range || range.to) {
        emit({ from: day });
        setSay(fillLabel(text.start, { date: fullFormat.format(day) }));
      } else if (isDateDisabled && rangeHasBlockedDay(range.from, day, blocked)) {
        // A range can't run across a day that is off, so this press starts a new one.
        emit({ from: day });
        setSay(fillLabel(text.blocked, { date: fullFormat.format(day) }));
      } else {
        const next = normalizeRange(range.from, day);
        emit(next);
        setSay(fillLabel(text.range, { range: formatDayRange(next, locale, { month: "long", day: "numeric", year: "numeric" }), days: dayCount(rangeLength(next)) }));
      }
    }
  };

  const onDayKey = (e: KeyboardEvent<HTMLButtonElement>, d: Date) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      pick(d);
      return;
    }
    // In right-to-left text the next day sits to the left.
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const [left, right] = rtl ? [1, -1] : [-1, 1];
    const col = weekdayColumn(d, weekStart);
    const moves: Record<string, [Date, 1 | -1]> = {
      ArrowLeft: [addDays(d, left), left as 1 | -1],
      ArrowRight: [addDays(d, right), right as 1 | -1],
      ArrowUp: [addDays(d, -7), -1],
      ArrowDown: [addDays(d, 7), 1],
      Home: [addDays(d, -col), 1],
      End: [addDays(d, 6 - col), -1],
      PageUp: [addMonths(d, e.shiftKey ? -12 : -1), -1],
      PageDown: [addMonths(d, e.shiftKey ? 12 : 1), 1],
    };
    const move = moves[e.key];
    if (!move) return;
    e.preventDefault();
    moveFocus(d, move[0], move[1]);
  };

  const goToday = () => {
    if (!today) return;
    setFocusDay(today);
    reveal(today);
    if (mode === "single" && !blocked(today) && !isSameDay(single, today)) emit(today);
  };

  // ---- Month and year grids ----
  const [showing, setShowing] = useState<View>("days");
  const [browseYear, setBrowseYear] = useState(0);
  const [focusCell, setFocusCell] = useState(0);
  const titleButton = useRef<HTMLButtonElement>(null);
  const names = monthNames(locale);
  const yearOf = view?.getFullYear() ?? 0;
  const pageStart = Math.floor(browseYear / 12) * 12;
  const monthOff = (y: number, m: number) => disabled || Boolean((min && monthsBetween(min, new Date(y, m, 1)) < 0) || (max && monthsBetween(max, new Date(y, m, 1)) > 0));
  const yearOff = (y: number) => disabled || Boolean((min && y < min.getFullYear()) || (max && y > max.getFullYear()));

  const openMonths = () => {
    if (!view) return;
    setBrowseYear(yearOf);
    setShowing("months");
    setFocusCell(view.getMonth());
    pending.current = '[data-cell][tabindex="0"]';
  };
  const openYears = () => {
    setShowing("years");
    setFocusCell(browseYear - Math.floor(browseYear / 12) * 12);
    pending.current = '[data-cell][tabindex="0"]';
  };
  const backToDays = () => {
    setShowing("days");
    pending.current = '[data-date][tabindex="0"]';
  };
  const chooseMonth = (m: number) => {
    if (monthOff(browseYear, m)) return;
    changeMonth(new Date(browseYear, m, 1));
    setFocusDay(null);
    backToDays();
  };
  const chooseYear = (y: number) => {
    if (yearOff(y)) return;
    setBrowseYear(y);
    setShowing("months");
    // The month on screen keeps the focus, in whichever year.
    setFocusCell(view ? view.getMonth() : 0);
    pending.current = '[data-cell][tabindex="0"]';
  };
  const onCellKey = (e: KeyboardEvent<HTMLButtonElement>, i: number, choose: (i: number) => void) => {
    const moves: Record<string, number> = { ArrowLeft: i - 1, ArrowRight: i + 1, ArrowUp: i - 3, ArrowDown: i + 3, Home: 0, End: 11 };
    if (e.key === "Escape") {
      e.preventDefault();
      if (showing === "years") chooseYear(browseYear);
      else {
        backToDays();
        pending.current = null;
        titleButton.current?.focus();
      }
      return;
    }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      choose(i);
      return;
    }
    if (!(e.key in moves)) return;
    e.preventDefault();
    const next = moves[e.key];
    if (next < 0 || next > 11) {
      // Past the edge of the grid: turn the page.
      if (showing === "months") setBrowseYear(browseYear + (next < 0 ? -1 : 1));
      else setBrowseYear(browseYear + (next < 0 ? -12 : 12));
      setFocusCell((next + 12) % 12);
    } else setFocusCell(next);
    pending.current = '[data-cell][tabindex="0"]';
  };

  // ---- Rendering ----
  const navStep = showing === "days" ? null : showing === "months" ? 1 : 12;
  const goPrev = () => {
    if (navStep) setBrowseYear(browseYear - navStep);
    else if (!prevOff && prevMonth) changeMonth(prevMonth);
  };
  const goNext = () => {
    if (navStep) setBrowseYear(browseYear + navStep);
    else if (!nextOff && nextMonth) changeMonth(nextMonth);
  };
  const prevLabel = showing === "days" ? text.previousMonth : showing === "months" ? text.previousYear : text.previousYears;
  const nextLabel = showing === "days" ? text.nextMonth : showing === "months" ? text.nextYear : text.nextYears;
  const navPrevOff = showing === "days" ? prevOff : showing === "months" ? yearOff(browseYear - 1) : yearOff(pageStart - 1);
  const navNextOff = showing === "days" ? nextOff : showing === "months" ? yearOff(browseYear + 1) : yearOff(pageStart + 12);
  const navButton = (side: "prev" | "next") => (
    <IconButton
      size="sm"
      aria-label={side === "prev" ? prevLabel : nextLabel}
      aria-disabled={(side === "prev" ? navPrevOff : navNextOff) || undefined}
      onClick={() => {
        if (side === "prev" ? navPrevOff : navNextOff) return;
        if (side === "prev") goPrev();
        else goNext();
      }}
      className="aria-disabled:cursor-not-allowed aria-disabled:opacity-40 aria-disabled:before:hidden"
    >
      {/* The arrows point back and forward in the writing direction. */}
      {side === "prev" ? <ChevronLeft strokeWidth={1.75} className="rtl:-scale-x-100" /> : <ChevronRight strokeWidth={1.75} className="rtl:-scale-x-100" />}
    </IconButton>
  );

  const monthTitle = view ? titleFormat.format(view) : "";
  const headerTitle =
    showing === "days" ? monthTitle : showing === "months" ? formatNumber(browseYear, locale) : `${formatNumber(pageStart, locale)} – ${formatNumber(pageStart + 11, locale)}`;

  const renderMonth = (m: Date) => {
    const weeks = monthGrid(m, weekStart);
    const first = weeks[0][0];
    const visible = (d: Date) => outside || monthsBetween(m, d) === 0;
    const cellOf = (d: Date | null | undefined) => {
      if (!d) return null;
      const i = daysBetween(first, d);
      return i >= 0 && i < 42 && visible(d) ? { x: (i % 7) * CELL, y: Math.floor(i / 7) * CELL } : null;
    };
    const discs: Disc[] = [];
    const add = (key: string, d: Date | null | undefined) => {
      const c = cellOf(d);
      if (c) discs.push({ key, ...c });
    };
    if (mode === "single") add("single", single);
    if (mode === "multiple") for (const d of many) add(toISODate(d), d);
    if (shownRange) {
      add("from", shownRange.from);
      if (shownRange.to && !isSameDay(shownRange.from, shownRange.to)) add("to", shownRange.to);
    }
    const bars =
      mode === "range"
        ? weeks.map((week) => {
            const days = week.filter(visible);
            if (!shownRange?.to || !days.length) return { left: 0, width: 0, on: false };
            const a = days[0];
            const b = days[days.length - 1];
            const from = compareDays(shownRange.from, a) > 0 ? shownRange.from : a;
            const to = compareDays(shownRange.to, b) < 0 ? shownRange.to : b;
            if (compareDays(from, to) <= 0) {
              const c1 = weekdayColumn(from, weekStart);
              const c2 = weekdayColumn(to, weekStart);
              return { left: c1 * CELL + 2, width: (c2 - c1 + 1) * CELL - 4, on: true };
            }
            // The week sits wholly before or after the range: collapse at the edge the range would grow from.
            const before = compareDays(b, shownRange.from) < 0;
            return { left: before ? (weekdayColumn(b, weekStart) + 1) * CELL : weekdayColumn(a, weekStart) * CELL, width: 0, on: true };
          })
        : null;

    return (
      <div key={toISODate(m)} className="flex w-[252px] flex-col">
        {count > 1 && (
          <p aria-hidden className="mb-1 h-8 text-center text-body font-medium leading-8 text-ink">
            {titleFormat.format(m)}
          </p>
        )}
        <div
          role="grid"
          aria-label={titleFormat.format(m)}
          aria-multiselectable={mode !== "single" || undefined}
          onPointerLeave={() => anchoring && setHover(null)}
        >
          <div role="row" className="flex">
            {weekdays.map((w) => (
              <span key={w.long} role="columnheader" aria-label={w.long} className="grid h-7 w-9 place-items-center text-caption font-medium leading-4 text-ink-muted">
                <span aria-hidden>{w.short}</span>
              </span>
            ))}
          </div>
          <div role="rowgroup" className="relative">
            <Highlights discs={discs} bars={bars} reduce={reduce} />
            {weeks.map((week) => (
              <div key={toISODate(week[0])} role="row" className="flex">
                {week.map((d) => {
                  const key = toISODate(d);
                  const inMonth = monthsBetween(m, d) === 0;
                  if (!visible(d)) return <span key={key} role="gridcell" className="size-9" />;
                  const off = blocked(d);
                  const end =
                    (mode === "single" && isSameDay(d, single)) ||
                    (mode === "multiple" && many.some((x) => isSameDay(x, d))) ||
                    Boolean(shownRange && (isSameDay(d, shownRange.from) || isSameDay(d, shownRange.to)));
                  const within = !end && Boolean(shownRange?.to && isDayInRange(d, shownRange));
                  const selected = mode === "range" ? Boolean(range && isDayInRange(d, range.to ? range : { from: range.from })) : end;
                  const isToday = isSameDay(d, today);
                  const tone = end ? "text-on-contrast font-medium" : within ? "text-signal-ink" : off ? "text-ink-faint/60 line-through" : !inMonth ? "text-ink-faint" : isToday ? "text-signal-ink" : "text-ink";
                  return (
                    <button
                      key={key}
                      type="button"
                      role="gridcell"
                      data-date={key}
                      data-outside={!inMonth || undefined}
                      aria-selected={selected}
                      aria-current={isToday ? "date" : undefined}
                      aria-label={fullFormat.format(d)}
                      tabIndex={key === tabbable && inMonth ? 0 : -1}
                      disabled={off}
                      onClick={() => pick(d)}
                      onFocus={() => {
                        setFocusDay(d);
                        if (anchoring) setHover(d);
                      }}
                      onPointerEnter={() => !off && anchoring && setHover(d)}
                      onKeyDown={(e) => onDayKey(e, d)}
                      className={`group relative grid size-9 shrink-0 place-items-center rounded-full text-body tabular-nums transition-colors duration-150 disabled:cursor-not-allowed ${focusRing} ${tone} ${isToday ? "font-semibold" : ""}`}
                    >
                      {!end && !off && <span aria-hidden className="absolute inset-0.5 rounded-full transition-colors duration-150 group-hover:bg-ink/[0.06] group-active:bg-ink/10" />}
                      <span aria-hidden className="relative leading-none motion-safe:transition-transform motion-safe:group-active:scale-95">
                        {formatNumber(d.getDate(), locale)}
                        {isToday && <span className="absolute left-1/2 top-[calc(100%+3px)] size-1 -translate-x-1/2 rounded-full bg-current" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const cellGrid = (cells: { label: string; long: string; on: boolean; off: boolean; current: boolean }[], choose: (i: number) => void, label: string) => (
    <div role="group" aria-label={label} className="grid h-full grid-cols-3 content-center gap-1.5 pt-1">
      {cells.map((c, i) => (
        <button
          key={c.long}
          type="button"
          data-cell=""
          aria-label={c.long}
          aria-current={c.current || undefined}
          disabled={c.off}
          tabIndex={i === focusCell ? 0 : -1}
          onClick={() => choose(i)}
          onKeyDown={(e) => onCellKey(e, i, choose)}
          className={`h-12 rounded-control text-body tabular-nums transition-colors duration-150 disabled:cursor-not-allowed disabled:text-ink-faint/60 ${focusRing} ${
            c.on ? "bg-signal-ink font-medium text-on-contrast" : c.current ? "text-signal-ink font-semibold hover:bg-ink/[0.06]" : "text-ink hover:bg-ink/[0.06]"
          }`}
        >
          {c.label}
        </button>
      ))}
    </div>
  );

  const paneKey = showing === "days" ? `days-${viewKey}` : showing;
  const paneVariants = reduce ? instant : showing === "days" && direction !== 0 ? slide : fade;
  const pane =
    !view ? null : showing === "days" ? (
      <div className="flex flex-wrap justify-center gap-x-6 gap-y-4">{months.map(renderMonth)}</div>
    ) : showing === "months" ? (
      cellGrid(
        names.map((n, i) => ({
          label: n.short,
          long: `${n.long} ${formatNumber(browseYear, locale)}`,
          on: Boolean(view && view.getFullYear() === browseYear && view.getMonth() === i),
          off: monthOff(browseYear, i),
          current: Boolean(today && today.getFullYear() === browseYear && today.getMonth() === i),
        })),
        chooseMonth,
        fillLabel(text.months, { year: formatNumber(browseYear, locale) }),
      )
    ) : (
      cellGrid(
        Array.from({ length: 12 }, (_, i) => pageStart + i).map((y) => ({
          label: formatNumber(y, locale),
          long: formatNumber(y, locale),
          on: y === browseYear,
          off: yearOff(y),
          current: Boolean(today && today.getFullYear() === y),
        })),
        (i) => chooseYear(pageStart + i),
        fillLabel(text.years, { from: formatNumber(pageStart, locale), to: formatNumber(pageStart + 11, locale) }),
      )
    );

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      data-mode={mode}
      {...rest}
      ref={setRoot}
      className={`relative inline-flex min-w-0 max-w-full flex-col text-ink ${className}`}
    >
      {count === 1 ? (
        <div className="mb-1 flex h-8 items-center justify-between gap-2">
          {picker && view ? (
            <button
              ref={titleButton}
              type="button"
              disabled={disabled}
              aria-label={showing === "days" ? fillLabel(text.chooseMonth, { month: monthTitle }) : showing === "months" ? fillLabel(text.chooseYear, { year: formatNumber(browseYear, locale) }) : headerTitle}
              aria-expanded={showing !== "days"}
              onClick={() => (showing === "days" ? openMonths() : showing === "months" ? openYears() : chooseYear(browseYear))}
              className={`-ms-1.5 inline-flex h-8 min-w-0 items-center gap-1 rounded-control-sm px-1.5 text-body font-medium text-ink transition-colors duration-150 hover:bg-ink/[0.06] disabled:pointer-events-none ${focusRing}`}
            >
              <span className="relative grid min-w-0 overflow-hidden">
                <AnimatePresence initial={false} mode="popLayout" custom={direction}>
                  <motion.span
                    key={headerTitle}
                    custom={direction}
                    initial={reduce ? { opacity: 0 } : { opacity: 0, x: direction * 12 }}
                    animate={{ opacity: 1, x: 0, transition: reduce ? { duration: 0 } : { duration: durations.base, ease: easings.out } }}
                    exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, x: direction * -12, transition: { duration: durations.instant } }}
                    className="truncate whitespace-nowrap tabular-nums"
                  >
                    {headerTitle}
                  </motion.span>
                </AnimatePresence>
              </span>
              <motion.span aria-hidden initial={false} animate={{ rotate: showing === "days" ? 0 : 180 }} transition={reduce ? { duration: 0 } : springs.snap} className="flex text-ink-muted">
                <ChevronDown size={16} strokeWidth={1.75} />
              </motion.span>
            </button>
          ) : (
            <span aria-hidden className="truncate px-0.5 text-body font-medium tabular-nums text-ink">
              {monthTitle}
            </span>
          )}
          <div className="-me-1 flex shrink-0 items-center gap-0.5">
            {showToday && showing === "days" && (
              <Button
                size="xs"
                variant="ghost"
                onClick={goToday}
                disabled={disabled || !today}
                aria-label={today ? fillLabel(text.todayFull, { date: fullFormat.format(today) }) : text.today}
                className="me-0.5"
              >
                {text.today}
              </Button>
            )}
            {navButton("prev")}
            {navButton("next")}
          </div>
        </div>
      ) : (
        <>
          <div className="absolute start-0 top-0 z-10">{navButton("prev")}</div>
          <div className="absolute end-0 top-0 z-10">{navButton("next")}</div>
        </>
      )}

      {/* Clips the sliding months; the 4 px gutter keeps focus outlines on the edge days whole. */}
      <div className="relative -m-1 grid overflow-hidden p-1" style={{ minHeight: 8 + 28 + 6 * CELL + (count > 1 ? 36 : 0) }}>
        {view ? (
          <AnimatePresence initial={false} custom={direction}>
            <Pane key={paneKey} variants={paneVariants} direction={direction}>
              {pane}
            </Pane>
          </AnimatePresence>
        ) : (
          // Waiting for the client's today: an empty frame of the same size.
          <div aria-hidden className="[grid-area:1/1]" />
        )}
      </div>

      {/* The month that slid in, and each pick, read once by screen readers. */}
      <p className="sr-only" aria-live="polite">
        {say}
      </p>
    </div>
  );
}
