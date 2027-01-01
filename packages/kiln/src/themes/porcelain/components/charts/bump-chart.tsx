/*!
 * Kiln · Porcelain · Bump chart
 * Ported from beUI (https://github.com/starc007/ui-components), components/charts/bump-chart/plot.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/charts/bump-chart/series.tsx, point.tsx,
 * legend.tsx, context.tsx and model.ts @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: tokens and utilities instead of the hard-coded palette; Kiln's chart API (categories and series by
 * name, active / defaultActive / onActiveChange for the pinned series, title, legend) in one component instead of the
 * context parts; drawn at the measured width instead of a scaled viewBox, scrolling sideways when periods would crowd;
 * the rank points are one tab stop you walk with the arrow keys (along a line, and up or down the ranks) instead of a
 * tab stop each; end labels in ink beside a swatch, since series colours are too light for text; one positioned tooltip
 * instead of one per point; a role="img" summary and a hidden table; every word replaceable; the shared reduced-motion hook and motion tokens.
 */
"use client";

import { useId, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { axisLabels, bumpChange, bumpPath, bumpRanks, flowKeys, useFlowWidth } from "../../../../core/charts-flow.js";
import { fillLabel } from "../../../../core/controls.js";

export interface BumpChartSeries {
  /** The series' name: its identity, its end label and its legend entry, e.g. "Northwind". */
  name: string;
  /** One rank per period, 1 being the top, e.g. [3, 2, 2, 1]. Null (or a missing entry) leaves a gap in the line. */
  ranks: (number | null)[];
  /** Any CSS color, e.g. "var(--kiln-viz-2)". Defaults to the chart colours in order, then a neutral grey. */
  color?: string;
}

/** Every word Bump chart shows or reads out. `{name}`, `{rank}` and the rest are filled in. */
export const bumpChartLabels = {
  /** The chart's name when it has no `title` or `label`. */
  chart: "Bump chart",
  /** Shown in place of the chart when there are no ranks. */
  empty: "No rankings yet",
  /** Opens the summary read by screen readers. */
  range: "{name}, {from} to {to}.",
  /** A rank as screen readers hear it. */
  rank: "rank {rank}",
  /** A series' first and latest rank in the summary. */
  ranFrom: "from rank {from} to rank {to}",
  /** A period without a rank. */
  noRank: "No rank",
  /** A series with no ranks at all, in the summary. */
  noRanks: "no ranks",
  /** A climb or a fall since the period before; `{places}` is `place` or `places`. */
  up: "up {places}",
  down: "down {places}",
  /** A number of places moved: one, then several. */
  place: "{count} place",
  places: "{count} places",
  /** The same rank as the period before. */
  same: "no change",
  /** The first rank a series has. */
  first: "no earlier rank",
  /** A legend entry's movement since the series' first rank. */
  since: "{change} since {category}",
  /** The tooltip's last line. */
  previously: "Previously #{rank} in {category}",
  /** Names the group of rank points. */
  points: "{name}: ranks by period",
  /** Names the legend. */
  series: "{name}: series",
  /** Heads the series column in the data table. */
  seriesColumn: "Series",
  /** The data table's caption. */
  table: "{name}: ranks",
};

export type BumpChartLabels = typeof bumpChartLabels;

export interface BumpChartProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** The periods in order, e.g. ["Week 1", "Week 2", "Week 3"]. */
  categories: string[];
  /** One line per competitor, team or product. Repeated names keep the first. */
  series: BumpChartSeries[];
  /** The pinned series, by name (controlled). The others fade while one is pinned. */
  active?: string | null;
  /** The pinned series at first, by name (uncontrolled). */
  defaultActive?: string | null;
  /** Called with the series pinned from a point or the legend, or null when it is let go. */
  onActiveChange?: (name: string | null) => void;
  /** The legend under the chart, with each series' latest rank and how far it moved (default true). */
  legend?: boolean;
  /** Height in px between two ranks (default 40). Long tables compress to fit 12 rows. */
  rowHeight?: number;
  /** A period as the tooltip and screen readers say it, e.g. (p) => `Week of ${p}`. */
  categoryLabel?: (category: string, index: number) => string;
  /** Names the chart for screen readers, e.g. "App store rank by week". Defaults to the title. */
  label?: string;
  /** Heading above the chart, e.g. "Top grossing apps". */
  title?: string;
  /** Line under the title, e.g. "Weekly rank · Finance category". */
  description?: string;
  /** Replaces any of the words the chart writes, e.g. `{ empty: "No league table yet" }`. */
  labels?: Partial<BumpChartLabels>;
  /** Locale for how many places a series moved, e.g. "de-DE" (default "en-US"). Periods keep running left to right on a right-to-left page. */
  locale?: string;
}

type Row = { name: string; key: string; color: string; ranks: (number | null)[]; index: number };
type At = { row: number; period: number };

const NEUTRAL = "color-mix(in srgb, var(--kiln-ink) 36%, var(--kiln-panel))";
const LEFT = 18;
const TOP = 18;
const BOTTOM = 40;
const MIN_PERIOD = 56;
const NARROW_PERIOD = 36;
const MAX_ROWS = 12;
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";
const tipMuted = "text-[color-mix(in_srgb,var(--kiln-on-contrast)_64%,transparent)]";
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const moved = (text: BumpChartLabels, plural: Intl.PluralRules, change: number | null) => {
  if (change === null) return text.first;
  if (change === 0) return text.same;
  const count = Math.abs(change);
  return fillLabel(change > 0 ? text.up : text.down, { places: fillLabel(plural.select(count) === "one" ? text.place : text.places, { count }) });
};

/** Ranks over time, one line per competitor, showing who climbed and who slipped from period to period. */
/** Rounded to 0.01 px, so a page built on a server writes the same numbers as the browser. */
const r2 = (v: number) => Math.round(v * 100) / 100;

export function BumpChart({
  categories: periods,
  series,
  active: activeProp,
  defaultActive = null,
  onActiveChange,
  legend = true,
  rowHeight = 40,
  categoryLabel: periodLabel = (p) => p,
  label,
  title,
  description,
  labels,
  locale = "en-US",
  className = "",
  ...rest
}: BumpChartProps) {
  const uid = useId().replace(/[^\w-]/g, "");
  const reduce = useReduceMotion();
  const [boxRef, width] = useFlowWidth(560);
  const inView = useInView(boxRef, { once: true, amount: 0.3 });
  // Keep the same initial values through hydration. Switching initial to false
  // when the preference resolves can leave the server's hidden frame in place.
  const shown = reduce || inView;
  const text = { ...bumpChartLabels, ...labels };
  const plural = useMemo(() => new Intl.PluralRules(locale), [locale]);
  const name = label ?? title ?? text.chart;
  const n = periods.length;

  const rows: Row[] = useMemo(() => {
    const seen = new Set<string>();
    const kept = series.filter((s) => (seen.has(s.name) ? false : (seen.add(s.name), true)));
    const keys = flowKeys(kept.map((s) => s.name));
    return kept.map((s, i) => ({ name: s.name, key: keys[i], color: s.color ?? (i < 5 ? `var(--kiln-viz-${i + 1})` : NEUTRAL), ranks: bumpRanks(s.ranks, n), index: i }));
  }, [series, n]);
  const ranks = [...new Set(rows.flatMap((r) => r.ranks.filter((v): v is number => v !== null)))].sort((a, b) => a - b);
  const maxRank = ranks[ranks.length - 1] ?? 1;
  const empty = n === 0 || ranks.length === 0;

  // Pinned (controlled or not), hovered and focused are kept apart; what is lit is the first of hovered, focused, pinned.
  const [pinnedRaw, setPinned] = useControllableState<string | null>(activeProp, defaultActive, onActiveChange);
  const pinned = rows.some((r) => r.name === pinnedRaw) ? pinnedRaw : null;
  const [hovered, setHovered] = useState<string | null>(null);
  const [focused, setFocused] = useState<At | null>(null);
  const focusRow = focused && rows[focused.row] ? rows[focused.row].name : null;
  const lit = (hovered && rows.some((r) => r.name === hovered) ? hovered : null) ?? focusRow ?? pinned;
  const toggle = (who: string) => setPinned(pinned === who ? null : who);

  // Geometry: a label column on the right, periods spread across the rest, scrolling when they would crowd. When the
  // legend names every series and the box is too narrow, the end labels go and periods sit closer, so a phone sees it all.
  const labelW = clamp(Math.round(width * 0.24), 88, 148);
  const endLabels = !legend || LEFT + labelW + n * MIN_PERIOD <= width;
  const right = endLabels ? labelW : LEFT;
  const plotW = Math.max(width, LEFT + right + n * (endLabels ? MIN_PERIOD : NARROW_PERIOD));
  const span = plotW - LEFT - right;
  // Period labels share the room between points; long ones are shortened, and skipped when even that would crowd.
  const axis = axisLabels(periods, n > 1 ? ((span - 28) * n) / (n - 1) : span, 40);
  const plotH = (Math.min(maxRank, MAX_ROWS) - 1) * rowHeight;
  const total = TOP + Math.max(plotH, 0) + BOTTOM;
  const x = (i: number) => r2(LEFT + 14 + (n > 1 ? (i / (n - 1)) * (span - 28) : (span - 28) / 2));
  const y = (rank: number) => r2(TOP + (maxRank > 1 ? ((rank - 1) / (maxRank - 1)) * plotH : plotH / 2));
  const pointsOf = (r: Row) => r.ranks.map((rank, i) => (rank === null ? null : { x: x(i), y: y(rank) }));
  const lastAt = (r: Row) => {
    for (let i = n - 1; i >= 0; i--) if (r.ranks[i] !== null) return i;
    return -1;
  };

  // Keyboard: one tab stop among the points. Left and right follow the line; up and down move a rank at this period.
  const [cursor, setCursor] = useState<At | null>(null);
  const valid = (at: At | null) => at !== null && rows[at.row]?.ranks[at.period] != null;
  const firstPoint = (): At | null => {
    for (let p = n - 1; p >= 0; p--) {
      const best = rows.map((r, row) => ({ row, rank: r.ranks[p] })).filter((e) => e.rank != null).sort((a, b) => a.rank! - b.rank!)[0];
      if (best) return { row: best.row, period: p };
    }
    return null;
  };
  const stop = valid(cursor) ? cursor! : firstPoint();
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const keyOf = (at: At) => `${at.row}:${at.period}`;
  const step = (at: At, key: string): At | null => {
    const r = rows[at.row];
    if (key === "ArrowLeft" || key === "ArrowRight") {
      const dir = key === "ArrowLeft" ? -1 : 1;
      for (let p = at.period + dir; p >= 0 && p < n; p += dir) if (r.ranks[p] !== null) return { row: at.row, period: p };
      return null;
    }
    if (key === "Home" || key === "End") {
      const list = r.ranks.map((v, p) => (v === null ? -1 : p)).filter((p) => p >= 0);
      const p = key === "Home" ? list[0] : list[list.length - 1];
      return p === undefined ? null : { row: at.row, period: p };
    }
    if (key === "ArrowUp" || key === "ArrowDown") {
      const here = r.ranks[at.period]!;
      const others = rows.map((o, row) => ({ row, rank: o.ranks[at.period] })).filter((e) => e.rank != null && e.row !== at.row);
      const pick = key === "ArrowUp"
        ? others.filter((e) => e.rank! <= here).sort((a, b) => b.rank! - a.rank! || b.row - a.row).find((e) => e.rank! < here || e.row < at.row)
        : others.filter((e) => e.rank! >= here).sort((a, b) => a.rank! - b.rank! || a.row - b.row).find((e) => e.rank! > here || e.row > at.row);
      return pick ? { row: pick.row, period: at.period } : null;
    }
    return null;
  };
  const onPointKey = (e: KeyboardEvent<HTMLButtonElement>, at: At) => {
    if (e.key === "Escape") {
      if (pinned !== null) {
        e.preventDefault();
        setPinned(null);
      }
      return;
    }
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const next = step(at, e.key);
    if (next) buttons.current.get(keyOf(next))?.focus();
  };

  const pointName = (r: Row, p: number) => {
    const rank = r.ranks[p]!;
    return `${r.name}, ${periodLabel(periods[p], p)}: ${fillLabel(text.rank, { rank })}, ${moved(text, plural, bumpChange(r.ranks[p - 1], rank))}`;
  };
  const summary = empty
    ? `${name}. ${text.empty}.`
    : `${fillLabel(text.range, { name, from: periodLabel(periods[0], 0), to: periodLabel(periods[n - 1], n - 1) })} ${rows
        .map((r) => {
          const known = r.ranks.map((v, p) => ({ v, p })).filter((e) => e.v !== null);
          if (!known.length) return `${r.name}: ${text.noRanks}`;
          const a = known[0];
          const b = known[known.length - 1];
          return `${r.name}: ${a.p === b.p ? fillLabel(text.rank, { rank: a.v! }) : fillLabel(text.ranFrom, { from: a.v!, to: b.v! })}`;
        })
        .join("; ")}.`;

  // Tooltip beside the point under the pointer or in focus.
  const [tipAt, setTipAt] = useState<At | null>(null);
  const tipShown = valid(tipAt) ? tipAt : null;
  const tipRef = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState({ w: 176, h: 84 });
  useLayoutEffect(() => {
    const el = tipRef.current;
    if (el && el.offsetWidth > 0 && (el.offsetWidth !== tip.w || el.offsetHeight !== tip.h)) setTip({ w: el.offsetWidth, h: el.offsetHeight });
  }, [tipShown?.row, tipShown?.period, tip.w, tip.h]);
  let tipLeft = 0;
  let tipTop = 0;
  if (tipShown) {
    const px = x(tipShown.period);
    const py = y(rows[tipShown.row].ranks[tipShown.period]!);
    tipLeft = clamp(px - tip.w / 2, 0, Math.max(0, plotW - tip.w));
    tipTop = py - 18 - tip.h >= -8 ? py - 18 - tip.h : py + 18;
  }

  const fade = (who: string) => (lit !== null && lit !== who ? 0.2 : 1);
  const fadeT = { duration: reduce ? 0 : durations.fast, ease: easings.out };
  const move = reduce ? { duration: 0 } : springs.glide;

  return (
    <div {...rest} className={`flex w-full min-w-0 flex-col gap-4 ${className}`}>
      {(title || description) && (
        <div className="min-w-0">
          {title && <p className="truncate text-body-lg font-medium leading-5 tracking-[-0.01em] text-ink">{title}</p>}
          {description && <p className="mt-0.5 text-label leading-5 text-ink-muted">{description}</p>}
        </div>
      )}
      <div ref={boxRef} className="min-w-0 [contain:inline-size]">
        {empty ? (
          <p role="img" aria-label={summary} className="grid min-h-40 place-items-center text-label text-ink-muted">
            <span aria-hidden>{text.empty}</span>
          </p>
        ) : (
          <div className="-m-2 overflow-x-auto overflow-y-hidden p-2">
            <div className="relative" style={{ width: plotW, height: total }} onPointerLeave={() => setHovered(null)}>
              <svg role="img" aria-label={summary} width={plotW} height={total} className="absolute inset-0 block overflow-visible [direction:ltr]">
                <defs>
                  <clipPath id={`${uid}-clip`}>
                    <motion.rect
                      x={0}
                      y={-20}
                      height={total + 40}
                      initial={{ width: 0 }}
                      animate={{ width: shown ? plotW : 0 }}
                      transition={reduce ? { duration: 0 } : { duration: 0.6, ease: easings.out }}
                    />
                  </clipPath>
                </defs>
                {ranks.map((rank) => (
                  <line key={rank} x1={LEFT} x2={LEFT + span} y1={y(rank)} y2={y(rank)} stroke="var(--kiln-line)" strokeDasharray="2 5" />
                ))}
                {periods.map((p, i) =>
                  (n - 1 - i) % axis.stride === 0 ? (
                    <text
                      key={`${p}-${i}`}
                      x={x(i)}
                      y={total - 10}
                      textAnchor={n > 1 && axis.stride > 1 && i === n - 1 ? "end" : n > 1 && axis.stride > 1 && i === 0 ? "start" : "middle"}
                      className="fill-ink-muted text-caption"
                    >
                      {axis.fit(p)}
                    </text>
                  ) : null,
                )}
                <g clipPath={`url(#${uid}-clip)`} fill="none">
                  {rows.map((r) => (
                    <motion.g key={r.key} initial={false} animate={{ opacity: fade(r.name) }} transition={fadeT} onPointerEnter={() => setHovered(r.name)}>
                      <motion.path initial={false} animate={{ d: bumpPath(pointsOf(r)) }} transition={move} stroke={r.color} strokeWidth={2.5} strokeLinecap="round" />
                      <path d={bumpPath(pointsOf(r))} stroke="transparent" strokeWidth={14} />
                    </motion.g>
                  ))}
                </g>
                {endLabels && rows.map((r) => {
                  const p = lastAt(r);
                  if (p < 0) return null;
                  const room = right - 22;
                  const chars = Math.max(3, Math.floor(room / 6.6));
                  const text = r.name.length > chars ? `${r.name.slice(0, chars - 1).trimEnd()}…` : r.name;
                  return (
                    <motion.g key={r.key} initial={false} animate={{ x: x(p) + 20, y: y(r.ranks[p]!), opacity: fade(r.name) }} transition={{ x: move, y: move, opacity: fadeT }}>
                      <text dominantBaseline="central" className={`text-caption ${lit === r.name ? "fill-ink font-medium" : "fill-ink-muted"}`}>
                        {text}
                      </text>
                    </motion.g>
                  );
                })}
              </svg>

              <div role="group" aria-label={fillLabel(text.points, { name })} className="pointer-events-none absolute inset-0">
                {rows.map((r, row) =>
                  r.ranks.map((rank, p) => {
                    if (rank === null) return null;
                    const at = { row, period: p };
                    return (
                      <motion.button
                        key={`${r.key}:${p}`}
                        type="button"
                        ref={(el: HTMLButtonElement | null) => {
                          if (el) buttons.current.set(keyOf(at), el);
                          else buttons.current.delete(keyOf(at));
                        }}
                        tabIndex={stop && stop.row === row && stop.period === p ? 0 : -1}
                        aria-label={pointName(r, p)}
                        aria-pressed={pinned === r.name}
                        onClick={() => toggle(r.name)}
                        onKeyDown={(e) => onPointKey(e, at)}
                        onFocus={() => {
                          setCursor(at);
                          setFocused(at);
                          setTipAt(at);
                        }}
                        onBlur={() => {
                          setFocused(null);
                          setTipAt(null);
                        }}
                        onPointerEnter={() => {
                          setHovered(r.name);
                          setTipAt(at);
                        }}
                        onPointerLeave={() => setTipAt((was) => (was && was.row === row && was.period === p && document.activeElement !== buttons.current.get(keyOf(at)) ? null : was))}
                        initial={{ x: x(p) - 14, y: y(rank) - 14, scale: 0.6, opacity: 0 }}
                        animate={shown ? { x: x(p) - 14, y: y(rank) - 14, scale: 1, opacity: fade(r.name) } : undefined}
                        transition={reduce ? { duration: 0 } : { x: move, y: move, scale: { ...springs.snap, delay: Math.min(p, 10) * 0.03 }, opacity: fadeT }}
                        className={`pointer-events-auto absolute left-0 top-0 grid size-7 place-items-center rounded-full ${ring}`}
                      >
                        <span
                          aria-hidden
                          className={`grid size-[22px] place-items-center rounded-full border-2 bg-panel text-caption font-medium leading-none tabular-nums text-ink transition-shadow ${pinned === r.name ? "shadow-floating" : ""}`}
                          style={{ borderColor: r.color }}
                        >
                          {rank}
                        </span>
                      </motion.button>
                    );
                  }),
                )}
              </div>

              <AnimatePresence>
                {tipShown && (
                  <motion.div
                    key="tip"
                    ref={tipRef}
                    aria-hidden
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: reduce ? 0 : 0.12 }}
                    style={{ left: tipLeft, top: tipTop }}
                    className="pointer-events-none absolute z-10 w-max min-w-[160px] max-w-[240px] rounded-control-sm bg-contrast p-3 shadow-floating"
                  >
                    <BumpChartTip row={rows[tipShown.row]} period={tipShown.period} periods={periods} periodLabel={periodLabel} text={text} plural={plural} />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        )}
      </div>

      {legend && !empty && (
        <div role="group" aria-label={fillLabel(text.series, { name })} className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,208px),1fr))] gap-x-3 gap-y-1">
          {rows.map((r) => {
            const p = lastAt(r);
            let first = -1;
            for (let i = 0; i < n; i++) if (r.ranks[i] !== null) { first = i; break; }
            const gain = p >= 0 && first >= 0 && p !== first ? bumpChange(r.ranks[first], r.ranks[p]) : null;
            return (
              <button
                key={r.key}
                type="button"
                aria-pressed={pinned === r.name}
                aria-label={`${r.name}: ${p >= 0 ? fillLabel(text.rank, { rank: r.ranks[p]! }) : text.noRank}${gain !== null ? `, ${fillLabel(text.since, { change: moved(text, plural, gain), category: periodLabel(periods[first], first) })}` : ""}`}
                onClick={() => toggle(r.name)}
                onPointerEnter={() => setHovered(r.name)}
                onPointerLeave={() => setHovered(null)}
                onKeyDown={(e) => {
                  if (e.key === "Escape" && pinned !== null) {
                    e.preventDefault();
                    setPinned(null);
                  }
                }}
                className={`flex min-h-8 min-w-0 items-center gap-2 rounded-control-sm px-2.5 text-start text-label leading-5 transition-[opacity,background-color] duration-150 ${pinned === r.name ? "bg-tint" : "hover:bg-tint"} ${lit !== null && lit !== r.name ? "opacity-50" : ""} ${ring}`}
              >
                <span aria-hidden className="h-0.5 w-3 shrink-0 rounded-full" style={{ background: r.color, boxShadow: `0 0 0 1px ${r.color}` }} />
                <span className="min-w-0 flex-1 wrap-anywhere text-ink">{r.name}</span>
                <span className="tabular-nums text-ink">{p >= 0 ? `#${r.ranks[p]}` : "–"}</span>
                <span className="inline-flex min-w-7 items-center justify-end gap-0.5 text-caption tabular-nums text-ink-muted">
                  {gain === null || gain === 0 ? (
                    "–"
                  ) : (
                    <>
                      {gain > 0 ? <ArrowUp aria-hidden className="size-3" strokeWidth={2} /> : <ArrowDown aria-hidden className="size-3" strokeWidth={2} />}
                      {Math.abs(gain)}
                    </>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {!empty && (
        <div className="sr-only">
          <table>
            <caption>{fillLabel(text.table, { name })}</caption>
            <thead>
              <tr>
                <th scope="col">{text.seriesColumn}</th>
                {periods.map((p, i) => (
                  <th key={`${p}-${i}`} scope="col">
                    {periodLabel(p, i)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key}>
                  <th scope="row">{r.name}</th>
                  {r.ranks.map((rank, i) => (
                    <td key={i}>{rank ?? text.noRank}</td>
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

function BumpChartTip({ row, period, periods, periodLabel, text, plural }: { row: Row; period: number; periods: string[]; periodLabel: (p: string, i: number) => string; text: BumpChartLabels; plural: Intl.PluralRules }) {
  const rank = row.ranks[period]!;
  const before = row.ranks[period - 1];
  const change = bumpChange(before, rank);
  return (
    <>
      <p className={`flex items-center justify-between gap-4 text-caption font-medium leading-4 ${tipMuted}`}>
        <span className="truncate">{row.name}</span>
        <span className="shrink-0">{periodLabel(periods[period], period)}</span>
      </p>
      <p className="mt-1.5 flex items-baseline justify-between gap-4">
        <span className="text-title-sm font-medium leading-6 tabular-nums text-on-contrast">#{rank}</span>
        <span className="text-caption leading-4 text-on-contrast">{moved(text, plural, change).replace(/^./, (c) => c.toUpperCase())}</span>
      </p>
      {before != null && (
        <p className={`mt-0.5 text-caption leading-4 ${tipMuted}`}>
          {fillLabel(text.previously, { rank: before, category: periodLabel(periods[period - 1], period - 1) })}
        </p>
      )}
    </>
  );
}
