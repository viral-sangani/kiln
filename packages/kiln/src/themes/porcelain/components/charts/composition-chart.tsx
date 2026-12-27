/*!
 * Kiln · Porcelain · Composition chart
 * Ported from beUI (https://github.com/starc007/ui-components), components/charts/composition-chart/plot.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/charts/composition-chart/legend.tsx,
 * tooltip-content.tsx, context.tsx and model.ts @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: tokens and utilities instead of the caller-supplied colours; Kiln's chart API (categories and series,
 * variant, format, locale, title, active / defaultActive / onActiveChange for the inspected period and highlight /
 * defaultHighlight / onHighlightChange for the series pinned from the legend) in one component instead of the context
 * parts; drawn at the measured size with a percent axis; the crosshair as a slider with a visible focus ring in place
 * of a hidden range input; a positioned tooltip instead of the @floating-ui/dom one; a role="img" summary and a hidden
 * table; the shared reduced-motion hook and motion tokens.
 */
"use client";

import { useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ComponentProps, type KeyboardEvent, type PointerEvent } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { axisLabels, compositionArea, compositionColumns, flowKeys, useFlowWidth, useClearOnTapAway } from "../../../../core/charts-flow.js";
import { fillLabel } from "../../../../core/controls.js";

export interface CompositionChartSeries {
  /** The part's name, in the legend, the tooltip and the table, e.g. "Mobile". */
  name: string;
  /** Its value in each period, in the order of `categories`, e.g. [4200, 4610, 5020]. Null marks a period with no data. */
  values: (number | null)[];
  /** Any CSS color, e.g. "var(--kiln-viz-3)". Defaults to the chart colours in order, then a neutral grey. */
  color?: string;
}

/** Every word Composition chart writes or reads out. `{name}`, `{from}` and the rest are filled in. */
export const compositionChartLabels = {
  /** The chart's name when it has no `title` or `label`. */
  chart: "Composition chart",
  /** Shown in place of the chart when there is nothing to stack. */
  empty: "No data yet",
  /** A period whose parts are not all known. */
  missing: "No data",
  /** A period whose parts are not all known, in what screen readers hear. */
  incomplete: "no complete data",
  /** Opens the summary read by screen readers. */
  range: "{name}, {from} to {to}.",
  /** The part whose share moved most, in the summary. */
  change: "Largest change: {series}, from {from} to {to}.",
  /** Names the crosshair, which screen readers announce as a slider. */
  points: "{name}, period by period",
  /** Read once the crosshair has focus. */
  hint: "Use the arrow keys to read each period.",
  /** Heads the periods in the data table. */
  category: "Period",
  /** In the tooltip, for a period whose parts are not all known. */
  noComplete: "No complete data for this period",
  /** Heads the legend while nothing is highlighted; `{category}` is the last period. */
  latest: "Latest · {category}",
  /** Names the legend's group of parts. */
  parts: "{name}: parts",
};

export type CompositionChartLabels = typeof compositionChartLabels;

export interface CompositionChartProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** The periods in order, e.g. ["Jul", "Aug", "Sep"]. */
  categories: string[];
  /** The parts that make up each period's 100%, stacked from the bottom in this order. */
  series: CompositionChartSeries[];
  /** "bars" stacks a column per period; "area" joins them into bands (default "bars"). */
  variant?: "bars" | "area";
  /** The inspected period, by index (controlled). Null shows the latest in the legend. */
  active?: number | null;
  /** The inspected period at first, by index (uncontrolled). */
  defaultActive?: number | null;
  /** Called with the period under the crosshair, or null when it leaves. */
  onActiveChange?: (index: number | null) => void;
  /** The part pinned from the legend, by name (controlled). The others fade while one is pinned. */
  highlight?: string | null;
  /** The part pinned at first, by name (uncontrolled). */
  defaultHighlight?: string | null;
  /** Called with the part pinned from the legend, or null when it is let go. */
  onHighlightChange?: (name: string | null) => void;
  /** Formats raw values in the tooltip and the table, e.g. (v) => `${v.toLocaleString("en-US")} users`. */
  format?: (value: number) => string;
  /** A period as the tooltip and screen readers say it, e.g. (c) => `${c} 2026`. */
  categoryLabel?: (category: string, index: number) => string;
  /** The legend under the chart, with each part's share of the inspected period (default true). */
  legend?: boolean;
  /** Plot height in px (default 240). */
  height?: number;
  /** Names the chart for screen readers, e.g. "Traffic by device, share of visits". Defaults to the title. */
  label?: string;
  /** Heading above the chart, e.g. "Traffic by device". */
  title?: string;
  /** Line under the title, e.g. "Share of visits · Last 12 months". */
  description?: string;
  /** Locale for the default number and percent formats, e.g. "de-DE" (default "en-US"). On a right-to-left page the heading, legend and tooltip follow the page; the plot keeps time running left to right. */
  locale?: string;
  /** Replaces any of the words the chart writes, e.g. `{ empty: "No journeys logged" }`. */
  labels?: Partial<CompositionChartLabels>;
}

const NEUTRAL = "color-mix(in srgb, var(--kiln-ink) 36%, var(--kiln-panel))";
const AXIS = 40;
const TOP = 8;
const BOTTOM = 28;
const RIGHT = 4;
const TICKS = [0, 25, 50, 75, 100];
const muted = "text-[color-mix(in_srgb,var(--kiln-on-contrast)_64%,transparent)]";
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const r1 = (v: number) => Math.round(v * 10) / 10;

/** Shares of a whole over time: each period's parts stacked to 100%, as columns or as bands. */
export function CompositionChart({
  categories,
  series,
  variant = "bars",
  active: activeProp,
  defaultActive = null,
  onActiveChange,
  highlight: highlightProp,
  defaultHighlight = null,
  onHighlightChange,
  format,
  categoryLabel = (c) => c,
  legend = true,
  height = 240,
  label,
  title,
  description,
  locale = "en-US",
  labels,
  className = "",
  ...rest
}: CompositionChartProps) {
  const uid = useId();
  const reduce = useReduceMotion();
  const [boxRef, width] = useFlowWidth(560);
  const inView = useInView(boxRef, { once: true, amount: 0.3 });
  const grown = reduce || inView;
  const fmt = useMemo(() => format ?? ((v: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(v)), [format, locale]);
  const pct = useMemo(() => {
    const f = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1, minimumFractionDigits: 1 });
    return (v: number) => f.format(v / 100);
  }, [locale]);
  const tick = useMemo(() => new Intl.NumberFormat(locale, { style: "percent" }), [locale]);
  const text = { ...compositionChartLabels, ...labels };
  const name = label ?? title ?? text.chart;
  const n = categories.length;
  const last = n - 1;
  const keys = flowKeys(series.map((s) => s.name));
  const colors = series.map((s, i) => s.color ?? (i < 5 ? `var(--kiln-viz-${i + 1})` : NEUTRAL));
  const columns = useMemo(() => compositionColumns(series, n), [series, n]);
  const empty = n === 0 || series.length === 0 || !columns.some((c) => c.valid);

  const [rawActive, setActiveRaw] = useControllableState<number | null>(activeProp, defaultActive, onActiveChange);
  const active = !empty && rawActive !== null && rawActive >= 0 && rawActive < n ? rawActive : null;
  const setActive = (i: number | null) => setActiveRaw(i);
  useClearOnTapAway(boxRef, rawActive !== null, () => setActive(null));
  const [rawHighlight, setHighlight] = useControllableState<string | null>(highlightProp, defaultHighlight, onHighlightChange);
  const pinned = series.some((s) => s.name === rawHighlight) ? rawHighlight : null;
  const [hovered, setHovered] = useState<string | null>(null);
  const lit = hovered ?? pinned;
  // The legend reads the inspected period, else the latest one with data.
  const latestValid = (() => {
    for (let i = last; i >= 0; i--) if (columns[i]?.valid) return i;
    return last;
  })();
  const shownAt = active ?? latestValid;

  // Geometry.
  const plotW = Math.max(width - AXIS - RIGHT, 1);
  const band = plotW / Math.max(n, 1);
  const barW = Math.min(band * 0.72, 56);
  const cx = (i: number) => AXIS + (i + 0.5) * band;
  const y = (p: number) => TOP + (1 - p / 100) * height;
  const { stride, fit: fitLabel } = axisLabels(categories, plotW, 56);
  const labelled = new Set(categories.map((_, i) => i).filter((i) => (last - i) % stride === 0));

  const periodText = (i: number) => {
    const c = columns[i];
    if (!c?.valid) return `${categoryLabel(categories[i], i)}: ${text.incomplete}`;
    return `${categoryLabel(categories[i], i)}: ${series.map((s, k) => `${s.name} ${pct(c.shares[k])} (${fmt(s.values[i] as number)})`).join(", ")}`;
  };
  const summary = (() => {
    if (empty) return `${name}. ${text.empty}.`;
    const valid = columns.map((c, i) => (c.valid ? i : -1)).filter((i) => i >= 0);
    const a = valid[0];
    const b = valid[valid.length - 1];
    const latest = series.map((s, k) => `${s.name} ${pct(columns[b].shares[k])}`).join(", ");
    const swings = series.map((s, k) => ({ s, d: columns[b].shares[k] - columns[a].shares[k], k })).sort((p, q) => Math.abs(q.d) - Math.abs(p.d));
    const big = swings[0];
    const change = a !== b && big && Math.abs(big.d) >= 0.05 ? ` ${fillLabel(text.change, { series: big.s.name, from: pct(columns[a].shares[big.k]), to: pct(columns[b].shares[big.k]) })}` : "";
    return `${fillLabel(text.range, { name, from: categoryLabel(categories[0], 0), to: categoryLabel(categories[last], last) })} ${categoryLabel(categories[b], b)}: ${latest}.${change}`;
  })();

  const indexAt = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return clamp(Math.floor(((e.clientX - r.left - 4) / Math.max(r.width - 8, 1)) * n), 0, last);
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

  // The tooltip beside the crosshair, flipped to the other side before it would leave the chart.
  const tipRef = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState({ w: 200, h: 120 });
  useLayoutEffect(() => {
    const el = tipRef.current;
    if (el && el.offsetWidth > 0 && (el.offsetWidth !== tip.w || el.offsetHeight !== tip.h)) setTip({ w: el.offsetWidth, h: el.offsetHeight });
  }, [active, tip.w, tip.h]);
  let tipStyle: CSSProperties = {};
  if (active !== null) {
    const after = cx(active) + barW / 2 + 12;
    const left = after + tip.w <= width ? after : cx(active) - barW / 2 - 12 - tip.w;
    tipStyle = { left: clamp(left, 0, Math.max(0, width - tip.w)), top: clamp(TOP + height / 2 - tip.h / 2, 0, Math.max(0, TOP + height - tip.h)) };
  }

  const fade = (k: number) => (lit !== null && lit !== series[k].name ? 0.18 : 1);
  const move = reduce ? { duration: 0 } : springs.glide;
  const fadeT = { duration: reduce ? 0 : durations.fast, ease: easings.out };
  const total = TOP + height + BOTTOM;

  return (
    <div {...rest} className={`flex w-full min-w-0 flex-col gap-4 ${className}`}>
      {(title || description) && (
        <div className="min-w-0">
          {title && <p className="truncate text-body-lg font-medium leading-5 tracking-[-0.01em] text-ink">{title}</p>}
          {description && <p className="mt-0.5 text-label leading-5 text-ink-muted">{description}</p>}
        </div>
      )}
      <div ref={boxRef} className="relative min-w-0 [contain:inline-size]" style={{ height: total }}>
        <svg role="img" aria-label={summary} width={width} height={total} className="block overflow-visible">
          {TICKS.map((t) => (
            <g key={t}>
              <line x1={AXIS} x2={AXIS + plotW} y1={r1(y(t)) + 0.5} y2={r1(y(t)) + 0.5} stroke={t === 0 ? "var(--kiln-rail-strong)" : "var(--kiln-line)"} />
              <text x={AXIS - 8} y={y(t)} textAnchor="end" dominantBaseline="central" className="fill-ink-muted text-caption tabular-nums">
                {tick.format(t / 100)}
              </text>
            </g>
          ))}
          {!empty &&
            (variant === "area"
              ? series.map((s, k) => (
                  <motion.path
                    key={keys[k]}
                    d={compositionArea(columns, k, cx, y, (i) => [cx(i) - barW / 2, cx(i) + barW / 2])}
                    fill={colors[k]}
                    initial={reduce ? false : { opacity: 0 }}
                    animate={{ opacity: grown ? 0.9 * fade(k) : 0 }}
                    transition={reduce ? { duration: 0 } : { duration: grown && lit === null ? durations.slow : durations.fast, ease: easings.out }}
                  />
                ))
              : columns.map((c, i) =>
                  c.valid
                    ? series.map((_, k) => (
                        <motion.rect
                          key={`${keys[k]}:${i}`}
                          x={r1(cx(i) - barW / 2)}
                          width={r1(barW)}
                          fill={colors[k]}
                          initial={reduce ? false : { y: y(0), height: 0 }}
                          animate={{
                            y: grown ? y(c.offsets[k] + c.shares[k]) : y(0),
                            height: grown ? Math.max(0, (c.shares[k] / 100) * height) : 0,
                            opacity: fade(k) * (active !== null && active !== i ? 0.55 : 1),
                          }}
                          transition={{ y: move, height: move, opacity: fadeT }}
                        />
                      ))
                    : (
                        <rect key={`gap:${i}`} x={r1(cx(i) - barW / 2)} y={TOP} width={r1(barW)} height={height} rx={2} fill="none" stroke="var(--kiln-line)" strokeDasharray="3 3" />
                      ),
                ))}
          {/* Hairlines between stacked parts keep neighbours apart. */}
          {!empty &&
            variant === "bars" &&
            columns.map((c, i) =>
              c.valid
                ? c.offsets.slice(1).map((o, k) =>
                    c.shares[k] > 0 && c.shares[k + 1] > 0 ? (
                      <line key={`${i}-${k}`} x1={r1(cx(i) - barW / 2)} x2={r1(cx(i) + barW / 2)} y1={r1(y(o))} y2={r1(y(o))} stroke="var(--kiln-panel)" strokeWidth={1.5} opacity={grown ? 1 : 0} />
                    ) : null,
                  )
                : null,
            )}
          {categories.map((c, i) =>
            labelled.has(i) ? (
              <text key={`${c}-${i}`} x={cx(i)} y={TOP + height + 18} textAnchor="middle" className={`text-caption ${active === i ? "fill-ink font-medium" : "fill-ink-muted"}`}>
                {fitLabel(c)}
              </text>
            ) : null,
          )}
          {active !== null && (
            <motion.line
              initial={false}
              animate={{ x1: cx(active), x2: cx(active) }}
              transition={move}
              y1={TOP - 4}
              y2={TOP + height}
              stroke="var(--kiln-ink-muted)"
              strokeDasharray="3 3"
            />
          )}
        </svg>

        {!empty && (
          <>
            <div
              role="slider"
              tabIndex={0}
              aria-label={fillLabel(text.points, { name })}
              aria-orientation="horizontal"
              aria-valuemin={1}
              aria-valuemax={n}
              aria-valuenow={(active ?? last) + 1}
              aria-valuetext={periodText(active ?? last)}
              aria-describedby={`${uid}-hint`}
              onPointerDown={(e) => setActive(indexAt(e))}
              onPointerMove={(e) => {
                if (e.pointerType === "mouse" || e.buttons) setActive(indexAt(e));
              }}
              onPointerLeave={(e) => {
                if (e.pointerType !== "mouse") return;
                if (e.currentTarget !== document.activeElement || !e.currentTarget.matches(":focus-visible")) setActive(null);
              }}
              onKeyDown={onKeyDown}
              onFocus={(e) => {
                if (e.currentTarget.matches(":focus-visible") && active === null) setActive(last);
              }}
              onBlur={() => setActive(null)}
              className={`absolute cursor-crosshair touch-pan-y rounded-control-xs ${ring}`}
              style={{ left: AXIS - 4, top: TOP - 4, width: plotW + 8, height: height + 8 }}
            />
            <span id={`${uid}-hint`} className="sr-only">
              {text.hint}
            </span>
          </>
        )}
        {empty && (
          <p aria-hidden className="absolute grid place-items-center text-label leading-5 text-ink-muted" style={{ left: AXIS, top: TOP, width: plotW, height }}>
            {text.empty}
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
              className="pointer-events-none absolute z-10 w-max min-w-[180px] max-w-[260px] rounded-control-sm bg-contrast p-3 shadow-floating"
            >
              <p className={`text-caption font-medium leading-4 ${muted}`}>{categoryLabel(categories[active], active)}</p>
              {columns[active].valid ? (
                <div className="mt-2 flex flex-col gap-1.5">
                  {[...series.keys()].reverse().map((k) => (
                    <div key={keys[k]} className="flex items-center gap-2 text-caption leading-4">
                      <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: colors[k] }} />
                      <span className="min-w-0 flex-1 truncate text-on-contrast">{series[k].name}</span>
                      <span className={`shrink-0 tabular-nums ${muted}`}>{fmt(series[k].values[active] as number)}</span>
                      <span className="w-12 shrink-0 text-end font-medium tabular-nums text-on-contrast">{pct(columns[active].shares[k])}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-1 text-caption leading-4 text-on-contrast">{text.noComplete}</p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {legend && !empty && (
        <div className="flex min-w-0 flex-col gap-1.5">
          <p className="text-caption leading-4 text-ink-muted">
            {active === null ? fillLabel(text.latest, { category: categoryLabel(categories[shownAt], shownAt) }) : categoryLabel(categories[shownAt], shownAt)}
          </p>
          <div role="group" aria-label={fillLabel(text.parts, { name })} className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,120px),1fr))] gap-x-2 gap-y-1">
            {series.map((s, k) => {
              const c = columns[shownAt];
              return (
                <button
                  key={keys[k]}
                  type="button"
                  aria-pressed={pinned === s.name}
                  aria-label={`${s.name}: ${c?.valid ? pct(c.shares[k]) : text.missing}`}
                  onClick={() => setHighlight(pinned === s.name ? null : s.name)}
                  onPointerEnter={() => setHovered(s.name)}
                  onPointerLeave={() => setHovered(null)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape" && pinned !== null) {
                      e.preventDefault();
                      setHighlight(null);
                    }
                  }}
                  className={`flex min-h-11 min-w-0 items-center gap-2.5 rounded-control-sm px-2 py-1 text-start transition-[opacity,background-color] duration-150 ${pinned === s.name ? "bg-tint" : "hover:bg-tint"} ${lit !== null && lit !== s.name ? "opacity-50" : ""} ${ring}`}
                >
                  <span aria-hidden className="h-6 w-1 shrink-0 rounded-full" style={{ background: colors[k] }} />
                  <span className="grid min-w-0">
                    <span className="truncate text-caption leading-4 text-ink-muted">{s.name}</span>
                    <span className="text-label font-medium leading-5 tabular-nums text-ink">{c?.valid ? pct(c.shares[k]) : "–"}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {!empty && (
        <div className="sr-only">
          <table>
            <caption>{name}</caption>
            <thead>
              <tr>
                <th scope="col">{text.category}</th>
                {series.map((s, k) => (
                  <th key={keys[k]} scope="col">
                    {s.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {categories.map((c, i) => (
                <tr key={`${c}-${i}`}>
                  <th scope="row">{categoryLabel(c, i)}</th>
                  {series.map((s, k) => (
                    <td key={keys[k]}>{columns[i].valid ? `${fmt(s.values[i] as number)} (${pct(columns[i].shares[k])})` : text.missing}</td>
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
