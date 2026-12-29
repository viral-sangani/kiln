/*!
 * Kiln · Porcelain · Ring stats
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/charts/ring-stats.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useCallback, useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { animate, motion, useInView } from "motion/react";
import { Check } from "lucide-react";
import { useMergedRefs } from "../../../../core/refs.js";
import { chartKey } from "../../../../core/charts-flow.js";
import { fillLabel } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";

export interface RingStat {
  /** Legend name, e.g. "Calls". */
  label: string;
  value: number;
  /** The full ring. At or past the goal the ring closes and the row gets a check. */
  goal: number;
  /** Formats the value and the goal, e.g. (v) => `$${v}`. */
  format?: (value: number) => string;
  /** Any CSS colour or var(); by default the first ring takes the accent and the rest step down in mono. */
  color?: string;
}

/** Every word Ring stats writes or reads out. `{value}` and `{goal}` are filled in. */
export const ringStatsLabels = {
  /** Read beside a ring that reached its goal. */
  met: "Goal met",
  /** One ring in the summary read by screen readers. */
  progress: "{value} of {goal}",
  /** In the middle, and read by screen readers, when there are no rings. */
  empty: "No data yet",
};

export type RingStatsLabels = typeof ringStatsLabels;

export interface RingStatsProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** Two or three rings, outermost first. */
  rings: RingStat[];
  /** Card title, e.g. "Weekly goals". */
  title?: string;
  /** Under the title, e.g. "Nov 9 – 15 · Sales team". */
  description?: string;
  /** The middle of the rings; by default the first ring's share of its goal. */
  center?: ReactNode;
  /** Ring box in px (default 148). */
  size?: number;
  /** Ring width in px (default 12) and the space between rings (default 4). */
  thickness?: number;
  gap?: number;
  /** Replaces any of the words the card writes, e.g. `{ met: "Reached" }`. */
  labels?: Partial<RingStatsLabels>;
  /** BCP 47 locale for the percentage and for rings without their own `format`, e.g. "id-ID" for 1.250. Default "en-US". */
  locale?: string;
}

const ease = [0.22, 1, 0.36, 1] as const;
/** Accent first, then mono steps of the accent and the ink. */
const STEPS = ["var(--kiln-viz-1)", "color-mix(in srgb, var(--kiln-viz-1) 48%, var(--kiln-panel))", "color-mix(in srgb, var(--kiln-ink) 34%, var(--kiln-panel))"];

/** Counts from the last shown number to the new one once `run` is true. */
function Rolling({ value, run, format, reduce }: { value: number; run: boolean; format: (v: number) => string; reduce: boolean }) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (!run) return;
    const controls = animate(from.current, value, {
      duration: reduce ? 0 : 0.9,
      ease,
      onUpdate: (v) => {
        from.current = v;
        setShown(v);
      },
    });
    return () => controls.stop();
  }, [value, run, reduce]);
  return <>{format(shown)}</>;
}

const keyAt = chartKey;

export function RingStats({ rings, title, description, center, size = 148, thickness = 12, gap = 4, labels, locale = "en-US", className = "", ref: forwarded, ...rest }: RingStatsProps) {
  const cardSkin = useSkin("card", "raised");
  const plain = useCallback((v: number) => Math.round(v).toLocaleString(locale), [locale]);
  const percent = useCallback((v: number) => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(Math.round(v) / 100), [locale]);
  const text = { ...ringStatsLabels, ...labels };
  const reduce = useReduceMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const run = inView || reduce;
  const [active, setActive] = useState<number | null>(null);
  const c = size / 2;
  const share = (r: RingStat) => (r.goal > 0 ? r.value / r.goal : 0);
  const first = rings[0];
  const summary = rings.length === 0 ? text.empty : rings.map((r) => `${r.label}: ${fillLabel(text.progress, { value: (r.format ?? plain)(r.value), goal: (r.format ?? plain)(r.goal) })}`).join(", ");

  return (
    <div {...cardSkin?.host} ref={useMergedRefs(ref, forwarded)} {...rest} className={`@container w-full min-w-0 rounded-panel bg-panel p-5 shadow-resting ${className}`}>
      {cardSkin?.layer}
      {(title || description) && (
        <div className="mb-4 min-w-0">
          {title && <p className="truncate text-body-lg font-medium leading-5 tracking-[-0.01em] text-ink">{title}</p>}
          {description && <p className="mt-0.5 truncate text-label leading-5 text-ink-muted">{description}</p>}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-4">
        <div className="relative shrink-0" style={{ width: size, height: size }}>
          <svg role="img" aria-label={summary} width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="block -rotate-90">
            {rings.map((r, i) => {
              const radius = c - thickness / 2 - i * (thickness + gap);
              if (radius <= thickness / 2) return null;
              const color = r.color ?? STEPS[Math.min(i, STEPS.length - 1)];
              const p = Math.min(1, Math.max(0, share(r)));
              return (
                <g key={keyAt(rings.map((x) => x.label), i)} onPointerEnter={() => setActive(i)} onPointerLeave={() => setActive(null)}>
                  <circle cx={c} cy={c} r={radius} fill="none" stroke="color-mix(in srgb, var(--kiln-ink) 7%, transparent)" strokeWidth={thickness} />
                  <motion.circle
                    cx={c}
                    cy={c}
                    r={radius}
                    fill="none"
                    stroke={color}
                    strokeWidth={thickness}
                    strokeLinecap="round"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: run ? Math.max(p, 0.001) : 0, opacity: run && p > 0 ? (active === null || active === i ? 1 : 0.32) : 0 }}
                    transition={
                      reduce
                        ? { duration: 0 }
                        : { pathLength: { duration: 1.1, ease, delay: inView ? 0.08 + i * 0.12 : 0 }, opacity: { duration: 0.2, delay: 0 } }
                    }
                  />
                </g>
              );
            })}
          </svg>
          <div aria-hidden className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            {center ?? (!first ? (
              <span className="text-caption leading-4 text-ink-muted">{text.empty}</span>
            ) : (
              <>
                <span className="text-title font-medium leading-6 tracking-[-0.02em] text-ink tabular-nums">
                  <Rolling value={Math.round(share(first) * 100)} run={run} format={percent} reduce={reduce} />
                </span>
                <span className="max-w-[72px] truncate text-caption leading-4 text-ink-muted">{first.label}</span>
              </>
            ))}
          </div>
        </div>

        <ul className="flex min-w-[108px] flex-1 flex-col gap-3 @max-xs:basis-full">
          {rings.map((r, i) => {
            const f = r.format ?? plain;
            const met = r.value >= r.goal;
            return (
              <li
                key={keyAt(rings.map((x) => x.label), i)}
                onPointerEnter={() => setActive(i)}
                onPointerLeave={() => setActive(null)}
                className="flex min-w-0 flex-col transition-opacity duration-150 @max-xs:flex-row @max-xs:flex-wrap @max-xs:items-center @max-xs:justify-between @max-xs:gap-x-2"
                style={{ opacity: active === null || active === i ? 1 : 0.5 }}
              >
                <span className="flex items-center gap-2 text-label leading-5 text-ink-muted">
                  <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: r.color ?? STEPS[Math.min(i, STEPS.length - 1)] }} />
                  <span className="truncate">{r.label}</span>
                  {met && (
                    <span className="grid size-4 shrink-0 place-items-center rounded-full bg-signal-wash text-signal-ink">
                      <Check size={12} strokeWidth={2} aria-hidden />
                      <span className="sr-only">{text.met}</span>
                    </span>
                  )}
                </span>
                <span className="mt-0.5 flex items-baseline gap-1 whitespace-nowrap ps-4 tabular-nums @max-xs:mt-0 @max-xs:ps-0">
                  <span className="text-title-sm font-medium leading-6 tracking-[-0.01em] text-ink">
                    <Rolling value={r.value} run={run} format={f} reduce={reduce} />
                  </span>
                  <span className="text-label leading-5 text-ink-muted">/ {f(r.goal)}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
