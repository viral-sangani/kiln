/*!
 * Kiln · Porcelain · Line chart
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/line-chart/line-chart.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/charts/xy/path.ts @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: tokens and utilities instead of CSS modules; Grouped bar's API (categories and series, format,
 * formatAxis, categoryLabel, ticks, legend); gaps for missing values, reference lines, step curves and an optional area
 * per series; a left value axis drawn in SVG; the crosshair as a slider with a visible focus ring; a tooltip that lists
 * every series, including the ones with no value at that point; a hidden data table; every word replaceable; on touch
 * the tooltip stays until the next tap; the shared reduced-motion hook.
 */
"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { axisLabels, chartKey, useClearOnTapAway } from "../../../../core/charts-flow.js";
import { fillLabel } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings } from "../../../../core/motion.js";

export interface LineChartSeries {
  /** Legend and tooltip name, e.g. "Signups". */
  name: string;
  /** One value per category, in the same order as `categories`. `null` marks a missing value: the line breaks there. */
  values: (number | null)[];
  /** Any CSS color. Defaults to Kiln's data colours, viz-1 to viz-5, in order. */
  color?: string;
  /** A dashed line, e.g. for last year or a forecast. */
  dashed?: boolean;
  /** Fills the area under this line. Defaults to the chart's `area`. */
  area?: boolean;
}

export interface LineChartReference {
  /** Where the line sits on the value axis, e.g. 40000. */
  value: number;
  /** Shown at the line's right end and read out in the summary, e.g. "Target". */
  label: string;
}

/** Every word Line chart shows or reads out. `{name}`, `{from}` and the rest are filled in. */
export const lineChartLabels = {
  /** The chart's name when it has no `title` or `label`. */
  chart: "Line chart",
  /** Shown in the plot when there is nothing to draw. */
  empty: "No data yet",
  /** In place of a value that is missing. */
  missing: "No data",
  /** Heads the categories in the data table read by screen readers, e.g. "Day". */
  category: "Category",
  /** Opens the summary read by screen readers. */
  range: "{name}, {from} to {to}.",
  /** One series in the summary. */
  extremes: "{series}: latest {latest} ({latestAt}), high {high} ({highAt}), low {low} ({lowAt})",
  /** Names the crosshair, which screen readers announce as a slider. */
  points: "{name}, point by point",
  /** Read once the crosshair has focus. */
  hint: "Use the arrow keys to read each point.",
};

export type LineChartLabels = typeof lineChartLabels;

export interface LineChartProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** The points along the x axis, e.g. days or months. */
  categories: string[];
  /** One or more lines. */
  series: LineChartSeries[];
  /** Smooth curves that never overshoot the data (default), straight segments, or steps. */
  curve?: "smooth" | "linear" | "step";
  /** Fills the area under every line (default false); a series can override it. */
  area?: boolean;
  /** Dashed horizontal lines for targets, limits or averages, e.g. `[{ value: 40000, label: "Target" }]`. */
  references?: LineChartReference[];
  /** Bottom of the value axis. Defaults to zero, or a round number below the lowest value when it is negative. */
  min?: number;
  /** Top of the value axis. Defaults to a round number above the largest value. */
  max?: number;
  /** Gridline intervals on the value axis (default 4). */
  ticks?: number;
  /** Tooltip values and the spoken labels, e.g. "$18,000". */
  format?: (value: number) => string;
  /** Value-axis labels, e.g. "$20k". */
  formatAxis?: (value: number) => string;
  /** The tooltip heading for a category, e.g. "Tue, Dec 8". Defaults to the category. */
  categoryLabel?: (category: string, index: number) => string;
  /** Plot height in px (default 220). The width follows the container. */
  height?: number;
  /** Names the chart for screen readers, e.g. "Signups per day, November 2026". Defaults to the title. */
  label?: string;
  /** Heading above the chart, e.g. "Signups". */
  title?: string;
  /** Under the title, e.g. "Last 30 days". */
  description?: string;
  /** The key above the plot, naming the series and the reference lines. Default: shown when there is more than one series or any reference. */
  legend?: boolean;
  /** Replaces any of the words the chart writes, e.g. `{ empty: "No readings yet", category: "Day" }`. */
  labels?: Partial<LineChartLabels>;
  /** The point under the crosshair (index), or null. Hover and the arrow keys set it. */
  active?: number | null;
  defaultActive?: number | null;
  /** Called as the crosshair moves, and with null when it leaves; use it to drive a headline readout. */
  onActiveChange?: (index: number | null) => void;
  /** Locale for numbers, e.g. "de-DE" (default "en-US"). On a right-to-left page the heading, legend and tooltip follow the page; the plot keeps time running left to right. */
  locale?: string;
}

// Kiln's data colours in a fixed order: the signal colour, then four muted hues (--kiln-viz-1 to --kiln-viz-5).
const PALETTE = ["var(--kiln-viz-1)", "var(--kiln-viz-2)", "var(--kiln-viz-3)", "var(--kiln-viz-4)", "var(--kiln-viz-5)"];
/** Value axis width, room right of the plot, above the top gridline and under the plot for the category labels. */
const AXIS = 44;
const RIGHT = 12;
const TOP = 12;
const BOTTOM = 28;
/** Space between the crosshair and the tooltip. */
const GAP = 14;
const r2 = (v: number) => Math.round(v * 100) / 100;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const clean = (v: number) => Number(v.toPrecision(12));

function niceStep(span: number, count: number) {
  const raw = span / Math.max(count, 1) || 1;
  const p = 10 ** Math.floor(Math.log10(raw));
  const f = raw / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
}

/** The value axis: round bounds around the data (zero included unless `min` says otherwise) and the ticks between. */
function scaleFor(values: number[], count: number, min?: number, max?: number) {
  let lo = min ?? Math.min(0, ...values);
  let hi = max ?? Math.max(0, ...values);
  if (hi <= lo) hi = lo + 1;
  const step = niceStep(hi - lo, count);
  if (min === undefined) lo = Math.floor(lo / step + 1e-9) * step;
  if (max === undefined) hi = Math.ceil(hi / step - 1e-9) * step;
  if (hi <= lo) hi = lo + step;
  const ticks: number[] = [];
  for (let t = Math.ceil(lo / step - 1e-9) * step; t <= hi + step * 1e-6; t += step) ticks.push(clean(t));
  return { lo: clean(lo), hi: clean(hi), ticks };
}

type Point = { x: number; y: number } | null;

/** Unbroken runs of points: a missing value is a gap in the line, never an interpolation. */
function runs(points: Point[]) {
  const out: { x: number; y: number }[][] = [];
  let run: { x: number; y: number }[] = [];
  for (const p of points) {
    if (p) run.push(p);
    else if (run.length) {
      out.push(run);
      run = [];
    }
  }
  if (run.length) out.push(run);
  return out;
}

/** Monotone cubic tangents (Fritsch–Carlson): smooth, but never past a peak or trough the data does not have. */
function tangents(run: { x: number; y: number }[]) {
  const n = run.length;
  const t = new Array<number>(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    const h0 = run[i].x - run[i - 1].x;
    const h1 = run[i + 1].x - run[i].x;
    const s0 = h0 ? (run[i].y - run[i - 1].y) / h0 : 0;
    const s1 = h1 ? (run[i + 1].y - run[i].y) / h1 : 0;
    const p = h0 + h1 ? (s0 * h1 + s1 * h0) / (h0 + h1) : 0;
    t[i] = (Math.sign(s0) + Math.sign(s1)) * Math.min(Math.abs(s0), Math.abs(s1), 0.5 * Math.abs(p));
  }
  const end = (a: number, b: number, next: number) => {
    const h = run[b].x - run[a].x;
    return h ? (3 * (run[b].y - run[a].y)) / h / 2 - next / 2 : next;
  };
  t[0] = end(0, 1, t[1]);
  t[n - 1] = end(n - 2, n - 1, t[n - 2]);
  return t;
}

function segment(run: { x: number; y: number }[], curve: "smooth" | "linear" | "step") {
  const [first, ...rest] = run;
  let d = `M${r2(first.x)},${r2(first.y)}`;
  // A lone value draws as a dot: a zero-length stroke with a round cap.
  if (!rest.length) return `${d}h0`;
  if (curve === "linear" || run.length === 2) {
    for (const p of rest) d += `L${r2(p.x)},${r2(p.y)}`;
    return d;
  }
  if (curve === "step") {
    for (let i = 1; i < run.length; i++) d += `H${r2((run[i - 1].x + run[i].x) / 2)}V${r2(run[i].y)}`;
    return `${d}H${r2(run[run.length - 1].x)}`;
  }
  const t = tangents(run);
  for (let i = 1; i < run.length; i++) {
    const a = run[i - 1];
    const b = run[i];
    const dx = (b.x - a.x) / 3;
    d += `C${r2(a.x + dx)},${r2(a.y + dx * t[i - 1])},${r2(b.x - dx)},${r2(b.y - dx * t[i])},${r2(b.x)},${r2(b.y)}`;
  }
  return d;
}

const linePath = (points: Point[], curve: "smooth" | "linear" | "step") =>
  runs(points)
    .map((run) => segment(run, curve))
    .join("");

/** Each run closed down to the baseline; a lone value has no area. */
const areaPath = (points: Point[], base: number, curve: "smooth" | "linear" | "step") =>
  runs(points)
    .filter((run) => run.length > 1)
    .map((run) => `${segment(run, curve)}L${r2(run[run.length - 1].x)},${r2(base)}L${r2(run[0].x)},${r2(base)}Z`)
    .join("");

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

/** A short line in the series colour, dashed when the series is. */
function Swatch({ color, dashed }: { color: string; dashed?: boolean }) {
  return (
    <svg aria-hidden width="14" height="10" className="shrink-0 overflow-visible">
      <line x1="1" x2="13" y1="5" y2="5" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeDasharray={dashed ? "3 3" : undefined} />
    </svg>
  );
}

const keyAt = chartKey;

const muted = "text-[color-mix(in_srgb,var(--kiln-on-contrast)_64%,transparent)]";

export function LineChart({
  categories,
  series,
  curve = "smooth",
  area = false,
  references = [],
  min,
  max,
  ticks = 4,
  format,
  formatAxis,
  categoryLabel = (c) => c,
  height = 220,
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
}: LineChartProps) {
  const uid = useId();
  const reduce = useReduceMotion();
  const [boxRef, width] = useWidth(560);
  const inView = useInView(boxRef, { once: true, amount: 0.3 });
  const shown = inView || reduce;
  const [drawn, setDrawn] = useState(false);

  const fmt = format ?? ((v: number) => v.toLocaleString(locale));
  const fmtAxis = formatAxis ?? ((v: number) => new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(v));
  const text = { ...lineChartLabels, ...labels };
  const name = label ?? title ?? text.chart;
  const n = categories.length;
  const last = n - 1;
  const colors = series.map((s, i) => s.color ?? PALETTE[i % PALETTE.length]);
  const known = series.flatMap((s) => s.values.slice(0, n).filter((v): v is number => v !== null && Number.isFinite(v)));
  const empty = n === 0 || known.length === 0;
  // References are named in the legend, so their labels never sit on the lines; it shows for them too.
  const showLegend = legend ?? (series.length > 1 || references.length > 0);

  // The crosshair, controlled or not. An index left over from longer data reads as nothing.
  const [own, setOwn] = useState<number | null>(defaultActive);
  const raw = activeProp === undefined ? own : activeProp;
  const active = !empty && raw !== null && raw >= 0 && raw < n ? raw : null;
  const setActive = (i: number | null) => {
    if (i === active) return;
    if (activeProp === undefined) setOwn(i);
    onActiveChange?.(i);
  };
  useClearOnTapAway(boxRef, active !== null, () => setActive(null));

  const scale = scaleFor([...known, ...references.map((r) => r.value)], ticks, min, max);
  const plotW = Math.max(width - AXIS - RIGHT, 1);
  const total = TOP + height + BOTTOM;
  const x = (i: number) => r2(AXIS + (n > 1 ? (i / last) * plotW : plotW / 2));
  const y = (v: number) => r2(TOP + (1 - (v - scale.lo) / (scale.hi - scale.lo)) * height);
  const valueAt = (s: LineChartSeries, i: number) => {
    const v = s.values[i];
    return v === null || v === undefined || !Number.isFinite(v) ? null : v;
  };
  const pointsOf = (s: LineChartSeries) => categories.map((_, i) => {
    const v = valueAt(s, i);
    return v === null ? null : { x: x(i), y: y(clamp(v, scale.lo, scale.hi)) };
  });
  const base = y(clamp(0, scale.lo, scale.hi));
  // The paths depend on the data and the size only, so moving the crosshair over thousands of points redraws none.
  const paths = useMemo(
    () =>
      series.map((s) => {
        const points = pointsOf(s);
        // A value with no neighbour on either side draws no line, so it gets a dot of its own.
        const lone = points.filter((p, j): p is { x: number; y: number } => p !== null && !points[j - 1] && !points[j + 1]);
        return { line: linePath(points, curve), area: (s.area ?? area) ? areaPath(points, base, curve) : "", lone };
      }),
    // x, y and base follow from these alone.
    [series, categories, curve, area, width, height, scale.lo, scale.hi],
  );

  // Category labels that fit: at least 64 px each, wider for long ones, counted back from the latest so the newest
  // always shows; a label too long for its slot is shortened.
  const { stride, fit: fitLabel } = axisLabels(categories, plotW, 64);
  const labelled = new Set(categories.map((_, i) => i).filter((i) => (last - i) % stride === 0));

  // Screen readers: a summary on the image, the full table, and the crosshair as a slider.
  const extremes = (s: LineChartSeries) => {
    const list = categories.map((c, i) => ({ c: categoryLabel(c, i), v: valueAt(s, i) })).filter((p): p is { c: string; v: number } => p.v !== null);
    if (!list.length) return `${s.name}: ${text.missing}`;
    const hi = list.reduce((a, b) => (b.v > a.v ? b : a));
    const lo = list.reduce((a, b) => (b.v < a.v ? b : a));
    const end = list[list.length - 1];
    return fillLabel(text.extremes, { series: s.name, latest: fmt(end.v), latestAt: end.c, high: fmt(hi.v), highAt: hi.c, low: fmt(lo.v), lowAt: lo.c });
  };
  const summary = empty
    ? `${name}: ${text.empty}.`
    : `${fillLabel(text.range, { name, from: categoryLabel(categories[0], 0), to: categoryLabel(categories[last], last) })} ${series.map(extremes).join(". ")}.${references.length ? ` ${references.map((r) => `${r.label} ${fmt(r.value)}`).join(". ")}.` : ""}`;
  const pointText = (i: number) =>
    `${categoryLabel(categories[i], i)}: ${series.map((s) => `${s.name} ${valueAt(s, i) === null ? text.missing : fmt(valueAt(s, i)!)}`).join(", ")}`;

  const indexAt = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const t = (e.clientX - r.left - 4) / Math.max(r.width - 8, 1);
    return clamp(Math.round(t * last), 0, last);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const from = active ?? last;
    const page = Math.max(1, Math.round(n / 6));
    const to =
      e.key === "ArrowRight" || e.key === "ArrowUp" ? (active === null ? last : from + 1)
      : e.key === "ArrowLeft" || e.key === "ArrowDown" ? from - 1
      : e.key === "PageUp" ? from + page
      : e.key === "PageDown" ? from - page
      : e.key === "Home" ? 0
      : e.key === "End" ? last
      : null;
    if (to !== null) {
      e.preventDefault();
      setActive(clamp(to, 0, last));
    } else if (e.key === "Escape" && active !== null) {
      e.preventDefault();
      setActive(null);
    }
  };

  // The tooltip sits beside the crosshair, flips before it would leave the chart, and centres on its points.
  const tipRef = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState({ w: 180, h: 80 });
  useLayoutEffect(() => {
    const el = tipRef.current;
    if (el && (el.offsetWidth !== tip.w || el.offsetHeight !== tip.h) && el.offsetWidth > 0) setTip({ w: el.offsetWidth, h: el.offsetHeight });
  }, [active, tip.w, tip.h]);
  let tipStyle: CSSProperties = {};
  if (active !== null) {
    const cx = x(active);
    const left = cx + GAP + tip.w <= width ? cx + GAP : cx - GAP - tip.w;
    const ys = series.map((s) => valueAt(s, active)).filter((v): v is number => v !== null).map((v) => y(clamp(v, scale.lo, scale.hi)));
    const mid = ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : TOP + height / 2;
    tipStyle = { left: clamp(left, 0, Math.max(0, width - tip.w)), top: clamp(mid - tip.h / 2, 0, Math.max(0, TOP + height - tip.h)) };
  }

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
            <span key={keyAt(series.map((x) => x.name), i)} className="inline-flex h-6 items-center gap-1.5 text-label leading-5 tracking-[-0.003em] text-ink-muted">
              <Swatch color={colors[i]} dashed={s.dashed} />
              {s.name}
            </span>
          ))}
          {references.map((r, i) => (
            <span key={`ref-${keyAt(references.map((x) => x.label), i)}`} className="inline-flex h-6 items-center gap-1.5 text-label leading-5 tracking-[-0.003em] text-ink-muted">
              <svg width="14" height="10" viewBox="0 0 14 10" aria-hidden className="shrink-0">
                <line x1="1" x2="13" y1="5" y2="5" stroke="var(--kiln-ink-faint)" strokeWidth="1.5" strokeDasharray="3 2" />
              </svg>
              <span className="tabular-nums">{`${r.label} ${fmt(r.value)}`}</span>
            </span>
          ))}
        </div>
      )}
      <div ref={boxRef} className="relative [contain:inline-size]" style={{ height: total }}>
        <svg role="img" aria-label={summary} width={width} height={total} className="block overflow-visible [direction:ltr]">
          <defs>
            {series.map((_, i) => (
              <linearGradient key={keyAt(series.map((x) => x.name), i)} id={`${uid}-fill-${i}`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor={colors[i]} stopOpacity={0.2} />
                <stop offset="100%" stopColor={colors[i]} stopOpacity={0} />
              </linearGradient>
            ))}
            {/* The lines draw in left to right the first time the chart is seen; the clip goes once they have. */}
            {!drawn && (
              <clipPath id={`${uid}-draw`}>
                <motion.rect
                  x={0}
                  y={0}
                  height={total}
                  initial={{ width: reduce ? width : 0 }}
                  animate={{ width: shown ? width : 0 }}
                  transition={reduce ? { duration: 0 } : { duration: 1.1, ease: easings.inOut }}
                  onAnimationComplete={() => shown && setDrawn(true)}
                />
              </clipPath>
            )}
          </defs>

          {/* Gridlines and value labels */}
          {scale.ticks.map((t) => (
            <g key={t}>
              <line x1={AXIS} x2={AXIS + plotW} y1={r2(y(t))} y2={r2(y(t))} stroke={t === 0 && scale.lo < 0 ? "var(--kiln-rail-strong)" : "var(--kiln-line-soft)"} />
              <text x={AXIS - 8} y={y(t)} dy="0.35em" textAnchor="end" className="fill-ink-muted text-caption tabular-nums">
                {fmtAxis(t)}
              </text>
            </g>
          ))}

          {/* Category labels */}
          {categories.map((c, i) =>
            labelled.has(i) ? (
              <text
                key={keyAt(categories, i)}
                x={x(i)}
                y={TOP + height + 20}
                textAnchor={n > 1 && i === last ? "end" : n > 1 && i === 0 ? "start" : "middle"}
                className={`text-caption tabular-nums transition-colors ${active === i ? "fill-ink" : "fill-ink-muted"}`}
              >
                {fitLabel(c)}
              </text>
            ) : null,
          )}

          {!empty && (
            <g clipPath={drawn ? undefined : `url(#${uid}-draw)`}>
              {series.map((s, i) => {
                return (
                  <g key={keyAt(series.map((x) => x.name), i)}>
                    {paths[i].area && <path d={paths[i].area} fill={`url(#${uid}-fill-${i})`} />}
                    <path
                      d={paths[i].line}
                      fill="none"
                      stroke={colors[i]}
                      strokeWidth={s.dashed ? 1.75 : 2}
                      strokeDasharray={s.dashed ? "4 5" : undefined}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {paths[i].lone.map((p) => (
                      <circle key={`${p.x}`} cx={p.x} cy={p.y} r={3.5} fill={colors[i]} />
                    ))}
                  </g>
                );
              })}
            </g>
          )}

          {/* Reference lines. The legend names them; with the legend turned off, each is labelled at its right end. */}
          {!empty &&
            references.map((r, i) => {
              const ry = r2(y(clamp(r.value, scale.lo, scale.hi)));
              return (
                <g key={keyAt(references.map((x) => x.label), i)}>
                  <line x1={AXIS} x2={AXIS + plotW} y1={ry} y2={ry} stroke="var(--kiln-ink-faint)" strokeDasharray="4 4" />
                  {!showLegend && (
                    <text x={AXIS + plotW} y={ry - 6} textAnchor="end" stroke="var(--kiln-panel)" strokeWidth={4} strokeLinejoin="round" paintOrder="stroke" className="fill-ink-muted text-caption tabular-nums">
                      {`${r.label} ${fmt(r.value)}`}
                    </text>
                  )}
                </g>
              );
            })}

          {active !== null && (
            <g>
              <line x1={r2(x(active)) + 0.5} x2={r2(x(active)) + 0.5} y1={TOP - 4} y2={TOP + height} stroke="var(--kiln-rail-strong)" />
              {series.map((s, i) => {
                const v = valueAt(s, active);
                return v === null ? null : (
                  <circle key={keyAt(series.map((x) => x.name), i)} cx={x(active)} cy={y(clamp(v, scale.lo, scale.hi))} r={4} fill={colors[i]} stroke="var(--kiln-panel)" strokeWidth={2} />
                );
              })}
            </g>
          )}
        </svg>

        {empty ? (
          <p className="absolute grid place-items-center text-label leading-5 text-ink-muted" style={{ left: AXIS, top: TOP, width: plotW, height }}>
            {text.empty}
          </p>
        ) : (
          <>
            {/* The crosshair: hover or drag across the plot, or focus it and use the arrow keys. */}
            <div
              role="slider"
              tabIndex={0}
              aria-label={fillLabel(text.points, { name })}
              aria-orientation="horizontal"
              aria-valuemin={1}
              aria-valuemax={n}
              aria-valuenow={(active ?? last) + 1}
              aria-valuetext={pointText(active ?? last)}
              aria-describedby={`${uid}-hint`}
              onPointerDown={(e) => setActive(indexAt(e))}
              onPointerMove={(e) => {
                if (e.pointerType === "mouse" || e.buttons) setActive(indexAt(e));
              }}
              onPointerLeave={(e) => {
                // A finger lifting ends the touch too: the point it chose stays until the next tap, or until focus leaves.
                if (e.pointerType !== "mouse") return;
                if (e.currentTarget !== document.activeElement || !e.currentTarget.matches(":focus-visible")) setActive(null);
              }}
              onKeyDown={onKeyDown}
              onFocus={(e) => {
                if (e.currentTarget.matches(":focus-visible") && active === null) setActive(last);
              }}
              onBlur={() => setActive(null)}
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
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduce ? 0 : 0.12 }}
              style={tipStyle}
              className="pointer-events-none absolute z-10 w-max max-w-[240px] min-w-[160px] rounded-control-sm bg-contrast p-3 shadow-floating"
            >
              <p className={`text-caption font-medium leading-4 ${muted}`}>{categoryLabel(categories[active], active)}</p>
              <div className="mt-2 flex flex-col gap-1.5">
                {series.map((s, i) => {
                  const v = valueAt(s, active);
                  return (
                    <div key={keyAt(series.map((x) => x.name), i)} className="flex items-center gap-2 text-label leading-5">
                      <Swatch color={colors[i]} dashed={s.dashed} />
                      <span className={`min-w-0 flex-1 truncate ${muted}`}>{s.name}</span>
                      <span className={`ps-2 font-medium tabular-nums ${v === null ? muted : "text-on-contrast"}`}>{v === null ? text.missing : fmt(v)}</span>
                    </div>
                  );
                })}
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
                {series.map((s, i) => (
                  <th key={keyAt(series.map((x) => x.name), i)} scope="col">
                    {s.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {categories.map((c, i) => (
                <tr key={keyAt(categories, i)}>
                  <th scope="row">{categoryLabel(c, i)}</th>
                  {series.map((s, j) => (
                    <td key={keyAt(series.map((x) => x.name), j)}>{valueAt(s, i) === null ? text.missing : fmt(valueAt(s, i)!)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
