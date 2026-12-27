/*!
 * Kiln · Porcelain · Pie chart
 * Ported from Panelo UI (https://github.com/raycanvas-ai/paneloui), components/panelo/blocks/charts/pie-chart.tsx @ e619cf0.
 * Copyright (c) 2026 Raycanvas. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities; Donut chart's API (slices, format, an active slice you can control, a click
 * that pins it); ink steps that skip the band where neither text colour reads, so every percentage keeps 4.5:1 in Light
 * and Dark; thin slices get smaller corners and no label instead of swelling over their neighbours; the legend rows as
 * toggle buttons reached with the arrow keys, Escape to let go; the other slices fade and hide their numbers while one is
 * lifted; slices settle in once in view; a summary for screen readers; the shared reduced-motion hook.
 */
"use client";

import { useId, useRef, useState, type ComponentProps, type KeyboardEvent } from "react";
import { motion, useInView } from "motion/react";
import { useMergedRefs } from "../../../../core/refs.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { pieAt, pieShades, pieWedge } from "../../../../core/charts-cards.js";

export interface PieChartSlice {
  /** Legend and tooltip name, e.g. "Organic search". */
  label: string;
  /** Its amount; slices share the whole by value, e.g. 24.4. */
  value: number;
}

export interface PieChartProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** Two to six slices, in the order they run clockwise from twelve o'clock. */
  slices: PieChartSlice[];
  /** Heading above the chart, e.g. "Traffic sources". */
  title?: string;
  /** Under the title, e.g. "Sessions, last 30 days". */
  description?: string;
  /** Names the chart for screen readers, e.g. "Traffic sources, last 30 days". Defaults to the title. */
  label?: string;
  /** Formats the values in the legend, e.g. (v) => `${v.toLocaleString()} sessions`. Default 1,284. */
  format?: (value: number) => string;
  /** Prints each slice's share on it (default true). Slices too thin for the text leave theirs to the legend. */
  labels?: boolean;
  /** The lifted slice (index), or null. Hovering or focusing a slice or its legend row sets it; a click pins it. */
  active?: number | null;
  /** The lifted slice at first when uncontrolled, e.g. 0. */
  defaultActive?: number | null;
  /** Called with the lifted slice's index, or null when none is. */
  onActiveChange?: (index: number | null) => void;
  /** The pie's width in px (default 240); it shrinks to fit a narrow box. */
  size?: number;
  /** Shown in place of the pie when no slice has a value (default "No data yet"). */
  emptyLabel?: string;
  /** Locale for the default number format, e.g. "de-DE" (default "en-US"). */
  locale?: string;
}

const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel";
const pct = (v: number) => `${v >= 10 || v === 0 ? Math.round(v) : v.toFixed(1)}%`;
const shade = (mix: number) => `color-mix(in oklab, var(--kiln-ink) ${mix}%, var(--kiln-panel))`;
/** A key that stays unique when two entries share a name. */
const keyAt = (ids: string[], i: number) => `${ids[i]}\u0000${ids.slice(0, i).filter((x) => x === ids[i]).length}`;

export function PieChart({
  slices,
  title,
  description,
  label,
  format,
  labels = true,
  active: activeProp,
  defaultActive = null,
  onActiveChange,
  size = 240,
  emptyLabel = "No data yet",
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
  const fmt = format ?? ((v: number) => v.toLocaleString(locale));
  const name = label ?? title ?? "Pie chart";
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
    return { i, ...shape, at, fits, lift: [lift[0] - size / 2, lift[1] - size / 2] as const, mix: mixes[i], share: s };
  });
  const order = [...slices.keys()].sort((a, b) => values[b] - values[a] || a - b);
  const summary = empty ? `${name}: ${emptyLabel}.` : `${name}: ${order.map((i) => `${slices[i].label} ${fmt(values[i])}, ${pct(share(i))}`).join("; ")}.`;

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
              <span aria-hidden>{emptyLabel}</span>
            </p>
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
                const fill = shade(w.mix);
                const text = labels && w.fits;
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
                    <path d={w.d} fill={fill} stroke={fill} strokeWidth={w.round * 2} strokeLinejoin="round" />
                    {text && (
                      <text
                        x={w.at[0]}
                        y={w.at[1]}
                        textAnchor="middle"
                        dominantBaseline="central"
                        aria-hidden
                        className="text-caption font-semibold tabular-nums transition-opacity duration-150"
                        // Panel-coloured text on the deeper steps, ink on the lighter ones (see pieShades).
                        fill={w.mix >= 58 ? "var(--kiln-panel)" : "var(--kiln-ink)"}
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
            <ul aria-label={`${name}: slices`} className="flex w-full min-w-0 flex-col gap-0.5 @md:flex-1" style={{ maxWidth: Math.max(size, 320) }} onPointerLeave={() => setActive(pinned)}>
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
                      className={`flex h-9 w-full min-w-0 items-center gap-2.5 rounded-control-xs px-2 text-left text-label leading-5 transition-colors duration-150 ${
                        on || pinned === i ? "bg-tint" : "hover:bg-tint"
                      } ${ring}`}
                    >
                      <span aria-hidden className="size-2.5 shrink-0 rounded-mini" style={{ background: shade(mixes[i]) }} />
                      <span className={`min-w-0 flex-1 truncate ${on ? "text-ink" : "text-ink-muted"}`}>{slices[i].label}</span>
                      <span aria-hidden className="shrink-0 font-medium text-ink tabular-nums">
                        {fmt(values[i])}
                      </span>
                      <span aria-hidden className="w-11 shrink-0 text-right text-ink-muted tabular-nums">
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
        Press to keep this slice lifted. Arrow keys move between slices.
      </span>
    </div>
  );
}
