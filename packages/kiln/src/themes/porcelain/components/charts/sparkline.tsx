/*!
 * Kiln · Porcelain · Sparkline chart
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/sparkline/sparkline.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/charts/sparkline.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: tokens and utilities instead of CSS modules; named SparklineChart so it never collides with the
 * blocks' Sparkline part; a line, an area or bars; gaps for missing values; a dot on the latest point and optional
 * high and low markers; a generated text alternative; scrubbing as an opt-in slider with a visible focus ring and a
 * small tooltip; the shared reduced-motion hook.
 */
"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { useMergedRefs } from "../../../../core/refs.js";
import { chartText } from "../../../../core/charts-flow.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings, springs } from "../../../../core/motion.js";

export type SparklineChartTone = "accent" | "neutral" | "success" | "warning" | "danger";

/** Every word Sparkline shows or reads out. `{label}`, `{first}` and the rest are filled in. */
export const sparklineChartLabels = {
  /** In place of a value that is missing, and the summary when there are none. */
  missing: "No data",
  /** The summary read by screen readers. */
  summary: "{label}: {first} to {latest}, high {high} ({highAt}), low {low} ({lowAt})",
  /** A point with no name in `categories`. */
  point: "Point {index} of {count}",
  /** Names the readout, which screen readers announce as a slider. */
  points: "{label}, point by point",
};

export type SparklineChartLabels = typeof sparklineChartLabels;

export interface SparklineChartProps extends Omit<ComponentProps<"div">, "children"> {
  /** The points, oldest first. `null` marks a missing value: the line breaks there. */
  values: (number | null)[];
  /** Names the trend for screen readers, e.g. "Revenue, last 30 days"; the high, low and latest values are added. */
  label: string;
  /** One name per point for the readout and the summary, e.g. "Dec 8". */
  categories?: string[];
  /** A line (default), a line over a soft fill, or bars (negative values hang below zero). */
  variant?: "line" | "area" | "bars";
  /** The colour: accent (default), neutral, or a status colour when the trend itself is good or bad news. */
  tone?: SparklineChartTone;
  /** Smooth curves that never overshoot the data (default), or straight segments. */
  curve?: "smooth" | "linear";
  /** Width in px, e.g. 96 inline in text. Leave it out to fill the container. */
  width?: number;
  /** Height in px (default 32). */
  height?: number;
  /** A dot on the latest point, or the latest bar at full strength (default true). */
  dot?: boolean;
  /** Small markers on the highest and lowest points (default false). */
  extremes?: boolean;
  /** Hover, drag or the arrow keys read single points; adds one tab stop (default false). */
  interactive?: boolean;
  /** Formats values in the readout and the summary, e.g. "$1.2k". */
  format?: (value: number) => string;
  /** Replaces any of the words the chart reads out, e.g. `{ missing: "No reading" }`. */
  labels?: Partial<SparklineChartLabels>;
  /** Locale for the default number format, e.g. "de-DE" (default "en-US"). The line keeps time running left to right on a right-to-left page. */
  locale?: string;
}

const TONES: Record<SparklineChartTone, string> = {
  accent: "var(--kiln-viz-1)",
  neutral: "var(--kiln-ink-muted)",
  success: "var(--kiln-positive)",
  warning: "var(--kiln-caution)",
  danger: "var(--kiln-critical)",
};
/** Room for the end dot and its ring, so nothing clips at the edges. */
const PAD = { top: 4, right: 4, bottom: 4, left: 2 };
const r2 = (v: number) => Math.round(v * 100) / 100;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

type Point = { x: number; y: number } | null;

/** Unbroken runs of points: a missing value is a gap, never an interpolation. */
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

/** One run as a path; smooth runs use monotone cubic tangents, so the line never passes a peak the data lacks. */
function segment(run: { x: number; y: number }[], smooth: boolean) {
  const [first, ...rest] = run;
  let d = `M${r2(first.x)},${r2(first.y)}`;
  if (!rest.length) return `${d}h0`;
  if (!smooth || run.length === 2) return d + rest.map((p) => `L${r2(p.x)},${r2(p.y)}`).join("");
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
  for (let i = 1; i < n; i++) {
    const a = run[i - 1];
    const b = run[i];
    const dx = (b.x - a.x) / 3;
    d += `C${r2(a.x + dx)},${r2(a.y + dx * t[i - 1])},${r2(b.x - dx)},${r2(b.y - dx * t[i])},${r2(b.x)},${r2(b.y)}`;
  }
  return d;
}

/** Width of the box when the caller gives none. */
function useWidth(fallback: number, measure: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el || !measure) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, [measure]);
  return [ref, width] as const;
}

export function SparklineChart({
  values,
  label,
  categories,
  labels,
  variant = "line",
  tone = "accent",
  curve = "smooth",
  width: fixed,
  height = 32,
  dot = true,
  extremes = false,
  interactive = false,
  format,
  locale = "en-US",
  className = "",
  style,
  ref: forwarded,
  ...rest
}: SparklineChartProps) {
  const uid = useId();
  const reduce = useReduceMotion();
  const [boxRef, measured] = useWidth(120, fixed === undefined);
  const width = fixed ?? measured;
  const inView = useInView(boxRef, { once: true, amount: 0.5 });
  const shown = inView || reduce;
  const [drawn, setDrawn] = useState(false);
  const [active, setActiveAt] = useState<number | null>(null);

  const fmt = format ?? ((v: number) => v.toLocaleString(locale, { maximumFractionDigits: 2 }));
  const color = TONES[tone];
  const n = values.length;
  const last = n - 1;
  const valueAt = (i: number) => {
    const v = values[i];
    return v === null || v === undefined || !Number.isFinite(v) ? null : v;
  };
  const known = values.map((_, i) => ({ i, v: valueAt(i) })).filter((p): p is { i: number; v: number } => p.v !== null);
  const empty = known.length === 0;
  const bars = variant === "bars";

  // Lines fit their own range; bars start from zero so their lengths compare.
  let lo = empty ? 0 : Math.min(...known.map((p) => p.v));
  let hi = empty ? 1 : Math.max(...known.map((p) => p.v));
  if (bars) {
    lo = Math.min(0, lo);
    hi = Math.max(0, hi);
  }
  if (hi === lo) {
    hi += 1;
    lo -= bars ? 0 : 1;
  }
  const plotW = Math.max(width - PAD.left - PAD.right, 1);
  const plotH = Math.max(height - PAD.top - PAD.bottom, 1);
  const slot = plotW / Math.max(n, 1);
  const x = (i: number) => (bars ? PAD.left + (i + 0.5) * slot : PAD.left + (n > 1 ? (i / last) * plotW : plotW / 2));
  const y = (v: number) => PAD.top + (1 - (v - lo) / (hi - lo)) * plotH;
  const points: Point[] = values.map((_, i) => {
    const v = valueAt(i);
    return v === null ? null : { x: x(i), y: y(v) };
  });
  const lines = runs(points);
  const line = lines.map((run) => segment(run, curve === "smooth")).join("");
  const fill = lines
    .filter((run) => run.length > 1)
    .map((run) => `${segment(run, curve === "smooth")}L${r2(run[run.length - 1].x)},${height}L${r2(run[0].x)},${height}Z`)
    .join("");
  const latest = known[known.length - 1];
  const high = empty ? null : known.reduce((a, b) => (b.v > a.v ? b : a));
  const low = empty ? null : known.reduce((a, b) => (b.v < a.v ? b : a));
  const text = { ...sparklineChartLabels, ...labels };
  const name = (i: number) => categories?.[i] ?? chartText(text.point, { index: i + 1, count: n });

  // The text alternative: where it started and ended, and its high and low.
  const first = known[0];
  const summary = empty
    ? `${label}: ${text.missing}`
    : known.length === 1
      ? `${label}: ${fmt(first.v)}`
      : chartText(text.summary, { label, first: fmt(first.v), latest: fmt(latest.v), high: fmt(high!.v), highAt: name(high!.i), low: fmt(low!.v), lowAt: name(low!.i) });

  const setActive = (i: number | null) => setActiveAt((was) => (was === i ? was : i));
  const indexAt = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const t = (e.clientX - r.left - PAD.left) / Math.max(r.width - PAD.left - PAD.right, 1);
    return bars ? clamp(Math.floor(t * n), 0, last) : clamp(Math.round(t * last), 0, last);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const from = active ?? last;
    const to = e.key === "ArrowRight" || e.key === "ArrowUp" ? from + 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? from - 1 : e.key === "Home" ? 0 : e.key === "End" ? last : null;
    if (to !== null) {
      e.preventDefault();
      setActive(clamp(to, 0, last));
    } else if (e.key === "Escape" && active !== null) {
      e.preventDefault();
      setActive(null);
    }
  };
  const pointText = (i: number) => `${name(i)}: ${valueAt(i) === null ? text.missing : fmt(valueAt(i)!)}`;

  const growth = reduce ? { duration: 0 } : { duration: 0.6, ease: easings.out };
  const zero = y(clamp(0, lo, hi));
  const barW = Math.max(1, Math.min(slot * 0.68, 12));
  const box: CSSProperties = fixed === undefined ? { height, ...style } : { width: fixed, height, ...style };
  const activeValue = active === null ? null : valueAt(active);

  return (
    <div ref={useMergedRefs(boxRef, forwarded)} className={`relative align-middle ${fixed === undefined ? "block w-full min-w-0" : "inline-block shrink-0"} ${className}`} style={box} {...rest}>
      <svg role="img" aria-label={summary} width={width} height={height} className="block overflow-visible">
        {empty ? (
          <line x1={PAD.left} x2={width - PAD.right} y1={height / 2} y2={height / 2} stroke="var(--kiln-rail-strong)" strokeDasharray="3 3" />
        ) : bars ? (
          <>
            {zero > PAD.top && zero < height - PAD.bottom && <line x1={PAD.left} x2={width - PAD.right} y1={r2(zero)} y2={r2(zero)} stroke="var(--kiln-rail-strong)" />}
            {values.map((_, i) => {
              const v = valueAt(i);
              if (v === null) return null;
              const top = Math.min(zero, y(v));
              const h = Math.max(1, Math.abs(y(v) - zero));
              const strong = !dot || i === latest.i || active === i;
              return (
                <motion.rect
                  key={i}
                  x={r2(x(i) - barW / 2)}
                  width={r2(barW)}
                  rx={Math.min(1.5, barW / 2)}
                  fill={color}
                  initial={{ y: reduce ? top : zero, height: reduce ? h : 0 }}
                  animate={{ y: shown ? r2(top) : zero, height: shown ? r2(h) : 0, opacity: strong ? 1 : 0.45 }}
                  transition={{ y: { ...growth, delay: reduce ? 0 : i * 0.02 }, height: { ...growth, delay: reduce ? 0 : i * 0.02 }, opacity: { duration: reduce ? 0 : 0.12 } }}
                />
              );
            })}
          </>
        ) : (
          <>
            <defs>
              <linearGradient id={`${uid}-fill`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.22} />
                <stop offset="100%" stopColor={color} stopOpacity={0} />
              </linearGradient>
              {/* The line draws in left to right once it is seen; the clip goes once it has. */}
              {!drawn && (
                <clipPath id={`${uid}-draw`}>
                  <motion.rect
                    x={-4}
                    y={-4}
                    height={height + 8}
                    initial={{ width: reduce ? width + 8 : 0 }}
                    animate={{ width: shown ? width + 8 : 0 }}
                    transition={reduce ? { duration: 0 } : { duration: 0.9, ease: easings.inOut }}
                    onAnimationComplete={() => shown && setDrawn(true)}
                  />
                </clipPath>
              )}
            </defs>
            <g clipPath={drawn ? undefined : `url(#${uid}-draw)`}>
              {variant === "area" && <path d={fill} fill={`url(#${uid}-fill)`} />}
              <path d={line} fill="none" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </>
        )}

        {/* High and low markers, then the latest point. */}
        {!empty && extremes && !bars && known.length > 1 && (
          <g>
            {[high!, low!].map((p, j) => (
              <circle key={j} cx={x(p.i)} cy={y(p.v)} r={2.5} fill="var(--kiln-panel)" stroke="var(--kiln-ink-muted)" strokeWidth={1.5} />
            ))}
          </g>
        )}
        {!empty && extremes && bars && known.length > 1 && (
          <g>
            {[high!, low!].map((p, j) => (
              <circle key={j} cx={x(p.i)} cy={p.v >= 0 ? Math.min(zero, y(p.v)) - 3.5 : Math.max(zero, y(p.v)) + 3.5} r={1.5} fill="var(--kiln-ink-muted)" />
            ))}
          </g>
        )}
        {!empty && dot && !bars && (
          <motion.circle
            cx={x(latest.i)}
            cy={y(latest.v)}
            r={3}
            fill={color}
            stroke="var(--kiln-panel)"
            strokeWidth={1.5}
            initial={reduce ? false : { scale: 0 }}
            animate={{ scale: shown ? 1 : 0 }}
            transition={reduce ? { duration: 0 } : { ...springs.snap, delay: 0.8 }}
          />
        )}
        {active !== null && activeValue !== null && !bars && (
          <g>
            <line x1={r2(x(active)) + 0.5} x2={r2(x(active)) + 0.5} y1={0} y2={height} stroke="var(--kiln-rail-strong)" />
            <circle cx={x(active)} cy={y(activeValue)} r={3.5} fill={color} stroke="var(--kiln-panel)" strokeWidth={2} />
          </g>
        )}
      </svg>

      {interactive && !empty && (
        <div
          role="slider"
          tabIndex={0}
          aria-label={chartText(text.points, { label })}
          aria-orientation="horizontal"
          aria-valuemin={1}
          aria-valuemax={n}
          aria-valuenow={(active ?? last) + 1}
          aria-valuetext={pointText(active ?? last)}
          onPointerDown={(e) => setActive(indexAt(e))}
          onPointerMove={(e) => {
            if (e.pointerType === "mouse" || e.buttons) setActive(indexAt(e));
          }}
          onPointerLeave={() => setActive(null)}
          onKeyDown={onKeyDown}
          onFocus={(e) => {
            if (e.currentTarget.matches(":focus-visible") && active === null) setActive(last);
          }}
          onBlur={() => setActive(null)}
          className="absolute -inset-1 cursor-crosshair touch-pan-y rounded-mini outline-none focus-visible:ring-2 focus-visible:ring-signal"
        />
      )}

      <AnimatePresence>
        {active !== null && (
          <motion.div
            key="tip"
            aria-hidden
            initial={{ opacity: 0, y: reduce ? 0 : 2 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.12 }}
            className="pointer-events-none absolute bottom-full z-10 mb-2 w-max -translate-x-1/2 rounded-control-xs bg-contrast px-2 py-1 text-caption leading-4 whitespace-nowrap shadow-floating"
            style={{ left: clamp(x(active), 24, Math.max(24, width - 24)) }}
          >
            {categories?.[active] && <span className="text-[color-mix(in_srgb,var(--kiln-on-contrast)_64%,transparent)]">{categories[active]} · </span>}
            <span className="font-medium tabular-nums text-on-contrast">{activeValue === null ? text.missing : fmt(activeValue)}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
