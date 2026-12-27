/*!
 * Kiln · Porcelain · Brush chart
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/brush-chart/brush-chart.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities instead of the CSS module; Kiln's chart API (categories and series, a range of
 * category indices, format / formatAxis, locale, title, legend); one or more lines; the range handles and the window are
 * sliders with full keyboard support and visible focus; one focusable column per point in view; a role="img" summary
 * and a hidden table; the shared reduced-motion hook and motion tokens. Annotations and the zoomed-out average band
 * are left out.
 */
"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from "react";
import { AnimatePresence, animate, motion, useInView } from "motion/react";
import { axisLabels, chartKey, useClearOnTapAway } from "../../../../core/charts-flow.js";
import { fillLabel } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings, springs } from "../../../../core/motion.js";

export interface BrushChartSeries {
  /** Legend, tooltip and table name, e.g. "Sign-ups". */
  name: string;
  /** One value per category, in the same order as `categories`. */
  values: number[];
  /** Any CSS color, e.g. "var(--kiln-viz-2)". Defaults to Kiln's data colours, viz-1 to viz-5, in order. */
  color?: string;
}

/** Every word Brush chart writes or reads out. `{name}`, `{from}` and the rest are filled in. */
export const brushChartLabels = {
  /** The chart's name when it has no `title` or `label`. */
  chart: "Brush chart",
  /** Shown in place of the chart with fewer than two points. */
  empty: "No data yet",
  /** The window, e.g. "Mar 3 to Mar 17". */
  window: "{from} to {to}",
  /** Opens the summary read by screen readers. */
  range: "{name}, {from} to {to}. Showing {window}:",
  /** One series in the summary. */
  series: "{series} from {first} to {last}, highest {high} on {highAt}",
  /** Names the window's handles and the window itself. */
  start: "{name}: range start",
  end: "{name}: range end",
  span: "{name}: range",
  /** Heads the categories in the data table. */
  category: "Period",
};

export type BrushChartLabels = typeof brushChartLabels;

export interface BrushChartProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** One label per point, oldest first, e.g. a day each: ["Jun 1", "Jun 2", …]. */
  categories: string[];
  /** The lines. The first one is also drawn in the overview under the chart. */
  series: BrushChartSeries[];
  /** The window shown in the detail chart, as first and last category index, e.g. [30, 59] (controlled). */
  range?: [number, number];
  /** The window at first, e.g. [30, 59] (uncontrolled). Defaults to every point. */
  defaultRange?: [number, number];
  /** Called with the new window while it is dragged, resized or moved by keyboard. */
  onRangeChange?: (range: [number, number]) => void;
  /** The fewest points the window may hold, e.g. 14 (default 7). */
  minSpan?: number;
  /** Tooltip, table and spoken values, e.g. (v) => `${v} sign-ups`. */
  format?: (value: number) => string;
  /** Value-axis labels, e.g. (v) => `${v / 1000}k`. */
  formatAxis?: (value: number) => string;
  /** The tooltip heading for a point, e.g. (day) => `${day}, 2026`. Defaults to the category. */
  categoryLabel?: (category: string, index: number) => string;
  /** Detail plot height in px, e.g. 220 (default 200). */
  height?: number;
  /** Overview strip height in px, e.g. 56 (default 48). */
  overviewHeight?: number;
  /** Names the chart for screen readers, e.g. "Daily sign-ups, 2026". Defaults to the title. */
  label?: string;
  /** Heading above the chart, e.g. "Daily sign-ups". */
  title?: string;
  /** Line under the title, e.g. "Drag the window below to zoom". */
  description?: string;
  /** Series key above the chart (default true when there are two or more lines). */
  legend?: boolean;
  /** Gridline intervals on the value axis, e.g. 3 (default 4). */
  ticks?: number;
  /** Locale for numbers, e.g. "de-DE" (default "en-US"). On a right-to-left page the heading, legend and tooltip follow the page; the plot and its window keep time running left to right. */
  locale?: string;
  /** Replaces any of the words the chart writes, e.g. `{ empty: "Not enough readings yet" }`. */
  labels?: Partial<BrushChartLabels>;
}

// Kiln's data colours in a fixed order: the signal colour, then four muted hues (--kiln-viz-1 to --kiln-viz-5).
const PALETTE = ["var(--kiln-viz-1)", "var(--kiln-viz-2)", "var(--kiln-viz-3)", "var(--kiln-viz-4)", "var(--kiln-viz-5)"];
// The kit frame: a 44 px value axis on the left, 12 px of room on the right, 12 px above the top gridline.
const X0 = 44;
const RIGHT = 12;
const TOP = 12;
const GAP = 12;
/** How close (px) a press must land to a window edge to grab it instead of the window. */
const GRIP = 14;
const tipMuted = "text-[color-mix(in_srgb,var(--kiln-on-contrast)_64%,transparent)]";
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const r1 = (v: number) => Math.round(v * 10) / 10;

const keyAt = chartKey;

function niceStep(max: number, count: number) {
  const raw = max / Math.max(count, 1) || 1;
  const p = 10 ** Math.floor(Math.log10(raw));
  const f = raw / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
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

/** A number that glides to each new target on a spring (or jumps there with reduced motion). */
function useGlide(target: number, reduce: boolean) {
  const [shown, setShown] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (reduce) {
      from.current = target;
      return;
    }
    const controls = animate(from.current, target, {
      ...springs.glide,
      onUpdate: (v) => {
        from.current = v;
        setShown(v);
      },
    });
    return () => controls.stop();
  }, [target, reduce]);
  return reduce ? target : shown;
}

function Marker({ color }: { color: string }) {
  return (
    <span aria-hidden className="grid size-3 shrink-0 place-items-center">
      <span className="h-0.5 w-2.5 rounded-full" style={{ background: color }} />
    </span>
  );
}

type Drag = { mode: "start" | "end" | "pan" | "new"; x: number; from: [number, number]; anchor: number; moved: boolean };

/** A detail chart over a small overview of the whole series, with a window you drag, resize or move by keyboard to zoom. */
export function BrushChart({
  categories,
  series,
  range,
  defaultRange,
  onRangeChange,
  minSpan = 7,
  format,
  formatAxis,
  categoryLabel = (c) => c,
  height = 200,
  overviewHeight = 48,
  label,
  title,
  description,
  legend,
  ticks = 4,
  locale = "en-US",
  labels,
  className = "",
  ...rest
}: BrushChartProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const reduce = useReduceMotion();
  const [boxRef, width] = useWidth(560);
  const inView = useInView(boxRef, { once: true, amount: 0.3 });
  const fmt = useMemo(() => format ?? ((v: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(v)), [format, locale]);
  const fmtAxis = useMemo(() => formatAxis ?? ((v: number) => new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(v)), [formatAxis, locale]);
  const text = { ...brushChartLabels, ...labels };
  const name = label ?? title ?? text.chart;
  const n = categories.length;
  const last = n - 1;
  const empty = n < 2 || series.length === 0;
  const names = series.map((s) => s.name);
  const keys = names.map((_, i) => keyAt(names, i));
  const colors = series.map((s, i) => s.color ?? PALETTE[i % PALETTE.length]);
  const value = (k: number, i: number) => {
    const v = series[k]?.values[i];
    return typeof v === "number" && Number.isFinite(v) ? v : 0;
  };

  // The window: whole category indices, at least `minSpan` points wide, always inside the data.
  const least = Math.max(1, Math.min(Math.max(2, minSpan), Math.max(n, 2)) - 1);
  const fit = ([a, b]: [number, number]): [number, number] => {
    if (empty) return [0, Math.max(0, last)];
    const s0 = Math.round(Math.min(a, b));
    const span = clamp(Math.round(Math.max(a, b)) - s0, Math.min(least, last), last);
    const s = clamp(s0, 0, last - span);
    return [s, s + span];
  };
  // Uncontrolled and never moved, the window is the whole series, so data that arrives later shows in full.
  const [own, setOwn] = useState<[number, number] | null>(defaultRange ?? null);
  const [start, end] = fit(range ?? own ?? [0, last]);
  const span = end - start;
  const commit = (next: [number, number]) => {
    const fitted = fit(next);
    if (fitted[0] === start && fitted[1] === end) return;
    if (range === undefined) setOwn(fitted);
    onRangeChange?.(fitted);
  };

  // Detail geometry.
  const plotW = Math.max(width - X0 - RIGHT, 1);
  const total = TOP + height;
  let peak = 0;
  let low = 0;
  for (let k = 0; k < series.length; k++)
    for (let i = start; i <= end; i++) {
      peak = Math.max(peak, value(k, i));
      low = Math.min(low, value(k, i));
    }
  const step = niceStep(peak - low, ticks);
  // Zero stays on the axis; below it only when a value in view is negative, such as a tide under chart datum.
  const topTarget = (low < 0 ? step * Math.ceil(peak / step) : Math.max(step * ticks, step * Math.ceil(peak / step))) || (low < 0 ? 0 : 1);
  const bottomTarget = low < 0 ? -step * Math.ceil(-low / step - 1e-9) : 0;
  // The value axis glides to the tallest point in view, so zooming into a quiet stretch fills the plot.
  const top = useGlide(topTarget, reduce);
  const bottom = useGlide(bottomTarget, reduce);
  const tickValues = Array.from({ length: Math.floor((topTarget - bottomTarget) / step + 1e-9) + 1 }, (_, i) => Math.round((bottomTarget + i * step) * 1e9) / 1e9);
  const x = (i: number) => X0 + (span > 0 ? ((i - start) / span) * plotW : plotW / 2);
  const y = (v: number) => TOP + (1 - (v - bottom) / (top - bottom || 1)) * height;
  const line = (k: number) => {
    let d = "";
    for (let i = start; i <= end; i++) d += `${i === start ? "M" : "L"}${r1(x(i))},${r1(y(value(k, i)))}`;
    return d;
  };
  const base = r1(y(0));
  const area = empty ? "" : `${line(0)}L${r1(x(end))},${base}L${r1(x(start))},${base}Z`;

  // The lines draw in from the left once, the first time the chart is seen.
  const [revealed, setRevealed] = useState(0);
  useEffect(() => {
    if (reduce || !inView || empty) return;
    const controls = animate(0, 1, { duration: 0.9, ease: easings.out, onUpdate: setRevealed });
    return () => controls.stop();
  }, [inView, reduce, empty]);
  const reveal = reduce ? 1 : revealed;

  // Overview geometry: the whole first series, scaled to its own peak.
  const oPeak = Math.max(1e-9, ...categories.map((_, i) => value(0, i)));
  const oLow = Math.min(0, ...categories.map((_, i) => value(0, i)));
  const ox = (i: number) => (last > 0 ? (i / last) * plotW : 0);
  const oy = (v: number) => 4 + (1 - (v - oLow) / (oPeak - oLow)) * (overviewHeight - 4);
  let oLine = "";
  if (!empty) for (let i = 0; i <= last; i++) oLine += `${i ? "L" : "M"}${r1(ox(i))},${r1(oy(value(0, i)))}`;
  const oBase = r1(oy(0));
  const oArea = oLine ? `${oLine}L${r1(plotW)},${oBase}L0,${oBase}Z` : "";
  const wx0 = ox(start);
  const wx1 = ox(end);

  // Reading a point: pointer or keyboard; the crosshair and tooltip follow it.
  const [activeAt, setActive] = useState<number | null>(null);
  useClearOnTapAway(boxRef, activeAt !== null, () => setActive(null));
  const active = activeAt !== null && activeAt >= start && activeAt <= end && !empty ? activeAt : null;
  const [focusAt, setFocusIndex] = useState(end);
  const focusIndex = clamp(focusAt, start, end);
  const [keyboard, setKeyboard] = useState(false);
  const points = useRef<(HTMLDivElement | null)[]>([]);
  const nearest = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || empty) return null;
    const px = e.clientX - rect.left - X0;
    return clamp(Math.round(start + (px / plotW) * span), start, end);
  };
  const movePoint = (to: number) => {
    const next = clamp(to, start, end);
    setFocusIndex(next);
    points.current[next]?.focus();
  };
  const onPointKey = (e: KeyboardEvent<HTMLDivElement>, i: number) => {
    const page = Math.max(1, Math.round((span + 1) / 8));
    const to =
      e.key === "ArrowRight" || e.key === "ArrowDown"
        ? i + 1
        : e.key === "ArrowLeft" || e.key === "ArrowUp"
          ? i - 1
          : e.key === "PageDown"
            ? i + page
            : e.key === "PageUp"
              ? i - page
              : e.key === "Home"
                ? start
                : e.key === "End"
                  ? end
                  : null;
    if (to !== null) {
      e.preventDefault();
      movePoint(to);
    } else if (e.key === "Escape" && active !== null) {
      e.preventDefault();
      setActive(null);
    }
  };

  // Overview gestures: grab an edge to resize, the window to move it, or empty track to draw a new window. A tap on the
  // track centres the window there; a double click shows everything.
  const stripRef = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const toIndex = (clientX: number) => {
    const rect = stripRef.current?.getBoundingClientRect();
    return rect?.width ? clamp((clientX - rect.left) / rect.width, 0, 1) * last : 0;
  };
  const onStripDown = (e: PointerEvent<HTMLDivElement>) => {
    if (empty || e.button > 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const mode: Drag["mode"] = Math.abs(px - wx0) <= GRIP && px <= (wx0 + wx1) / 2 ? "start" : Math.abs(px - wx1) <= GRIP ? "end" : px > wx0 && px < wx1 ? "pan" : "new";
    drag.current = { mode, x: e.clientX, from: [start, end], anchor: toIndex(e.clientX), moved: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onStripMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.abs(e.clientX - d.x) < 3) return;
    d.moved = true;
    const t = toIndex(e.clientX);
    const [s, en] = d.from;
    if (d.mode === "pan") {
      const shift = Math.round(t - d.anchor);
      const moved = clamp(s + shift, 0, last - (en - s));
      commit([moved, moved + (en - s)]);
    } else if (d.mode === "start") commit([clamp(Math.round(t), 0, en - least), en]);
    else if (d.mode === "end") commit([s, clamp(Math.round(t), s + least, last)]);
    else {
      const a = Math.min(d.anchor, t);
      const b = Math.max(d.anchor, t);
      if (b - a < least) commit(t >= d.anchor ? [Math.round(d.anchor), Math.round(d.anchor) + least] : [Math.round(d.anchor) - least, Math.round(d.anchor)]);
      else commit([Math.round(a), Math.round(b)]);
    }
  };
  const onStripUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.moved || d.mode !== "new") return;
    const half = span / 2;
    commit([Math.round(d.anchor - half), Math.round(d.anchor - half) + span]);
  };

  // The handles and the window are sliders.
  const bigStep = Math.max(1, Math.round(n / 10));
  const onHandleKey = (e: KeyboardEvent<HTMLDivElement>, edge: "start" | "end" | "window") => {
    const delta =
      e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "PageDown" ? -bigStep : e.key === "PageUp" ? bigStep : 0;
    let next: [number, number] | null = null;
    if (edge === "window") {
      // Arrows move the window a point at a time, Page keys half its width; fit() keeps its width at the ends.
      const shift = e.key.startsWith("Page") ? Math.sign(delta) * Math.max(1, Math.round(span / 2)) : delta;
      if (shift) next = [start + shift, end + shift];
      else if (e.key === "Home") next = [0, span];
      else if (e.key === "End") next = [last - span, last];
    } else if (edge === "start") {
      if (delta) next = [clamp(start + delta, 0, end - least), end];
      else if (e.key === "Home") next = [0, end];
      else if (e.key === "End") next = [end - least, end];
    } else {
      if (delta) next = [start, clamp(end + delta, start + least, last)];
      else if (e.key === "Home") next = [start, start + least];
      else if (e.key === "End") next = [start, last];
    }
    if (!next) return;
    e.preventDefault();
    commit(next);
  };

  // Tooltip beside the point, flipped when it would leave the plot; measured after each render so it stays inside.
  const tipRef = useRef<HTMLDivElement>(null);
  const [tipW, setTipW] = useState(168);
  useLayoutEffect(() => {
    const w = tipRef.current?.offsetWidth;
    if (w && w !== tipW) setTipW(w);
  }, [active, tipW]);
  let tipLeft = 0;
  if (active !== null) {
    const ax = x(active);
    tipLeft = ax + GAP + tipW <= width ? ax + GAP : ax - GAP - tipW >= 0 ? ax - GAP - tipW : clamp(ax - tipW / 2, 0, Math.max(0, width - tipW));
  }

  const windowText = empty ? "" : fillLabel(text.window, { from: categoryLabel(categories[start], start), to: categoryLabel(categories[end], end) });
  const highOf = (k: number) => {
    let best = start;
    for (let i = start; i <= end; i++) if (value(k, i) > value(k, best)) best = i;
    return best;
  };
  const summary = empty
    ? `${name}. ${text.empty}.`
    : `${fillLabel(text.range, { name, from: categoryLabel(categories[0], 0), to: categoryLabel(categories[last], last), window: windowText })} ${series
        .map((s, k) =>
          fillLabel(text.series, { series: s.name, first: fmt(value(k, start)), last: fmt(value(k, end)), high: fmt(value(k, highOf(k))), highAt: categoryLabel(categories[highOf(k)], highOf(k)) }),
        )
        .join("; ")}.`;
  const readout = (i: number) => `${categoryLabel(categories[i], i)}: ${series.map((s, k) => `${series.length > 1 ? `${s.name} ` : ""}${fmt(value(k, i))}`).join(", ")}`;

  // Category labels that fit under the plot: at least 80 px each, wider for long ones, counted back from the window's
  // end; a label too long for its slot is shortened.
  const { stride, fit: fitLabel } = axisLabels(categories.slice(start, end + 1), plotW, 80);
  const picks: number[] = [];
  for (let i = end; i >= start; i -= stride) picks.unshift(i);
  const showLegend = (legend ?? series.length > 1) && !empty;
  const clipPlot = `${uid}-plot`;
  const clipWindow = `${uid}-window`;

  return (
    <div {...rest} className={`flex w-full min-w-0 flex-col gap-4 ${className}`}>
      {(title || description) && (
        <div className="min-w-0">
          {title && <p className="truncate text-body-lg font-medium leading-5 tracking-[-0.01em] text-ink">{title}</p>}
          {description && <p className="mt-0.5 truncate text-label leading-5 text-ink-muted">{description}</p>}
        </div>
      )}
      {showLegend && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {series.map((s, k) => (
            <span key={keys[k]} className="inline-flex h-6 items-center gap-1.5 text-label leading-5 tracking-[-0.003em] text-ink-muted">
              <Marker color={colors[k]} />
              {s.name}
            </span>
          ))}
        </div>
      )}

      <div ref={boxRef} className="[contain:inline-size]">
        <div
          className="relative touch-pan-y select-none"
          style={{ height: total }}
          onPointerMove={(e) => {
            if (e.pointerType !== "mouse" && !e.buttons) return;
            setKeyboard(false);
            setActive(nearest(e));
          }}
          onPointerDown={(e) => {
            if (e.pointerType === "mouse") return;
            setKeyboard(false);
            setActive(nearest(e));
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse" && !keyboard) setActive(null);
          }}
        >
          <svg role="img" aria-label={summary} width={Math.max(width, 1)} height={total} className="block overflow-visible [direction:ltr]">
            <defs>
              <clipPath id={clipPlot}>
                <rect x={X0 - 6} y={0} width={Math.max(0, (plotW + 12) * reveal)} height={total + 6} />
              </clipPath>
            </defs>
            {tickValues.map((t, i) => {
              const ty = r1(y(t));
              return (
                <g key={t} aria-hidden>
                  <line x1={X0} x2={X0 + plotW} y1={ty} y2={ty} stroke={i === 0 ? "var(--kiln-line)" : "var(--kiln-line-soft)"} shapeRendering="crispEdges" />
                  <text x={X0 - 8} y={ty} dy="0.35em" textAnchor="end" className="fill-ink-muted text-caption tabular-nums">
                    {fmtAxis(t)}
                  </text>
                </g>
              );
            })}
            {!empty && (
              <g clipPath={`url(#${clipPlot})`}>
                <path d={area} fill="color-mix(in srgb, var(--kiln-viz-1) 10%, transparent)" />
                {[...series.keys()].reverse().map((k) => (
                  <path key={keys[k]} d={line(k)} fill="none" stroke={colors[k]} strokeWidth={k === 0 ? 2 : 1.5} strokeLinecap="round" strokeLinejoin="round" />
                ))}
              </g>
            )}
            {active !== null && (
              <g aria-hidden>
                <line x1={r1(x(active))} x2={r1(x(active))} y1={TOP} y2={TOP + height} stroke="var(--kiln-ink)" strokeOpacity={0.45} shapeRendering="crispEdges" />
                {series.map((_, k) => (
                  <circle key={keys[k]} cx={r1(x(active))} cy={r1(y(value(k, active)))} r={4} fill={colors[k]} stroke="var(--kiln-panel)" strokeWidth={2} />
                ))}
              </g>
            )}
          </svg>

          {empty ? (
            <p className="pointer-events-none absolute inset-0 grid place-items-center text-label text-ink-muted">{text.empty}</p>
          ) : (
            <div role="list" aria-label={`${name}, ${windowText}`} className="absolute top-0 bottom-0" style={{ left: X0, width: plotW }}>
              {Array.from({ length: span + 1 }, (_, o) => {
                const i = start + o;
                const band = span > 0 ? plotW / span : plotW;
                const left = clamp(x(i) - X0 - band / 2, 0, plotW);
                const right = clamp(x(i) - X0 + band / 2, 0, plotW);
                return (
                  <div
                    key={i}
                    ref={(el) => {
                      points.current[i] = el;
                    }}
                    role="listitem"
                    tabIndex={i === focusIndex ? 0 : -1}
                    aria-label={readout(i)}
                    onFocus={(e) => {
                      setFocusIndex(i);
                      setActive(i);
                      setKeyboard(e.currentTarget.matches(":focus-visible"));
                    }}
                    onBlur={() => {
                      setKeyboard(false);
                      setActive(null);
                    }}
                    onKeyDown={(e) => onPointKey(e, i)}
                    className="absolute rounded-control-xs outline-none focus-visible:ring-2 focus-visible:ring-signal"
                    style={{ left, width: Math.max(right - left, 1), top: TOP, height }}
                  />
                );
              })}
            </div>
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
                style={{ left: tipLeft, top: TOP }}
                className="pointer-events-none absolute z-10 w-max min-w-[152px] rounded-control-sm bg-contrast p-3 shadow-floating"
              >
                <p className={`text-caption font-medium leading-4 ${tipMuted}`}>{categoryLabel(categories[active], active)}</p>
                {series.length === 1 ? (
                  <p className="mt-1 text-body font-medium leading-5 tabular-nums text-on-contrast">{fmt(value(0, active))}</p>
                ) : (
                  <div className="mt-2 flex flex-col gap-1.5">
                    {series.map((s, k) => (
                      <div key={keys[k]} className="flex items-center gap-2 text-label leading-5">
                        <Marker color={colors[k]} />
                        <span className={`flex-1 ${tipMuted}`}>{s.name}</span>
                        <span className="font-medium tabular-nums text-on-contrast">{fmt(value(k, active))}</span>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {!empty && (
          <div aria-hidden className="relative h-7" style={{ marginLeft: X0, marginRight: RIGHT }}>
            {picks.map((i) => {
              const px = x(i) - X0;
              return (
                <span
                  key={i}
                  className={`absolute top-1.5 whitespace-nowrap text-caption leading-4 tabular-nums transition-colors ${active === i ? "text-ink" : "text-ink-muted"}`}
                  style={{ left: px, translate: `${px < 24 ? 0 : px > plotW - 24 ? -100 : -50}% 0` }}
                >
                  {fitLabel(categories[i])}
                </span>
              );
            })}
          </div>
        )}

        {!empty && (
          <div
            ref={stripRef}
            className="relative mt-2 cursor-crosshair touch-pan-y select-none rounded-control-sm bg-[color-mix(in_srgb,var(--kiln-ink)_3%,transparent)]"
            style={{ height: overviewHeight, marginLeft: X0, marginRight: RIGHT }}
            onPointerDown={onStripDown}
            onPointerMove={onStripMove}
            onPointerUp={onStripUp}
            onPointerCancel={() => {
              drag.current = null;
            }}
            onDoubleClick={() => commit([0, last])}
          >
            <svg aria-hidden width={plotW} height={overviewHeight} className="block [clip-path:inset(0_round_var(--kiln-radius-control-sm))]">
              <defs>
                <clipPath id={clipWindow}>
                  <rect x={wx0} y={-2} width={Math.max(0, wx1 - wx0)} height={overviewHeight + 4} />
                </clipPath>
              </defs>
              <path d={oArea} fill="color-mix(in srgb, var(--kiln-ink) 4%, transparent)" />
              <path d={oLine} fill="none" stroke="color-mix(in srgb, var(--kiln-ink) 28%, var(--kiln-panel))" strokeWidth={1} strokeLinejoin="round" />
              <g clipPath={`url(#${clipWindow})`}>
                <path d={oArea} fill="color-mix(in srgb, var(--kiln-viz-1) 14%, transparent)" />
                <path d={oLine} fill="none" stroke={colors[0]} strokeWidth={1.25} strokeLinejoin="round" />
              </g>
            </svg>
            <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 rounded-l-control-sm bg-[color-mix(in_srgb,var(--kiln-panel)_50%,transparent)]" style={{ width: Math.max(0, wx0) }} />
            <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 rounded-r-control-sm bg-[color-mix(in_srgb,var(--kiln-panel)_50%,transparent)]" style={{ left: wx1 }} />
            <div
              role="slider"
              tabIndex={0}
              aria-label={fillLabel(text.start, { name })}
              aria-orientation="horizontal"
              aria-valuemin={0}
              aria-valuemax={end - least}
              aria-valuenow={start}
              aria-valuetext={categoryLabel(categories[start], start)}
              onKeyDown={(e) => onHandleKey(e, "start")}
              className="group absolute inset-y-0 z-[2] grid w-7 -translate-x-1/2 cursor-ew-resize touch-none place-items-center outline-none"
              style={{ left: wx0 }}
            >
              <span className="h-[22px] w-1.5 rounded-full bg-float shadow-[0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_28%,transparent),var(--kiln-shadow-resting)] transition-transform duration-100 group-hover:scale-y-110 group-focus-visible:ring-2 group-focus-visible:ring-signal group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-page" />
            </div>
            <div
              role="slider"
              tabIndex={0}
              aria-label={fillLabel(text.span, { name })}
              aria-orientation="horizontal"
              aria-valuemin={0}
              aria-valuemax={last - span}
              aria-valuenow={start}
              aria-valuetext={windowText}
              onKeyDown={(e) => onHandleKey(e, "window")}
              className="absolute inset-y-0 z-[1] cursor-grab rounded-control-sm shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-viz-1)_55%,transparent)] outline-none active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-signal"
              style={{ left: wx0, width: Math.max(0, wx1 - wx0) }}
            />
            <div
              role="slider"
              tabIndex={0}
              aria-label={fillLabel(text.end, { name })}
              aria-orientation="horizontal"
              aria-valuemin={start + least}
              aria-valuemax={last}
              aria-valuenow={end}
              aria-valuetext={categoryLabel(categories[end], end)}
              onKeyDown={(e) => onHandleKey(e, "end")}
              className="group absolute inset-y-0 z-[2] grid w-7 -translate-x-1/2 cursor-ew-resize touch-none place-items-center outline-none"
              style={{ left: wx1 }}
            >
              <span className="h-[22px] w-1.5 rounded-full bg-float shadow-[0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_28%,transparent),var(--kiln-shadow-resting)] transition-transform duration-100 group-hover:scale-y-110 group-focus-visible:ring-2 group-focus-visible:ring-signal group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-page" />
            </div>
          </div>
        )}
      </div>

      {!empty && (
        <div className="sr-only">
          <table>
            <caption>{`${name}, ${windowText}`}</caption>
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
              {Array.from({ length: span + 1 }, (_, o) => (
                <tr key={start + o}>
                  <th scope="row">{categoryLabel(categories[start + o], start + o)}</th>
                  {series.map((_, k) => (
                    <td key={keys[k]}>{fmt(value(k, start + o))}</td>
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
