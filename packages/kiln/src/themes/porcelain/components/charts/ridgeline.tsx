/*!
 * Kiln · Porcelain · Ridgeline
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/ridgeline/ridgeline.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities instead of the CSS module; Kiln's chart API (series with name and values,
 * format / formatAxis, locale, title, ticks, active / defaultActive / onActiveChange by name); one focusable row per
 * ridge with a focus ring and its statistics as its name; a role="img" summary and a hidden table; the shared
 * reduced-motion hook and motion tokens.
 */
"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from "react";
import { AnimatePresence, animate, motion, useInView } from "motion/react";
import { chartKey } from "../../../../core/charts-flow.js";
import { fillLabel } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";

export interface RidgelineSeries {
  /** Row label, tooltip and table name, e.g. "January". */
  name: string;
  /** The raw observations; the ridge is their smoothed distribution, e.g. every daily high in the month. */
  values: number[];
  /** Any CSS color, e.g. "var(--kiln-viz-2)". Overrides the tint for this ridge. */
  color?: string;
}

/** Every word Ridgeline writes or reads out. `{name}`, `{median}` and the rest are filled in. */
export const ridgelineLabels = {
  /** The chart's name when it has no `title` or `label`. */
  chart: "Ridgeline",
  /** Shown in place of the chart when there are no values. */
  empty: "No data yet",
  /** Opens the summary read by screen readers; each series' median follows. */
  medians: "{name}. Medians:",
  /** A series with no values. */
  none: "none",
  /** One row as screen readers hear it. */
  row: "median {median}, middle half {q1} to {q3}, range {min} to {max}, {count} values",
  /** A row with no values. */
  noValues: "no values",
  /** A span of values in the tooltip. */
  span: "{from} to {to}",
  /** The tooltip's lines, and the key under a tinted chart. */
  median: "Median",
  middle: "Middle half",
  range: "Range",
  /** Under the cursor: the share of the row at or below its value. */
  below: "{percent} at or below {value}",
  /** Read out as the keyboard moves the cursor. */
  belowOf: "{percent} of {series} at or below {value}",
  /** Names the list of rows. */
  rows: "{name}, by row",
  /** Heads the data table's columns. */
  seriesColumn: "Series",
  q1Column: "First quartile",
  q3Column: "Third quartile",
  minColumn: "Lowest",
  maxColumn: "Highest",
  countColumn: "Count",
};

export type RidgelineLabels = typeof ridgelineLabels;

export interface RidgelineProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** One ridge per series, drawn top to bottom. */
  series: RidgelineSeries[];
  /** Tooltip, table and spoken values, e.g. (v) => `${v.toFixed(1)}°C`. */
  format?: (value: number) => string;
  /** Axis labels, e.g. (v) => `${v}°`. Defaults to `format`, or to short numbers such as "1.2M" when there is no `format`. */
  formatAxis?: (value: number) => string;
  /** Start of the value axis, e.g. -10. Defaults to the data with a little room, rounded down. */
  min?: number;
  /** End of the value axis, e.g. 35. Defaults to the data with a little room, rounded up. */
  max?: number;
  /** How far the tallest ridge rises into the rows above, in row heights, e.g. 2.4 (default 2). */
  overlap?: number;
  /** Height of one row in px, e.g. 32 (default 28). */
  rowHeight?: number;
  /** Smoothing in value units, e.g. 1.5. Defaults to Silverman's rule for each series. */
  bandwidth?: number;
  /** Shades each ridge by its median, from a light tint to the full accent, with the scale under the axis (default true). */
  tint?: boolean;
  /** At most this many axis labels, e.g. 5 (default: as many as fit, one per 72 px). */
  ticks?: number;
  /** The lifted ridge, by name, e.g. "July" (controlled). Hovering or focusing a ridge sets it too. */
  active?: string | null;
  /** The ridge lifted at first, by name (uncontrolled). */
  defaultActive?: string | null;
  /** Called with the lifted ridge's name, or null when none is. */
  onActiveChange?: (name: string | null) => void;
  /** Names the chart for screen readers, e.g. "Daily highs by month, 2026". Defaults to the title. */
  label?: string;
  /** Heading above the chart, e.g. "Daily highs by month". */
  title?: string;
  /** Line under the title, e.g. "Lisbon · 2026". */
  description?: string;
  /** Locale for the default number and percent formats, e.g. "pt-PT" (default "en-US"). The value axis keeps low values on the left on a right-to-left page. */
  locale?: string;
  /** Replaces any of the words the chart writes, e.g. `{ median: "Typical" }`. */
  labels?: Partial<RidgelineLabels>;
}

type Stats = { q1: number; median: number; q3: number; min: number; max: number; n: number; sorted: number[] };
type Shape = { xs: number[]; ys: number[]; q1: number; median: number; q3: number };

const SAMPLES = 80;
const AXIS = 28;
const LIFT = 6;
const GAP = 14;
const tipMuted = "text-[color-mix(in_srgb,var(--kiln-on-contrast)_64%,transparent)]";
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const r2 = (v: number) => Math.round(v * 100) / 100;

const keyAt = chartKey;

function quantile(sorted: number[], q: number) {
  if (!sorted.length) return 0;
  const at = (sorted.length - 1) * q;
  const low = Math.floor(at);
  const high = Math.ceil(at);
  return sorted[low] + (sorted[high] - sorted[low]) * (at - low);
}
function statsOf(values: number[]): Stats {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  return { sorted, n: sorted.length, min: sorted[0] ?? 0, max: sorted[sorted.length - 1] ?? 0, q1: quantile(sorted, 0.25), median: quantile(sorted, 0.5), q3: quantile(sorted, 0.75) };
}
/** Silverman's rule of thumb for the kernel width. */
function silverman(s: Stats) {
  if (s.n < 2) return 1;
  const mean = s.sorted.reduce((sum, v) => sum + v, 0) / s.n;
  const sd = Math.sqrt(s.sorted.reduce((sum, v) => sum + (v - mean) ** 2, 0) / (s.n - 1));
  const spread = Math.min(sd, (s.q3 - s.q1) / 1.34 || sd);
  return Math.max(1e-6, 0.9 * (spread || 1) * Math.pow(s.n, -0.2));
}
function niceStep(span: number, count: number) {
  const raw = span / Math.max(1, count) || 1;
  const power = Math.pow(10, Math.floor(Math.log10(raw)));
  const unit = raw / power;
  return (unit >= 5 ? 5 : unit >= 2 ? 2 : 1) * power;
}
/** Samples a Gaussian kernel density across the domain. */
function density(s: Stats, lo: number, hi: number, bandwidth: number) {
  const xs: number[] = [];
  const ys: number[] = [];
  const norm = 1 / (Math.max(1, s.n) * bandwidth * Math.sqrt(2 * Math.PI));
  for (let i = 0; i < SAMPLES; i++) {
    const x = lo + ((hi - lo) * i) / (SAMPLES - 1);
    let sum = 0;
    for (const v of s.sorted) {
      const u = (x - v) / bandwidth;
      if (u > -5 && u < 5) sum += Math.exp(-0.5 * u * u);
    }
    xs.push(x);
    ys.push(sum * norm);
  }
  return { xs, ys };
}
const heightAt = (shape: Shape, x: number) => {
  const { xs, ys } = shape;
  if (x <= xs[0] || x >= xs[xs.length - 1]) return 0;
  let i = 1;
  while (i < xs.length - 1 && xs[i] < x) i++;
  return mix(ys[i - 1], ys[i], (x - xs[i - 1]) / (xs[i] - xs[i - 1] || 1));
};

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

type Drawn = { lo: number; hi: number; shapes: Map<string, Shape> };

/** Overlapping distributions, one ridge per category (a joy plot), to compare the shape of many groups at once. */
export function Ridgeline({
  series,
  format,
  formatAxis,
  min,
  max,
  overlap = 2,
  rowHeight = 28,
  bandwidth,
  tint = true,
  ticks,
  active,
  defaultActive = null,
  onActiveChange,
  label,
  title,
  description,
  locale = "en-US",
  labels,
  className = "",
  ...rest
}: RidgelineProps) {
  const reduce = useReduceMotion();
  const [boxRef, width] = useWidth(560);
  const inView = useInView(boxRef, { once: true, amount: 0.3 });
  // A true minus sign keeps negative values tight and lined up with the tabular digits.
  const fmt = useMemo(() => format ?? ((v: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(v).replace("-", "−")), [format, locale]);
  const fmtAxis = useMemo(
    () => formatAxis ?? format ?? ((v: number) => new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(v).replace("-", "−")),
    [formatAxis, format, locale],
  );
  const text = { ...ridgelineLabels, ...labels };
  const name = label ?? title ?? text.chart;
  const names = series.map((s) => s.name);
  const keys = names.map((_, i) => keyAt(names, i));
  const empty = series.length === 0 || series.every((s) => !s.values.some(Number.isFinite));

  // Targets: one density per series on a shared domain, scaled so the tallest peak of all rises `overlap` rows.
  const signature = JSON.stringify([series.map((s) => s.values), keys, min, max, bandwidth]);
  const model = useMemo(() => {
    const stats = series.map((s) => statsOf(s.values));
    const widths = stats.map((s) => bandwidth ?? silverman(s));
    const filled = stats.map((s, i) => ({ s, room: 2.5 * widths[i] })).filter(({ s }) => s.n);
    let lo = min ?? Math.min(...filled.map(({ s, room }) => s.min - room));
    let hi = max ?? Math.max(...filled.map(({ s, room }) => s.max + room));
    if (!Number.isFinite(lo) || !Number.isFinite(hi) || lo === hi) {
      lo = 0;
      hi = 1;
    }
    const step = niceStep(hi - lo, 5);
    if (min === undefined) lo = Math.floor(lo / step) * step;
    if (max === undefined) hi = Math.ceil(hi / step) * step;
    const curves = stats.map((s, i) =>
      s.n ? density(s, lo, hi, widths[i]) : { xs: Array.from({ length: SAMPLES }, (_, k) => lo + ((hi - lo) * k) / (SAMPLES - 1)), ys: new Array<number>(SAMPLES).fill(0) },
    );
    const peak = Math.max(1e-9, ...curves.flatMap((c) => c.ys));
    const shapes = new Map<string, Shape>(keys.map((k, i) => [k, { xs: curves[i].xs, ys: curves[i].ys.map((y) => y / peak), q1: stats[i].q1, median: stats[i].median, q3: stats[i].q3 }]));
    return { stats, shapes, lo, hi };
  }, [signature]); // eslint-disable-line react-hooks/exhaustive-deps

  // What is on screen: ridges roll up from flat the first time they are seen, then morph to new data.
  const [drawn, setDrawn] = useState<Drawn | null>(null);
  const drawnRef = useRef<Drawn | null>(null);
  const shown = inView || reduce;
  useEffect(() => {
    if (!shown) return;
    const target: Drawn = { lo: model.lo, hi: model.hi, shapes: model.shapes };
    const show = (next: Drawn) => {
      drawnRef.current = next;
      setDrawn(next);
    };
    if (reduce) {
      show(target);
      return;
    }
    const first = drawnRef.current === null;
    const from = drawnRef.current ?? flat(target);
    const rows = target.shapes.size;
    const order = [...target.shapes.keys()];
    const controls = animate(0, 1, {
      duration: first ? 1 : durations.slow * 2,
      ease: easings.out,
      onUpdate: (t) => {
        const shapes = new Map<string, Shape>();
        target.shapes.forEach((to, k) => {
          const f = from.shapes.get(k) ?? flat({ ...target, shapes: new Map([[k, to]]) }).shapes.get(k)!;
          // The first reveal rolls down the rows like a wave.
          const local = first ? clamp((t - order.indexOf(k) * 0.025) / (1 - Math.min(0.5, rows * 0.025)), 0, 1) : t;
          shapes.set(k, { xs: to.xs.map((x, i) => mix(f.xs[i] ?? x, x, local)), ys: to.ys.map((y, i) => mix(f.ys[i] ?? 0, y, local)), q1: mix(f.q1, to.q1, local), median: mix(f.median, to.median, local), q3: mix(f.q3, to.q3, local) });
        });
        show({ lo: mix(from.lo, target.lo, t), hi: mix(from.hi, target.hi, t), shapes });
      },
      onComplete: () => show(target),
    });
    return () => controls.stop();
  }, [shown, model, reduce]);
  const frame: Drawn = drawn ?? flat({ lo: model.lo, hi: model.hi, shapes: model.shapes });

  const [own, setOwn] = useState<string | null>(defaultActive);
  const current = active !== undefined ? active : own;
  const activeRow = current === null ? -1 : names.indexOf(current);
  const setCurrent = (next: string | null) => {
    if (next === current) return;
    if (active === undefined) setOwn(next);
    onActiveChange?.(next);
  };
  const [cursor, setCursor] = useState<{ value: number; y: number | null } | null>(null);
  const [keyboard, setKeyboard] = useState(false);
  const [focusRow, setFocusRow] = useState(0);
  const rowsRef = useRef<(HTMLDivElement | null)[]>([]);

  // Geometry.
  const longest = Math.max(0, ...names.map((x) => x.length));
  const gutter = clamp(Math.round(longest * 6.8 + 14), 40, width < 420 ? 84 : 120);
  const top = Math.ceil((overlap - 1) * rowHeight) + LIFT + 8;
  const height = top + series.length * rowHeight + AXIS;
  const plotW = Math.max(40, width - gutter - 8);
  const baselineOf = (row: number) => top + (row + 1) * rowHeight;
  const sx = (v: number) => gutter + ((v - frame.lo) / (frame.hi - frame.lo || 1)) * plotW;
  const lift = rowHeight * overlap;
  const curvePath = (shape: Shape, row: number, closed: boolean, from = -Infinity, to = Infinity) => {
    const base = baselineOf(row);
    const pts: string[] = [];
    const push = (x: number, y: number) => pts.push(`${r2(sx(x))},${r2(base - y * lift)}`);
    if (from > -Infinity) push(from, heightAt(shape, from));
    shape.xs.forEach((x, i) => {
      if (x > from && x < to) push(x, shape.ys[i]);
    });
    if (to < Infinity) push(to, heightAt(shape, to));
    if (!pts.length) return "";
    const first = from > -Infinity ? from : shape.xs[0];
    const lastX = to < Infinity ? to : shape.xs[shape.xs.length - 1];
    return closed ? `M${r2(sx(first))},${base}L${pts.join("L")}L${r2(sx(lastX))},${base}Z` : `M${pts.join("L")}`;
  };

  // Axis ticks for the target domain.
  // At least 72 px a tick, more when the labels at the ends are long.
  const tickRoom = Math.max(72, Math.max(fmtAxis(model.lo).length, fmtAxis(model.hi).length) * 6.6 + 16);
  const tickCount = Math.max(2, Math.min(ticks ?? Infinity, Math.floor(plotW / tickRoom)));
  const step = niceStep(model.hi - model.lo, tickCount);
  const tickValues: number[] = [];
  for (let v = Math.ceil(model.lo / step) * step; v <= model.hi + 1e-9; v += step) tickValues.push(Math.round(v * 1e6) / 1e6 || 0);

  /** One hue, the accent, from a light tint (low median) to full strength (high median), so the scale never goes muddy. */
  const toneOf = (t: number) => `color-mix(in oklab, var(--kiln-viz-1) ${Math.round(38 + clamp(t, 0, 1) * 62)}%, var(--kiln-panel))`;
  const colorOf = (i: number) => series[i]?.color ?? (tint ? toneOf((model.stats[i].median - model.lo) / (model.hi - model.lo || 1)) : "var(--kiln-viz-1)");
  const below = (i: number, v: number) => (model.stats[i].n ? model.stats[i].sorted.filter((x) => x <= v).length / model.stats[i].n : 0);
  const pct = (f: number) => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(f);
  const num = (v: number) => v.toLocaleString(locale);
  const describe = (i: number) => {
    const s = model.stats[i];
    return s.n
      ? `${names[i]}: ${fillLabel(text.row, { median: fmt(s.median), q1: fmt(s.q1), q3: fmt(s.q3), min: fmt(s.min), max: fmt(s.max), count: num(s.n) })}`
      : `${names[i]}: ${text.noValues}`;
  };
  const summary = empty ? `${name}. ${text.empty}.` : `${fillLabel(text.medians, { name })} ${series.map((s, i) => `${s.name} ${model.stats[i].n ? fmt(model.stats[i].median) : text.none}`).join(", ")}.`;

  const valueAt = (x: number) => frame.lo + clamp((x - gutter) / plotW, 0, 1) * (frame.hi - frame.lo);
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (empty || (e.pointerType !== "mouse" && !e.buttons)) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (x < gutter - 8 || y > height - AXIS + 4) {
      if (!keyboard) {
        setCurrent(null);
        setCursor(null);
      }
      return;
    }
    const v = valueAt(x);
    // The lowest row whose ridge covers the pointer wins, since it is drawn in front.
    let row = -1;
    frame.shapes.forEach((shape, k) => {
      const i = keys.indexOf(k);
      const base = baselineOf(i);
      if (y <= base + 2 && y >= base - heightAt(shape, v) * lift - 4 && i > row) row = i;
    });
    if (row < 0) row = clamp(Math.floor((y - top) / rowHeight), 0, series.length - 1);
    setKeyboard(false);
    setCurrent(names[row] ?? null);
    setCursor({ value: v, y });
  };

  const moveRow = (to: number) => {
    const next = clamp(to, 0, series.length - 1);
    setFocusRow(next);
    rowsRef.current[next]?.focus();
  };
  const onRowKey = (e: KeyboardEvent<HTMLDivElement>, i: number) => {
    if (e.key === "ArrowDown") moveRow(i + 1);
    else if (e.key === "ArrowUp") moveRow(i - 1);
    else if (e.key === "Home") moveRow(0);
    else if (e.key === "End") moveRow(series.length - 1);
    else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      // Left and right move a value cursor along the ridge and read how much of it lies at or below.
      const s = model.stats[i];
      const base = cursor?.value ?? s.median;
      const next = clamp((Math.round(base / (step / 2)) + (e.key === "ArrowRight" ? 1 : -1)) * (step / 2), model.lo, model.hi);
      setCursor({ value: next, y: null });
    } else if (e.key === "Escape") {
      setCursor(null);
      return;
    } else return;
    e.preventDefault();
  };

  const tipRow = activeRow;
  const tipRef = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState({ w: 184, h: 104 });
  useLayoutEffect(() => {
    const el = tipRef.current;
    if (!el) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    if ((w && w !== tip.w) || (h && h !== tip.h)) setTip({ w: w || tip.w, h: h || tip.h });
  }, [activeRow, cursor, tip]);
  let tipLeft = 0;
  let tipTop = 0;
  if (activeRow >= 0) {
    const shape = frame.shapes.get(keys[activeRow]);
    const ax = sx(cursor?.value ?? model.stats[activeRow].median);
    const ay = cursor?.y ?? baselineOf(activeRow) - (shape ? heightAt(shape, model.stats[activeRow].median) : 0) * lift - LIFT;
    tipLeft = ax + GAP + tip.w <= width ? ax + GAP : ax - GAP - tip.w >= 0 ? ax - GAP - tip.w : clamp(ax - tip.w / 2, 0, Math.max(0, width - tip.w));
    tipTop = ay - tip.h - GAP >= 0 ? ay - tip.h - GAP : clamp(ay + GAP, 0, Math.max(0, height - tip.h));
  }
  const announce = activeRow >= 0 && keyboard && cursor ? fillLabel(text.belowOf, { percent: pct(below(activeRow, cursor.value)), series: names[activeRow], value: fmt(cursor.value) }) : "";

  const lens = activeRow >= 0 ? frame.shapes.get(keys[activeRow]) : undefined;

  return (
    <div {...rest} className={`flex w-full min-w-0 flex-col gap-4 ${className}`}>
      {(title || description) && (
        <div className="min-w-0">
          {title && <p className="truncate text-body-lg font-medium leading-5 tracking-[-0.01em] text-ink">{title}</p>}
          {description && <p className="mt-0.5 truncate text-label leading-5 text-ink-muted">{description}</p>}
        </div>
      )}
      <div
        ref={boxRef}
        className="relative touch-pan-y select-none [contain:inline-size]"
        style={{ height: empty ? 160 : height }}
        onPointerMove={onPointerMove}
        onPointerDown={onPointerMove}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse" && !keyboard) {
            setCurrent(null);
            setCursor(null);
          }
        }}
      >
        {empty ? (
          <p className="absolute inset-0 grid place-items-center text-label text-ink-muted">{text.empty}</p>
        ) : (
          <>
            <svg role="img" aria-label={summary} width={Math.max(width, 1)} height={height} className="absolute inset-0 block overflow-visible [direction:ltr]">
              {tickValues.map((v) => (
                <g key={v} aria-hidden>
                  <line x1={r2(sx(v))} x2={r2(sx(v))} y1={top - rowHeight / 2} y2={height - AXIS + 4} stroke="var(--kiln-line-soft)" shapeRendering="crispEdges" />
                  <text x={r2(sx(v))} y={height - 8} textAnchor="middle" className="fill-ink-muted text-caption tabular-nums">
                    {fmtAxis(v)}
                  </text>
                </g>
              ))}
              {cursor && activeRow >= 0 && <line x1={r2(sx(cursor.value))} x2={r2(sx(cursor.value))} y1={top - rowHeight / 2} y2={height - AXIS + 4} stroke="var(--kiln-ink)" strokeOpacity={0.4} shapeRendering="crispEdges" />}
              {series.map((_, i) => {
                const shape = frame.shapes.get(keys[i]);
                if (!shape) return null;
                const color = colorOf(i);
                const base = baselineOf(i);
                const mx = sx(shape.median);
                return (
                  // Ridges are opaque, so each one hides the valleys of the row behind it.
                  <g key={keys[i]} className={reduce ? "" : "transition-opacity duration-200"} style={{ opacity: activeRow === i ? 0 : activeRow >= 0 ? 0.38 : 1 }}>
                    <path d={curvePath(shape, i, true)} fill={`color-mix(in oklab, ${color} 34%, var(--kiln-panel))`} />
                    <line x1={r2(mx)} x2={r2(mx)} y1={base} y2={r2(base - heightAt(shape, shape.median) * lift)} stroke={`color-mix(in oklab, ${color} 60%, var(--kiln-panel))`} />
                    <path d={curvePath(shape, i, false)} fill="none" stroke={color} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" />
                  </g>
                );
              })}
              {/* The lifted ridge is a copy drawn above the rest, so it can rise over its neighbours. */}
              {lens && (
                <motion.g
                  aria-hidden
                  initial={{ y: 0, opacity: 0 }}
                  animate={{ y: -LIFT, opacity: 1 }}
                  transition={reduce ? { duration: 0 } : { y: springs.glide, opacity: { duration: durations.fast } }}
                  key={keys[activeRow]}
                >
                  <path d={curvePath(lens, activeRow, true)} fill={`color-mix(in oklab, ${colorOf(activeRow)} 18%, var(--kiln-panel))`} />
                  <path d={curvePath(lens, activeRow, true, lens.q1, lens.q3)} fill={`color-mix(in oklab, ${colorOf(activeRow)} 48%, var(--kiln-panel))`} />
                  <line
                    x1={r2(sx(lens.median))}
                    x2={r2(sx(lens.median))}
                    y1={baselineOf(activeRow)}
                    y2={r2(baselineOf(activeRow) - heightAt(lens, lens.median) * lift)}
                    stroke="var(--kiln-ink)"
                    strokeWidth={1.5}
                    strokeLinecap="round"
                  />
                  <path d={curvePath(lens, activeRow, false)} fill="none" stroke={colorOf(activeRow)} strokeWidth={2.25} strokeLinejoin="round" strokeLinecap="round" />
                </motion.g>
              )}
            </svg>

            <div role="list" aria-label={fillLabel(text.rows, { name })} className="absolute inset-0">
              {series.map((s, i) => (
                <div
                  key={keys[i]}
                  ref={(el) => {
                    rowsRef.current[i] = el;
                  }}
                  role="listitem"
                  tabIndex={i === Math.min(focusRow, series.length - 1) ? 0 : -1}
                  aria-label={describe(i)}
                  onFocus={(e) => {
                    setFocusRow(i);
                    setKeyboard(e.currentTarget.matches(":focus-visible"));
                    setCurrent(s.name);
                    setCursor(null);
                  }}
                  onBlur={() => {
                    setKeyboard(false);
                    setCurrent(null);
                    setCursor(null);
                  }}
                  onKeyDown={(e) => onRowKey(e, i)}
                  className="absolute left-0 right-0 flex items-end rounded-control-xs outline-none focus-visible:ring-2 focus-visible:ring-signal"
                  style={{ top: baselineOf(i) - rowHeight, height: rowHeight }}
                >
                  <span
                    aria-hidden
                    className={`block truncate pb-0.5 text-caption leading-4 transition-colors ${activeRow === i ? "font-medium text-ink" : "text-ink-muted"}`}
                    style={{ width: gutter - 10 }}
                  >
                    {s.name}
                  </span>
                </div>
              ))}
            </div>

            <AnimatePresence>
              {tipRow >= 0 && model.stats[tipRow]?.n > 0 && (
                <motion.div
                  key="tip"
                  ref={tipRef}
                  aria-hidden
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduce ? 0 : 0.12 }}
                  style={{ left: tipLeft, top: tipTop }}
                  className="pointer-events-none absolute z-10 w-max min-w-[176px] rounded-control-sm bg-contrast p-3 shadow-floating"
                >
                  <p className={`text-caption font-medium leading-4 ${tipMuted}`}>{names[tipRow]}</p>
                  <div className="mt-2 flex flex-col gap-1 text-label leading-5 tabular-nums">
                    <p className="flex items-baseline justify-between gap-4">
                      <span className={tipMuted}>{text.median}</span>
                      <span className="font-medium text-on-contrast">{fmt(model.stats[tipRow].median)}</span>
                    </p>
                    <p className="flex items-baseline justify-between gap-4">
                      <span className={tipMuted}>{text.middle}</span>
                      <span className="text-on-contrast">
                        {fillLabel(text.span, { from: fmt(model.stats[tipRow].q1), to: fmt(model.stats[tipRow].q3) })}
                      </span>
                    </p>
                    <p className="flex items-baseline justify-between gap-4">
                      <span className={tipMuted}>{text.range}</span>
                      <span className="text-on-contrast">
                        {fillLabel(text.span, { from: fmt(model.stats[tipRow].min), to: fmt(model.stats[tipRow].max) })}
                      </span>
                    </p>
                    {cursor && (
                      <p className={`mt-1 text-caption leading-4 ${tipMuted}`}>
                        {fillLabel(text.below, { percent: pct(below(tipRow, cursor.value)), value: fmt(cursor.value) })}
                      </p>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
      </div>

      {tint && !empty && (
        <div aria-hidden className="flex flex-wrap items-center justify-end gap-2 text-caption leading-4 tabular-nums text-ink-muted">
          <span className="me-1">{text.median}</span>
          <span>{fmtAxis(model.lo)}</span>
          <span className="inline-flex gap-0.5">
            {[0, 0.25, 0.5, 0.75, 1].map((t) => (
              <span key={t} className="h-2.5 w-[18px] rounded-mini" style={{ background: toneOf(t) }} />
            ))}
          </span>
          <span>{fmtAxis(model.hi)}</span>
        </div>
      )}

      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announce}
      </p>
      {!empty && (
        <div className="sr-only">
          <table>
            <caption>{name}</caption>
            <thead>
              <tr>
                <th scope="col">{text.seriesColumn}</th>
                <th scope="col">{text.median}</th>
                <th scope="col">{text.q1Column}</th>
                <th scope="col">{text.q3Column}</th>
                <th scope="col">{text.minColumn}</th>
                <th scope="col">{text.maxColumn}</th>
                <th scope="col">{text.countColumn}</th>
              </tr>
            </thead>
            <tbody>
              {series.map((s, i) => {
                const st = model.stats[i];
                return (
                  <tr key={keys[i]}>
                    <th scope="row">{s.name}</th>
                    <td>{st.n ? fmt(st.median) : "–"}</td>
                    <td>{st.n ? fmt(st.q1) : "–"}</td>
                    <td>{st.n ? fmt(st.q3) : "–"}</td>
                    <td>{st.n ? fmt(st.min) : "–"}</td>
                    <td>{st.n ? fmt(st.max) : "–"}</td>
                    <td>{num(st.n)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/** The same ridges, flat on their baselines: where the first reveal starts. */
function flat(d: Drawn): Drawn {
  return { lo: d.lo, hi: d.hi, shapes: new Map([...d.shapes].map(([k, s]) => [k, { ...s, ys: s.ys.map(() => 0), q1: s.median, q3: s.median }])) };
}
