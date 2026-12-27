/*!
 * Kiln · Porcelain · Waffle chart
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/waffle-chart/waffle-chart.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities instead of the CSS module; Kiln's API (slices like Donut chart's, format,
 * locale, title, active / defaultActive / onActiveChange by index, with a click that pins like Donut chart); the legend
 * is the keyboard route, and focusing a group shows its tooltip on the grid; a role="img" summary and a hidden table;
 * the shared reduced-motion hook and motion tokens.
 */
"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { AnimatePresence, animate, motion, useInView } from "motion/react";
import { chartKey, useClearOnTapAway } from "../../../../core/charts-flow.js";
import { fillLabel } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";

export interface WaffleChartSlice {
  /** Legend, tooltip and table name, e.g. "Wind and solar". */
  label: string;
  /** The raw amount; shares come from the total. Negative values count as zero. */
  value: number;
  /** Any CSS color, e.g. "var(--kiln-viz-2)". Defaults to Kiln's data colours, viz-1 to viz-5, in order. */
  color?: string;
}

/** Every word Waffle chart writes or reads out. `{name}`, `{count}` and the rest are filled in. */
export const waffleChartLabels = {
  /** The chart's name when it has no `title` or `label`. */
  chart: "Waffle chart",
  /** Shown in place of the grid when the total is zero. */
  empty: "No data yet",
  /** Opens the summary read by screen readers. */
  grid: "{name}, {count} cells.",
  /** A slice's cells, read after its share. */
  cells: "{cells} of {count} cells",
  /** Names the legend. */
  slices: "{name}: slices",
  /** Heads the data table's columns. */
  sliceColumn: "Slice",
  valueColumn: "Value",
  shareColumn: "Share",
  cellsColumn: "Cells",
};

export type WaffleChartLabels = typeof waffleChartLabels;

export interface WaffleChartProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** The parts of the whole, in fill order: the first fills from the bottom-left corner, column by column. */
  slices: WaffleChartSlice[];
  /** Grid rows, e.g. 10 (default 10). rows × columns cells make the whole, so 10 × 10 is one cell per percent. */
  rows?: number;
  /** Grid columns, e.g. 10 (default 10). */
  columns?: number;
  /** Formats the raw values in the tooltip and table, e.g. (v) => `${v} TWh`. */
  format?: (value: number) => string;
  /** Decimal places for the shares, e.g. 1 (default 0). */
  decimals?: number;
  /** The slice in focus (index): its cells stay bright and the rest dim. Hovering or focusing a legend row sets it too; clicking pins it. */
  active?: number | null;
  /** The slice in focus at first (uncontrolled). */
  defaultActive?: number | null;
  /** Called with the slice in focus, or null when none is. */
  onActiveChange?: (index: number | null) => void;
  /** Names the chart for screen readers, e.g. "Electricity by source, 2026". Defaults to the title. */
  label?: string;
  /** Heading above the chart, e.g. "Electricity by source". */
  title?: string;
  /** Line under the title, e.g. "Share of generation · 2026". */
  description?: string;
  /** The list of slices with their shares, beside or under the grid (default true). */
  legend?: boolean;
  /** Locale for the default number and percent formats, e.g. "de-DE" (default "en-US"). */
  locale?: string;
  /** Replaces any of the words the chart writes, e.g. `{ empty: "No rain this month" }`. */
  labels?: Partial<WaffleChartLabels>;
}

// Kiln's data colours in a fixed order: the signal colour, then four muted hues (--kiln-viz-1 to --kiln-viz-5).
const PALETTE = ["var(--kiln-viz-1)", "var(--kiln-viz-2)", "var(--kiln-viz-3)", "var(--kiln-viz-4)", "var(--kiln-viz-5)"];
/** A second, colour-free channel: after the first slice, slices cycle through square, round and framed cells. */
const SHAPES = ["square", "round", "framed"] as const;
type CellShape = (typeof SHAPES)[number];
const GAP = 3;
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";
const tipMuted = "text-[color-mix(in_srgb,var(--kiln-on-contrast)_64%,transparent)]";
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

type Cell = { id: number; slice: number | null; slot: number };

const keyAt = chartKey;

/** Whole cells per slice by largest remainder, so the counts always add up to the grid. */
function allocate(values: number[], cells: number): number[] {
  const total = values.reduce((a, v) => a + v, 0);
  if (total <= 0) return values.map(() => 0);
  const exact = values.map((v) => (v / total) * cells);
  const counts = exact.map(Math.floor);
  let left = cells - counts.reduce((a, c) => a + c, 0);
  const order = exact.map((v, i) => ({ i, rest: v - Math.floor(v) })).sort((a, b) => b.rest - a.rest);
  for (let k = 0; left > 0 && k < order.length; k++, left--) counts[order[k].i]++;
  return counts;
}

/**
 * Hands cells to slices while moving as few as possible: each slice keeps the cells it had, spare cells join the
 * slices that grew, and every block takes its cells in their old order, so paths never cross.
 */
function reassign(previous: Cell[], counts: number[]): Cell[] {
  const bySlot = [...previous].sort((a, b) => a.slot - b.slot);
  const kept = new Map<number, Cell[]>();
  const pool: Cell[] = [];
  for (const cell of bySlot) {
    const list = cell.slice !== null ? (kept.get(cell.slice) ?? []) : [];
    if (cell.slice !== null && list.length < (counts[cell.slice] ?? 0)) {
      list.push(cell);
      kept.set(cell.slice, list);
    } else pool.push(cell);
  }
  const next: Cell[] = [];
  let slot = 0;
  counts.forEach((count, i) => {
    const own = kept.get(i) ?? [];
    while (own.length < count && pool.length) own.push(pool.shift()!);
    own.sort((a, b) => a.slot - b.slot).forEach((cell) => next.push({ id: cell.id, slice: i, slot: slot++ }));
  });
  pool.forEach((cell) => next.push({ id: cell.id, slice: null, slot: slot++ }));
  return next.sort((a, b) => a.id - b.id);
}

/** A share that counts to each new value. */
function Rolling({ value, format, reduce }: { value: number; format: (v: number) => string; reduce: boolean }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (reduce) {
      from.current = value;
      return;
    }
    const controls = animate(from.current, value, {
      duration: 0.6,
      ease: easings.out,
      onUpdate: (v) => {
        from.current = v;
        setShown(v);
      },
    });
    return () => controls.stop();
  }, [value, reduce]);
  return <>{format(reduce ? value : shown)}</>;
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

/** How a cell of a given shape is painted: a filled square, a dot, or a frame. */
function cellStyle(shape: CellShape, color: string): CSSProperties {
  if (shape === "framed") return { background: "transparent", boxShadow: `inset 0 0 0 2px ${color}` };
  return { background: color };
}

/** A unit chart: a grid of cells (10 × 10 by default) in which each slice fills its share, so parts of a whole read as countable squares. */
export function WaffleChart({
  slices,
  rows = 10,
  columns = 10,
  format,
  decimals = 0,
  active: activeProp,
  defaultActive = null,
  onActiveChange,
  label,
  title,
  description,
  legend = true,
  locale = "en-US",
  labels,
  className = "",
  ...rest
}: WaffleChartProps) {
  const reduce = useReduceMotion();
  const [gridRef, side] = useWidth(220);
  const inView = useInView(gridRef, { once: true, amount: 0.35 });
  const fmt = useMemo(() => format ?? ((v: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(v)), [format, locale]);
  const text = { ...waffleChartLabels, ...labels };
  const name = label ?? title ?? text.chart;
  const rowCount = Math.max(1, Math.round(rows));
  const colCount = Math.max(1, Math.round(columns));
  const count = rowCount * colCount;
  const values = slices.map((s) => (Number.isFinite(s.value) ? Math.max(0, s.value) : 0));
  const total = values.reduce((a, v) => a + v, 0);
  const empty = slices.length === 0 || total <= 0;
  const names = slices.map((s) => s.label);
  const keys = names.map((_, i) => keyAt(names, i));
  const share = (i: number) => (total > 0 ? (values[i] / total) * 100 : 0);
  const colorOf = (i: number) => slices[i]?.color ?? PALETTE[i % PALETTE.length];
  const shapeOf = (i: number): CellShape => (i <= 0 ? "square" : SHAPES[(i - 1) % SHAPES.length]);

  // Cells are persistent: each data change reassigns them, so they travel to their new block instead of repainting.
  const signature = `${count}|${values.join(",")}`;
  const counts = useMemo(() => allocate(values, count), [signature]); // eslint-disable-line react-hooks/exhaustive-deps
  const [layout, setLayout] = useState(() => ({
    cells: reassign(
      Array.from({ length: count }, (_, id) => ({ id, slice: null, slot: id })),
      counts,
    ),
    moved: new Set<number>(),
    seen: signature,
    version: 0,
  }));
  if (layout.seen !== signature) {
    const base = Array.from({ length: count }, (_, id) => layout.cells[id] ?? { id, slice: null, slot: id });
    const next = reassign(base, counts);
    setLayout({
      cells: next,
      moved: new Set(next.filter((c) => base[c.id].slot !== c.slot || base[c.id].slice !== c.slice).map((c) => c.id)),
      seen: signature,
      version: layout.version + 1,
    });
  }
  const { cells, moved, version } = layout;

  // The slice in focus: the pointer's cell first, then a legend row under the pointer or keyboard, then the pinned one.
  const [own, setOwn] = useState<number | null>(defaultActive);
  const pinnedRaw = activeProp === undefined ? own : activeProp;
  const pinned = pinnedRaw !== null && pinnedRaw >= 0 && pinnedRaw < slices.length ? pinnedRaw : null;
  const pin = (i: number | null) => {
    if (activeProp === undefined) setOwn(i);
    onActiveChange?.(i);
  };
  const [pointer, setPointer] = useState<{ slice: number; slot: number } | null>(null);
  useClearOnTapAway(gridRef, pointer !== null, () => setPointer(null));
  const [preview, setPreview] = useState<{ slice: number; keyboard: boolean } | null>(null);
  const focusSlice = pointer?.slice ?? preview?.slice ?? pinned;
  const active = focusSlice !== null && focusSlice < slices.length && counts[focusSlice] > 0 ? focusSlice : null;
  // The tooltip follows the pointer's cell, or sits on the middle of a group focused from the legend.
  const tipSlot = pointer ? pointer.slot : preview?.keyboard && active !== null ? counts.slice(0, active).reduce((a, c) => a + c, 0) + Math.floor((counts[active] - 1) / 2) : null;
  const tipSlice = pointer ? pointer.slice : tipSlot !== null ? active : null;

  const size = Math.max(0, (Math.min(side, 300) - GAP * (colCount - 1)) / colCount);
  const gridW = size * colCount + GAP * (colCount - 1);
  const gridH = size * rowCount + GAP * (rowCount - 1);
  // Column by column from the bottom-left corner, like a glass filling up.
  const place = (slot: number) => ({ x: Math.round(Math.floor(slot / rowCount) * (size + GAP) * 100) / 100, y: Math.round((rowCount - 1 - (slot % rowCount)) * (size + GAP) * 100) / 100 });

  const slotAt = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    if (!size) return null;
    const col = Math.floor((e.clientX - box.left) / (size + GAP));
    const row = Math.floor((e.clientY - box.top) / (size + GAP));
    if (col < 0 || col >= colCount || row < 0 || row >= rowCount) return null;
    const slot = col * rowCount + (rowCount - 1 - row);
    const cell = cells.find((c) => c.slot === slot);
    return cell?.slice != null ? { slice: cell.slice, slot } : null;
  };

  // Tooltip above the cell, below it near the top edge, kept inside the grid's box.
  const tipRef = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState({ w: 168, h: 56 });
  useLayoutEffect(() => {
    const el = tipRef.current;
    if (!el) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    if ((w && w !== tip.w) || (h && h !== tip.h)) setTip({ w: w || tip.w, h: h || tip.h });
  }, [tipSlot, tip]);
  let tipLeft = 0;
  let tipTop = 0;
  if (tipSlot !== null) {
    const { x, y } = place(tipSlot);
    tipLeft = clamp(x + size / 2 - tip.w / 2, Math.min(0, gridW - tip.w), Math.max(0, gridW - tip.w));
    tipTop = y - tip.h - 8 >= -tip.h / 2 ? y - tip.h - 8 : y + size + 8;
  }

  const legendButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const onLegendKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const n = slices.length;
    const to = e.key === "ArrowDown" || e.key === "ArrowRight" ? i + 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
    if (to !== null) {
      e.preventDefault();
      legendButtons.current[(to + n) % n]?.focus();
    } else if (e.key === "Escape" && (preview !== null || pinned !== null)) {
      e.preventDefault();
      setPreview(null);
      if (pinned !== null) pin(null);
    }
  };

  const percent = useMemo(() => {
    const f = new Intl.NumberFormat(locale, { style: "percent", minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    return (v: number) => f.format(v / 100);
  }, [locale, decimals]);
  const num = (v: number) => v.toLocaleString(locale);
  const pct = (i: number) => percent(share(i));
  const summary = empty ? `${name}. ${text.empty}.` : `${fillLabel(text.grid, { name, count: num(count) })} ${slices.map((s, i) => `${s.label} ${pct(i)}`).join(", ")}.`;
  const shown = inView || reduce;

  return (
    <div {...rest} className={`@container w-full min-w-0 ${className}`}>
      {(title || description) && (
        <div className="mb-4 min-w-0">
          {title && <p className="truncate text-body-lg font-medium leading-5 tracking-[-0.01em] text-ink">{title}</p>}
          {description && <p className="mt-0.5 truncate text-label leading-5 text-ink-muted">{description}</p>}
        </div>
      )}
      {/* Stacked, the legend keeps to the grid's width (300 px at most) instead of pushing the shares to the far edge. */}
      <div
        className={`grid min-w-0 items-center gap-6 ${legend && !empty ? "mx-auto max-w-[300px] @[22rem]:max-w-none @[22rem]:grid-cols-[minmax(0,11rem)_minmax(0,1fr)] @[40rem]:grid-cols-[minmax(0,14.5rem)_minmax(0,1fr)]" : ""}`}
      >
        <div ref={gridRef} className="relative w-full min-w-0">
          {empty ? (
            <p className="grid min-h-40 place-items-center text-label text-ink-muted">{text.empty}</p>
          ) : (
            <div
              role="img"
              aria-label={summary}
              className="relative mx-auto touch-pan-y select-none"
              style={{ width: gridW, height: gridH }}
              onPointerMove={(e) => {
                if (e.pointerType === "mouse" || e.buttons) setPointer(slotAt(e));
              }}
              onPointerDown={(e) => {
                if (e.pointerType !== "mouse") setPointer(slotAt(e));
              }}
              onPointerLeave={(e) => e.pointerType === "mouse" && setPointer(null)}
              onPointerCancel={() => setPointer(null)}
            >
              {size > 0 &&
                cells.map((cell) => {
                  const { x, y } = place(cell.slot);
                  const travel = moved.has(cell.id) && !reduce;
                  const delay = reduce ? 0 : Math.round((cell.slot / count) * 320) / 1000;
                  const slice = cell.slice;
                  const on = slice !== null && slice === active;
                  const dim = active !== null && !on;
                  const shape = slice === null ? "square" : shapeOf(slice);
                  const color = slice === null ? "transparent" : colorOf(slice);
                  const cursor = pointer?.slot === cell.slot;
                  return (
                    <motion.span
                      key={cell.id}
                      aria-hidden
                      className={`absolute top-0 left-0 ${shape === "round" ? "rounded-full" : "rounded-mini"}`}
                      style={{
                        width: size,
                        height: size,
                        ...cellStyle(shape, color),
                        // The active group gets a thin ink edge, so a pale slice still stands out from the dimmed ones.
                        ...(on && shape !== "framed" ? { boxShadow: "inset 0 0 0 1.5px color-mix(in srgb, var(--kiln-ink) 34%, transparent)" } : {}),
                        ...(cursor ? { boxShadow: `${shape === "framed" ? `inset 0 0 0 2px ${color}, ` : ""}0 0 0 2px var(--kiln-panel), 0 0 0 3.5px var(--kiln-ink)` } : {}),
                        transition: reduce ? undefined : `background-color 300ms ease ${delay}s, box-shadow 300ms ease ${delay}s`,
                      }}
                      initial={reduce ? false : { x, y, scale: 0.4, opacity: 0 }}
                      animate={
                        shown
                          ? {
                              x,
                              y,
                              // A travelling cell dips while it flies (the tiny version term restarts the dip for each new dataset).
                              scale: travel ? [1, 0.62 + (version % 2) * 0.001, 1] : 1,
                              opacity: slice === null ? 0 : dim ? 0.26 : 1,
                            }
                          : { x, y, scale: 0.4, opacity: 0 }
                      }
                      transition={
                        reduce
                          ? { duration: 0 }
                          : {
                              x: { ...springs.glide, delay },
                              y: { ...springs.glide, delay },
                              scale: travel ? { duration: 0.62, times: [0, 0.42, 1], ease: easings.inOut, delay } : { ...springs.snap, delay: delay * 0.6 },
                              opacity: dim || on ? { duration: durations.fast } : { duration: durations.base, ease: easings.out, delay: delay * 0.6 },
                            }
                      }
                    />
                  );
                })}

              <AnimatePresence>
                {tipSlot !== null && tipSlice !== null && (
                  <motion.div
                    key="tip"
                    ref={tipRef}
                    aria-hidden
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1, left: tipLeft, top: tipTop }}
                    exit={{ opacity: 0 }}
                    transition={reduce ? { duration: 0 } : { opacity: { duration: 0.12 }, left: springs.snap, top: springs.snap }}
                    style={{ left: tipLeft, top: tipTop }}
                    className="pointer-events-none absolute z-10 w-max min-w-[152px] rounded-control-sm bg-contrast px-3 py-2 shadow-floating"
                  >
                    <p className="flex items-center gap-2 text-label leading-5">
                      <span aria-hidden className={`size-2.5 shrink-0 ${shapeOf(tipSlice) === "round" ? "rounded-full" : "rounded-micro"}`} style={cellStyle(shapeOf(tipSlice), colorOf(tipSlice))} />
                      <span className={`min-w-0 flex-1 truncate ${tipMuted}`}>{slices[tipSlice].label}</span>
                      <span className="ms-2 font-medium tabular-nums text-on-contrast">{pct(tipSlice)}</span>
                    </p>
                    <p className={`ms-[18px] text-caption leading-4 tabular-nums ${tipMuted}`}>{fmt(values[tipSlice])}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>

        {legend && !empty && (
          <ul aria-label={fillLabel(text.slices, { name })} className="flex min-w-0 flex-col gap-0.5" onPointerLeave={() => setPreview(null)}>
            {slices.map((s, i) => {
              const on = active === i;
              const shape = shapeOf(i);
              return (
                <li key={keys[i]} className="min-w-0">
                  <button
                    ref={(el) => {
                      legendButtons.current[i] = el;
                    }}
                    type="button"
                    aria-pressed={pinned === i}
                    aria-label={`${s.label}: ${pct(i)}, ${fmt(values[i])}, ${fillLabel(text.cells, { cells: num(counts[i]), count: num(count) })}`}
                    onClick={() => pin(pinned === i ? null : i)}
                    onPointerEnter={(e) => e.pointerType === "mouse" && setPreview({ slice: i, keyboard: false })}
                    onFocus={(e) => setPreview({ slice: i, keyboard: e.currentTarget.matches(":focus-visible") })}
                    onBlur={() => setPreview(null)}
                    onKeyDown={(e) => onLegendKey(e, i)}
                    className={`flex min-h-9 w-full min-w-0 items-center gap-2.5 rounded-control-xs px-2.5 py-1.5 text-start text-label leading-5 transition-[color,background-color,opacity] duration-150 ${ring} ${
                      on ? "bg-[color-mix(in_srgb,var(--kiln-ink)_5%,transparent)] text-ink" : "text-ink-muted hover:text-ink"
                    } ${active !== null && !on ? "opacity-60" : ""}`}
                  >
                    <span aria-hidden className={`size-2.5 shrink-0 ${shape === "round" ? "rounded-full" : "rounded-micro"}`} style={cellStyle(shape, colorOf(i))} />
                    <span className="min-w-0 flex-1 break-words">{s.label}</span>
                    <span aria-hidden className="shrink-0 text-body font-medium tabular-nums text-ink">
                      <Rolling value={share(i)} format={percent} reduce={reduce} />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {!empty && (
        <div className="sr-only">
          <table>
            <caption>{name}</caption>
            <thead>
              <tr>
                <th scope="col">{text.sliceColumn}</th>
                <th scope="col">{text.valueColumn}</th>
                <th scope="col">{text.shareColumn}</th>
                <th scope="col">{text.cellsColumn}</th>
              </tr>
            </thead>
            <tbody>
              {slices.map((s, i) => (
                <tr key={keys[i]}>
                  <th scope="row">{s.label}</th>
                  <td>{fmt(values[i])}</td>
                  <td>{pct(i)}</td>
                  <td>{num(counts[i])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
