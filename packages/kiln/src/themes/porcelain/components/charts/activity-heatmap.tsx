/*!
 * Kiln · Porcelain · Activity heatmap
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/activity-heatmap/activity-heatmap.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/charts/heat-calendar/grid.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: tokens and utilities instead of CSS modules; a fixed number of weeks ending on a given day, or the
 * data's own range; cells sized to fit the width, scrolling sideways (latest weeks first) when they cannot; a neutral
 * empty level and four signal washes; one tooltip for the grid; keyboard moves by day and week, Home and End along a
 * row, Ctrl+Home and Ctrl+End to the first and last day; a summary and the legend's ranges for screen readers; the
 * shared reduced-motion hook.
 */
"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type CSSProperties, type FocusEvent, type KeyboardEvent, type PointerEvent } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { useMergedRefs } from "../../../../core/refs.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";

export interface ActivityHeatmapDay {
  /** The calendar day, as YYYY-MM-DD, e.g. "2026-12-08". */
  date: string;
  /** How much happened that day, e.g. 12. */
  count: number;
}

export interface ActivityHeatmapProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** One entry per day; days missing inside the range count as zero, and repeated days add up. */
  days: ActivityHeatmapDay[];
  /** Show this many whole weeks, ending with the week of `end`, e.g. 53 for a year. Default: the data's own range. */
  weeks?: number;
  /** The last day shown, as YYYY-MM-DD. Defaults to the latest day in `days`. */
  end?: string;
  /** The first row of each week: 0 for Sunday (default) or 1 for Monday. */
  weekStartsOn?: 0 | 1;
  /** Nouns for the count (default contribution, contributions). */
  unit?: { one: string; other: string };
  /** Upper bounds of levels one to three; anything above is level four. Defaults to quarters of the busiest day. */
  thresholds?: [number, number, number];
  /** Names the grid for screen readers, e.g. "Commits in 2026". Defaults to the title. */
  label?: string;
  /** Heading above the grid, e.g. "Commits". */
  title?: string;
  /** Under the title, e.g. "kiln · main branch". */
  description?: string;
  /** Finishes the total under the grid, e.g. "in 2026" makes "1,284 contributions in 2026". */
  period?: string;
  /** Shown instead of the grid when there are no days (default "No activity yet"). */
  emptyLabel?: string;
  /** Locale for month, weekday and number names, e.g. "de-DE" (default "en-US"). */
  locale?: string;
}

const DAY = 86_400_000;
const GAP = 3;
/** The weekday column, including the 6 px of room the grid's scroll box keeps for focus rings and overlaps. */
const LABELS = 34;
const toUtc = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** The empty level is neutral; the four busy levels are washes of the signal colour. */
const LEVELS = [
  "var(--kiln-rail)",
  "color-mix(in oklab, var(--kiln-signal) 28%, var(--kiln-signal-wash))",
  "color-mix(in oklab, var(--kiln-signal) 52%, var(--kiln-signal-wash))",
  "color-mix(in oklab, var(--kiln-signal) 76%, var(--kiln-signal-wash))",
  "var(--kiln-signal)",
];

function buildModel(days: ActivityHeatmapDay[], weeks: number | undefined, end: string | undefined, weekStartsOn: 0 | 1, thresholds: [number, number, number] | undefined) {
  const dates = days.map((d) => toUtc(d.date)).filter(Number.isFinite);
  const endParsed = end ? toUtc(end) : NaN;
  const last = Number.isFinite(endParsed) ? endParsed : dates.length ? Math.max(...dates) : NaN;
  if (!Number.isFinite(last)) return null;
  const lastLead = (new Date(last).getUTCDay() - weekStartsOn + 7) % 7;
  const start = weeks ? last - (lastLead + (weeks - 1) * 7) * DAY : Math.min(...dates.filter((d) => d <= last), last);
  const length = Math.round((last - start) / DAY) + 1;
  const counts = new Array<number>(length).fill(0);
  for (const d of days) {
    const i = Math.round((toUtc(d.date) - start) / DAY);
    if (i >= 0 && i < length && Number.isFinite(d.count)) counts[i] += Math.max(0, d.count);
  }
  const busiest = Math.max(0, ...counts);
  const bounds = thresholds ?? ([Math.max(1, Math.ceil(busiest * 0.25)), Math.max(2, Math.ceil(busiest * 0.5)), Math.max(3, Math.ceil(busiest * 0.75))] as [number, number, number]);
  const levels = counts.map((c) => (c <= 0 ? 0 : c <= bounds[0] ? 1 : c <= bounds[1] ? 2 : c <= bounds[2] ? 3 : 4));
  const lead = (new Date(start).getUTCDay() - weekStartsOn + 7) % 7;
  const cols = Math.ceil((lead + length) / 7);
  return { start, length, counts, levels, bounds, lead, cols, total: counts.reduce((a, b) => a + b, 0) };
}

function useWidth(fallback: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-1 focus-visible:ring-offset-panel";

export function ActivityHeatmap({
  days,
  weeks,
  end,
  weekStartsOn = 0,
  unit = { one: "contribution", other: "contributions" },
  thresholds,
  label,
  title,
  description,
  period,
  emptyLabel = "No activity yet",
  locale = "en-US",
  className = "",
  ref: forwarded,
  ...rest
}: ActivityHeatmapProps) {
  const uid = useId();
  const reduce = useReduceMotion();
  const [boxRef, width] = useWidth(640);
  const rootRef = useMergedRefs(boxRef, forwarded);
  const gridRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inView = useInView(boxRef, { once: true, amount: 0.3 });
  const [phase, setPhase] = useState<"hidden" | "revealing" | "done">("hidden");
  const name = label ?? title ?? "Activity";

  const model = useMemo(() => buildModel(days, weeks, end, weekStartsOn, thresholds), [days, weeks, end, weekStartsOn, thresholds]);
  const formats = useMemo(
    () => ({
      long: new Intl.DateTimeFormat(locale, { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }),
      short: new Intl.DateTimeFormat(locale, { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }),
      month: new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" }),
      weekday: new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" }),
      number: new Intl.NumberFormat(locale),
    }),
    [locale],
  );
  const noun = (n: number) => (n === 1 ? unit.one : unit.other);

  // Cells grow to fill the width, between 10 and 16 px; past that the grid scrolls, starting at the latest week.
  const cols = model?.cols ?? 0;
  const cell = clamp(Math.floor((width - LABELS + GAP) / Math.max(cols, 1)) - GAP, 10, 16);
  const step = cell + GAP;
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [cols, cell]);

  // Cells fade in along the diagonal once, the first time the grid is seen.
  useEffect(() => {
    if (phase !== "hidden" || !(inView || reduce)) return;
    if (reduce) {
      setPhase("done");
      return;
    }
    setPhase("revealing");
    const timer = window.setTimeout(() => setPhase("done"), 1100);
    return () => window.clearTimeout(timer);
  }, [inView, reduce, phase]);

  // The roving tab stop: the focused day, or the latest one.
  const [focusDay, setFocusDay] = useState<number | null>(null);
  const tabDay = model ? (focusDay !== null && focusDay < model.length ? focusDay : model.length - 1) : 0;

  // One tooltip for the grid, above the day under the pointer or in focus.
  const [tip, setTip] = useState<{ index: number; x: number; y: number } | null>(null);
  const place = (index: number, el: HTMLElement) => {
    const box = boxRef.current?.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    if (!box) return;
    setTip({ index, x: r.left - box.left + r.width / 2, y: r.top - box.top });
  };
  const dayOf = (el: EventTarget | null) => {
    const target = (el as Element | null)?.closest?.<HTMLElement>("[data-day]");
    return target && gridRef.current?.contains(target) ? { el: target, index: Number(target.dataset.day) } : null;
  };
  const focusOn = (index: number) => gridRef.current?.querySelector<HTMLElement>(`[data-day="${index}"]`)?.focus();
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !tip) return;
    const hide = () => setTip(null);
    el.addEventListener("scroll", hide, { passive: true });
    return () => el.removeEventListener("scroll", hide);
  }, [tip]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const hit = dayOf(e.target);
    if (!hit || !model) return;
    const i = hit.index;
    const row = (i + model.lead) % 7;
    const firstInRow = row - model.lead >= 0 ? row - model.lead : row - model.lead + 7;
    const lastInRow = (() => {
      let at = firstInRow;
      while (at + 7 < model.length) at += 7;
      return at;
    })();
    const moves: Record<string, number> = {
      ArrowUp: i - 1,
      ArrowDown: i + 1,
      ArrowLeft: i - 7,
      ArrowRight: i + 7,
      Home: e.ctrlKey || e.metaKey ? 0 : firstInRow,
      End: e.ctrlKey || e.metaKey ? model.length - 1 : lastInRow,
    };
    if (e.key in moves) {
      e.preventDefault();
      const to = moves[e.key];
      if (to >= 0 && to < model.length) focusOn(to);
    } else if (e.key === "Escape" && tip) {
      e.preventDefault();
      setTip(null);
    }
  };
  const onFocus = (e: FocusEvent<HTMLDivElement>) => {
    const hit = dayOf(e.target);
    if (!hit) return;
    setFocusDay(hit.index);
    place(hit.index, hit.el);
  };
  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (!gridRef.current?.contains(e.relatedTarget as Node | null)) setTip(null);
  };
  const onPointerOver = (e: PointerEvent<HTMLDivElement>) => {
    const hit = dayOf(e.target);
    if (hit) place(hit.index, hit.el);
  };
  const onPointerLeave = () => {
    const focused = dayOf(document.activeElement);
    if (focused && focused.el.matches(":focus-visible")) place(focused.index, focused.el);
    else setTip(null);
  };

  if (!model || model.total === 0 && days.length === 0) {
    return (
      <div ref={rootRef} className={`relative flex w-full min-w-0 flex-col gap-4 ${className}`} {...rest}>
        {(title || description) && (
          <div className="min-w-0">
            {title && <p className="truncate text-body-lg font-medium leading-5 tracking-[-0.01em] text-ink">{title}</p>}
            {description && <p className="mt-0.5 text-label leading-5 text-ink-muted">{description}</p>}
          </div>
        )}
        <p role="status" className="grid min-h-32 place-items-center rounded-nested bg-inset px-4 text-label leading-5 text-ink-muted">
          {emptyLabel}
        </p>
      </div>
    );
  }

  const [a, b, c] = model.bounds;
  const span = (lo: number, hi: number) => (lo === hi ? `${formats.number.format(lo)} ${noun(lo)}` : `${formats.number.format(lo)} to ${formats.number.format(hi)} ${unit.other}`);
  const ranges = [`no ${unit.other}`, span(1, a), span(a + 1, b), span(b + 1, c), `${formats.number.format(c + 1)} or more ${unit.other}`];
  const dateOf = (i: number) => new Date(model.start + i * DAY);
  const activeDays = model.counts.filter((n) => n > 0).length;
  const busiest = model.counts.reduce((best, n, i) => (n > model.counts[best] ? i : best), 0);
  const totalText = `${formats.number.format(model.total)} ${noun(model.total)}${period ? ` ${period}` : ""}`;
  const summary = `${totalText}, on ${formats.number.format(activeDays)} of ${formats.number.format(model.length)} days.${
    model.total > 0 ? ` Busiest day: ${formats.long.format(dateOf(busiest))}, ${formats.number.format(model.counts[busiest])} ${noun(model.counts[busiest])}.` : ""
  }`;

  // Month names over the column holding each month's first day; a partial first month only when it has room.
  const months: { col: number; text: string; key: string }[] = [];
  for (let i = 0; i < model.length; i++) {
    const date = dateOf(i);
    if (i === 0 || date.getUTCDate() === 1) months.push({ col: Math.floor((model.lead + i) / 7), text: formats.month.format(date), key: `${date.getUTCFullYear()}-${date.getUTCMonth()}` });
  }
  if (months.length > 1 && months[1].col - months[0].col < 3) months.shift();
  const weekdays = Array.from({ length: 7 }, (_, row) => {
    const weekday = (row + weekStartsOn) % 7;
    // January 4, 1970 was a Sunday.
    return weekday % 2 === 1 ? formats.weekday.format(new Date((3 + weekday) * DAY)) : "";
  });
  const wave = (row: number, col: number): CSSProperties =>
    phase === "revealing" ? { transitionDelay: `${Math.round(((col + row) / (model.cols + 6)) * 420)}ms` } : {};
  const tipDay = tip && tip.index < model.length ? tip.index : null;

  return (
    <div ref={rootRef} className={`relative flex w-full min-w-0 flex-col gap-4 ${className}`} {...rest}>
      {(title || description) && (
        <div className="min-w-0">
          {title && <p className="truncate text-body-lg font-medium leading-5 tracking-[-0.01em] text-ink">{title}</p>}
          {description && <p className="mt-0.5 text-label leading-5 text-ink-muted">{description}</p>}
        </div>
      )}
      {/* The weekday labels stay put beside the grid, which scrolls on its own when the year is wider than the box. */}
      <div className="flex min-w-0">
        <div aria-hidden className="grid shrink-0 content-start pr-2.5 pt-5 text-caption leading-none text-ink-muted" style={{ width: LABELS, gridTemplateRows: `repeat(7, ${cell}px)`, rowGap: GAP }}>
          {weekdays.map((text, row) => (
            <span key={row} className="flex items-center whitespace-nowrap">
              {text}
            </span>
          ))}
        </div>
        <div ref={scrollRef} className="-m-1.5 min-w-0 flex-1 overflow-x-auto overflow-y-hidden p-1.5 [scrollbar-width:thin]">
          <div className="relative grid w-max" style={{ gridTemplateRows: "20px auto" }}>
            <div aria-hidden className="relative row-start-1 text-caption leading-4 text-ink-muted">
              {months.map((m) => (
                <span key={m.key} className="absolute top-0 whitespace-nowrap" style={{ left: m.col * step }}>
                  {m.text}
                </span>
              ))}
            </div>
            <div
              ref={gridRef}
              role="grid"
              aria-label={name}
              aria-readonly="true"
              aria-describedby={`${uid}-summary ${uid}-levels`}
              className="row-start-2 flex flex-col"
              style={{ gap: GAP }}
              onKeyDown={onKeyDown}
              onFocus={onFocus}
              onBlur={onBlur}
              onPointerOver={onPointerOver}
              onPointerLeave={onPointerLeave}
            >
              {Array.from({ length: 7 }, (_, row) => (
                <div key={row} role="row" className="flex" style={{ gap: GAP }}>
                  {Array.from({ length: model.cols }, (_, col) => {
                    const i = col * 7 + row - model.lead;
                    const size: CSSProperties = { width: cell, height: cell, borderRadius: Math.round(cell * 0.28) };
                    if (i < 0 || i >= model.length) return <span key={col} aria-hidden className="shrink-0" style={size} />;
                    const count = model.counts[i];
                    return (
                      <span
                        key={col}
                        role="gridcell"
                        data-day={i}
                        tabIndex={i === tabDay ? 0 : -1}
                        aria-label={`${count ? formats.number.format(count) : "No"} ${noun(count)}, ${formats.long.format(dateOf(i))}`}
                        className={`block shrink-0 transition-[opacity,scale] duration-300 ease-glide hover:outline hover:outline-1 hover:outline-offset-1 hover:outline-ink-muted ${ring} ${phase === "hidden" ? "scale-50 opacity-0" : "scale-100 opacity-100"}`}
                        style={{ ...size, background: LEVELS[model.levels[i]], ...wave(row, col) }}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 text-caption leading-4">
        <p className="min-w-0 text-label leading-5 text-ink-muted">
          <span className="font-medium text-ink tabular-nums">{formats.number.format(model.total)}</span> {noun(model.total)}
          {period ? ` ${period}` : ""}
        </p>
        <div aria-hidden className="flex items-center gap-1.5 text-ink-muted">
          <span>Less</span>
          {LEVELS.map((color, level) => (
            <span key={level} className="size-2.5 rounded-micro" style={{ background: color }} />
          ))}
          <span>More</span>
        </div>
      </div>
      <p id={`${uid}-summary`} className="sr-only">
        {summary}
      </p>
      <p id={`${uid}-levels`} className="sr-only">
        Darker squares mean more {unit.other}. Levels: {ranges.join(", ")}.
      </p>

      <AnimatePresence>
        {tipDay !== null && tip && (
          <motion.div
            key="tip"
            aria-hidden
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.12 }}
            className="pointer-events-none absolute z-10 w-max -translate-x-1/2 -translate-y-full rounded-control-xs bg-contrast px-2.5 py-1.5 text-center shadow-floating"
            style={{ left: clamp(tip.x, 80, Math.max(80, width - 80)), top: tip.y - 6 }}
          >
            <p className="text-label font-medium leading-5 tabular-nums text-on-contrast">
              {model.counts[tipDay] ? `${formats.number.format(model.counts[tipDay])} ${noun(model.counts[tipDay])}` : `No ${unit.other}`}
            </p>
            <p className="text-caption leading-4 text-[color-mix(in_srgb,var(--kiln-on-contrast)_64%,transparent)]">{formats.short.format(dateOf(tipDay))}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
