/*!
 * Kiln · Porcelain · Pie chart
 * Ported from Panelo UI (https://github.com/raycanvas-ai/paneloui), components/panelo/blocks/charts/pie-chart.tsx @ e619cf0.
 * Copyright (c) 2026 Raycanvas. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from UI Stacks (https://github.com/nazmijavier/uistacks), components/charts/donut-chart.tsx @ 71248f2, by way of
 * Kiln's Donut chart. Copyright (c) 2026 UI Stacks (Meya Lab).
 * Changed for Kiln: tokens and utilities; Donut chart's API (slices, format, an active slice you can control, a click
 * that pins it) and, as `variant="donut"`, its ring with the total or the picked slice counting in the middle; ink steps
 * that skip the band where neither text colour reads, so every percentage keeps 4.5:1 in Light and Dark; thin slices get
 * smaller corners and no label instead of swelling over their neighbours; the legend rows as toggle buttons reached
 * with the arrow keys, Escape to let go; the other slices fade and hide their numbers while one is lifted; slices
 * settle in once in view; a summary for screen readers; every word replaceable; the shared reduced-motion hook.
 */
"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type KeyboardEvent } from "react";
import { animate, motion, useInView } from "motion/react";
import { useMergedRefs } from "../../../../core/refs.js";
import { chartKey } from "../../../../core/charts-flow.js";
import { fillLabel } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { pieAt, pieShades, pieWedge } from "../../../../core/charts-cards.js";

export interface PieChartSlice {
  /** Legend and tooltip name, e.g. "Rain". */
  label: string;
  /** Its amount; slices share the whole by value, e.g. 24.4. */
  value: number;
}

/** Every word Pie chart shows or reads out. `{name}`, `{total}` and the rest are filled in. */
export const pieChartLabels = {
  /** Under the total in the donut's middle while no slice is picked. */
  total: "Total",
  /** Shown in place of the chart when no slice has a value. */
  empty: "No data yet",
  /** Names the legend list. */
  slices: "{name}: slices",
  /** Read after a legend row's name. */
  hint: "Press to keep this slice lifted. Arrow keys move between slices.",
  /** The chart's name when it has no `title` or `label`. */
  chart: "Pie chart",
};

export type PieChartLabels = typeof pieChartLabels;

export interface PieChartProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** Two to six slices, in the order they run clockwise from twelve o'clock. */
  slices: PieChartSlice[];
  /** A full pie with each share printed on its slice (default), or a ring with the total in the middle. */
  variant?: "pie" | "donut";
  /** Heading above the chart, e.g. "Where the rain fell". */
  title?: string;
  /** Under the title, e.g. "Severn catchment, November 2026". */
  description?: string;
  /** Names the chart for screen readers, e.g. "Rainfall by sub-catchment, November 2026". Defaults to the title. */
  label?: string;
  /** Formats the values in the legend and the middle, e.g. (v) => `${v} mm`. Default: the locale's number. */
  format?: (value: number) => string;
  /** Prints each slice's share on it (default true; pie only). Slices too thin for the text leave theirs to the legend. */
  values?: boolean;
  /** The lifted slice (index), or null. Hovering or focusing a slice or its legend row sets it; a click pins it. */
  active?: number | null;
  /** The lifted slice at first when uncontrolled, e.g. 0. */
  defaultActive?: number | null;
  /** Called with the lifted slice's index, or null when none is. */
  onActiveChange?: (index: number | null) => void;
  /** The chart's width in px (default 240 for a pie, 184 for a donut); it shrinks to fit a narrow box. */
  size?: number;
  /** The donut's ring width in px (default an eighth of `size`). */
  thickness?: number;
  /** Replaces any of the words the chart writes, e.g. `{ total: "All rain" }`. */
  labels?: Partial<PieChartLabels>;
  /** Locale for the default number format, e.g. "de-DE" (default "en-US"). */
  locale?: string;
}

const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel";
// Mixed with the opposite of ink, which is solid in every theme: over a see-through panel, a slice and its rounded
// outline would show through each other.
const shade = (mix: number) => `color-mix(in oklab, var(--kiln-ink) ${mix}%, var(--kiln-on-contrast))`;
/** The accent with a touch of ink, so the share printed on it reads at every accent hue. */
const ACCENT = "color-mix(in oklab, var(--kiln-viz-1) 88%, var(--kiln-ink))";
const r2 = (v: number) => Math.round(v * 100) / 100;
/** Space between donut slices in px, along the ring, and how much a picked one thickens. */
const RING_GAP = 3;
const GROW = 4;
const keyAt = chartKey;

/** Counts from the last shown number to the new one once `run` is true. */
function Rolling({ value, run, format, reduce }: { value: number; run: boolean; format: (v: number) => string; reduce: boolean }) {
  const [shown, setShown] = useState(reduce ? value : 0);
  const from = useRef(reduce ? value : 0);
  useEffect(() => {
    if (!run) return;
    const controls = animate(from.current, value, {
      duration: reduce ? 0 : 0.6,
      ease: easings.out,
      onUpdate: (v) => {
        from.current = v;
        setShown(v);
      },
    });
    return () => controls.stop();
  }, [value, run, reduce]);
  return <>{format(shown)}</>;
}

export function PieChart({
  slices,
  variant = "pie",
  title,
  description,
  label,
  format,
  values: showValues = true,
  active: activeProp,
  defaultActive = null,
  onActiveChange,
  size: sizeProp,
  thickness: thicknessProp,
  labels,
  locale = "en-US",
  className = "",
  ref: forwarded,
  ...rest
}: PieChartProps) {
  const uid = useId();
  const reduce = useReduceMotion();
  const boxRef = useRef<HTMLDivElement>(null);
  const inView = useInView(boxRef, { once: true, amount: 0.3 });
  const shown = inView || reduce;
  const text = { ...pieChartLabels, ...labels };
  const donut = variant === "donut";
  const size = sizeProp ?? (donut ? 184 : 240);
  const fmt = format ?? ((v: number) => v.toLocaleString(locale));
  const pct = (v: number) => {
    const digits = v >= 10 || v === 0 ? 0 : 1;
    return `${new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(v)}%`;
  };
  const name = label ?? title ?? text.chart;
  const n = slices.length;
  const values = slices.map((s) => (Number.isFinite(s.value) ? Math.max(0, s.value) : 0));
  const total = values.reduce((a, b) => a + b, 0);
  const empty = total <= 0;

  const [raw, setActive] = useControllableState<number | null>(activeProp, defaultActive, onActiveChange);
  const active = !empty && raw !== null && raw >= 0 && raw < n ? raw : null;
  // A click pins a slice: it stays lifted after the pointer or focus leaves, until it is clicked again or Esc.
  const [pinAt, setPin] = useState<number | null>(null);
  const pinned = pinAt !== null && pinAt < n ? pinAt : null;
  const pin = (i: number) => {
    setPin(pinned === i ? null : i);
    setActive(i);
  };

  const radius = size / 2 - 8;
  const geometry = { size, radius, round: size * 0.054, gap: size * 0.03 };
  const mixes = pieShades(values);
  const share = (i: number) => (total > 0 ? (values[i] / total) * 100 : 0);
  const order = [...slices.keys()].sort((a, b) => values[b] - values[a] || a - b);
  // The biggest slice wears the accent, or the one that is picked: one thing to read first, the rest in quiet ink.
  const accent = active ?? order[0];
  const colorOf = (i: number) => (i === accent ? ACCENT : shade(mixes[i]));
  let cursor = 0;
  const wedges = values.map((v, i) => {
    const start = total > 0 ? (cursor / total) * 2 * Math.PI : 0;
    cursor += v;
    const end = total > 0 ? (cursor / total) * 2 * Math.PI : 0;
    const mid = (start + end) / 2;
    const s = share(i) / 100;
    const shape = v > 0 ? pieWedge(start, end, geometry) : { d: "", round: 0 };
    // Small slices carry their label further out, where there is room for it.
    const reach = radius * (s < 0.1 ? 0.74 : s > 0.4 ? 0.5 : 0.64);
    const at = s >= 0.999 ? ([size / 2, size / 2] as const) : pieAt(size, mid, reach);
    // A label shows only where the slice is wider than the text (about 7px a character at 12px, plus the gap).
    const room = s > 0.5 ? Infinity : 2 * reach * Math.sin((end - start) / 2) - geometry.gap;
    const fits = room >= pct(s * 100).length * 7 + 2;
    const lift = pieAt(size, mid, 7);
    return { i, ...shape, at, fits, lift: [r2(lift[0] - size / 2), r2(lift[1] - size / 2)] as const, mix: mixes[i], share: s, start: start / (2 * Math.PI), part: s };
  });
  const summary = empty ? `${name}: ${text.empty}.` : `${name}: ${donut ? `${text.total.toLowerCase()} ${fmt(total)}. ` : ""}${order.map((i) => `${slices[i].label} ${fmt(values[i])}, ${pct(share(i))}`).join("; ")}.`;

  // The donut's ring: one eased sweep from twelve o'clock, every slice drawing its own part of it.
  const thickness = thicknessProp ?? Math.round(size / 8);
  const c = size / 2;
  const ringR = c - thickness / 2 - GROW / 2;
  const ringGap = n > 1 ? RING_GAP / (2 * Math.PI * ringR) : 0;
  const [swept, setSwept] = useState(0);
  useEffect(() => {
    if (!donut || !shown || reduce) return;
    const controls = animate(0, 1, { duration: 1.1, ease: easings.out, delay: 0.08, onUpdate: setSwept });
    return () => controls.stop();
  }, [donut, shown, reduce]);
  const sweep = reduce ? 1 : swept;
  const picked = active !== null ? active : null;

  const rows = useRef<(HTMLButtonElement | null)[]>([]);
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, k: number) => {
    const to = e.key === "ArrowDown" || e.key === "ArrowRight" ? k + 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? k - 1 : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
    if (to !== null) {
      e.preventDefault();
      rows.current[(to + n) % n]?.focus();
    } else if (e.key === "Escape" && (active !== null || pinned !== null)) {
      e.preventDefault();
      setPin(null);
      setActive(null);
    }
  };
  const keys = slices.map((s) => s.label);

  return (
    <div ref={useMergedRefs(boxRef, forwarded)} className={`flex w-full min-w-0 flex-col gap-4 ${className}`} {...rest}>
      {(title || description) && (
        <div className="min-w-0">
          {title && <p className="truncate text-body-lg font-medium leading-5 tracking-[-0.01em] text-ink">{title}</p>}
          {description && <p className="mt-0.5 text-label leading-5 text-ink-muted">{description}</p>}
        </div>
      )}
      <div className="@container">
        <div className="flex flex-col items-center gap-5 @md:flex-row @md:gap-8">
          {empty ? (
            <p role="img" aria-label={summary} className="grid aspect-square w-full shrink-0 place-items-center rounded-full bg-inset text-label leading-5 text-ink-muted" style={{ maxWidth: size }}>
              <span aria-hidden>{text.empty}</span>
            </p>
          ) : donut ? (
            <div className="relative w-full shrink-0" style={{ maxWidth: size }} onPointerLeave={() => setActive(pinned)}>
              <svg role="img" aria-label={summary} viewBox={`0 0 ${size} ${size}`} className="block w-full">
                <circle cx={c} cy={c} r={r2(ringR)} fill="none" stroke="color-mix(in srgb, var(--kiln-ink) 5%, transparent)" strokeWidth={thickness} />
                {wedges.map((w) => {
                  const length = Math.min(w.part, Math.max(0, sweep - w.start)) - (w.part > ringGap * 2 ? ringGap : 0);
                  const on = active === w.i;
                  return (
                    <g key={keyAt(keys, w.i)} transform={`rotate(${r2((w.start + (w.part > ringGap * 2 ? ringGap / 2 : 0)) * 360 - 90)} ${c} ${c})`}>
                      <motion.circle
                        cx={c}
                        cy={c}
                        r={r2(ringR)}
                        fill="none"
                        stroke={colorOf(w.i)}
                        strokeLinecap="butt"
                        style={{ transition: "stroke 160ms ease" }}
                        initial={false}
                        animate={{ pathLength: r2(Math.max(0, length)), strokeWidth: on ? thickness + GROW : thickness, opacity: length > 0 ? 1 : 0 }}
                        transition={{ pathLength: { duration: 0 }, opacity: { duration: 0 }, strokeWidth: reduce ? { duration: 0 } : springs.snap }}
                        onPointerEnter={() => setActive(w.i)}
                        onClick={() => pin(w.i)}
                        className="cursor-pointer"
                      />
                    </g>
                  );
                })}
              </svg>
              <div aria-hidden className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center" style={{ padding: thickness + 8 }}>
                <span className="max-w-full truncate text-title-sm font-medium leading-6 tracking-[-0.02em] text-ink tabular-nums">
                  <Rolling value={picked !== null ? values[picked] : total} run={shown} format={fmt} reduce={reduce} />
                </span>
                <span className="mt-0.5 max-w-full truncate text-caption leading-4 text-ink-muted">{picked !== null ? slices[picked].label : text.total}</span>
                {picked !== null && <span className="text-caption leading-4 text-ink-muted tabular-nums">{pct(share(picked))}</span>}
              </div>
            </div>
          ) : (
            <svg
              viewBox={`0 0 ${size} ${size}`}
              role="img"
              aria-label={summary}
              className="w-full shrink-0 overflow-visible"
              style={{ maxWidth: size }}
              onPointerLeave={() => setActive(pinned)}
            >
              {wedges.map((w, k) => {
                if (!w.d) return null;
                const on = active === w.i;
                const dim = active !== null && !on;
                const fill = colorOf(w.i);
                const printed = showValues && w.fits;
                return (
                  <motion.g
                    key={keyAt(keys, w.i)}
                    data-active={on ? "" : undefined}
                    onPointerEnter={() => setActive(w.i)}
                    onClick={() => pin(w.i)}
                    className="cursor-pointer"
                    style={{ transformOrigin: `${size / 2}px ${size / 2}px` }}
                    initial={false}
                    animate={{
                      x: on ? w.lift[0] : 0,
                      y: on ? w.lift[1] : 0,
                      scale: shown ? 1 : 0.86,
                      opacity: !shown ? 0 : dim ? 0.4 : 1,
                    }}
                    transition={
                      reduce
                        ? { duration: 0 }
                        : {
                            x: springs.snap,
                            y: springs.snap,
                            opacity: { duration: durations.base },
                            scale: { duration: 0.5, ease: easings.out, delay: k * 0.05 },
                          }
                    }
                  >
                    <path d={w.d} fill={fill} stroke={fill} strokeWidth={r2(w.round * 2)} strokeLinejoin="round" />
                    {printed && (
                      <text
                        x={w.at[0]}
                        y={w.at[1]}
                        textAnchor="middle"
                        dominantBaseline="central"
                        aria-hidden
                        className="text-caption font-semibold tabular-nums transition-opacity duration-150"
                        // The opposite of ink on the accent and the deeper steps, ink on the lighter ones (see pieShades).
                        fill={w.i === accent || w.mix >= 58 ? "var(--kiln-on-contrast)" : "var(--kiln-ink)"}
                        opacity={dim ? 0 : 1}
                      >
                        {pct(w.share * 100)}
                      </text>
                    )}
                  </motion.g>
                );
              })}
            </svg>
          )}

          {!empty && (
            <ul aria-label={fillLabel(text.slices, { name })} className="flex w-full min-w-0 flex-col gap-0.5 @md:flex-1" style={{ maxWidth: Math.max(size, 320) }} onPointerLeave={() => setActive(pinned)}>
              {order.map((i, k) => {
                const on = active === i;
                return (
                  <li key={keyAt(keys, i)} className="min-w-0">
                    <button
                      ref={(el) => {
                        rows.current[k] = el;
                      }}
                      type="button"
                      aria-pressed={pinned === i}
                      aria-label={`${slices[i].label}: ${fmt(values[i])}, ${pct(share(i))}`}
                      aria-describedby={`${uid}-hint`}
                      onPointerEnter={() => setActive(i)}
                      onFocus={() => setActive(i)}
                      onBlur={() => setActive(pinned)}
                      onClick={() => pin(i)}
                      onKeyDown={(e) => onKeyDown(e, k)}
                      className={`flex min-h-9 w-full min-w-0 items-center gap-2.5 rounded-control-xs px-2 py-1.5 text-start text-label leading-5 transition-colors duration-150 ${
                        on || pinned === i ? "bg-tint" : "hover:bg-tint"
                      } ${ring}`}
                    >
                      <span aria-hidden className={`size-2.5 shrink-0 ${donut ? "rounded-full" : "rounded-mini"}`} style={{ background: colorOf(i), transition: "background-color 160ms ease" }} />
                      <span className={`min-w-0 flex-1 break-words ${on ? "text-ink" : "text-ink-muted"}`}>{slices[i].label}</span>
                      <span aria-hidden className="shrink-0 font-medium text-ink tabular-nums">
                        {fmt(values[i])}
                      </span>
                      <span aria-hidden className="w-12 shrink-0 text-end text-ink-muted tabular-nums">
                        {pct(share(i))}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
      <span id={`${uid}-hint`} className="sr-only">
        {text.hint}
      </span>
    </div>
  );
}
