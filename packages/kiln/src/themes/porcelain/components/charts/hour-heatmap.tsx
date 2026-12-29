/*!
 * Kiln · Porcelain · Hour heatmap
 * Ported from Panelo UI (https://github.com/raycanvas-ai/paneloui), components/panelo/blocks/charts/activity-heatmap.tsx @ e619cf0.
 * Copyright (c) 2026 Raycanvas. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities; built from plain timestamped points, so every period's ranges come from the
 * data and the day view appears only when there is something inside an hour to show; the forecast starts after the cell
 * holding `now`; the period and the spreadsheet view as values you can control, switched with Segmented control,
 * Select and Button; hours run down from morning like a calendar; column headers and row headers for screen readers,
 * and one grid row per row instead of `display: contents`; a value appears in a tooltip over the cell (the month view's
 * tiny dates are gone, below 12 px); arrow keys, Home and End along a row, Ctrl+Home and Ctrl+End to the corners;
 * Escape hides the tooltip; the shared reduced-motion hook.
 */
"use client";

import { useEffect, useId, useMemo, useRef, useState, type ComponentProps, type CSSProperties, type FocusEvent, type KeyboardEvent, type PointerEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Table2 } from "lucide-react";
import { useMergedRefs } from "../../../../core/refs.js";
import { formatRangeWith, sameSpaces } from "../../../../core/dates.js";
import { useClearOnTapAway } from "../../../../core/charts-flow.js";
import { fillLabel } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { useControllableState } from "../../../../core/state.js";
import { CHART_DAY, chartClamp, chartUtcTime, hourHeatmapData, hourHeatmapMatrix, hourHeatmapRanges, type HourHeatmapCell, type HourHeatmapPeriod } from "../../../../core/charts-cards.js";
import { Button } from "../actions/button.js";
import { SegmentedControl } from "../choice/segmented-control.js";
import { Select } from "../choice/select.js";

export type { HourHeatmapPeriod } from "../../../../core/charts-cards.js";

export interface HourHeatmapPoint {
  /** When, as wall-clock time in the zone you want to show, e.g. "2026-12-08T14:00" (or with a zone, read as UTC). */
  time: string;
  /** How much happened then, e.g. 312 visits. Points in the same hour (or slot) add up. */
  value: number;
}

/** Every word Hour heatmap writes or reads out. `{units}` is `unit.other`; `{name}` and the rest are filled in. */
export const hourHeatmapLabels = {
  /** The grid's name when it has no `title` or `label`. */
  chart: "Hour heatmap",
  /** Shown instead of the grid when there are no points. */
  empty: "No activity yet",
  /** A cell without a value. */
  missing: "No data",
  /** The period switch and its options. */
  period: "Period",
  day: "Day",
  week: "Week",
  twoWeeks: "2 weeks",
  month: "Month",
  year: "Year",
  /** Names the range picker. */
  range: "Range",
  /** The button that shows the numbers as a table, and the table's name. */
  table: "Table",
  tableName: "{name}, table",
  /** Ends the table's caption when some values are forecast. */
  forecastNote: "Values in italics are forecast.",
  /** What the row headers are. */
  hour: "Hour",
  weekOf: "Week of",
  weekday: "Weekday",
  /** A forecast cell, and the forecast key. */
  forecast: "forecast",
  forecastKey: "Forecast",
  /** The ends of the colour key. */
  less: "Less",
  more: "More",
  /** Read once the grid has focus; `{forecast}` is `forecastAfter` when some cells are forecast. */
  hint: "Darker cells mean more {units}.{forecast} Use the arrow keys to move between cells.",
  forecastAfter: " Grey cells are forecast, after {date}, {time}.",
};

export type HourHeatmapLabels = typeof hourHeatmapLabels;

export interface HourHeatmapProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** Hourly (or finer) values. Finer points unlock the day view, split into ten-minute slots. */
  points: HourHeatmapPoint[];
  /** Cells after the one holding this time read as forecast, in grey, e.g. "2026-12-11T15:00". */
  now?: string;
  /** First and last hour of the day shown, e.g. [8, 19] for 8 am to 7 pm. Defaults to the hours the data covers. */
  hours?: [number, number];
  /** The periods offered, in order (default day, week, month and year; day only with finer than hourly points). */
  periods?: HourHeatmapPeriod[];
  /** The period shown, when you control it. */
  period?: HourHeatmapPeriod;
  /** The period at first when uncontrolled (default "week"). */
  defaultPeriod?: HourHeatmapPeriod;
  /** Called with the new period when someone switches. */
  onPeriodChange?: (period: HourHeatmapPeriod) => void;
  /** Days across the week view: 7, or 14 (default) for two weeks. */
  weekDays?: 7 | 14;
  /** The first day of a week: 0 for Sunday or 1 for Monday (default). */
  weekStartsOn?: 0 | 1;
  /** Minutes in a day view slot (default 10). */
  slotMinutes?: number;
  /** Shows the numbers as a table instead of the grid, when you control it. */
  table?: boolean;
  /** The table at first when uncontrolled (default false). */
  defaultTable?: boolean;
  /** Called when someone switches between the grid and the table. */
  onTableChange?: (table: boolean) => void;
  /** Nouns for the value (default visit, visits). */
  unit?: { one: string; other: string };
  /** Formats a value in tooltips, the table and the spoken labels (default 1,284). */
  format?: (value: number) => string;
  /** Heading above the grid, e.g. "Visits by hour". */
  title?: string;
  /** Under the title, e.g. "All pages, local time". */
  description?: string;
  /** Names the grid for screen readers, e.g. "Visits by hour". Defaults to the title. */
  label?: string;
  /** Replaces any of the words the grid writes, e.g. `{ empty: "No trains yet" }`. */
  labels?: Partial<HourHeatmapLabels>;
  /** Locale for dates, hours and numbers, e.g. "en-GB" (default "en-US"). Hours keep running left to right on a right-to-left page. */
  locale?: string;
}

const PERIODS: HourHeatmapPeriod[] = ["day", "week", "month", "year"];
const LABELS = "3.25rem";
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-1 focus-visible:ring-offset-panel";
/** Sequential: one hue from near the panel to full signal. The forecast reads in grey on the same scale. */
const fillFor = (cell: HourHeatmapCell, max: number) => {
  if (cell.value === null) return "color-mix(in oklab, var(--kiln-ink) 4%, transparent)";
  const t = chartClamp(cell.value / max);
  return cell.forecast ? `color-mix(in oklab, var(--kiln-ink-faint) ${Math.round(14 + 66 * t)}%, var(--kiln-panel))` : `color-mix(in oklab, var(--kiln-signal) ${Math.round(10 + 90 * t)}%, var(--kiln-panel))`;
};
const RAMP = [0, 0.25, 0.5, 0.75, 1];

export function HourHeatmap({
  points,
  now: nowProp,
  hours,
  periods: periodsProp,
  period: periodProp,
  defaultPeriod = "week",
  onPeriodChange,
  weekDays = 14,
  weekStartsOn = 1,
  slotMinutes = 10,
  table: tableProp,
  defaultTable = false,
  onTableChange,
  unit = { one: "visit", other: "visits" },
  format,
  title,
  description,
  label,
  labels,
  locale = "en-US",
  className = "",
  ref: forwarded,
  ...rest
}: HourHeatmapProps) {
  const uid = useId();
  const reduce = useReduceMotion();
  const data = useMemo(() => hourHeatmapData(points, slotMinutes), [points, slotMinutes]);
  const now = nowProp ? chartUtcTime(nowProp) : NaN;
  const periods = (periodsProp ?? PERIODS).filter((p) => p !== "day" || data.subHour || periodsProp?.includes("day"));
  const [rawPeriod, setPeriod] = useControllableState<HourHeatmapPeriod>(periodProp, defaultPeriod, onPeriodChange);
  const period = periods.includes(rawPeriod) ? rawPeriod : (periods[0] ?? "week");
  const [table, setTable] = useControllableState<boolean>(tableProp, defaultTable, onTableChange);
  const fmt = format ?? ((v: number) => v.toLocaleString(locale));
  const text = { ...hourHeatmapLabels, ...labels };
  const plural = useMemo(() => new Intl.PluralRules(locale), [locale]);
  const noun = (v: number) => (plural.select(v) === "one" ? unit.one : unit.other);

  // Each period keeps the range it was left on; at first, the range holding `now`, or else the latest one.
  const ranges = useMemo(() => hourHeatmapRanges(data, period, weekStartsOn, weekDays), [data, period, weekStartsOn, weekDays]);
  const [picked, setPicked] = useState<Partial<Record<HourHeatmapPeriod, number>>>({});
  const holding = Number.isFinite(now) ? ranges.findLast((r) => r <= now) : undefined;
  const start = picked[period] !== undefined && ranges.includes(picked[period]!) ? picked[period]! : (holding ?? ranges[ranges.length - 1] ?? NaN);
  const matrix = useMemo(
    () => (Number.isFinite(start) ? hourHeatmapMatrix(data, period, start, { hours, now, weekStartsOn, weekDays, slotMinutes }) : null),
    [data, period, start, hours, now, weekStartsOn, weekDays, slotMinutes],
  );

  // Times are read in UTC, so a page built on a server shows the same hours as the browser; every text goes through
  // sameSpaces, as Node and Chrome put different spaces in dates and ranges.
  const f = useMemo(() => {
    const options = {
      hour: { hour: "numeric" },
      time: { hour: "numeric", minute: "2-digit" },
      weekday: { weekday: "short" },
      dayShort: { weekday: "short", day: "numeric" },
      dayNum: { day: "numeric" },
      dayMonth: { day: "numeric", month: "short" },
      dayLong: { weekday: "short", month: "short", day: "numeric" },
      dayYear: { weekday: "short", month: "short", day: "numeric", year: "numeric" },
      month: { month: "short" },
      monthYear: { month: "long", year: "numeric" },
      year: { year: "numeric" },
      span: { month: "short", day: "numeric", year: "numeric" },
    } satisfies Record<string, Intl.DateTimeFormatOptions>;
    return Object.fromEntries(
      Object.entries(options).map(([key, o]) => {
        const raw = new Intl.DateTimeFormat(locale, { ...o, timeZone: "UTC" });
        return [key, { raw, format: (v: number) => sameSpaces(raw.format(v)) }];
      }),
    ) as Record<keyof typeof options, { raw: Intl.DateTimeFormat; format: (v: number) => string }>;
  }, [locale]);
  const rangeLabel = (r: number) =>
    period === "day"
      ? f.dayYear.format(r)
      : period === "week"
        ? formatRangeWith(f.span.raw, r, r + (weekDays - 1) * CHART_DAY)
        : period === "month"
          ? f.monthYear.format(r)
          : f.year.format(r);

  // The roving tab stop and the tooltip: the cell in focus, or under the pointer.
  const gridRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const rootRef = useMergedRefs(boxRef, forwarded);
  const [focusAt, setFocusAt] = useState<[number, number] | null>(null);
  const [tip, setTip] = useState<{ r: number; c: number; x: number; y: number } | null>(null);
  useClearOnTapAway(boxRef, tip !== null, () => setTip(null));
  useEffect(() => {
    setTip(null);
    setFocusAt(null);
  }, [period, start]);
  const rowsN = matrix?.rows.length ?? 0;
  const colsN = matrix?.cols.length ?? 0;
  const firstCell = (): [number, number] => {
    for (let r = 0; r < rowsN; r++) for (let c = 0; c < colsN; c++) if (Number.isFinite(matrix!.cells[r][c].start)) return [r, c];
    return [0, 0];
  };
  const stop = focusAt && focusAt[0] < rowsN && focusAt[1] < colsN ? focusAt : firstCell();
  const cellEl = (r: number, c: number) => gridRef.current?.querySelector<HTMLElement>(`[data-cell="${r}-${c}"]`) ?? null;
  const place = (r: number, c: number, el: HTMLElement) => {
    const box = boxRef.current?.getBoundingClientRect();
    const rect = el.getBoundingClientRect();
    if (box) setTip({ r, c, x: rect.left - box.left + rect.width / 2, y: rect.top - box.top });
  };
  const cellOf = (target: EventTarget | null) => {
    const el = (target as Element | null)?.closest?.<HTMLElement>("[data-cell]");
    if (!el || !gridRef.current?.contains(el)) return null;
    const [r, c] = el.dataset.cell!.split("-").map(Number);
    return { el, r, c };
  };

  if (!matrix) {
    return (
      <div ref={rootRef} className={`flex w-full min-w-0 flex-col gap-4 ${className}`} {...rest}>
        {title && <p className="truncate text-body-lg font-medium leading-5 tracking-[-0.01em] text-ink">{title}</p>}
        <p role="status" className="grid min-h-32 place-items-center rounded-nested bg-inset px-4 text-label leading-5 text-ink-muted">
          {text.empty}
        </p>
      </div>
    );
  }

  const m = matrix;
  const rowLabel = (r: number) => {
    const v = m.rows[r];
    if (m.rowKind === "hour") return f.hour.format(v % CHART_DAY);
    if (m.rowKind === "week") return f.dayMonth.format(Math.max(v, start));
    return f.weekday.format((3 + ((v + weekStartsOn) % 7)) * CHART_DAY);
  };
  const colLabel = (c: number): { full: string; short: string } => {
    const v = m.cols[c];
    if (m.colKind === "slot") {
      const text = `:${String(Math.round(v / 60_000)).padStart(2, "0")}`;
      return { full: text, short: text };
    }
    if (m.colKind === "day") return { full: f.dayShort.format(v), short: f.dayNum.format(v) };
    if (m.colKind === "weekday") {
      const text = f.weekday.format((3 + ((v + weekStartsOn) % 7)) * CHART_DAY);
      return { full: text, short: text };
    }
    const startsMonth = c === 0 || new Date(v - 7 * CHART_DAY).getUTCMonth() !== new Date(v).getUTCMonth();
    const text = startsMonth ? f.month.format(Math.max(v, start)) : "";
    return { full: text, short: text };
  };
  const cellName = (cell: HourHeatmapCell) =>
    m.rowKind === "hour" ? `${f.dayLong.format(cell.start)}, ${m.colKind === "slot" ? f.time.format(cell.start) : f.hour.format(cell.start)}` : f.dayYear.format(cell.start);
  const cellValue = (cell: HourHeatmapCell) => (cell.value === null ? text.missing : `${fmt(cell.value)} ${noun(cell.value)}`);
  const anyForecast = m.cells.some((row) => row.some((c) => c.forecast));
  const name = label ?? title ?? text.chart;
  const heading = `${name}, ${rangeLabel(start)}`;
  const year = period === "year";
  const rowHeight = `clamp(${m.minRow}px, calc(((100cqw - ${LABELS}) / ${colsN} - 3px) / ${m.ratio}), ${m.maxRow}px)`;
  const template: CSSProperties = { gridTemplateColumns: `${LABELS} repeat(${colsN}, minmax(${m.minCol}px, 1fr))`, gap: year ? 2 : 3 };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const hit = cellOf(e.target);
    if (!hit) return;
    const { r, c } = hit;
    const ctrl = e.ctrlKey || e.metaKey;
    const moves: Record<string, [number, number]> = {
      ArrowUp: [r - 1, c],
      ArrowDown: [r + 1, c],
      ArrowLeft: [r, c - 1],
      ArrowRight: [r, c + 1],
      Home: ctrl ? [0, 0] : [r, 0],
      End: ctrl ? [rowsN - 1, colsN - 1] : [r, colsN - 1],
    };
    const to = moves[e.key];
    if (to) {
      e.preventDefault();
      // Blank slots (outside a month or year) are skipped in the direction of travel.
      let [nr, nc] = [chartClamp(to[0], 0, rowsN - 1), chartClamp(to[1], 0, colsN - 1)];
      const dr = Math.sign(nr - r);
      const dc = Math.sign(nc - c) || (e.key === "Home" ? 1 : e.key === "End" ? -1 : 0);
      while (!cellEl(nr, nc) && nr >= 0 && nr < rowsN && nc >= 0 && nc < colsN && (dr || dc)) {
        nr += dr || 0;
        nc += dr ? 0 : dc;
      }
      cellEl(nr, nc)?.focus();
    } else if (e.key === "Escape" && tip) {
      e.preventDefault();
      setTip(null);
    }
  };
  const onFocus = (e: FocusEvent<HTMLDivElement>) => {
    const hit = cellOf(e.target);
    if (!hit) return;
    setFocusAt([hit.r, hit.c]);
    place(hit.r, hit.c, hit.el);
  };
  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (!gridRef.current?.contains(e.relatedTarget as Node | null)) setTip(null);
  };
  const onPointerOver = (e: PointerEvent<HTMLDivElement>) => {
    const hit = cellOf(e.target);
    if (hit) place(hit.r, hit.c, hit.el);
  };
  const onPointerLeave = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const focused = cellOf(document.activeElement);
    if (focused && focused.el.matches(":focus-visible")) place(focused.r, focused.c, focused.el);
    else setTip(null);
  };
  const tipCell = tip && tip.r < rowsN && tip.c < colsN ? m.cells[tip.r][tip.c] : null;
  const boxWidth = boxRef.current?.clientWidth ?? 0;

  return (
    <div ref={rootRef} className={`@container relative flex w-full min-w-0 flex-col gap-3.5 ${className}`} {...rest}>
      {(title || description) && (
        <div className="min-w-0">
          {title && <p className="truncate text-body-lg font-medium leading-5 tracking-[-0.01em] text-ink">{title}</p>}
          {description && <p className="mt-0.5 text-label leading-5 text-ink-muted">{description}</p>}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {periods.length > 1 && (
          <SegmentedControl
            aria-label={text.period}
            size="sm"
            options={PERIODS.filter((p) => periods.includes(p)).map((p) => ({ value: p, label: p === "week" && weekDays === 14 ? text.twoWeeks : text[p] }))}
            value={period}
            onValueChange={(v) => setPeriod(v as HourHeatmapPeriod)}
          />
        )}
        {ranges.length > 1 && (
          <Select
            aria-label={text.range}
            size="sm"
            options={ranges.map((r) => ({ value: String(r), label: rangeLabel(r) }))}
            value={String(start)}
            onValueChange={(v) => setPicked((prev) => ({ ...prev, [period]: Number(v) }))}
            className="order-last w-full @md:order-none @md:w-56"
          />
        )}
        <Button variant={table ? "primary" : "secondary"} size="sm" aria-pressed={table} leadingIcon={<Table2 />} onClick={() => setTable(!table)} className="ms-auto @max-xs:w-8 @max-xs:gap-0 @max-xs:px-0" aria-label={text.table}>
          <span className="hidden @xs:inline">{text.table}</span>
        </Button>
      </div>

      {table ? (
        <div tabIndex={0} role="region" aria-label={fillLabel(text.tableName, { name: heading })} className={`max-h-[420px] overflow-auto rounded-nested shadow-control ${ring}`}>
          <table className="w-full text-caption leading-4">
            <caption className="sr-only">
              {heading}
              {anyForecast ? `. ${text.forecastNote}` : ""}
            </caption>
            <thead className="sticky top-0 bg-sheet">
              <tr className="border-b border-line text-ink-muted">
                <th scope="col" className="px-3 py-2 text-start font-medium">
                  <span className="sr-only">{m.rowKind === "hour" ? text.hour : m.rowKind === "week" ? text.weekOf : text.weekday}</span>
                </th>
                {m.cols.map((_, c) => (
                  <th key={c} scope="col" className="whitespace-nowrap px-2 py-2 text-end font-medium">
                    {colLabel(c).full || <span aria-hidden>·</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line tabular-nums">
              {m.rows.map((_, r) => (
                <tr key={r}>
                  <th scope="row" className="whitespace-nowrap px-3 py-1.5 text-start font-medium text-ink">
                    {rowLabel(r)}
                  </th>
                  {m.cells[r].map((cell, c) => (
                    <td key={c} className={`px-2 py-1.5 text-end ${cell.forecast ? "italic text-ink-muted" : "text-ink"}`}>
                      {Number.isFinite(cell.start) && cell.value !== null ? fmt(cell.value) : ""}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className={m.minCol ? "-m-1 overflow-x-auto p-1 [scrollbar-width:thin]" : ""}>
          <div
            ref={gridRef}
            role="grid"
            dir="ltr"
            aria-label={heading}
            aria-readonly="true"
            aria-describedby={`${uid}-note`}
            className="flex min-w-0 flex-col"
            style={{ gap: year ? 2 : 3, minWidth: m.minCol ? `calc(${LABELS} + ${colsN * (m.minCol + 2)}px)` : undefined }}
            onKeyDown={onKeyDown}
            onFocus={onFocus}
            onBlur={onBlur}
            onPointerOver={onPointerOver}
            onPointerLeave={onPointerLeave}
          >
            <div role="row" className="grid" style={template}>
              {/* The corner keeps its grid column; only its text is hidden. */}
              <span role="columnheader">
                <span className="sr-only">{m.rowKind === "hour" ? text.hour : m.rowKind === "week" ? text.weekOf : text.weekday}</span>
              </span>
              {m.cols.map((_, c) => {
                const col = colLabel(c);
                return (
                  // Short labels may spill into the gap beside them rather than cut "10" to "1…".
                  <span key={c} role="columnheader" className={`min-w-0 whitespace-nowrap pb-0.5 text-caption leading-4 text-ink-muted ${year ? "overflow-visible text-start" : "flex justify-center overflow-visible"}`}>
                    {col.full === col.short ? (
                      col.full
                    ) : (
                      // Weekday names join the dates once each column has room for them.
                      <>
                        <span className={colsN > 7 ? "hidden @3xl:inline" : "hidden @xl:inline"}>{col.full}</span>
                        <span className={colsN > 7 ? "@3xl:hidden" : "@xl:hidden"}>{col.short}</span>
                      </>
                    )}
                  </span>
                );
              })}
            </div>
            {m.rows.map((_, r) => (
              <div key={r} role="row" className="grid" style={{ ...template, height: rowHeight }}>
                <span role="rowheader" className="flex items-center whitespace-nowrap pe-2 text-caption leading-4 text-ink-muted">
                  {year && r % 2 === 1 ? <span className="sr-only">{rowLabel(r)}</span> : rowLabel(r)}
                </span>
                {m.cells[r].map((cell, c) => {
                  if (!Number.isFinite(cell.start)) return <span key={c} aria-hidden />;
                  const on = tip?.r === r && tip?.c === c;
                  return (
                    <span
                      key={c}
                      role="gridcell"
                      data-cell={`${r}-${c}`}
                      tabIndex={stop[0] === r && stop[1] === c ? 0 : -1}
                      aria-label={`${cellName(cell)}: ${cellValue(cell)}${cell.forecast ? `, ${text.forecast}` : ""}`}
                      className={`block min-w-0 cursor-default transition-shadow duration-100 ${year ? "rounded-micro" : "rounded-mini"} ${on ? "outline outline-2 outline-offset-1 outline-ink" : ""} ${ring}`}
                      style={{ background: fillFor(cell, m.max) }}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      <div aria-hidden className="flex flex-wrap items-center justify-end gap-x-5 gap-y-2 text-caption leading-4 text-ink-muted">
        <span className="flex items-center gap-1.5">
          {text.less}
          {RAMP.map((t) => (
            <span key={t} className="size-2.5 rounded-micro" style={{ background: fillFor({ start: 0, value: t * 100, forecast: false }, 100) }} />
          ))}
          {text.more}
        </span>
        {anyForecast && (
          <span className="flex items-center gap-1.5">
            {text.forecastKey}
            {RAMP.slice(1, 4).map((t) => (
              <span key={t} className="size-2.5 rounded-micro" style={{ background: fillFor({ start: 0, value: t * 100, forecast: true }, 100) }} />
            ))}
          </span>
        )}
      </div>
      <p id={`${uid}-note`} className="sr-only">
        {fillLabel(text.hint, {
          units: unit.other,
          forecast: anyForecast && Number.isFinite(now) ? fillLabel(text.forecastAfter, { date: f.dayLong.format(now), time: f.time.format(now) }) : "",
        })}
      </p>

      <AnimatePresence>
        {!table && tipCell && tip && (
          <motion.div
            key="tip"
            aria-hidden
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.12 }}
            className="pointer-events-none absolute z-10 w-max -translate-x-1/2 -translate-y-full rounded-control-xs bg-contrast px-2.5 py-1.5 text-center shadow-floating"
            style={{ left: chartClamp(tip.x, 90, Math.max(90, boxWidth - 90)), top: tip.y - 6 }}
          >
            <p className="text-label font-medium leading-5 tabular-nums text-on-contrast">
              {tipCell.value === null ? text.missing : `${fmt(tipCell.value)} ${noun(tipCell.value)}`}
              {tipCell.forecast ? ` · ${text.forecast}` : ""}
            </p>
            <p className="text-caption leading-4 text-[color-mix(in_srgb,var(--kiln-on-contrast)_64%,transparent)]">{cellName(tipCell)}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
