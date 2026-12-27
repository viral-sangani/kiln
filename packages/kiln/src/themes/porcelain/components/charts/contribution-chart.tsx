/*!
 * Kiln · Porcelain · Contribution chart
 * Ported from Panelo UI (https://github.com/raycanvas-ai/paneloui), components/panelo/blocks/charts/contribution-chart.tsx @ e619cf0.
 * Copyright (c) 2026 Raycanvas. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from Arc (https://github.com/kuratlielia/uiarc), registry/components/activity-heatmap/activity-heatmap.tsx @ 8302b52, by
 * way of Kiln's Activity heatmap. Copyright (c) 2026 Elia Kuratli.
 * Changed for Kiln: tokens and utilities; Activity heatmap's data (YYYY-MM-DD days, any range, weeks starting Sunday or
 * Monday, your own nouns and levels) and its signal ramp; the view as a value you can control, switched with Segmented
 * control; the four stats in a row above the board in both views instead of floating over it; side faces shaded with
 * the theme's shade colour; one pointer listener for the board; the arrow keys move by day and week, Home and End jump
 * to the ends, Escape lets go; a summary and the hovered day read out politely; the morph eases through the shared hook
 * and jumps straight to its end with reduced motion. Activity heatmap folded in: a description, and a calendar on
 * its own when `views` has one view.
 */
"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from "react";
import { Box, Grid3x3 } from "lucide-react";
import { useClearOnTapAway } from "../../../../core/charts-flow.js";
import { fillLabel } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { useControllableState } from "../../../../core/state.js";
import { CHART_DAY, chartClamp, chartEase, chartLerp, contributionIso, contributionModel, useChartMorph } from "../../../../core/charts-cards.js";
import { formatRangeWith, sameSpaces } from "../../../../core/dates.js";
import { SegmentedControl } from "../choice/segmented-control.js";

export interface ContributionChartDay {
  /** The calendar day, as YYYY-MM-DD, e.g. "2026-12-08". */
  date: string;
  /** How much happened that day, e.g. 12. */
  count: number;
}

/** Flat week-by-weekday calendar, or the same days risen into isometric bars. */
export type ContributionChartView = "calendar" | "3d";

/** Every word Contribution chart writes or reads out. `{units}` is `unit.other`; `{count}` and the rest are filled in. */
export const contributionChartLabels = {
  /** Shown instead of the board when there are no days. */
  empty: "No activity yet",
  /** A count of days: one, then several. */
  day: "day",
  days: "days",
  /** The stats' titles. */
  active: "Active days",
  busiest: "Busiest day",
  longest: "Longest streak",
  current: "Current streak",
  /** Under the active days. */
  of: "of {count}",
  /** Under a stat with nothing to show yet. */
  noneYet: "None yet",
  noneToday: "None today",
  /** One day as screen readers hear it; `{count}` is "No" for a quiet day. */
  dayText: "{count} {unit} on {date}",
  none: "No",
  /** The summary read by screen readers. */
  summary: "{heading}, on {active} of {length} days. Busiest day {date}, {count}. Longest streak {longest}; current streak {current}.",
  /** The view switch and its options. */
  view: "View",
  calendar: "Calendar",
  threeD: "3D",
  /** Names the board; `{view}` is `calendarView` or `threeD`. */
  board: "{name}, {view} view",
  calendarView: "calendar",
  /** What screen readers call the board. */
  role: "contribution chart",
  /** The ends of the colour key. */
  less: "Less",
  more: "More",
  /** Read once the board has focus. */
  hint: "Darker means more {units}. Arrow keys move by day and week, Home and End go to the first and last day.",
};

export type ContributionChartLabels = typeof contributionChartLabels;

export interface ContributionChartProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** One entry per day; days missing inside the range count as zero, and repeated days add up. */
  days: ContributionChartDay[];
  /** Show this many whole weeks, ending with the week of `end`, e.g. 53 for a year. Default: the data's own range. */
  weeks?: number;
  /** The last day shown, as YYYY-MM-DD. Defaults to the latest day in `days`. */
  end?: string;
  /** The first row of each week: 0 for Sunday (default) or 1 for Monday. */
  weekStartsOn?: 0 | 1;
  /** Nouns for the count (default contribution, contributions). */
  unit?: { one: string; other: string };
  /** Upper bounds of levels one to three; anything above is level four. Defaults to the quartiles of the busy days. */
  thresholds?: [number, number, number];
  /** The calendar or the 3D view, when you control it. */
  view?: ContributionChartView;
  /** The view at first when uncontrolled (default "calendar"). */
  defaultView?: ContributionChartView;
  /** Called with the new view when someone switches. */
  onViewChange?: (view: ContributionChartView) => void;
  /** The views offered (default both). With one, e.g. `["calendar"]`, there is no switch. */
  views?: ContributionChartView[];
  /** Heading above the board. Defaults to the total and `period`, e.g. "1,284 contributions in the last year". */
  title?: string;
  /** Under the heading, e.g. "Severn at Gloucester · readings per day". */
  description?: string;
  /** Finishes the default title, e.g. "in 2026" (default "in the last year"). */
  period?: string;
  /** Names the board for screen readers, e.g. "Commits to kiln, 2026". Defaults to the title. */
  label?: string;
  /** Shows the active days, busiest day and streaks above the board (default true). */
  stats?: boolean;
  /** Replaces any of the words the chart writes, e.g. `{ active: "Days with rain" }`. */
  labels?: Partial<ContributionChartLabels>;
  /** Locale for month, weekday and number names, e.g. "de-DE" (default "en-US"). Weeks keep running left to right on a right-to-left page. */
  locale?: string;
}

/** The empty level is neutral; the four busy levels are washes of the signal colour, as in Activity heatmap. */
const LEVELS = [
  "var(--kiln-rail)",
  "color-mix(in oklab, var(--kiln-signal) 28%, var(--kiln-signal-wash))",
  "color-mix(in oklab, var(--kiln-signal) 52%, var(--kiln-signal-wash))",
  "color-mix(in oklab, var(--kiln-signal) 76%, var(--kiln-signal-wash))",
  "var(--kiln-signal)",
];
const S = 12; // a cell's edge, in drawing units
const GAP = 0.16; // gap between cells, in cells
const TALLEST = 9.5; // the busiest day's height, in cells
const PLATE = 0.14; // empty days are thin plates
const CORNER = 2; // a calendar tile's corner radius; it fades out as tiles turn into bars
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel";

/** The tallest the board grows, in px: past it, the stage stops widening. */
const MAX_BOARD = 440;

function useWidth(fallback: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setWidth(Math.round(entry.contentRect.width));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Rounded to 0.01, so a page built on a server writes the same numbers as the browser. */
const r2 = (v: number) => Math.round(v * 100) / 100;

export function ContributionChart({
  days,
  weeks,
  end,
  weekStartsOn = 0,
  unit = { one: "contribution", other: "contributions" },
  thresholds,
  view: viewProp,
  defaultView = "calendar",
  onViewChange,
  views = ["calendar", "3d"],
  title,
  description,
  period = "in the last year",
  label,
  stats = true,
  labels,
  locale = "en-US",
  className = "",
  ...rest
}: ContributionChartProps) {
  const uid = useId();
  const reduce = useReduceMotion();
  const model = useMemo(() => contributionModel(days, { weeks, end, weekStartsOn, thresholds }), [days, weeks, end, weekStartsOn, thresholds]);
  const [chosen, setView] = useControllableState<ContributionChartView>(viewProp, defaultView, onViewChange);
  const view = views.length && !views.includes(chosen) ? views[0] : chosen;
  const [t] = useChartMorph(view === "3d", reduce);
  const [active, setActive] = useState<number | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  useClearOnTapAway(scroller, active !== null, () => setActive(null));
  const [stageRef, stageWidth] = useWidth(720);
  // Days are read in UTC and every text goes through sameSpaces, so a page built on a server matches the browser's.
  const formats = useMemo(() => {
    const date = (o: Intl.DateTimeFormatOptions) => {
      const raw = new Intl.DateTimeFormat(locale, { ...o, timeZone: "UTC" });
      return { raw, format: (d: Date) => sameSpaces(raw.format(d)) };
    };
    const number = new Intl.NumberFormat(locale);
    return {
      long: date({ weekday: "short", month: "short", day: "numeric", year: "numeric" }),
      day: date({ month: "short", day: "numeric" }),
      dayYear: date({ month: "short", day: "numeric", year: "numeric" }),
      month: date({ month: "short" }),
      weekday: date({ weekday: "short" }),
      number: { format: (n: number) => sameSpaces(number.format(n)) },
    };
  }, [locale]);
  const text = { ...contributionChartLabels, ...labels };
  const plural = useMemo(() => new Intl.PluralRules(locale), [locale]);
  const noun = (n: number) => (plural.select(n) === "one" ? unit.one : unit.other);
  const dayWord = (n: number) => (plural.select(n) === "one" ? text.day : text.days);
  const length = model?.counts.length ?? 0;
  const lead = model?.lead ?? 0;
  const cols = model?.weeks ?? 1;

  // The two layouts share one drawing width (the isometric board's); the height eases between them.
  const frame = useMemo(() => {
    const corners = Array.from({ length }, (_, i) => [Math.floor((i + lead) / 7), (i + lead) % 7] as const);
    if (!corners.length) return { minX: 0, vbW: 1, isoTop: 0, isoH: 1, gutter: 0, pitch: 1 };
    const xs = corners.flatMap(([gx, gy]) => [contributionIso(gx, gy + 1, 0, S)[0], contributionIso(gx + 1, gy, 0, S)[0]]);
    const minX = Math.min(...xs) - 6;
    const vbW = Math.max(...xs) + 6 - minX;
    const isoTop = Math.min(...corners.map(([gx, gy]) => contributionIso(gx, gy, TALLEST + PLATE, S)[1])) - 10;
    const isoBottom = Math.max(...corners.map(([gx, gy]) => contributionIso(gx + 1, gy + 1, 0, S)[1])) + 8;
    const gutter = 2.6 * S;
    return { minX: r2(minX), vbW: r2(vbW), isoTop: r2(isoTop), isoH: r2(isoBottom - isoTop), gutter: r2(gutter), pitch: r2((vbW - gutter - 4) / cols) };
  }, [length, lead, cols]);

  const layout = chartEase(chartClamp(t / 0.62)); // tiles slide into the plane…
  const rise = chartEase(chartClamp((t - 0.38) / 0.62)); // …then bars grow
  const monthBand = 1.5 * S;
  const flatH = monthBand + 7 * frame.pitch + 6;
  const vbH = r2(chartLerp(flatH, frame.isoH, layout));
  const top = frame.isoTop;
  const origin = { x: frame.minX + frame.gutter, y: top + monthBand };
  const point = (x: number, y: number, z: number) => {
    const fx = origin.x + x * frame.pitch;
    const fy = origin.y + y * frame.pitch;
    const [ix, iy] = contributionIso(x, y, z * rise, S);
    return [chartLerp(fx, ix, layout), chartLerp(fy, iy, layout)] as const;
  };
  const poly = (pts: (readonly [number, number])[]) => pts.map(([px, py]) => `${px.toFixed(2)},${py.toFixed(2)}`).join(" ");

  // A narrow calendar scrolls; keep the newest weeks in view, on load and while the morph changes its width.
  useLayoutEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [t, length]);

  if (!model || length === 0 || days.length === 0) {
    return (
      <div className={`flex w-full min-w-0 flex-col gap-4 ${className}`} {...rest}>
        {title && <p className="truncate text-body-lg font-medium leading-5 tracking-[-0.01em] text-ink">{title}</p>}
        {description && <p className="-mt-3.5 text-label leading-5 text-ink-muted">{description}</p>}
        <p role="status" className="grid min-h-32 place-items-center rounded-nested bg-inset px-4 text-label leading-5 text-ink-muted">
          {text.empty}
        </p>
      </div>
    );
  }

  const dateOf = (i: number) => new Date(model.start + i * CHART_DAY);
  const max = Math.max(1, ...model.counts);
  const heading = title ?? `${formats.number.format(model.total)} ${noun(model.total)} ${period}`;
  const name = label ?? heading;
  const range = (from: number, to: number) => (from === to ? formats.day.format(dateOf(from)) : formatRangeWith(formats.day.raw, dateOf(from), dateOf(to)));
  const activeDays = model.counts.filter((c) => c > 0).length;
  const statItems = [
    { label: text.active, value: formats.number.format(activeDays), unit: dayWord(activeDays), detail: fillLabel(text.of, { count: formats.number.format(length) }) },
    { label: text.busiest, value: formats.number.format(model.counts[model.busiest]), unit: noun(model.counts[model.busiest]), detail: model.counts[model.busiest] ? formats.day.format(dateOf(model.busiest)) : text.noneYet },
    { label: text.longest, value: formats.number.format(model.longest.length), unit: dayWord(model.longest.length), detail: model.longest.length ? range(model.longest.from, model.longest.to) : text.noneYet },
    { label: text.current, value: formats.number.format(model.current.length), unit: dayWord(model.current.length), detail: model.current.length ? range(model.current.from, model.current.to) : text.noneToday },
  ];
  const dayText = (i: number) =>
    fillLabel(text.dayText, { count: model.counts[i] ? formats.number.format(model.counts[i]) : text.none, unit: noun(model.counts[i]), date: formats.long.format(dateOf(i)) });
  const summary = fillLabel(text.summary, {
    heading,
    active: formats.number.format(activeDays),
    length: formats.number.format(length),
    date: formats.long.format(dateOf(model.busiest)),
    count: formats.number.format(model.counts[model.busiest]),
    longest: `${formats.number.format(model.longest.length)} ${dayWord(model.longest.length)}`,
    current: `${formats.number.format(model.current.length)} ${dayWord(model.current.length)}`,
  });

  const prisms = model.counts
    .map((count, i) => {
      const slot = i + lead;
      const gx = Math.floor(slot / 7);
      const gy = slot % 7;
      return { i, gx, gy, depth: gx + gy, h: count ? PLATE + (count / max) * TALLEST : PLATE, color: LEVELS[model.levels[i]] };
    })
    .sort((a, b) => a.depth - b.depth || a.gx - b.gx);
  const hovered = active === null ? null : prisms.find((p) => p.i === active) ?? null;
  const anchor = hovered ? point(hovered.gx + 0.5, hovered.gy + 0.5 * layout, hovered.h) : null;

  const months: { week: number; label: string }[] = [];
  for (let i = 0; i < length; i++) {
    const d = dateOf(i);
    if (i === 0 || d.getUTCDate() === 1) months.push({ week: Math.floor((i + lead) / 7), label: formats.month.format(d) });
  }
  if (months.length > 1 && months[1].week - months[0].week < 3) months.shift();
  const weekdayRows = [1, 3, 5].map((row) => ({ row, text: formats.weekday.format(new Date((3 + ((row + weekStartsOn) % 7)) * CHART_DAY)) }));

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = ({ ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 } as Record<string, number>)[e.key];
    const from = active ?? length - 1;
    const next = e.key === "Home" ? 0 : e.key === "End" ? length - 1 : step === undefined ? null : active === null ? length - 1 : from + step;
    if (next !== null) {
      e.preventDefault();
      setActive(chartClamp(next, 0, length - 1));
    } else if (e.key === "Escape" && active !== null) {
      e.preventDefault();
      setActive(null);
    }
  };
  const onPointerOver = (e: PointerEvent<SVGSVGElement>) => {
    const hit = (e.target as Element).closest?.("[data-day]");
    if (hit) setActive(Number(hit.getAttribute("data-day")));
  };
  const tipX = anchor ? (anchor[0] - frame.minX) / frame.vbW : 0;
  // Labels stay 12 px on screen, whatever the board's scale.
  const labelSize = r2((12 * frame.vbW) / Math.max(stageWidth, 1));

  return (
    <div className={`@container flex w-full min-w-0 flex-col gap-4 ${className}`} {...rest}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-body-lg font-medium leading-5 tracking-[-0.01em] text-ink">{heading}</p>
          {description && <p className="mt-0.5 text-label leading-5 text-ink-muted">{description}</p>}
        </div>
        {views.length > 1 && (
          <SegmentedControl
            aria-label={text.view}
            size="sm"
            options={[
              { value: "calendar", label: text.calendar, icon: <Grid3x3 /> },
              { value: "3d", label: text.threeD, icon: <Box /> },
            ].filter((o) => views.includes(o.value as ContributionChartView))}
            value={view}
            onValueChange={(v) => setView(v as ContributionChartView)}
          />
        )}
      </div>

      {stats && (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-4 @2xl:grid-cols-4 @2xl:gap-x-6">
          {statItems.map((s) => (
            <div key={s.label} className="flex min-w-0 flex-col">
              <dt className="text-label leading-5 text-ink-muted">{s.label}</dt>
              <dd className="mt-0.5 flex flex-wrap items-end gap-x-2 gap-y-0.5">
                <span className="text-display-sm font-semibold leading-8 tracking-[-0.02em] text-ink tabular-nums">{s.value}</span>
                <span className="flex min-w-0 flex-col pb-0.5 leading-tight">
                  <span className="text-label text-ink">{s.unit}</span>
                  <span className="text-caption text-ink-muted">{s.detail}</span>
                </span>
              </dd>
            </div>
          ))}
        </dl>
      )}

      <div ref={scroller} className="-m-1.5 min-w-0 overflow-x-auto p-1.5 [scrollbar-width:thin]">
        <div
          ref={stageRef}
          tabIndex={0}
          role="group"
          aria-roledescription={text.role}
          aria-label={fillLabel(text.board, { name, view: view === "3d" ? text.threeD : text.calendarView })}
          aria-describedby={`${uid}-summary ${uid}-hint`}
          onKeyDown={onKey}
          onBlur={() => setActive(null)}
          onPointerLeave={(e) => {
            if (e.pointerType !== "mouse") return;
            if (e.currentTarget !== document.activeElement || !e.currentTarget.matches(":focus-visible")) setActive(null);
          }}
          className={`relative rounded-control-xs ${ring}`}
          // A calendar needs room to stay legible, so it scrolls on a phone; the 3D board fits any width, and on a wide
          // screen it stops growing once it is about 440px tall.
          style={{ minWidth: Math.round(chartLerp(cols * 11 + 40, 0, layout)), maxWidth: Math.round((MAX_BOARD * frame.vbW) / vbH), marginInline: "auto" }}
        >
          <svg viewBox={`${frame.minX} ${top} ${frame.vbW} ${vbH}`} aria-hidden className="block h-auto w-full overflow-visible [direction:ltr]" onPointerOver={onPointerOver}>
            {/* Calendar labels fade as the tiles leave the plane. */}
            <g opacity={1 - layout} className="fill-ink-muted" style={{ fontSize: labelSize }}>
              {months.map((m) => (
                <text key={`${m.week}-${m.label}`} x={r2(origin.x + m.week * frame.pitch)} y={r2(origin.y - 5)}>
                  {m.label}
                </text>
              ))}
              {weekdayRows.map((w) => (
                <text key={w.row} x={frame.minX} y={r2(origin.y + (w.row + 0.5) * frame.pitch)} dominantBaseline="central">
                  {w.text}
                </text>
              ))}
            </g>
            {prisms.map((p) => {
              const [x0, x1, y0, y1] = [p.gx + GAP / 2, p.gx + 1 - GAP / 2, p.gy + GAP / 2, p.gy + 1 - GAP / 2];
              const on = active === p.i;
              // Rounded tiles: the top face is inset by the radius, then a same-colour round-joined stroke grows it back,
              // which rounds every corner. In 3D the radius is gone.
              const round = CORNER * (1 - layout);
              const inset = round / frame.pitch;
              const face = poly([point(x0 + inset, y0 + inset, p.h), point(x1 - inset, y0 + inset, p.h), point(x1 - inset, y1 - inset, p.h), point(x0 + inset, y1 - inset, p.h)]);
              return (
                <g key={p.i} data-day={p.i}>
                  {rise > 0.001 && (
                    <>
                      {/* Faces share the day's colour, darkened by their angle to the light. */}
                      <polygon points={poly([point(x0, y1, p.h), point(x1, y1, p.h), point(x1, y1, 0), point(x0, y1, 0)])} fill={`color-mix(in oklab, ${p.color} 84%, var(--kiln-shade))`} />
                      <polygon points={poly([point(x1, y0, p.h), point(x1, y1, p.h), point(x1, y1, 0), point(x1, y0, 0)])} fill={`color-mix(in oklab, ${p.color} 68%, var(--kiln-shade))`} />
                    </>
                  )}
                  {/* The hover ring: the same rounded shape, a little wider, under the tile. */}
                  {on && <polygon points={face} fill="var(--kiln-ink)" stroke="var(--kiln-ink)" strokeWidth={2 * round + 2.4} strokeLinejoin="round" />}
                  <polygon points={face} fill={p.color} stroke={p.color} strokeWidth={2 * round} strokeLinejoin="round" />
                </g>
              );
            })}
          </svg>

          {anchor && hovered && (
            <span aria-hidden className="pointer-events-none absolute z-10" style={{ left: `${tipX * 100}%`, top: `${((anchor[1] - top) / vbH) * 100}%` }}>
              <span
                className={`absolute bottom-0 mb-2 w-max rounded-control-xs bg-contrast px-2.5 py-1.5 text-caption font-medium leading-4 text-on-contrast shadow-floating ${
                  tipX < 0.18 ? "-left-3" : tipX > 0.82 ? "-right-3" : "left-0 -translate-x-1/2"
                }`}
              >
                {dayText(hovered.i)}
              </span>
            </span>
          )}
        </div>
      </div>

      <div className="flex min-w-0 flex-wrap items-center justify-end gap-x-4 gap-y-2 text-caption leading-4 text-ink-muted">
        <div aria-hidden className="flex items-center gap-1.5">
          <span>{text.less}</span>
          {LEVELS.map((color, level) => (
            <span key={level} className="size-2.5 rounded-micro" style={{ background: color }} />
          ))}
          <span>{text.more}</span>
        </div>
      </div>
      <p id={`${uid}-summary`} className="sr-only">
        {summary}
      </p>
      <p id={`${uid}-hint`} className="sr-only">
        {fillLabel(text.hint, { units: unit.other })}
      </p>
      <p aria-live="polite" className="sr-only">
        {active !== null ? dayText(active) : ""}
      </p>
    </div>
  );
}
