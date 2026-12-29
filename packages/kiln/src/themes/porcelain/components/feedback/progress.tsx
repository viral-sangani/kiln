/*!
 * Kiln · Porcelain · Progress
 * Based on UI Stacks (https://github.com/nazmijavier/uistacks), components/feedback/progress.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 * Rewritten for Kiln: the percent formats in `locale`, and fills grow from the start edge in right-to-left pages.
 */
"use client";

import { useEffect, useId, type ComponentProps, type ReactNode } from "react";
import { motion, useSpring, useTransform } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";

export type ProgressType = "bar" | "segments" | "circle";
export type ProgressTone = "default" | "accent" | "success" | "danger";
export type ProgressSize = "sm" | "md" | "lg";

export interface ProgressProps extends Omit<ComponentProps<"div">, "children"> {
  /** From 0 to max. Changes animate. */
  value?: number;
  max?: number;
  /** Bar for lists and cards, Segments for a known number of steps, Circle for compact summaries. */
  type?: ProgressType;
  /** Default is monochrome. Accent for a highlighted task, Success when done, Danger when it failed. */
  tone?: ProgressTone;
  size?: ProgressSize;
  /** Unknown length: the fill loops until you pass a value. */
  indeterminate?: boolean;
  /** What is running, e.g. "Importing transactions". Also names the progressbar for screen readers. */
  label?: ReactNode;
  /** Show the percent (default true). */
  showValue?: boolean;
  /** Replaces the percent, e.g. "3 of 5 steps". Screen readers read it too. */
  valueText?: string;
  /** Number of segments for type="segments" (default 5). */
  segments?: number;
  /** BCP 47 locale for the percent, e.g. "de-DE" for "40 %". Default "en-US". */
  locale?: string;
  /** The name read out when there is no `label` or `aria-label`. Default "Progress". */
  fallbackLabel?: string;
}

const spring = springs.glide;
// Fills are full width and revealed with a rounded clip, so they animate without re-laying out the bar.
const reveal = (share: number) => `inset(0 ${100 - share * 100}% 0 0 round 9999px)`;

const TONES: Record<ProgressTone, string> = {
  default: "var(--kiln-ink)",
  accent: "var(--kiln-signal)",
  success: "var(--kiln-positive)",
  danger: "var(--kiln-critical)",
};

const LINE: Record<ProgressSize, { track: string; gap: string; label: string; value: string }> = {
  sm: { track: "h-1", gap: "gap-1.5", label: "text-caption leading-4", value: "text-caption" },
  md: { track: "h-1.5", gap: "gap-2", label: "text-label leading-5", value: "text-caption" },
  lg: { track: "h-2", gap: "gap-2.5", label: "text-body leading-5", value: "text-label" },
};

const RING: Record<ProgressSize, { px: number; stroke: number; value: string; label: string }> = {
  sm: { px: 48, stroke: 5, value: "text-caption", label: "text-caption" },
  md: { px: 64, stroke: 6, value: "text-body", label: "text-label" },
  lg: { px: 80, stroke: 7, value: "text-lead", label: "text-body" },
};

/** The percent counts with the fill instead of jumping. */
function Percent({ value, reduce, locale }: { value: number; reduce: boolean; locale: string }) {
  const mv = useSpring(reduce ? value : 0, { stiffness: 420, damping: 34 });
  useEffect(() => {
    if (reduce) mv.jump(value);
    else mv.set(value);
  }, [mv, value, reduce]);
  // The spring overshoots a little; the label never reads past 0–100.
  const format = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 });
  const text = useTransform(mv, (v) => format.format(Math.min(100, Math.max(0, Math.round(v))) / 100));
  return <motion.span>{text}</motion.span>;
}

export function Progress({
  value = 0,
  max = 100,
  type = "bar",
  tone = "default",
  size = "md",
  indeterminate = false,
  label,
  showValue = true,
  valueText,
  segments = 5,
  locale = "en-US",
  fallbackLabel = "Progress",
  className = "",
  ...rest
}: ProgressProps) {
  const reduce = Boolean(useReduceMotion());
  const labelId = useId();
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  const color = TONES[tone];
  const valueNode = showValue && !indeterminate ? valueText ?? <Percent value={pct} reduce={reduce} locale={locale} /> : null;
  const enter = reduce ? false : undefined;

  const aria = {
    role: "progressbar",
    "aria-valuemin": 0,
    "aria-valuemax": max,
    "aria-valuenow": indeterminate ? undefined : Math.min(max, Math.max(0, value)),
    "aria-valuetext": indeterminate ? undefined : valueText,
    "aria-labelledby": label ? labelId : undefined,
    // A fallback name without a label; an aria-label or aria-labelledby passed in overrides it.
    "aria-label": label ? undefined : fallbackLabel,
    "aria-busy": indeterminate || undefined,
  } as const;

  if (type === "circle") {
    const r = RING[size];
    const radius = (r.px - r.stroke) / 2;
    const c = r.px / 2;
    return (
      <div {...aria} {...rest} className={`inline-flex items-center gap-3 ${className}`}>
        <div className="relative shrink-0" style={{ width: r.px, height: r.px }}>
          <svg width={r.px} height={r.px} viewBox={`0 0 ${r.px} ${r.px}`} fill="none" aria-hidden className="absolute inset-0 -rotate-90">
            <circle cx={c} cy={c} r={radius} stroke="var(--kiln-rail)" strokeWidth={r.stroke} />
            {/* Mounted only above 0, so the round cap never shows as a dot on an empty ring. */}
            {!indeterminate && pct > 0 && (
              <motion.circle
                cx={c}
                cy={c}
                r={radius}
                stroke={color}
                strokeWidth={r.stroke}
                strokeLinecap="round"
                initial={enter ?? { pathLength: 0 }}
                animate={{ pathLength: pct / 100 }}
                transition={reduce ? { duration: 0 } : spring}
              />
            )}
          </svg>
          {indeterminate && (
            <motion.svg
              width={r.px}
              height={r.px}
              viewBox={`0 0 ${r.px} ${r.px}`}
              fill="none"
              aria-hidden
              className="absolute inset-0"
              animate={reduce ? { opacity: [0.4, 1, 0.4] } : { rotate: 360 }}
              transition={reduce ? { duration: 1.6, repeat: Infinity, ease: "easeInOut" } : { duration: 1, repeat: Infinity, ease: "linear" }}
            >
              <circle cx={c} cy={c} r={radius} stroke={color} strokeWidth={r.stroke} strokeLinecap="round" pathLength={100} strokeDasharray="25 100" />
            </motion.svg>
          )}
          {valueNode && (
            <span className={`absolute inset-0 grid place-items-center font-medium tabular-nums text-ink ${r.value}`}>{valueNode}</span>
          )}
        </div>
        {label && (
          <span id={labelId} className={`font-medium leading-5 tracking-[-0.003em] text-ink ${r.label}`}>
            {label}
          </span>
        )}
      </div>
    );
  }

  const l = LINE[size];
  return (
    <div {...aria} {...rest} className={`flex w-full flex-col ${l.gap} ${className}`}>
      {(label || valueNode) && (
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
          {label && (
            <span id={labelId} className={`min-w-0 wrap-anywhere font-medium tracking-[-0.003em] text-ink ${l.label}`}>
              {label}
            </span>
          )}
          {valueNode && <span className={`ms-auto min-w-0 text-end wrap-anywhere tabular-nums text-ink-muted ${l.value}`}>{valueNode}</span>}
        </div>
      )}

      {type === "segments" ? (
        <div className={`flex w-full gap-1 ${l.track}`}>
          {Array.from({ length: segments }, (_, i) => {
            const fill = Math.min(1, Math.max(0, (pct / 100) * segments - i));
            return (
              <div key={i} className="relative h-full min-w-0 flex-1 overflow-hidden rounded-full bg-rail">
                {indeterminate ? (
                  <motion.div
                    className="absolute inset-0 rounded-full"
                    style={{ background: color }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: [0, 1, 0] }}
                    transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut", delay: i * 0.14 }}
                  />
                ) : (
                  <motion.div
                    className="absolute inset-0 rtl:-scale-x-100"
                    style={{ background: color }}
                    initial={enter ?? { clipPath: reveal(0) }}
                    animate={{ clipPath: reveal(fill) }}
                    transition={reduce ? { duration: 0 } : { ...spring, delay: i * 0.04 }}
                  />
                )}
              </div>
            );
          })}
        </div>
      ) : (
        // Mirrored in right-to-left pages, so the fill grows and the loop travels from the start edge.
        <div className={`relative w-full overflow-hidden rounded-full bg-rail rtl:-scale-x-100 ${l.track}`}>
          {indeterminate ? (
            <motion.div
              className={`absolute inset-y-0 w-2/5 rounded-full ${reduce ? "left-[30%]" : "left-0"}`}
              style={{ background: color }}
              animate={reduce ? { opacity: [0.35, 1, 0.35] } : { x: ["-100%", "250%"] }}
              transition={{ duration: reduce ? 1.6 : 1.3, repeat: Infinity, ease: "easeInOut" }}
            />
          ) : (
            <motion.div
              className="absolute inset-0"
              style={{ background: color }}
              initial={enter ?? { clipPath: reveal(0) }}
              animate={{ clipPath: reveal(pct / 100) }}
              transition={reduce ? { duration: 0 } : spring}
            />
          )}
        </div>
      )}
    </div>
  );
}
