/*!
 * Kiln · Porcelain · Bar chart
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/bar-chart/bar-chart.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/charts/bar-chart/plot.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: tokens and utilities instead of CSS modules; Grouped bar's API (categories and series, format,
 * formatAxis, categoryLabel, ticks, legend) so it is the general bar chart: one series, several side by side, or stacked,
 * vertical or horizontal, with negative values below or left of a zero line; reference lines in place of the average;
 * bars that grow from zero and round only their outer end; a tooltip per category with every series and the total;
 * categories reached with the arrow keys, with a visible focus ring; the shared reduced-motion hook.
 */
"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type CSSProperties, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { axisLabels, chartKey, useClearOnTapAway } from "../../../../core/charts-flow.js";
import { fillLabel } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings } from "../../../../core/motion.js";

export interface BarChartSeries {
  /** Legend and tooltip name, e.g. "Online". */
  name: string;
  /** One value per category, in the same order as `categories`. Negative values grow down (or left) from zero; `null` draws nothing. */
  values: (number | null)[];
  /** Any CSS color. Defaults to Kiln's data colours, viz-1 to viz-5, in order. */
  color?: string;
}

export interface BarChartReference {
  /** Where the line sits on the value axis, e.g. 25000. */
  value: number;
  /** Shown at the line's end and read out in the summary, e.g. "Average". */
  label: string;
}

/** Every word Bar chart shows or reads out. `{high}`, `{highAt}` and the rest are filled in. */
export const barChartLabels = {
  /** The chart's name when it has no `title` or `label`. */
  chart: "Bar chart",
  /** Shown in the plot when there is nothing to draw. */
  empty: "No data yet",
  /** In place of a value that is missing. */
  missing: "No data",
  /** The stack's sum in the tooltip and in what screen readers hear. */
  total: "Total",
  /** Opens the summary of a stacked chart; `{series}` lists them, e.g. "Rain and Snow". */
  stacked: "{series} stacked.",
  /** The summary read by screen readers. */
  extremes: "Highest {highAt}, {high}. Lowest {lowAt}, {low}.",
  /** The summary of a stacked chart. */
  stackExtremes: "Highest total {highAt}, {high}. Lowest total {lowAt}, {low}.",
};

export type BarChartLabels = typeof barChartLabels;

export interface BarChartProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** The groups along the axis, e.g. months or regions. */
  categories: string[];
  /** One series for a plain bar chart; several sit side by side, or on top of each other with `stacked`. */
  series: BarChartSeries[];
  /** Stack the series into one bar per category (positive values up, negative values down). */
  stacked?: boolean;
  /** Vertical bars grow up; horizontal bars grow right (better for long category names). */
  orientation?: "vertical" | "horizontal";
  /** Bottom of the value axis. Defaults to zero, or a round number below the lowest value when it is negative. */
  min?: number;
  /** Top of the value axis. Defaults to a round number above the largest value (or stack). */
  max?: number;
  /** Gridline intervals on the value axis (default 3). */
  ticks?: number;
  /** Tooltip values and the spoken labels, e.g. "$18,000". */
  format?: (value: number) => string;
  /** Value-axis labels, e.g. "$20k". */
  formatAxis?: (value: number) => string;
  /** The tooltip heading for a group, e.g. "Aug 2026". Defaults to the category. */
  categoryLabel?: (category: string, index: number) => string;
  /** Plot height in px (default 200 vertical; horizontal grows with the categories). */
  height?: number;
  /** Dashed lines for targets, limits or averages, named in the legend, e.g. `[{ value: 25000, label: "Average" }]`. */
  references?: BarChartReference[];
  /** Names the chart for screen readers, e.g. "Revenue by channel, May to Oct". Defaults to the title. */
  label?: string;
  /** Heading above the chart, e.g. "Revenue". */
  title?: string;
  /** Under the title, e.g. "By channel · last 6 months". */
  description?: string;
  /** The key above the plot, naming the series and the reference lines. Default: shown when there is more than one series or any reference. */
  legend?: boolean;
  /** Replaces any of the words the chart writes, e.g. `{ empty: "No trains ran" }`. */
  labels?: Partial<BarChartLabels>;
  /** Locale for numbers, e.g. "de-DE" (default "en-US"). On a right-to-left page the heading, legend and tooltip follow the page; the plot keeps its axes as drawn. */
  locale?: string;
}

// Kiln's data colours in a fixed order: the signal colour, then four muted hues (--kiln-viz-1 to --kiln-viz-5).
const PALETTE = ["var(--kiln-viz-1)", "var(--kiln-viz-2)", "var(--kiln-viz-3)", "var(--kiln-viz-4)", "var(--kiln-viz-5)"];
const BAR = 16;
const STACK = 28;
const GAP = 4;
const RADIUS = 3;
const r2 = (v: number) => Math.round(v * 100) / 100;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const clean = (v: number) => Number(v.toPrecision(12));

function niceStep(span: number, count: number) {
  const raw = span / Math.max(count, 1) || 1;
  const p = 10 ** Math.floor(Math.log10(raw));
  const f = raw / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
}

/** The value axis: round bounds around the data, zero always included, and the ticks between. */
function scaleFor(values: number[], count: number, min?: number, max?: number) {
  let lo = min ?? Math.min(0, ...values);
  let hi = max || Math.max(0, ...values); // a max of 0 would divide by zero: treat it as auto
  if (hi <= lo) hi = lo + 1;
  const step = niceStep(hi - lo, count);
  if (min === undefined) lo = Math.floor(lo / step + 1e-9) * step;
  if (!max) hi = Math.ceil(hi / step - 1e-9) * step;
  if (hi <= lo) hi = lo + step;
  const ticks: number[] = [];
  for (let t = Math.ceil(lo / step - 1e-9) * step; t <= hi + step * 1e-6; t += step) ticks.push(clean(t));
  return { lo: clean(lo), hi: clean(hi), ticks };
}

/**
 * A bar from its box, with the corners on its outer end rounded. Every corner is drawn (radius 0 where square), so the
 * path keeps the same commands at any size and `d` can animate from the zero line.
 */
function barPath(x: number, y: number, w: number, h: number, end: "top" | "bottom" | "left" | "right" | null) {
  const r = end ? Math.max(0, Math.min(RADIUS, w / 2, h / 2)) : 0;
  const [tl, tr, br, bl] = end === "top" ? [r, r, 0, 0] : end === "bottom" ? [0, 0, r, r] : end === "right" ? [0, r, r, 0] : end === "left" ? [r, 0, 0, r] : [0, 0, 0, 0];
  return [
    `M${r2(x + tl)},${r2(y)}`,
    `L${r2(x + w - tr)},${r2(y)}Q${r2(x + w)},${r2(y)} ${r2(x + w)},${r2(y + tr)}`,
    `L${r2(x + w)},${r2(y + h - br)}Q${r2(x + w)},${r2(y + h)} ${r2(x + w - br)},${r2(y + h)}`,
    `L${r2(x + bl)},${r2(y + h)}Q${r2(x)},${r2(y + h)} ${r2(x)},${r2(y + h - bl)}`,
    `L${r2(x)},${r2(y + tl)}Q${r2(x)},${r2(y)} ${r2(x + tl)},${r2(y)}Z`,
  ].join("");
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

function Marker({ color }: { color: string }) {
  return (
    <span aria-hidden className="grid size-3 shrink-0 place-items-center">
      <span className="size-2 rounded-full" style={{ background: color }} />
    </span>
  );
}

const keyAt = chartKey;

const muted = "text-[color-mix(in_srgb,var(--kiln-on-contrast)_64%,transparent)]";

type Bar = { key: string; color: string; from: number; to: number; offset: number; thick: number; outer: boolean };

export function BarChart({
  categories,
  series,
  stacked = false,
  orientation = "vertical",
  min,
  max,
  ticks = 3,
  format,
  formatAxis,
  categoryLabel = (c) => c,
  height,
  references = [],
  label,
  title,
  description,
  legend,
  labels,
  locale = "en-US",
  className = "",
  ...rest
}: BarChartProps) {
  const uid = useId();
  const reduce = useReduceMotion();
  const [boxRef, width] = useWidth(560);
  const inView = useInView(boxRef, { once: true, amount: 0.3 });
  const grown = inView || reduce;
  const [activeAt, setActive] = useState<number | null>(null);
  useClearOnTapAway(boxRef, activeAt !== null, () => setActive(null));
  const [focusIndex, setFocusIndex] = useState(0);
  const [keyboard, setKeyboard] = useState(false);
  const refs = useRef<(SVGGElement | null)[]>([]);

  const fmt = format ?? ((v: number) => v.toLocaleString(locale));
  const fmtAxis = formatAxis ?? ((v: number) => new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(v));
  const text = { ...barChartLabels, ...labels };
  const name = label ?? title ?? text.chart;
  const horizontal = orientation === "horizontal";
  const n = categories.length;
  const k = series.length;
  const colors = series.map((s, i) => s.color ?? PALETTE[i % PALETTE.length]);
  const valueAt = (j: number, i: number) => {
    const v = series[j]?.values[i];
    return v === null || v === undefined || !Number.isFinite(v) ? null : v;
  };
  const known = series.flatMap((_, j) => categories.map((_, i) => valueAt(j, i))).filter((v): v is number => v !== null);
  const empty = n === 0 || known.length === 0;
  const active = !empty && activeAt !== null && activeAt < n ? activeAt : null;
  // References are named in the legend, so their labels never sit on the bars; it shows for them too.
  const showLegend = legend ?? (k > 1 || references.length > 0);

  // Stacks grow both ways from zero: positive values up (or right), negative values down (or left).
  const sums = categories.map((_, i) => {
    let up = 0;
    let down = 0;
    series.forEach((_, j) => {
      const v = valueAt(j, i) ?? 0;
      if (v >= 0) up += v;
      else down += v;
    });
    return { up, down };
  });
  const extent = stacked ? sums.flatMap((s) => [s.up, s.down]) : known;

  // Geometry, matching Grouped bar: a 44 px value axis + 12 px right room (vertical); a category column sized to the
  // longest name (horizontal).
  const longest = Math.max(0, ...categories.map((c) => c.length));
  const x0 = horizontal ? clamp(longest * 7 + 12, 40, 160) : 44;
  const y0 = horizontal ? (references.length && !showLegend ? 20 : 0) : 12;
  const row = stacked || k === 1 ? 36 : 20 + k * 16;
  const plotH = height ?? (horizontal ? row * Math.max(n, 1) : 200);
  const plotW = Math.max(width - x0 - (horizontal ? 16 : 12), 1);
  // Value labels sit side by side on a horizontal chart, so a narrow one asks for fewer ticks (one per ~72 px).
  const tickCount = horizontal ? Math.min(ticks, Math.max(2, Math.floor(plotW / 72))) : ticks;
  const scale = scaleFor([...extent, ...references.map((r) => r.value)], tickCount, min, max);
  const total = horizontal ? y0 + plotH + 32 : y0 + plotH + 36;
  const band = (horizontal ? plotH : plotW) / Math.max(n, 1);
  const span = horizontal ? plotW : plotH;
  const pos = (v: number) => {
    const t = (clamp(v, scale.lo, scale.hi) - scale.lo) / (scale.hi - scale.lo);
    return horizontal ? x0 + t * span : y0 + (1 - t) * span;
  };
  const zero = pos(0);
  const thick = stacked
    ? Math.max(4, Math.min(horizontal ? 20 : STACK, band * 0.6))
    : Math.max(4, Math.min(horizontal ? 14 : BAR, (band * 0.72 - (k - 1) * GAP) / Math.max(k, 1)));
  const groupSpan = stacked ? thick : k * thick + (k - 1) * GAP;

  /** The bars of one category, as value-axis ranges with their place across the band. */
  const barsAt = (i: number): Bar[] => {
    if (!stacked) {
      return series.flatMap((_, j) => {
        const v = valueAt(j, i);
        return v === null ? [] : [{ key: keyAt(series.map((x) => x.name), j), color: colors[j], from: 0, to: v, offset: (band - groupSpan) / 2 + j * (thick + GAP), thick, outer: true }];
      });
    }
    let up = 0;
    let down = 0;
    const lastUp = series.map((_, j) => valueAt(j, i) ?? 0).findLastIndex((v) => v > 0);
    const lastDown = series.map((_, j) => valueAt(j, i) ?? 0).findLastIndex((v) => v < 0);
    return series.flatMap((_, j) => {
      const v = valueAt(j, i);
      if (v === null || v === 0) return [];
      const from = v > 0 ? up : down;
      if (v > 0) up += v;
      else down += v;
      return [{ key: keyAt(series.map((x) => x.name), j), color: colors[j], from, to: from + v, offset: (band - thick) / 2, thick, outer: j === (v > 0 ? lastUp : lastDown) }];
    });
  };

  const shape = (bar: Bar, start: number, grownTo: boolean) => {
    const a = pos(bar.from);
    let b = grownTo ? pos(bar.to) : a;
    // Stacked segments keep a hairline of space between them.
    const inner = stacked && bar.from !== 0 && grownTo;
    const dir = Math.sign(b - a) || 1;
    const a2 = inner && Math.abs(b - a) > 2 ? a + dir * 1.5 : a;
    if (!grownTo) b = a2;
    const across = start + bar.offset;
    const lo = Math.min(a2, b);
    const len = Math.abs(b - a2);
    const negative = bar.to < bar.from;
    if (horizontal) return barPath(lo, across, len, bar.thick, bar.outer ? (negative ? "left" : "right") : null);
    return barPath(across, lo, bar.thick, len, bar.outer ? (negative ? "bottom" : "top") : null);
  };

  const groupText = (i: number) => {
    const parts = series.map((s, j) => `${s.name} ${valueAt(j, i) === null ? text.missing : fmt(valueAt(j, i)!)}`);
    if (stacked && k > 1) parts.push(`${text.total} ${fmt(sums[i].up + sums[i].down)}`);
    return `${categoryLabel(categories[i], i)}: ${parts.join(", ")}`;
  };
  const totals = categories.map((_, i) => (stacked ? sums[i].up + sums[i].down : null));
  const summary = (() => {
    if (empty) return `${name}: ${text.empty}.`;
    const pick = (list: { i: number; v: number }[], better: (a: number, b: number) => boolean) => list.reduce((a, b) => (better(b.v, a.v) ? b : a));
    const items = stacked
      ? categories.map((_, i) => ({ i, v: totals[i]! }))
      : categories.flatMap((_, i) => series.map((_, j) => ({ i, v: valueAt(j, i) })).filter((p): p is { i: number; v: number } => p.v !== null));
    const hi = pick(items, (a, b) => a > b);
    const lo = pick(items, (a, b) => a < b);
    const refs = references.length ? ` ${references.map((r) => `${r.label} ${fmt(r.value)}`).join(". ")}.` : "";
    const values = { high: fmt(hi.v), highAt: categoryLabel(categories[hi.i], hi.i), low: fmt(lo.v), lowAt: categoryLabel(categories[lo.i], lo.i) };
    const stack = stacked && k > 1 ? `${fillLabel(text.stacked, { series: new Intl.ListFormat(locale).format(series.map((s) => s.name)) })} ` : "";
    return `${stack}${fillLabel(stacked && k > 1 ? text.stackExtremes : text.extremes, values)}${refs}`;
  })();

  const move = (to: number) => {
    const next = clamp(to, 0, n - 1);
    setFocusIndex(next);
    refs.current[next]?.focus();
  };
  const onKeyDown = (e: KeyboardEvent<SVGGElement>, i: number) => {
    const to = e.key === "ArrowRight" || e.key === "ArrowDown" ? i + 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
    if (to !== null) {
      e.preventDefault();
      move(to);
    } else if (e.key === "Escape" && active !== null) {
      e.preventDefault();
      setActive(null);
    }
  };

  // Category labels that fit under vertical bars: at least 40 px each, wider for long ones, counted back from the latest;
  // a label too long for its slot is shortened. Beside horizontal bars every label shows.
  const axis = axisLabels(categories, plotW, 40);
  const stride = horizontal ? 1 : axis.stride;
  const labelled = (i: number) => (n - 1 - i) % stride === 0;

  // Tooltip next to the active group, flipped when it would leave the chart; measured after each render.
  const tipRef = useRef<HTMLDivElement>(null);
  const [tipW, setTipW] = useState(184);
  useLayoutEffect(() => {
    const w = tipRef.current?.offsetWidth;
    if (w && w !== tipW) setTipW(w);
  }, [active, tipW]);
  let tipStyle: CSSProperties = {};
  if (active !== null) {
    if (horizontal) {
      const ends = barsAt(active).map((b) => pos(b.to));
      const end = Math.max(zero, ...ends);
      const top = Math.min(Math.max(0, y0 + active * band + 4), Math.max(0, total - 120));
      tipStyle = end + 12 + tipW < width ? { left: end + 12, top } : { left: Math.max(0, Math.min(...ends, zero) - 12 - tipW), top };
      if (Math.min(...ends, zero) - 12 - tipW < 0 && end + 12 + tipW >= width) tipStyle = { right: 8, top };
    } else {
      const left = x0 + active * band;
      const x = left + band - 4 + tipW <= width ? left + band - 4 : left + 4 - tipW >= 0 ? left + 4 - tipW : clamp(left + band / 2 - tipW / 2, 0, Math.max(0, width - tipW));
      tipStyle = { left: x, top: y0 + 12 };
    }
  }
  const ring = keyboard && active !== null;
  const growth = reduce ? { duration: 0 } : { duration: 0.7, ease: easings.out };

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
              <Marker color={colors[i]} />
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
      <div ref={boxRef} className="relative [contain:inline-size]" style={{ height: total }} onPointerLeave={(e) => e.pointerType === "mouse" && !keyboard && setActive(null)}>
        <svg width={width} height={total} className="block overflow-visible [direction:ltr]" role={empty ? "img" : "list"} aria-label={empty ? summary : name} aria-describedby={empty ? undefined : `${uid}-summary`}>
          {/* Gridlines and value labels; the zero line is stronger when the axis runs below zero. */}
          {scale.ticks.map((t, i) => {
            const strong = t === 0 && scale.lo < 0;
            const stroke = strong ? "var(--kiln-rail-strong)" : "var(--kiln-line-soft)";
            if (horizontal) {
              const x = r2(pos(t));
              const anchor = i === 0 ? "start" : i === scale.ticks.length - 1 ? "end" : "middle";
              return (
                <g key={t} aria-hidden>
                  <line x1={x} x2={x} y1={y0} y2={y0 + plotH} stroke={stroke} />
                  <text x={x} y={y0 + plotH + 20} textAnchor={anchor} className="fill-ink-muted text-caption tabular-nums">
                    {fmtAxis(t)}
                  </text>
                </g>
              );
            }
            const y = r2(pos(t));
            return (
              <g key={t} aria-hidden>
                <line x1={x0} x2={x0 + plotW} y1={y} y2={y} stroke={stroke} />
                <text x={x0 - 8} y={y} dy="0.35em" textAnchor="end" className="fill-ink-muted text-caption tabular-nums">
                  {fmtAxis(t)}
                </text>
              </g>
            );
          })}

          {!empty &&
            categories.map((c, i) => {
              const dim = active !== null && active !== i;
              const start = (horizontal ? y0 : x0) + i * band;
              const hover = active === i ? 1 : 0;
              const stroke = ring && active === i ? "var(--kiln-signal)" : "none";
              return (
                <g
                  key={keyAt(categories, i)}
                  ref={(el) => {
                    refs.current[i] = el;
                  }}
                  role="listitem"
                  tabIndex={i === Math.min(focusIndex, n - 1) ? 0 : -1}
                  aria-label={groupText(i)}
                  className="outline-none"
                  onPointerEnter={() => {
                    setKeyboard(false);
                    setActive(i);
                  }}
                  onFocus={(e) => {
                    setFocusIndex(i);
                    setActive(i);
                    setKeyboard((e.currentTarget as Element).matches(":focus-visible"));
                  }}
                  onBlur={() => {
                    setKeyboard(false);
                    setActive(null);
                  }}
                  onKeyDown={(e) => onKeyDown(e, i)}
                >
                  {/* The hover band, which carries the focus ring, and the hit area */}
                  {horizontal ? (
                    <rect x={x0 - 4} y={start + 2} width={plotW + 8} height={Math.max(band - 4, 0)} rx={10} fill="color-mix(in srgb, var(--kiln-ink) 5%, transparent)" opacity={hover} stroke={stroke} strokeWidth={2} style={{ transition: "opacity 150ms" }} />
                  ) : (
                    <rect x={start + 2} y={y0} width={Math.max(band - 4, 0)} height={plotH} rx={10} fill="color-mix(in srgb, var(--kiln-ink) 5%, transparent)" opacity={hover} stroke={stroke} strokeWidth={2} style={{ transition: "opacity 150ms" }} />
                  )}
                  <rect x={horizontal ? 0 : start} y={horizontal ? start : 0} width={horizontal ? width : band} height={horizontal ? band : y0 + plotH + 28} fill="transparent" />
                  <motion.g initial={false} animate={{ opacity: dim ? 0.32 : 1 }} transition={{ duration: reduce ? 0 : 0.15 }}>
                    {barsAt(i).map((bar, j) => (
                      <motion.path
                        key={bar.key}
                        fill={bar.color}
                        initial={{ d: shape(bar, start, reduce) }}
                        animate={{ d: shape(bar, start, grown) }}
                        transition={{ ...growth, delay: reduce ? 0 : i * 0.04 + j * 0.03 }}
                      />
                    ))}
                  </motion.g>
                  {labelled(i) && (
                    <text
                      aria-hidden
                      x={horizontal ? x0 - 10 : start + band / 2}
                      y={horizontal ? start + band / 2 : y0 + plotH + 22}
                      dy={horizontal ? "0.35em" : undefined}
                      textAnchor={horizontal ? "end" : "middle"}
                      className={`text-caption transition-colors ${active === i ? "fill-ink" : "fill-ink-muted"}`}
                    >
                      {horizontal ? c : axis.fit(c)}
                    </text>
                  )}
                </g>
              );
            })}

          {/* Reference lines over the bars. The legend names them; without one, each is labelled at its end. */}
          {!empty &&
            references.map((r, i) => {
              const at = r2(pos(r.value));
              return (
                <g key={keyAt(references.map((x) => x.label), i)} aria-hidden className="pointer-events-none">
                  {horizontal ? (
                    <>
                      <line x1={at} x2={at} y1={y0 - 4} y2={y0 + plotH} stroke="var(--kiln-ink-faint)" strokeDasharray="4 4" />
                      {!showLegend && (
                        <text x={at} y={y0 - 8} textAnchor={at > x0 + plotW * 0.7 ? "end" : "middle"} stroke="var(--kiln-panel)" strokeWidth={4} strokeLinejoin="round" paintOrder="stroke" className="fill-ink-muted text-caption tabular-nums">
                          {`${r.label} ${fmt(r.value)}`}
                        </text>
                      )}
                    </>
                  ) : (
                    <>
                      <line x1={x0} x2={x0 + plotW} y1={at} y2={at} stroke="var(--kiln-ink-faint)" strokeDasharray="4 4" />
                      {!showLegend && (
                        <text x={x0 + plotW} y={at - 6} textAnchor="end" stroke="var(--kiln-panel)" strokeWidth={4} strokeLinejoin="round" paintOrder="stroke" className="fill-ink-muted text-caption tabular-nums">
                          {`${r.label} ${fmt(r.value)}`}
                        </text>
                      )}
                    </>
                  )}
                </g>
              );
            })}
        </svg>

        {empty && (
          <p className="absolute grid place-items-center text-label leading-5 text-ink-muted" style={horizontal ? { left: x0, top: y0, width: plotW, height: plotH } : { left: x0, top: y0, width: plotW, height: plotH }}>
            {text.empty}
          </p>
        )}
        {!empty && (
          <p id={`${uid}-summary`} className="sr-only">
            {summary}
          </p>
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
              className="pointer-events-none absolute z-10 w-max min-w-[168px] rounded-control-sm bg-contrast p-3 shadow-floating"
            >
              <p className={`text-caption font-medium leading-4 ${muted}`}>{categoryLabel(categories[active], active)}</p>
              <div className="mt-2 flex flex-col gap-1.5">
                {series.map((s, j) => {
                  const v = valueAt(j, active);
                  return (
                    <div key={keyAt(series.map((x) => x.name), j)} className="flex items-center gap-2 text-label leading-5">
                      <Marker color={colors[j]} />
                      <span className={`flex-1 ${muted}`}>{s.name}</span>
                      <span className={`ps-2 font-medium tabular-nums ${v === null ? muted : "text-on-contrast"}`}>{v === null ? text.missing : fmt(v)}</span>
                    </div>
                  );
                })}
                {stacked && k > 1 && (
                  <div className="mt-0.5 flex items-center gap-2 border-t border-[color-mix(in_srgb,var(--kiln-on-contrast)_16%,transparent)] pt-1.5 text-label leading-5">
                    <span className="size-3 shrink-0" />
                    <span className={`flex-1 ${muted}`}>{text.total}</span>
                    <span className="ps-2 font-medium tabular-nums text-on-contrast">{fmt(totals[active]!)}</span>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
