/*!
 * Kiln · Porcelain · Slope chart
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/slope-chart/slope-chart.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities instead of the CSS module; Kiln's chart API (two categories and series of two
 * values, format, locale, title, highlight, active / defaultActive / onActiveChange by name); each item's start label is
 * a focusable list item with a focus ring and its reading as its name, in place of one group and a live region; a
 * role="img" summary and a hidden table; the shared reduced-motion hook and motion tokens.
 */
"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { chartKey, useClearOnTapAway } from "../../../../core/charts-flow.js";
import { fillLabel } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";

export interface SlopeChartSeries {
  /** The item's name, beside its first value, in the tooltip and the table, e.g. "Paid search". */
  name: string;
  /** Its value at the two moments, in the order of `categories`, e.g. [3.1, 4.2]. */
  values: [number, number];
  /** Any CSS color, e.g. "var(--kiln-viz-2)". Defaults to a neutral line; `highlight` takes the accent. */
  color?: string;
}

/** Every word Slope chart writes or reads out. `{name}`, `{count}` and the rest are filled in. */
export const slopeChartLabels = {
  /** The chart's name when it has no `title` or `label`. */
  chart: "Slope chart",
  /** Shown in place of the chart when there are no items. */
  empty: "No data yet",
  /** Opens the summary read by screen readers. */
  range: "{name}, {from} to {to}.",
  /** Names the list of items. */
  order: "{name}, in {end} order",
  /** Rank movement, with `ranks`. */
  same: "same rank",
  up: "up {count} to rank {rank}",
  down: "down {count} to rank {rank}",
  /** Heads the data table's columns. */
  itemColumn: "Item",
  changeColumn: "Change",
  rankColumn: "Rank",
  /** One item in the summary, from its first value to its second. */
  itemRange: "{item} {from} to {to}",
  /** The rank cell in the data table, with `ranks`. */
  rankRange: "{from} to {to}",
};

export type SlopeChartLabels = typeof slopeChartLabels;

export interface SlopeChartProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** The two moments compared, e.g. ["Q1", "Q2"] or ["2025", "2026"]. */
  categories: [string, string];
  /** One line per item, from its first value to its second. */
  series: SlopeChartSeries[];
  /** Tooltip, label, table and spoken values, e.g. (v) => `${v.toFixed(1)}%`. */
  format?: (value: number) => string;
  /** Formats the change in the tooltip, e.g. (d) => `${d > 0 ? "+" : "−"}${Math.abs(d).toFixed(1)} pts`. */
  formatChange?: (change: number, series: SlopeChartSeries) => string;
  /** The item the story is about, by name, drawn in the accent, e.g. "Paid search". */
  highlight?: string | null;
  /** The item in focus, by name (controlled). The others fade while one is in focus. */
  active?: string | null;
  /** The item in focus at first, by name (uncontrolled). */
  defaultActive?: string | null;
  /** Called with the item in focus, or null when none is. */
  onActiveChange?: (name: string | null) => void;
  /** Rank movement beside each second value (default true). */
  ranks?: boolean;
  /** Plot height in px, e.g. 280 (default 44 per item, at least 200). */
  height?: number;
  /** Names the chart for screen readers, e.g. "Conversion rate by channel, Q1 to Q2". Defaults to the title. */
  label?: string;
  /** Heading above the chart, e.g. "Conversion rate by channel". */
  title?: string;
  /** Line under the title, e.g. "Q1 to Q2 2026". */
  description?: string;
  /** Locale for the default number format, e.g. "de-DE" (default "en-US"). The start stays on the left on a right-to-left page. */
  locale?: string;
  /** Replaces any of the words the chart writes, e.g. `{ empty: "No stations reported" }`. */
  labels?: Partial<SlopeChartLabels>;
}

type Row = { s: SlopeChartSeries; i: number; key: string; y0: number; y1: number; l0: number; l1: number; rank0: number; rank1: number };

const LABEL_GAP = 20;
const PAD = 14;
const HEAD = 28;
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";
const tipMuted = "text-[color-mix(in_srgb,var(--kiln-on-contrast)_64%,transparent)]";
const NEUTRAL = "color-mix(in srgb, var(--kiln-ink) 36%, var(--kiln-panel))";
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const r1 = (v: number) => Math.round(v * 10) / 10;

const keyAt = chartKey;

/** Moves labels apart just enough to stop overlaps: touching labels form a group centred on where its members want to be. */
function spread(wanted: number[], gap: number, low: number, high: number): number[] {
  const order = wanted.map((y, index) => ({ y, index })).sort((a, b) => a.y - b.y);
  let groups = order.map((entry) => ({ members: [entry], top: entry.y }));
  for (let changed = true; changed; ) {
    changed = false;
    const next: typeof groups = [];
    for (const group of groups) {
      const prev = next[next.length - 1];
      if (prev && prev.top + prev.members.length * gap > group.top) {
        const members = [...prev.members, ...group.members];
        next[next.length - 1] = { members, top: members.reduce((sum, m, k) => sum + m.y - k * gap, 0) / members.length };
        changed = true;
      } else next.push(group);
    }
    groups = next.map((group) => ({ ...group, top: clamp(group.top, low, Math.max(low, high - (group.members.length - 1) * gap)) }));
  }
  const out = new Array<number>(wanted.length);
  groups.forEach((group) => group.members.forEach((m, k) => (out[m.index] = group.top + k * gap)));
  return out;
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

/** Rank change: an arrow up or down and the places moved, or "=" when level. The number rolls when it changes. */
function Rank({ move, reduce }: { move: number; reduce: boolean }) {
  const text = move === 0 ? "=" : `${Math.abs(move)}`;
  return (
    <span aria-hidden className={`inline-flex min-w-[30px] items-center gap-0.5 text-caption tabular-nums ${move > 0 ? "text-ink-muted" : "text-ink-faint"}`}>
      {move !== 0 && (
        <svg width="8" height="8" viewBox="0 0 8 8" className="shrink-0">
          <path d={move > 0 ? "M4 7V1M1.5 3.5 4 1l2.5 2.5" : "M4 1v6M1.5 4.5 4 7l2.5-2.5"} fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      <span className="relative inline-flex overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={text}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: move >= 0 ? 6 : -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: move >= 0 ? -6 : 6 }}
            transition={reduce ? { duration: 0 } : springs.snap}
          >
            {text}
          </motion.span>
        </AnimatePresence>
      </span>
    </span>
  );
}

/** Before-and-after values for several items, joined by lines, to show how each changed and how their order changed. */
/** Rounded to 0.01 px, so a page built on a server writes the same numbers as the browser. */
const r2 = (v: number) => Math.round(v * 100) / 100;

export function SlopeChart({
  categories,
  series,
  format,
  formatChange,
  highlight = null,
  active,
  defaultActive = null,
  onActiveChange,
  ranks = true,
  height,
  label,
  title,
  description,
  locale = "en-US",
  labels,
  className = "",
  ...rest
}: SlopeChartProps) {
  const reduce = useReduceMotion();
  const [stageRef, width] = useWidth(560);
  const inView = useInView(stageRef, { once: true, amount: 0.3 });
  const fmt = useMemo(() => format ?? ((v: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(v)), [format, locale]);
  const words = { ...slopeChartLabels, ...labels };
  const name = label ?? title ?? words.chart;
  const [startLabel, endLabel] = categories;
  const empty = series.length === 0;
  const plotH = height ?? Math.max(200, series.length * 44);
  const names = series.map((s) => s.name);
  const keys = names.map((_, i) => keyAt(names, i));
  const at = (s: SlopeChartSeries, k: 0 | 1) => (Number.isFinite(s.values[k]) ? s.values[k] : 0);

  const narrow = width < 440;
  const leftRoom = narrow ? (width < 300 ? 116 : 132) : 168;
  const rightRoom = ranks ? (narrow ? 76 : 96) : narrow ? 52 : 64;
  const x0 = leftRoom;
  const x1 = Math.max(x0 + 40, width - rightRoom);

  // One value axis for both columns, padded so the dots never touch the edges.
  const all = series.flatMap((s) => [at(s, 0), at(s, 1)]);
  let lo = Math.min(...all);
  let hi = Math.max(...all);
  if (!Number.isFinite(lo)) {
    lo = 0;
    hi = 1;
  }
  if (hi - lo < 1e-9) {
    lo -= 1;
    hi += 1;
  }
  const yOf = (v: number) => r2(PAD + (1 - (v - lo) / (hi - lo)) * (plotH - PAD * 2));
  const rankBy = (k: 0 | 1) => {
    const sorted = series.map((s, i) => ({ v: at(s, k), i })).sort((a, b) => b.v - a.v || a.i - b.i);
    return (i: number) => sorted.findIndex((e) => e.i === i) + 1;
  };
  const r0 = rankBy(0);
  const rEnd = rankBy(1);
  const l0 = spread(
    series.map((s) => yOf(at(s, 0))),
    LABEL_GAP,
    8,
    plotH - 8,
  );
  const l1 = spread(
    series.map((s) => yOf(at(s, 1))),
    LABEL_GAP,
    8,
    plotH - 8,
  );
  const rows: Row[] = series.map((s, i) => ({ s, i, key: keys[i], y0: yOf(at(s, 0)), y1: yOf(at(s, 1)), l0: l0[i], l1: l1[i], rank0: r0(i), rank1: rEnd(i) }));
  // Keyboard and the table run in the order of the second column.
  const byEnd = [...rows].sort((a, b) => a.rank1 - b.rank1);

  const [own, setOwn] = useState<string | null>(defaultActive);
  const wanted = active !== undefined ? active : own;
  const activeRow = wanted !== null ? (rows.find((r) => r.s.name === wanted) ?? null) : null;
  const setActive = (next: string | null) => {
    if (next === (activeRow?.s.name ?? null)) return;
    if (active === undefined) setOwn(next);
    onActiveChange?.(next);
  };
  useClearOnTapAway(stageRef, activeRow !== null, () => setActive(null));
  const [focusAt, setFocusAt] = useState(0);
  const [keyboard, setKeyboard] = useState(false);
  const items = useRef<(HTMLSpanElement | null)[]>([]);

  const nearest = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (empty) return null;
    const px = e.clientX - rect.left;
    const y = e.clientY - rect.top - HEAD;
    const t = (clamp(px, x0, x1) - x0) / Math.max(1, x1 - x0);
    let best: Row | null = null;
    let distance = Infinity;
    for (const row of rows) {
      const onLine = Math.abs(row.y0 + (row.y1 - row.y0) * t - y);
      const onLabel = px < x0 ? Math.abs(row.l0 - y) : px > x1 ? Math.abs(row.l1 - y) : Infinity;
      const d = Math.min(onLine, onLabel);
      if (d < distance) {
        distance = d;
        best = row;
      }
    }
    return distance <= 22 ? (best?.s.name ?? null) : null;
  };

  const move = (to: number) => {
    const next = clamp(to, 0, byEnd.length - 1);
    setFocusAt(next);
    items.current[next]?.focus();
  };
  const onKeyDown = (e: KeyboardEvent<HTMLSpanElement>, k: number) => {
    const to =
      e.key === "ArrowDown" || e.key === "ArrowRight" ? k + 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? k - 1 : e.key === "Home" ? 0 : e.key === "End" ? byEnd.length - 1 : null;
    if (to !== null) {
      e.preventDefault();
      move(to);
    } else if (e.key === "Escape" && activeRow !== null) {
      e.preventDefault();
      setActive(null);
    }
  };

  const change = (s: SlopeChartSeries) => {
    const d = at(s, 1) - at(s, 0);
    return formatChange ? formatChange(d, s) : `${d >= 0 ? "+" : "−"}${fmt(Math.abs(d))}`;
  };
  const rankText = (row: Row) =>
    row.rank0 === row.rank1 ? words.same : fillLabel(row.rank1 < row.rank0 ? words.up : words.down, { count: Math.abs(row.rank0 - row.rank1), rank: row.rank1 });
  const readout = (row: Row) => `${row.s.name}: ${startLabel} ${fmt(at(row.s, 0))}, ${endLabel} ${fmt(at(row.s, 1))}, ${change(row.s)}${ranks ? `, ${rankText(row)}` : ""}`;
  const summary = empty ? `${name}. ${words.empty}.` : `${fillLabel(words.range, { name, from: startLabel, to: endLabel })} ${byEnd.map((r) => fillLabel(words.itemRange, { item: r.s.name, from: fmt(at(r.s, 0)), to: fmt(at(r.s, 1)) })).join(", ")}.`;

  // The tooltip sits over the middle of the line in focus, above it when there is room, and stays inside the chart.
  const tipRef = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState({ w: 184, h: 100 });
  useLayoutEffect(() => {
    const el = tipRef.current;
    if (!el) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    if ((w && w !== tip.w) || (h && h !== tip.h)) setTip({ w: w || tip.w, h: h || tip.h });
  }, [activeRow, tip]);
  let tipLeft = 0;
  let tipTop = 0;
  if (activeRow) {
    const mid = (activeRow.y0 + activeRow.y1) / 2;
    tipLeft = clamp((x0 + x1) / 2 - tip.w / 2, 0, Math.max(0, width - tip.w));
    tipTop = clamp(HEAD + (mid - tip.h - 16 >= 0 ? mid - tip.h - 16 : mid + 16), 0, Math.max(0, plotH + HEAD - tip.h));
  }

  const drawn = inView || reduce;
  const settle = reduce ? { duration: 0 } : springs.glide;
  const text = narrow ? "text-caption gap-1.5" : "text-label gap-2";
  const colorOf = (row: Row) => (row.s.color ? row.s.color : highlight === row.s.name ? "var(--kiln-viz-1)" : activeRow?.key === row.key ? "var(--kiln-ink)" : NEUTRAL);

  return (
    <div {...rest} className={`flex w-full min-w-0 flex-col gap-4 ${className}`}>
      {(title || description) && (
        <div className="min-w-0">
          {title && <p className="truncate text-body-lg font-medium leading-5 tracking-[-0.01em] text-ink">{title}</p>}
          {description && <p className="mt-0.5 wrap-anywhere text-label leading-5 text-ink-muted">{description}</p>}
        </div>
      )}
      <div
        ref={stageRef}
        className="relative min-w-0 touch-pan-y select-none [contain:inline-size]"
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
        {empty ? (
          <p className="grid min-h-40 place-items-center text-label text-ink-muted">{words.empty}</p>
        ) : (
          <>
            <div aria-hidden className="relative h-7">
              <span className="absolute top-0 -translate-x-1/2 truncate text-label leading-5 text-ink-muted" style={{ left: x0, maxWidth: x1 - x0 - 8 }}>
                {startLabel}
              </span>
              <span className="absolute top-0 -translate-x-1/2 truncate text-label leading-5 text-ink-muted" style={{ left: x1, maxWidth: x1 - x0 - 8 }}>
                {endLabel}
              </span>
            </div>
            <div className="relative" style={{ height: plotH }}>
              <svg role="img" aria-label={summary} width={Math.max(width, 1)} height={plotH} className="block overflow-visible">
                <line x1={x0} x2={x0} y1={0} y2={plotH} stroke="var(--kiln-line)" shapeRendering="crispEdges" />
                <line x1={x1} x2={x1} y1={0} y2={plotH} stroke="var(--kiln-line)" shapeRendering="crispEdges" />
                {rows.map((row, i) => {
                  const on = activeRow?.key === row.key;
                  const dim = activeRow !== null && !on;
                  const color = colorOf(row);
                  const delay = reduce ? 0 : i * 0.05;
                  return (
                    <motion.g key={row.key} initial={false} animate={{ opacity: dim ? 0.16 : 1 }} transition={{ duration: reduce ? 0 : durations.base }}>
                      <motion.path initial={false} animate={{ d: `M${r1(x0 - 6)},${r1(row.l0)}L${r1(x0 - 1)},${r1(row.y0)}` }} transition={settle} fill="none" stroke="var(--kiln-line)" />
                      <motion.path initial={false} animate={{ d: `M${r1(x1 + 6)},${r1(row.l1)}L${r1(x1 + 1)},${r1(row.y1)}` }} transition={settle} fill="none" stroke="var(--kiln-line)" />
                      <motion.line
                        x1={x0}
                        x2={x1}
                        stroke={color}
                        strokeWidth={on || highlight === row.s.name ? 2.5 : 2}
                        strokeLinecap="round"
                        initial={reduce ? false : { y1: row.y0, y2: row.y1, pathLength: 0 }}
                        animate={{ y1: row.y0, y2: row.y1, pathLength: drawn ? 1 : 0 }}
                        transition={{ y1: settle, y2: settle, pathLength: reduce ? { duration: 0 } : { duration: 0.7, ease: easings.inOut, delay: 0.1 + delay } }}
                        style={{ transition: "stroke 150ms ease" }}
                      />
                      <motion.circle
                        cx={x0}
                        r={4}
                        fill={color}
                        stroke="var(--kiln-panel)"
                        strokeWidth={2}
                        initial={reduce ? false : { cy: row.y0, scale: 0 }}
                        animate={{ cy: row.y0, scale: drawn ? 1 : 0 }}
                        transition={{ cy: settle, scale: reduce ? { duration: 0 } : { ...springs.snap, delay } }}
                        style={{ transformBox: "fill-box", transformOrigin: "center" }}
                      />
                      <motion.circle
                        cx={x1}
                        r={4}
                        fill={color}
                        stroke="var(--kiln-panel)"
                        strokeWidth={2}
                        initial={reduce ? false : { cy: row.y1, scale: 0 }}
                        animate={{ cy: row.y1, scale: drawn ? 1 : 0 }}
                        transition={{ cy: settle, scale: reduce ? { duration: 0 } : { ...springs.snap, delay: 0.7 + delay } }}
                        style={{ transformBox: "fill-box", transformOrigin: "center" }}
                      />
                    </motion.g>
                  );
                })}
              </svg>

              <div role="list" aria-label={fillLabel(words.order, { name, end: endLabel })} className="absolute inset-0">
                {byEnd.map((row, k) => {
                  const on = activeRow?.key === row.key;
                  const dim = activeRow !== null && !on;
                  const strong = on || highlight === row.s.name;
                  return (
                    <motion.span
                      key={row.key}
                      ref={(el: HTMLSpanElement | null) => {
                        items.current[k] = el;
                      }}
                      role="listitem"
                      tabIndex={k === Math.min(focusAt, byEnd.length - 1) ? 0 : -1}
                      aria-label={readout(row)}
                      onFocus={(e) => {
                        setFocusAt(k);
                        setKeyboard(e.currentTarget.matches(":focus-visible"));
                        setActive(row.s.name);
                      }}
                      onBlur={() => {
                        setKeyboard(false);
                        setActive(null);
                      }}
                      onKeyDown={(e) => onKeyDown(e, k)}
                      className={`absolute top-0 -mt-3 flex h-6 items-center justify-end whitespace-nowrap rounded-control-xs pl-1.5 pr-1 leading-5 ${text} ${ring}`}
                      style={{ right: Math.max(width, 1) - x0 + 8, maxWidth: x0 - 8 }}
                      initial={reduce ? false : { y: row.l0, opacity: 0 }}
                      animate={{ y: row.l0, opacity: drawn ? (dim ? 0.3 : 1) : 0 }}
                      transition={{ y: settle, opacity: { duration: reduce ? 0 : durations.slow, delay: drawn && !activeRow ? (reduce ? 0 : row.i * 0.05) : 0 } }}
                    >
                      <span aria-hidden className={`min-w-0 truncate ${strong ? "text-ink" : "text-ink-muted"}`}>
                        {row.s.name}
                      </span>
                      <span aria-hidden className={`shrink-0 tabular-nums text-ink ${highlight === row.s.name ? "font-medium" : ""}`}>
                        {fmt(at(row.s, 0))}
                      </span>
                    </motion.span>
                  );
                })}
              </div>
              {byEnd.map((row) => {
                const on = activeRow?.key === row.key;
                const dim = activeRow !== null && !on;
                return (
                  <motion.span
                    key={row.key}
                    aria-hidden
                    className={`pointer-events-none absolute top-0 -mt-2.5 flex h-5 items-center whitespace-nowrap leading-5 ${text}`}
                    style={{ left: x1 + 10 }}
                    initial={reduce ? false : { y: row.l1, opacity: 0 }}
                    animate={{ y: row.l1, opacity: drawn ? (dim ? 0.3 : 1) : 0 }}
                    transition={{ y: settle, opacity: { duration: reduce ? 0 : durations.slow, delay: drawn && !activeRow ? (reduce ? 0 : 0.7 + row.i * 0.05) : 0 } }}
                  >
                    <span className={`tabular-nums text-ink ${highlight === row.s.name ? "font-medium" : ""}`}>{fmt(at(row.s, 1))}</span>
                    {ranks && <Rank move={row.rank0 - row.rank1} reduce={reduce} />}
                  </motion.span>
                );
              })}
            </div>
          </>
        )}

        <AnimatePresence>
          {activeRow && (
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
              <p className="text-label font-medium leading-5 text-on-contrast">{activeRow.s.name}</p>
              <div className="mt-1 flex flex-col gap-1 text-label leading-5 tabular-nums">
                <p className="flex items-baseline justify-between gap-4">
                  <span className={tipMuted}>{startLabel}</span>
                  <span className="font-medium text-on-contrast">{fmt(at(activeRow.s, 0))}</span>
                </p>
                <p className="flex items-baseline justify-between gap-4">
                  <span className={tipMuted}>{endLabel}</span>
                  <span className="font-medium text-on-contrast">{fmt(at(activeRow.s, 1))}</span>
                </p>
                <p className={`mt-0.5 text-caption leading-4 ${tipMuted}`}>{ranks ? `${change(activeRow.s)}, ${rankText(activeRow)}` : change(activeRow.s)}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {!empty && (
        <div className="sr-only">
          <table>
            <caption>{name}</caption>
            <thead>
              <tr>
                <th scope="col">{words.itemColumn}</th>
                <th scope="col">{startLabel}</th>
                <th scope="col">{endLabel}</th>
                <th scope="col">{words.changeColumn}</th>
                {ranks && <th scope="col">{words.rankColumn}</th>}
              </tr>
            </thead>
            <tbody>
              {byEnd.map((row) => (
                <tr key={row.key}>
                  <th scope="row">{row.s.name}</th>
                  <td>{fmt(at(row.s, 0))}</td>
                  <td>{fmt(at(row.s, 1))}</td>
                  <td>{change(row.s)}</td>
                  {ranks && (
                    <td>{fillLabel(words.rankRange, { from: row.rank0, to: row.rank1 })}</td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
