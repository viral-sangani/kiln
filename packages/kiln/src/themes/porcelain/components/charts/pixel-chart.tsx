/*!
 * Kiln · Porcelain · Pixel chart
 * Ported from Panelo UI (https://github.com/raycanvas-ai/paneloui), components/panelo/blocks/charts/sales-chart.tsx and
 * sales-data.ts @ e619cf0.
 * Copyright (c) 2026 Raycanvas. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities; Line chart's API (categories and series, format, formatAxis, categoryLabel,
 * ticks, legend, an active point you can control); any number of stacked series in Kiln's data colours; columns per
 * group fitted to the width, so a phone keeps every month without scrolling sideways; the middle column of each group
 * reaches its value, and the marker sits on the stack's top (it sat on one series); squares drawn as patterns rather
 * than thousands of elements; the guide as one slider with a visible focus ring instead of a button per group; Escape
 * lets go of the guide; a summary and a hidden table for screen readers; squares fill up once in view; the shared
 * reduced-motion hook.
 */
"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { axisLabels, chartKey, useClearOnTapAway } from "../../../../core/charts-flow.js";
import { fillLabel } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { chartClamp, chartNiceScale, pixelChartColumns, pixelChartColumnsFor } from "../../../../core/charts-cards.js";

export interface PixelChartSeries {
  /** Legend and tooltip name, e.g. "New customers". */
  name: string;
  /** One value per category, in the same order as `categories`; `null` counts as nothing. Series stack bottom up. */
  values: (number | null)[];
  /** Any CSS color. Defaults to Kiln's data colours, viz-1 to viz-5, in order. */
  color?: string;
}

/** Every word Pixel chart shows or reads out. `{name}`, `{from}` and the rest are filled in. */
export const pixelChartLabels = {
  /** The chart's name when it has no `title` or `label`. */
  chart: "Pixel chart",
  /** Shown in the plot when there is nothing to draw. */
  empty: "No data yet",
  /** In place of a value that is missing. */
  missing: "No data",
  /** The stack's sum in the tooltip, the table and what screen readers hear. */
  total: "Total",
  /** Heads the categories in the data table read by screen readers, e.g. "Month". */
  category: "Category",
  /** Opens the summary read by screen readers. */
  range: "{name}, {from} to {to}.",
  /** After the range when series are stacked; `{series}` lists them, e.g. "Rain and Snow". */
  stacked: "{series} stacked.",
  /** The rest of the summary. */
  extremes: "Highest {highAt}, {high}. Lowest {lowAt}, {low}.",
  /** The rest of the summary when series are stacked. */
  stackExtremes: "Highest total {highAt}, {high}. Lowest total {lowAt}, {low}.",
  /** Names the guide, which screen readers announce as a slider. */
  points: "{name}, column by column",
  /** Read once the guide has focus. */
  hint: "Use the arrow keys to read each column.",
};

export type PixelChartLabels = typeof pixelChartLabels;

export interface PixelChartProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** The groups along the x axis, e.g. months. */
  categories: string[];
  /** One or more series, stacked from the bottom in this order. */
  series: PixelChartSeries[];
  /** Top of the value axis. Defaults to a round number above the tallest stack. */
  max?: number;
  /** Gridline intervals on the value axis (default 3). */
  ticks?: number;
  /** Squares in a full column (default 24). Rounded to fit the axis's intervals. */
  rows?: number;
  /** Columns per category, e.g. 5. Defaults to as many as keep each square near 10 px wide (an odd number). */
  columns?: number;
  /** Tooltip values and the spoken labels, e.g. "$18,000". */
  format?: (value: number) => string;
  /** Value-axis labels, e.g. "$20k". */
  formatAxis?: (value: number) => string;
  /** The tooltip heading for a category, e.g. "June 2026". Defaults to the category. */
  categoryLabel?: (category: string, index: number) => string;
  /** Plot height in px (default 240). The width follows the container. */
  height?: number;
  /** Names the chart for screen readers, e.g. "Revenue by month, 2026". Defaults to the title. */
  label?: string;
  /** Heading above the chart, e.g. "Revenue". */
  title?: string;
  /** Under the title, e.g. "New and returning customers". */
  description?: string;
  /** The series key above the plot. Default: shown when there is more than one series. */
  legend?: boolean;
  /** Replaces any of the words the chart writes, e.g. `{ empty: "No trains logged", category: "Month" }`. */
  labels?: Partial<PixelChartLabels>;
  /** The highlighted category (index), or null. Hover and the arrow keys move it; it stays where the pointer left it. */
  active?: number | null;
  /** The category highlighted at first when uncontrolled, e.g. 5. */
  defaultActive?: number | null;
  /** Called as the guide moves, and with null after Escape; use it to drive a headline readout. */
  onActiveChange?: (index: number | null) => void;
  /** Locale for numbers, e.g. "de-DE" (default "en-US"). On a right-to-left page the heading, legend and tooltip follow the page; the plot keeps time running left to right. */
  locale?: string;
}

// Kiln's data colours in a fixed order: the signal colour, then four muted hues (--kiln-viz-1 to --kiln-viz-5).
const PALETTE = ["var(--kiln-viz-1)", "var(--kiln-viz-2)", "var(--kiln-viz-3)", "var(--kiln-viz-4)", "var(--kiln-viz-5)"];
const EMPTY = "color-mix(in oklab, var(--kiln-ink) 6%, transparent)";
/** Value axis width, room right of the plot, above the plot and under it for the category labels. */
const AXIS = 44;
const RIGHT = 4;
const TOP = 8;
const BOTTOM = 28;
/** Space between squares, and between the guide and the tooltip. */
const GAP = 2;
const TIP_GAP = 12;
const r2 = (v: number) => Math.round(v * 100) / 100;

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

const keyAt = chartKey;

const muted = "text-[color-mix(in_srgb,var(--kiln-on-contrast)_64%,transparent)]";

export function PixelChart({
  categories,
  series,
  max,
  ticks = 3,
  rows: rowsWanted = 24,
  columns,
  format,
  formatAxis,
  categoryLabel = (c) => c,
  height = 240,
  label,
  title,
  description,
  legend,
  labels,
  active: activeProp,
  defaultActive = null,
  onActiveChange,
  locale = "en-US",
  className = "",
  ...rest
}: PixelChartProps) {
  const uid = useId().replace(/:/g, "");
  const reduce = useReduceMotion();
  const [boxRef, width] = useWidth(560);
  const inView = useInView(boxRef, { once: true, amount: 0.3 });
  const shown = inView || reduce;

  const fmt = format ?? ((v: number) => v.toLocaleString(locale));
  const fmtAxis = formatAxis ?? ((v: number) => new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(v));
  const text = { ...pixelChartLabels, ...labels };
  const name = label ?? title ?? text.chart;
  const n = categories.length;
  const last = n - 1;
  const colors = series.map((s, i) => s.color ?? PALETTE[i % PALETTE.length]);
  const valueAt = (j: number, i: number) => {
    const v = series[j]?.values[i];
    return v === null || v === undefined || !Number.isFinite(v) ? null : Math.max(0, v);
  };
  const stacks = categories.map((_, i) => series.reduce((a, _s, j) => a + (valueAt(j, i) ?? 0), 0));
  const empty = n === 0 || series.length === 0 || series.every((_, j) => categories.every((_c, i) => valueAt(j, i) === null));
  const showLegend = legend ?? series.length > 1;

  const [raw, setActive] = useControllableState<number | null>(activeProp, defaultActive, onActiveChange);
  useClearOnTapAway(boxRef, raw !== null, () => setActive(null));
  const active = !empty && raw !== null && raw >= 0 && raw < n ? raw : null;

  // The value axis: round numbers, and rows that divide evenly between its gridlines.
  const scale = max && max > 0 ? { top: max, ticks: chartNiceScale(max, ticks).ticks.filter((t) => t <= max) } : chartNiceScale(Math.max(...stacks, 0), ticks);
  const intervals = Math.max(1, scale.ticks.length - 1);
  const rows = max && max > 0 ? Math.max(4, Math.round(rowsWanted)) : intervals * Math.max(1, Math.round(rowsWanted / intervals));
  const unit = scale.top / rows;
  const plotW = Math.max(width - AXIS - RIGHT, 1);
  const total = TOP + height + BOTTOM;
  const group = plotW / Math.max(n, 1);
  const per = columns ? Math.max(1, Math.round(columns)) : pixelChartColumnsFor(group);
  const pitchX = plotW / Math.max(n * per, 1);
  const pitchY = height / rows;
  const x = (i: number) => r2(AXIS + (i + 0.5) * group);
  const y = (rowsUp: number) => r2(TOP + height - rowsUp * pitchY);

  const cols = useMemo(
    () => pixelChartColumns(categories.map((_, i) => series.map((_s, j) => valueAt(j, i) ?? 0)), per, rows, unit),
    [categories, series, per, rows, unit],
  );

  // Squares come from one pattern per series laid on a shared grid, so a column is one rectangle per series.
  const squares = useMemo(
    () =>
      cols.flatMap((col, c) =>
        col.tops.map((top, k) => {
          const from = k ? col.tops[k - 1] : 0;
          if (top <= from) return null;
          return <rect key={`${c}-${k}`} x={r2(AXIS + c * pitchX)} y={r2(y(top))} width={r2(pitchX)} height={r2((top - from) * pitchY)} fill={`url(#${uid}-s${k})`} />;
        }),
      ),
    [cols, pitchX, pitchY, height, uid],
  );

  // Category labels that fit: at most one per 40 px, counted back from the latest so the newest always shows.
  const { stride, fit: fitLabel } = axisLabels(categories, plotW, 40);
  const labelled = (i: number) => (last - i) % stride === 0;

  const groupText = (i: number) => {
    const parts = series.map((s, j) => `${s.name} ${valueAt(j, i) === null ? text.missing : fmt(valueAt(j, i)!)}`);
    if (series.length > 1) parts.push(`${text.total} ${fmt(stacks[i])}`);
    return `${categoryLabel(categories[i], i)}: ${parts.join(", ")}`;
  };
  const summary = (() => {
    if (empty) return `${name}: ${text.empty}.`;
    const hi = stacks.reduce((a, v, i) => (v > stacks[a] ? i : a), 0);
    const lo = stacks.reduce((a, v, i) => (v < stacks[a] ? i : a), 0);
    const range = fillLabel(text.range, { name, from: categoryLabel(categories[0], 0), to: categoryLabel(categories[last], last) });
    const values = { high: fmt(stacks[hi]), highAt: categoryLabel(categories[hi], hi), low: fmt(stacks[lo]), lowAt: categoryLabel(categories[lo], lo) };
    const stack = series.length > 1 ? ` ${fillLabel(text.stacked, { series: new Intl.ListFormat(locale).format(series.map((s) => s.name)) })}` : "";
    return `${range}${stack} ${fillLabel(series.length > 1 ? text.stackExtremes : text.extremes, values)}`;
  })();

  const indexAt = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return chartClamp(Math.floor(((e.clientX - r.left) / Math.max(r.width, 1)) * n), 0, last);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const from = active ?? last;
    const to =
      e.key === "ArrowRight" || e.key === "ArrowUp" ? (active === null ? last : from + 1)
      : e.key === "ArrowLeft" || e.key === "ArrowDown" ? from - 1
      : e.key === "Home" ? 0
      : e.key === "End" ? last
      : null;
    if (to !== null) {
      e.preventDefault();
      setActive(chartClamp(to, 0, last));
    } else if (e.key === "Escape" && active !== null) {
      e.preventDefault();
      setActive(null);
    }
  };

  // The marker sits on the top of the active group's tallest column; the tooltip beside the guide, flipped near the end.
  const peak = active === null ? 0 : Math.max(0, ...cols.filter((c) => c.group === active).map((c) => c.tops[c.tops.length - 1] ?? 0));
  const tipRef = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState({ w: 180, h: 80 });
  useLayoutEffect(() => {
    const el = tipRef.current;
    if (el && el.offsetWidth > 0 && (el.offsetWidth !== tip.w || el.offsetHeight !== tip.h)) setTip({ w: el.offsetWidth, h: el.offsetHeight });
  }, [active, tip.w, tip.h]);
  let tipAt = { left: 0, top: 0 };
  if (active !== null) {
    const cx = x(active);
    const left = cx + TIP_GAP + tip.w <= width ? cx + TIP_GAP : cx - TIP_GAP - tip.w;
    tipAt = { left: chartClamp(left, 0, Math.max(0, width - tip.w)), top: chartClamp(y(peak) - tip.h / 2, 0, Math.max(0, TOP + height - tip.h)) };
  }
  const keys = series.map((s) => s.name);

  return (
    <div className={`flex w-full min-w-0 flex-col gap-4 ${className}`} {...rest}>
      {(title || description) && (
        <div className="min-w-0">
          {title && <p className="truncate text-body-lg font-medium leading-5 tracking-[-0.01em] text-ink">{title}</p>}
          {description && <p className="mt-0.5 text-label leading-5 text-ink-muted">{description}</p>}
        </div>
      )}
      {showLegend && !empty && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {series.map((s, i) => (
            <span key={keyAt(keys, i)} className="inline-flex h-6 items-center gap-1.5 text-label leading-5 tracking-[-0.003em] text-ink-muted">
              <span aria-hidden className="size-2.5 shrink-0 rounded-micro" style={{ background: colors[i] }} />
              {s.name}
            </span>
          ))}
        </div>
      )}
      <div ref={boxRef} className="relative [contain:inline-size]" style={{ height: total }}>
        <svg role="img" aria-label={summary} width={width} height={total} className="block overflow-visible [direction:ltr]">
          <defs>
            <pattern id={`${uid}-e`} patternUnits="userSpaceOnUse" x={AXIS} y={TOP} width={r2(pitchX)} height={r2(pitchY)}>
              <rect x={GAP / 2} y={GAP / 2} width={r2(Math.max(1, pitchX - GAP))} height={r2(Math.max(1, pitchY - GAP))} rx={1} fill={EMPTY} />
            </pattern>
            {colors.map((c, k) => (
              <pattern key={keyAt(keys, k)} id={`${uid}-s${k}`} patternUnits="userSpaceOnUse" x={AXIS} y={TOP} width={r2(pitchX)} height={r2(pitchY)}>
                <rect x={GAP / 2} y={GAP / 2} width={r2(Math.max(1, pitchX - GAP))} height={r2(Math.max(1, pitchY - GAP))} rx={1} fill={c} />
              </pattern>
            ))}
            {/* The squares fill up from the bottom the first time the chart is seen. */}
            <clipPath id={`${uid}-rise`}>
              <motion.rect
                x={0}
                width={width}
                initial={{ y: reduce ? 0 : TOP + height, height: reduce ? total : 0 }}
                animate={shown ? { y: 0, height: TOP + height } : { y: TOP + height, height: 0 }}
                transition={reduce ? { duration: 0 } : { duration: 0.9, ease: easings.out }}
              />
            </clipPath>
          </defs>

          {/* Value labels, on the row lines */}
          {scale.ticks.map((t) => (
            <text key={t} x={AXIS - 8} y={y(t / unit)} dy="0.35em" textAnchor="end" className="fill-ink-muted text-caption tabular-nums">
              {fmtAxis(t)}
            </text>
          ))}

          <rect x={AXIS} y={TOP} width={r2(n * per * pitchX)} height={height} fill={`url(#${uid}-e)`} />
          {!empty && <g clipPath={`url(#${uid}-rise)`}>{squares}</g>}

          {/* Category labels */}
          {categories.map((c, i) =>
            labelled(i) ? (
              <text
                key={keyAt(categories, i)}
                x={x(i)}
                y={TOP + height + 20}
                textAnchor="middle"
                className={`text-caption tabular-nums transition-colors ${active === i ? "fill-ink font-medium" : "fill-ink-muted"}`}
              >
                {fitLabel(c)}
              </text>
            ) : null,
          )}

          {active !== null && (
            <g className={reduce ? "" : "transition-transform duration-300 ease-glide"} style={{ transform: `translateX(${r2(x(active))}px)` }}>
              <line x1={0.5} x2={0.5} y1={TOP - 4} y2={TOP + height} stroke="var(--kiln-ink-muted)" strokeDasharray="3 3" />
              <circle cx={0.5} cy={0} r={5} fill="var(--kiln-ink)" stroke="var(--kiln-panel)" strokeWidth={2} className={reduce ? "" : "transition-transform duration-300 ease-glide"} style={{ transform: `translateY(${r2(y(peak))}px)` }} />
            </g>
          )}
        </svg>

        {empty ? (
          <p className="absolute grid place-items-center text-label leading-5 text-ink-muted" style={{ left: AXIS, top: TOP, width: plotW, height }}>
            {text.empty}
          </p>
        ) : (
          <>
            {/* The guide: hover or drag across the plot, or focus it and use the arrow keys. */}
            <div
              role="slider"
              tabIndex={0}
              aria-label={fillLabel(text.points, { name })}
              aria-orientation="horizontal"
              aria-valuemin={1}
              aria-valuemax={n}
              aria-valuenow={(active ?? last) + 1}
              aria-valuetext={groupText(active ?? last)}
              aria-describedby={`${uid}-hint`}
              onPointerDown={(e) => setActive(indexAt(e))}
              onPointerMove={(e) => {
                if (e.pointerType === "mouse" || e.buttons) setActive(indexAt(e));
              }}
              onKeyDown={onKeyDown}
              onFocus={(e) => {
                if (e.currentTarget.matches(":focus-visible") && active === null) setActive(last);
              }}
              className="absolute cursor-crosshair touch-pan-y rounded-control-xs outline-none focus-visible:ring-2 focus-visible:ring-signal"
              style={{ left: AXIS - 4, top: TOP - 4, width: plotW + 8, height: height + 8 }}
            />
            <span id={`${uid}-hint`} className="sr-only">
              {text.hint}
            </span>
          </>
        )}

        <AnimatePresence>
          {active !== null && (
            <motion.div
              key="tip"
              ref={tipRef}
              aria-hidden
              initial={{ opacity: 0, ...tipAt }}
              animate={{ opacity: 1, ...tipAt }}
              exit={{ opacity: 0 }}
              transition={reduce ? { duration: 0 } : { opacity: { duration: 0.12 }, default: { duration: durations.slow, ease: easings.out } }}
              className="pointer-events-none absolute z-10 w-max max-w-[240px] min-w-[168px] rounded-control-sm bg-contrast p-3 shadow-floating"
            >
              <p className={`text-caption font-medium leading-4 ${muted}`}>{categoryLabel(categories[active], active)}</p>
              <div className="mt-2 flex flex-col gap-1.5">
                {series.map((s, j) => {
                  const v = valueAt(j, active);
                  return (
                    <div key={keyAt(keys, j)} className="flex items-center gap-2 text-label leading-5">
                      <span aria-hidden className="size-2.5 shrink-0 rounded-micro" style={{ background: colors[j] }} />
                      <span className={`min-w-0 flex-1 truncate ${muted}`}>{s.name}</span>
                      <span className={`ps-2 font-medium tabular-nums ${v === null ? muted : "text-on-contrast"}`}>{v === null ? text.missing : fmt(v)}</span>
                    </div>
                  );
                })}
                {series.length > 1 && (
                  <div className="mt-0.5 flex items-center gap-2 border-t border-[color-mix(in_srgb,var(--kiln-on-contrast)_16%,transparent)] pt-1.5 text-label leading-5">
                    <span className={`min-w-0 flex-1 ${muted}`}>{text.total}</span>
                    <span className="ps-2 font-medium tabular-nums text-on-contrast">{fmt(stacks[active])}</span>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* A table ignores the 1px width of sr-only, so a wrapper clips it and the page never scrolls sideways. */}
      {!empty && (
        <div className="sr-only">
          <table>
            <caption>{name}</caption>
            <thead>
              <tr>
                <th scope="col">{text.category}</th>
                {series.map((s, j) => (
                  <th key={keyAt(keys, j)} scope="col">
                    {s.name}
                  </th>
                ))}
                {series.length > 1 && <th scope="col">{text.total}</th>}
              </tr>
            </thead>
            <tbody>
              {categories.map((c, i) => (
                <tr key={keyAt(categories, i)}>
                  <th scope="row">{categoryLabel(c, i)}</th>
                  {series.map((_s, j) => (
                    <td key={keyAt(keys, j)}>{valueAt(j, i) === null ? text.missing : fmt(valueAt(j, i)!)}</td>
                  ))}
                  {series.length > 1 && <td>{fmt(stacks[i])}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
