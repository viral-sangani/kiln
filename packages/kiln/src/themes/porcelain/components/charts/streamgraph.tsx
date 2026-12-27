/*!
 * Kiln · Porcelain · Streamgraph
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/streamgraph/streamgraph.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities instead of the CSS module; Kiln's chart API (categories and series, format,
 * locale, title, hiddenSeries / defaultHiddenSeries / onHiddenSeriesChange); one focusable column per time point, with a focus ring and its
 * values as its name, in place of a single group and a live region; a role="img" summary and a hidden table; the
 * shared reduced-motion hook and motion tokens.
 */
"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from "react";
import { AnimatePresence, animate, motion, useInView } from "motion/react";
import { axisLabels, chartKey, useClearOnTapAway } from "../../../../core/charts-flow.js";
import { fillLabel } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";

export interface StreamgraphSeries {
  /** Legend, tooltip and table name, e.g. "Billing". */
  name: string;
  /** One value per category, in the same order as `categories`. Missing or negative values count as zero. */
  values: number[];
  /** Any CSS color, e.g. "var(--kiln-viz-2)". Defaults to Kiln's data colours, viz-1 to viz-5, in order. */
  color?: string;
}

export type StreamgraphOffset = "wiggle" | "silhouette" | "zero";

/** Every word Streamgraph writes or reads out. `{name}`, `{from}` and the rest are filled in. */
export const streamgraphLabels = {
  /** The chart's name when it has no `title` or `label`. */
  chart: "Streamgraph",
  /** Shown in place of the plot when there is nothing to draw. */
  empty: "No data yet",
  /** Shown when every layer is hidden. */
  allHidden: "Choose a layer to show",
  /** Opens the summary read by screen readers. */
  range: "{name}, {from} to {to}.",
  /** One layer in the summary. */
  layer: "{series} from {first} to {last}",
  /** The sum of the shown layers. */
  total: "Total",
  /** Names the legend's toggles. */
  layers: "{name}: layers",
  /** Names the list of time points. */
  points: "{name}, by time point",
  /** Heads the time points in the data table. */
  category: "Period",
};

export type StreamgraphLabels = typeof streamgraphLabels;

export interface StreamgraphProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** The time points along the axis, oldest first, e.g. ["Sep 7", "Sep 14", "Sep 21"]. */
  categories: string[];
  /** The layers, from the centre out: the first runs through the middle, the rest alternate above and below it. */
  series: StreamgraphSeries[];
  /** "wiggle" keeps the layers' slopes small (a flowing stream), "silhouette" centres the stack, "zero" stacks on a flat baseline. */
  offset?: StreamgraphOffset;
  /** Tooltip, table and spoken values, e.g. (v) => `${v} tickets`. */
  format?: (value: number) => string;
  /** The tooltip heading for a time point, e.g. (week) => `Week of ${week}`. Defaults to the category. */
  categoryLabel?: (category: string, index: number) => string;
  /** Plot height in px, e.g. 240 (default 220). */
  height?: number;
  /** Names the chart for screen readers, e.g. "Support tickets by topic, September to November". Defaults to the title. */
  label?: string;
  /** Heading above the chart, e.g. "Support tickets by topic". */
  title?: string;
  /** Line under the title, e.g. "Weekly · Sep 7 – Nov 23". */
  description?: string;
  /** Layer toggles above the plot (default true when there are two or more layers). */
  legend?: boolean;
  /** Names each layer inside its widest stretch, when it is thick enough to hold the text (default true). */
  directLabels?: boolean;
  /** At most this many time labels under the plot, e.g. 6 (default: as many as fit, one per 72 px). */
  ticks?: number;
  /** Locale for the default number format, e.g. "de-DE" (default "en-US"). On a right-to-left page the heading and legend follow the page; the plot keeps time running left to right. */
  locale?: string;
  /** Names of the hidden layers, e.g. ["Returns"] (controlled). A hidden layer thins away and the rest close over it. */
  hiddenSeries?: string[];
  /** Names of the layers hidden at first, e.g. ["Returns"] (uncontrolled). */
  defaultHiddenSeries?: string[];
  /** Called with the new hidden names when a legend toggle is pressed. */
  onHiddenSeriesChange?: (hidden: string[]) => void;
  /** Replaces any of the words the chart writes, e.g. `{ empty: "No gauges reporting" }`. */
  labels?: Partial<StreamgraphLabels>;
}

// Kiln's data colours in a fixed order: the signal colour, then four muted hues (--kiln-viz-1 to --kiln-viz-5).
const PALETTE = ["var(--kiln-viz-1)", "var(--kiln-viz-2)", "var(--kiln-viz-3)", "var(--kiln-viz-4)", "var(--kiln-viz-5)"];
/** Samples across the plot: every layer is resampled onto the same grid, so datasets of any length morph into each other. */
const N = 121;
const PAD = 8;
const GAP = 12;
const ZERO: number[] = new Array<number>(N).fill(0);
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";
const tipMuted = "text-[color-mix(in_srgb,var(--kiln-on-contrast)_64%,transparent)]";
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const r1 = (v: number) => Math.round(v * 10) / 10;

const keyAt = chartKey;

/** Resamples values onto the shared grid with monotone cubic tangents, so curves never swing past the data or below zero. */
function resample(raw: number[]): number[] {
  const values = raw.map((v) => Math.max(0, Number.isFinite(v) ? v : 0));
  const out = new Array<number>(N);
  if (!values.length) return out.fill(0);
  if (values.length === 1) return out.fill(values[0]);
  const last = values.length - 1;
  const slopes = values.slice(1).map((v, i) => v - values[i]);
  const tangents = values.map((_, i) =>
    i === 0 || i === last ? 0 : (Math.sign(slopes[i - 1]) + Math.sign(slopes[i])) * Math.min(Math.abs(slopes[i - 1]), Math.abs(slopes[i]), Math.abs(slopes[i - 1] + slopes[i]) / 4) || 0,
  );
  if (last > 1) {
    tangents[0] = (3 * slopes[0] - tangents[1]) / 2;
    tangents[last] = (3 * slopes[last - 1] - tangents[last - 1]) / 2;
  } else {
    tangents[0] = tangents[1] = slopes[0];
  }
  for (let k = 0; k < N; k++) {
    const at = (k / (N - 1)) * last;
    const seg = Math.min(last - 1, Math.floor(at));
    const t = at - seg;
    const t2 = t * t;
    const t3 = t2 * t;
    const a = values[seg];
    const b = values[seg + 1];
    const v = (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * tangents[seg] + (3 * t2 - 2 * t3) * b + (t3 - t2) * tangents[seg + 1];
    out[k] = clamp(v, Math.min(a, b), Math.max(a, b));
  }
  return out;
}

/** The first layer sits in the middle and the rest alternate above and below it; a flat baseline stacks them in order. */
function stackOrder(count: number, offset: StreamgraphOffset) {
  const order = Array.from({ length: count }, (_, i) => i);
  if (offset === "zero") return order;
  return order.reduce<number[]>((list, i) => (i === 0 ? [0] : i % 2 ? [...list, i] : [i, ...list]), []);
}

/** The baseline under the stack. Wiggle follows Byron and Wattenberg, then removes its linear drift so the stream stays level. */
function baseline(layers: number[][], offset: StreamgraphOffset): number[] {
  const g = new Array<number>(N).fill(0);
  const totals = g.map((_, j) => layers.reduce((sum, layer) => sum + layer[j], 0));
  if (offset === "zero" || !layers.length) return g;
  if (offset === "silhouette") return totals.map((total) => -total / 2);
  for (let j = 1; j < N; j++) {
    let s1 = 0;
    let s2 = 0;
    let below = 0;
    for (const layer of layers) {
      const change = layer[j] - layer[j - 1];
      s1 += layer[j];
      s2 += (below + change / 2) * layer[j];
      below += change;
    }
    g[j] = g[j - 1] - (s1 ? s2 / s1 : 0);
  }
  // The least-squares line through the stream's centre, taken off so the stream never tilts out of the plot.
  const centers = g.map((v, j) => v + totals[j] / 2);
  const mx = (N - 1) / 2;
  const my = centers.reduce((sum, v) => sum + v, 0) / N;
  let num = 0;
  let den = 0;
  centers.forEach((v, j) => {
    num += (j - mx) * (v - my);
    den += (j - mx) ** 2;
  });
  const slope = den ? num / den : 0;
  return g.map((v, j) => v - (my + slope * (j - mx)));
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

/** A small flat swatch: the layer is an area, so its key is a rectangle. */
function Swatch({ color, off = false }: { color: string; off?: boolean }) {
  return (
    <span aria-hidden className="grid size-3 shrink-0 place-items-center">
      <span className={`size-2.5 rounded-micro transition-[opacity,transform] duration-150 ${off ? "scale-75 opacity-40" : ""}`} style={{ background: color }} />
    </span>
  );
}

/** Stacked areas around a centre line that show how the mix of several parts changes over time. */
/** Rounded to 0.01 px, so a page built on a server writes the same numbers as the browser. */
const r2 = (v: number) => Math.round(v * 100) / 100;

export function Streamgraph({
  categories,
  series,
  offset = "wiggle",
  format,
  categoryLabel = (c) => c,
  height = 220,
  label,
  title,
  description,
  legend,
  directLabels = true,
  ticks,
  locale = "en-US",
  hiddenSeries,
  defaultHiddenSeries,
  onHiddenSeriesChange,
  labels,
  className = "",
  ...rest
}: StreamgraphProps) {
  const reduce = useReduceMotion();
  const [boxRef, width] = useWidth(560);
  const inView = useInView(boxRef, { once: true, amount: 0.3 });
  const fmt = useMemo(() => format ?? ((v: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(v)), [format, locale]);
  const text = { ...streamgraphLabels, ...labels };
  const name = label ?? title ?? text.chart;
  const n = categories.length;
  const last = n - 1;
  const empty = n === 0 || series.length === 0;
  const names = series.map((s) => s.name);
  const keys = names.map((_, i) => keyAt(names, i));
  const colors = series.map((s, i) => s.color ?? PALETTE[i % PALETTE.length]);
  const value = (i: number, j: number) => Math.max(0, series[i]?.values[j] ?? 0) || 0;

  const [ownHidden, setOwnHidden] = useState<string[]>(defaultHiddenSeries ?? []);
  const hiddenNames = hiddenSeries ?? ownHidden;
  const off = (i: number) => hiddenNames.includes(names[i]);
  const toggle = (i: number) => {
    const next = off(i) ? hiddenNames.filter((x) => x !== names[i]) : [...hiddenNames, names[i]];
    if (hiddenSeries === undefined) setOwnHidden(next);
    onHiddenSeriesChange?.(next);
  };
  const visible = series.map((_, i) => i).filter((i) => !off(i));

  // Each layer becomes a dense curve on the shared grid; a hidden one is all zeros, so it thins away as the rest close in.
  const signature = JSON.stringify([keys, series.map((s) => s.values), n, hiddenNames]);
  const target = useMemo(
    () => new Map(keys.map((k, i) => [k, off(i) || n === 0 ? ZERO : resample(categories.map((_, j) => value(i, j)))])),
    [signature], // eslint-disable-line react-hooks/exhaustive-deps
  );

  // What is on screen blends towards the target: new data and toggles morph instead of jumping.
  const [drawn, setDrawn] = useState(target);
  const drawnRef = useRef(target);
  useEffect(() => {
    const from = drawnRef.current;
    if (from === target) return;
    const show = (next: Map<string, number[]>) => {
      drawnRef.current = next;
      setDrawn(next);
    };
    if (reduce) {
      show(target);
      return;
    }
    const controls = animate(0, 1, {
      ...springs.glide,
      onUpdate: (t) => show(new Map([...target].map(([k, to]) => [k, to.map((v, j) => Math.max(0, (from.get(k) ?? ZERO)[j] + (v - (from.get(k) ?? ZERO)[j]) * t))]))),
      onComplete: () => show(target),
    });
    return () => controls.stop();
  }, [target, reduce]);

  // The first time it is seen, the stream swells out of a hairline along its centre.
  const [grown, setGrown] = useState(0);
  useEffect(() => {
    if (reduce || !inView || empty) return;
    const controls = animate(0, 1, { duration: 0.9, ease: easings.out, onUpdate: setGrown });
    return () => controls.stop();
  }, [inView, reduce, empty]);
  const grow = reduce ? 1 : grown;

  // Geometry of the frame on screen.
  const plotW = Math.max(width, 1);
  const order = stackOrder(series.length, offset);
  const layers = keys.map((k) => drawn.get(k) ?? ZERO);
  const g = baseline(
    order.map((i) => layers[i]),
    offset,
  );
  const lower: number[][] = new Array(series.length);
  const upper: number[][] = new Array(series.length);
  let running = g.slice();
  for (const i of order) {
    lower[i] = running;
    running = running.map((v, j) => v + layers[i][j]);
    upper[i] = running;
  }
  let lo = Math.min(...g);
  let hi = Math.max(...running);
  if (!Number.isFinite(lo) || hi - lo < 1e-9) {
    lo = -1;
    hi = 1;
  }
  const center = g.map((v, j) => (v + running[j]) / 2);
  const toY = (v: number) => PAD + (1 - (v - lo) / (hi - lo)) * (height - PAD * 2);
  const yAt = (v: number, j: number) => toY(center[j] + (v - center[j]) * grow);
  const xAt = (j: number) => r2((j / (N - 1)) * plotW);
  const sampleOf = (i: number) => (last > 0 ? Math.round((i / last) * (N - 1)) : Math.round((N - 1) / 2));
  const xOf = (i: number) => r2(last > 0 ? (i / last) * plotW : plotW / 2);
  const pathOf = (i: number) => {
    let d = "";
    for (let j = 0; j < N; j++) d += `${j ? "L" : "M"}${r1(xAt(j))},${r1(yAt(upper[i][j], j))}`;
    for (let j = N - 1; j >= 0; j--) d += `L${r1(xAt(j))},${r1(yAt(lower[i][j], j))}`;
    return `${d}Z`;
  };

  // Reading: a time point from the pointer or the keyboard, and the layer under the pointer or a legend entry.
  const [hover, setHover] = useState<{ index: number; layer: number | null } | null>(null);
  useClearOnTapAway(boxRef, hover !== null, () => setHover(null));
  const [legendLayer, setLegendLayer] = useState<number | null>(null);
  const [focusIndex, setFocusIndex] = useState(Math.max(0, last));
  const [keyboard, setKeyboard] = useState(false);
  const columns = useRef<(HTMLDivElement | null)[]>([]);
  const index = hover && !empty && hover.index <= last ? hover.index : null;
  const wanted = hover?.layer ?? legendLayer;
  const activeLayer = wanted !== null && wanted < series.length && !off(wanted) ? wanted : null;

  const read = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || empty) return null;
    const share = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    const y = e.clientY - rect.top;
    const j = Math.round(share * (N - 1));
    let layer: number | null = null;
    for (const i of visible) if (y >= yAt(upper[i][j], j) - 1 && y <= yAt(lower[i][j], j) + 1) layer = i;
    return { index: last > 0 ? Math.round(share * last) : 0, layer };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" && !e.buttons) return;
    setKeyboard(false);
    setHover(read(e));
  };

  const move = (to: number) => {
    const next = clamp(to, 0, last);
    setFocusIndex(next);
    columns.current[next]?.focus();
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>, i: number) => {
    const page = Math.max(1, Math.round(n / 6));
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
                ? 0
                : e.key === "End"
                  ? last
                  : null;
    if (to !== null) {
      e.preventDefault();
      move(to);
    } else if (e.key === "Escape" && hover !== null) {
      e.preventDefault();
      setHover(null);
    }
  };

  const total = (j: number) => visible.reduce((sum, i) => sum + value(i, j), 0);
  const readout = (j: number) =>
    `${categoryLabel(categories[j], j)}: ${visible.map((i) => `${names[i]} ${fmt(value(i, j))}`).join(", ")}${visible.length > 1 ? `; ${text.total} ${fmt(total(j))}` : ""}`;
  const summary = empty
    ? `${name}. ${text.empty}.`
    : `${fillLabel(text.range, { name, from: categoryLabel(categories[0], 0), to: categoryLabel(categories[last], last) })} ${visible
        .map((i) => fillLabel(text.layer, { series: names[i], first: fmt(value(i, 0)), last: fmt(value(i, last)) }))
        .join(", ")}.`;

  // Time labels that fit: at least 72 px each, wider for long ones, and at most `ticks`, counted back from the latest.
  // Labels lean toward the ends they are nearest, so they get a little less length than the plot to stay apart.
  const axis = axisLabels(categories, plotW * 0.85, 72);
  const stride = Math.max(axis.stride, ticks ? Math.ceil(n / Math.max(2, ticks)) : 1);
  const picks = categories.map((_, i) => i).filter((i) => (last - i) % stride === 0);

  // Tooltip beside the reading, flipped when it would leave the plot; measured after each render so it stays inside.
  const tipRef = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState({ w: 176, h: 120 });
  useLayoutEffect(() => {
    const el = tipRef.current;
    if (!el) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    if ((w && w !== tip.w) || (h && h !== tip.h)) setTip({ w: w || tip.w, h: h || tip.h });
  }, [index, activeLayer, tip]);
  let tipLeft = 0;
  let tipTop = 0;
  if (index !== null) {
    const x = xOf(index);
    tipLeft = x + GAP + tip.w <= plotW ? x + GAP : x - GAP - tip.w >= 0 ? x - GAP - tip.w : clamp(x - tip.w / 2, 0, Math.max(0, plotW - tip.w));
    const j = sampleOf(index);
    const anchor = activeLayer !== null ? (yAt(upper[activeLayer][j], j) + yAt(lower[activeLayer][j], j)) / 2 : height / 2;
    tipTop = clamp(anchor - tip.h / 2, 0, Math.max(0, height - tip.h));
  }

  const showLegend = (legend ?? series.length > 1) && !empty;

  return (
    <div {...rest} className={`flex w-full min-w-0 flex-col gap-4 ${className}`}>
      {(title || description) && (
        <div className="min-w-0">
          {title && <p className="truncate text-body-lg font-medium leading-5 tracking-[-0.01em] text-ink">{title}</p>}
          {description && <p className="mt-0.5 truncate text-label leading-5 text-ink-muted">{description}</p>}
        </div>
      )}
      {showLegend && (
        <div role="group" aria-label={fillLabel(text.layers, { name })} className="-mx-2 flex flex-wrap items-center gap-x-1 gap-y-0.5" onPointerLeave={() => setLegendLayer(null)}>
          {series.map((s, i) => {
            const isOff = off(i);
            const on = activeLayer === i;
            return (
              <button
                key={keys[i]}
                type="button"
                aria-pressed={!isOff}
                onClick={() => toggle(i)}
                onPointerEnter={(e) => e.pointerType === "mouse" && setLegendLayer(i)}
                onFocus={(e) => e.currentTarget.matches(":focus-visible") && setLegendLayer(i)}
                onBlur={() => setLegendLayer(null)}
                className={`inline-flex min-h-8 max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-start text-label leading-5 transition-[color,background-color,opacity] duration-150 ${ring} ${
                  on ? "bg-[color-mix(in_srgb,var(--kiln-ink)_6%,transparent)] text-ink" : isOff ? "text-ink-faint hover:text-ink-muted" : "text-ink-muted hover:text-ink"
                } ${activeLayer !== null && !on ? "opacity-60" : ""}`}
              >
                <Swatch color={colors[i]} off={isOff} />
                <span className={`min-w-0 break-words ${isOff ? "line-through decoration-[color-mix(in_srgb,currentColor_55%,transparent)]" : ""}`}>{s.name}</span>
              </button>
            );
          })}
        </div>
      )}
      <div>
        <div
          ref={boxRef}
          className="relative touch-pan-y select-none [contain:inline-size]"
          style={{ height }}
          onPointerMove={onPointerMove}
          onPointerDown={(e) => {
            if (e.pointerType === "mouse") return;
            setKeyboard(false);
            setHover(read(e));
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse" && !keyboard) setHover(null);
          }}
        >
          <svg role="img" aria-label={summary} width={plotW} height={height} className="block overflow-visible [direction:ltr]">
            {!empty &&
              series.map((_, i) => (
                <motion.path
                  key={keys[i]}
                  d={pathOf(i)}
                  fill={colors[i]}
                  stroke="var(--kiln-panel)"
                  strokeWidth={1.5}
                  strokeLinejoin="round"
                  initial={false}
                  animate={{ opacity: activeLayer !== null && activeLayer !== i ? 0.32 : 1 }}
                  transition={{ duration: reduce ? 0 : durations.fast }}
                />
              ))}
            {index !== null && <line x1={r1(xOf(index))} x2={r1(xOf(index))} y1={0} y2={height} stroke="var(--kiln-ink)" strokeOpacity={0.45} shapeRendering="crispEdges" />}
            {!empty &&
              directLabels &&
              visible.map((i) => {
                // The label sits where its layer leaves the most room over the label's whole width, and only where that
                // room holds the text with a little to spare; a thin layer is left to the legend.
                const half = (names[i].length * 7) / 2 + 6;
                const step = plotW / (N - 1);
                let best = -1;
                let room = 0;
                let mid = 0;
                for (let j = 0; j < N; j++) {
                  const at = xAt(j);
                  if (at - half < 0 || at + half > plotW) continue;
                  let top = -Infinity;
                  let bottom = Infinity;
                  for (let k = Math.max(0, Math.floor((at - half) / step)); k <= Math.min(N - 1, Math.ceil((at + half) / step)); k++) {
                    const a = yAt(upper[i][k], k);
                    const b = yAt(lower[i][k], k);
                    top = Math.max(top, Math.min(a, b));
                    bottom = Math.min(bottom, Math.max(a, b));
                  }
                  if (bottom - top > room) {
                    room = bottom - top;
                    best = j;
                    mid = (top + bottom) / 2;
                  }
                }
                if (best < 0 || room < 18) return null;
                const x = xAt(best);
                const dim = activeLayer !== null && activeLayer !== i;
                return (
                  <text
                    key={keys[i]}
                    aria-hidden
                    x={r1(x)}
                    y={r1(mid)}
                    textAnchor="middle"
                    dominantBaseline="central"
                    className={`pointer-events-none fill-ink stroke-panel text-caption font-medium transition-opacity duration-150 [paint-order:stroke] [stroke-linejoin:round] [stroke-width:3px] ${dim ? "opacity-0" : ""}`}
                  >
                    {names[i]}
                  </text>
                );
              })}
          </svg>

          {empty || visible.length === 0 ? (
            <p className="pointer-events-none absolute inset-0 grid place-items-center text-label text-ink-muted">{empty ? text.empty : text.allHidden}</p>
          ) : (
            <div role="list" aria-label={fillLabel(text.points, { name })} className="absolute inset-0">
              {categories.map((_, i) => {
                const band = last > 0 ? plotW / last : plotW;
                const left = r2(clamp(xOf(i) - band / 2, 0, plotW));
                const right = r2(clamp(xOf(i) + band / 2, 0, plotW));
                return (
                  <div
                    key={keyAt(categories, i)}
                    ref={(el) => {
                      columns.current[i] = el;
                    }}
                    role="listitem"
                    tabIndex={i === Math.min(focusIndex, last) ? 0 : -1}
                    aria-label={readout(i)}
                    onFocus={(e) => {
                      setFocusIndex(i);
                      setHover({ index: i, layer: null });
                      setKeyboard(e.currentTarget.matches(":focus-visible"));
                    }}
                    onBlur={() => {
                      setKeyboard(false);
                      setHover(null);
                    }}
                    onKeyDown={(e) => onKeyDown(e, i)}
                    className="absolute inset-y-0 rounded-control-xs outline-none focus-visible:ring-2 focus-visible:ring-signal"
                    style={{ left, width: r2(Math.max(right - left, 1)) }}
                  />
                );
              })}
            </div>
          )}

          <AnimatePresence>
            {index !== null && visible.length > 0 && (
              <motion.div
                key="tip"
                ref={tipRef}
                aria-hidden
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduce ? 0 : 0.12 }}
                style={{ left: tipLeft, top: tipTop }}
                className="pointer-events-none absolute z-10 w-max min-w-[168px] rounded-control-sm bg-contrast p-3 shadow-floating"
              >
                <p className={`text-caption font-medium leading-4 ${tipMuted}`}>{categoryLabel(categories[index], index)}</p>
                <div className="mt-2 flex flex-col gap-1.5">
                  {[...order]
                    .reverse()
                    .filter((i) => !off(i))
                    .map((i) => (
                      <div key={keys[i]} className={`flex items-center gap-2 text-label leading-5 transition-opacity ${activeLayer !== null && activeLayer !== i ? "opacity-60" : ""}`}>
                        <Swatch color={colors[i]} />
                        <span className={`flex-1 ${activeLayer === i ? "text-on-contrast" : tipMuted}`}>{names[i]}</span>
                        <span className="font-medium tabular-nums text-on-contrast">{fmt(value(i, index))}</span>
                      </div>
                    ))}
                  {visible.length > 1 && (
                    <div className="mt-0.5 flex items-center gap-2 border-t border-[color-mix(in_srgb,var(--kiln-on-contrast)_16%,transparent)] pt-1.5 text-label leading-5">
                      <span className={`flex-1 ${tipMuted}`}>{text.total}</span>
                      <span className="font-medium tabular-nums text-on-contrast">{fmt(total(index))}</span>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {!empty && (
          <div aria-hidden className="relative h-7">
            {picks.map((i) => {
              const share = last > 0 ? i / last : 0.5;
              return (
                <span
                  key={keyAt(categories, i)}
                  className={`absolute top-2 whitespace-nowrap text-caption leading-4 tabular-nums transition-colors ${index === i ? "text-ink" : "text-ink-muted"}`}
                  style={{ left: `${r2(share * 100)}%`, translate: `${r2(-share * 100)}% 0` }}
                >
                  {axis.fit(categories[i])}
                </span>
              );
            })}
          </div>
        )}
      </div>

      {!empty && (
        <div className="sr-only">
          <table>
            <caption>{name}</caption>
            <thead>
              <tr>
                <th scope="col">{text.category}</th>
                {series.map((s, i) => (
                  <th key={keys[i]} scope="col">
                    {s.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {categories.map((c, j) => (
                <tr key={keyAt(categories, j)}>
                  <th scope="row">{categoryLabel(c, j)}</th>
                  {series.map((_, i) => (
                    <td key={keys[i]}>{fmt(value(i, j))}</td>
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
