/*!
 * Kiln · Porcelain · Gauge
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/gauge/gauge.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities instead of CSS modules; a half or three-quarter arc; the value in your own
 * format (a share of the range by default); threshold bands drawn as a thin outer ring in the status colours, with the
 * arc and Kiln's Badge taking the tone of the band the value is in; a target tick; min and max labels; role="meter"
 * named by the visible label, with the band and target in its value text; the shared reduced-motion hook.
 */
"use client";

import { useEffect, useId, useRef, useState, type ComponentProps } from "react";
import { animate, useInView } from "motion/react";
import { useMergedRefs } from "../../../../core/refs.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings } from "../../../../core/motion.js";
import { Badge } from "../feedback/badge.js";

export type GaugeTone = "neutral" | "accent" | "success" | "warning" | "danger";

export interface GaugeThreshold {
  /** Where the band starts on the scale, e.g. 80. It runs to the next band, or to `max`. */
  from: number;
  /** The band's colour, and the arc's while the value is in it. */
  tone: GaugeTone;
  /** Names the state, so it never rests on colour alone, e.g. "High load". */
  label: string;
}

/** Every word Gauge writes. */
export const gaugeLabels = {
  /** Names the `target` tick in the detail line and for screen readers. */
  target: "Target",
};

export type GaugeLabels = typeof gaugeLabels;

export interface GaugeProps extends Omit<ComponentProps<"div">, "children"> {
  /** The reading, e.g. 72. */
  value: number;
  /** Start of the scale (default 0). */
  min?: number;
  /** End of the scale (default 100). */
  max?: number;
  /** What is measured, under the gauge and as the meter's name, e.g. "CPU usage". */
  label: string;
  /** A detail line under the label, e.g. "8 cores · last 5 minutes". */
  description?: string;
  /** A tick across the arc, e.g. 80 for a goal or limit. */
  target?: number;

  /** Status bands, e.g. `[{ from: 0, tone: "success", label: "Healthy" }, { from: 80, tone: "danger", label: "High load" }]`. */
  thresholds?: GaugeThreshold[];
  /** The arc's colour when no band applies (default "accent"). */
  tone?: GaugeTone;
  /** A half circle (default) or a three-quarter ring, open at the bottom. */
  variant?: "half" | "three-quarter";
  /** Width in px (default 200); the arc and type scale with it. */
  size?: number;
  /** Formats the readout, the scale ends and the spoken value. Default: the share of the range, e.g. "72%". */
  format?: (value: number) => string;
  /** Replaces any of the words the gauge writes, e.g. `{ target: "Flood warning" }`. */
  labels?: Partial<GaugeLabels>;
  /** Locale for the default percentage, e.g. "de-DE" (default "en-US"). The arc fills left to right on a right-to-left page too. */
  locale?: string;
}

const STROKE: Record<GaugeTone, string> = {
  neutral: "var(--kiln-ink-muted)",
  accent: "var(--kiln-viz-1)",
  success: "var(--kiln-positive)",
  warning: "var(--kiln-caution)",
  danger: "var(--kiln-critical)",
};
const r2 = (v: number) => Math.round(v * 100) / 100;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function Gauge({
  value,
  min = 0,
  max = 100,
  label,
  description,
  target,
  thresholds,
  tone = "accent",
  variant = "half",
  size = 200,
  format,
  labels,
  locale = "en-US",
  className = "",
  ref: forwarded,
  ...rest
}: GaugeProps) {
  const uid = useId();
  const reduce = useReduceMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const run = inView || reduce;

  const top = max > min ? max : min + 1;
  const share = (v: number) => clamp((v - min) / (top - min), 0, 1);
  const text = { ...gaugeLabels, ...labels };
  const targetLabel = text.target;
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 });
  const fmt = format ?? ((v: number) => percent.format(share(v)));
  const bands = [...(thresholds ?? [])].sort((a, b) => a.from - b.from);
  const bandAt = (v: number) => bands.filter((b) => v >= b.from - 1e-9).pop();
  const band = bandAt(value);
  const shownTone = band?.tone ?? tone;

  // The arc fills from empty the first time it is seen, then eases to each new value; the number counts with it.
  const [shown, setShown] = useState(0);
  const from = useRef(min);
  const first = useRef(true);
  useEffect(() => {
    if (!run) return;
    const controls = animate(from.current, clamp(value, min, top), {
      duration: reduce ? 0 : first.current ? 1 : 0.5,
      ease: easings.out,
      onUpdate: (v) => {
        from.current = v;
        setShown(v);
      },
    });
    first.current = false;
    return () => controls.stop();
  }, [value, min, top, run, reduce]);

  // Geometry: angles run clockwise from 12 o'clock.
  const half = variant === "half";
  const sweep = half ? 180 : 270;
  const start = -sweep / 2;
  const thickness = Math.round(size * 0.07);
  const ringGap = 4;
  const ringW = 3;
  const pad = ringGap + ringW + 2;
  const radius = size / 2 - thickness / 2 - pad;
  const cx = size / 2;
  const cy = size / 2;
  const height = half ? cy + thickness / 2 + 4 : Math.ceil(cy + (radius + thickness / 2) * Math.cos(Math.PI / 4) + 4);
  const at = (deg: number, r = radius) => {
    const a = (deg * Math.PI) / 180;
    return [cx + r * Math.sin(a), cy - r * Math.cos(a)] as const;
  };
  const arc = (from: number, to: number, r = radius) => {
    const [x0, y0] = at(from, r);
    const [x1, y1] = at(to, r);
    return `M${r2(x0)},${r2(y0)}A${r2(r)},${r2(r)} 0 ${to - from > 180 ? 1 : 0} 1 ${r2(x1)},${r2(y1)}`;
  };
  const angle = (v: number) => start + share(v) * sweep;
  const filled = share(shown);

  const valueText = `${fmt(value)}${band ? `, ${band.label}` : ""}${target !== undefined ? `, ${targetLabel.toLowerCase()} ${fmt(target)}` : ""}`;
  const ringR = radius + thickness / 2 + ringGap + ringW / 2;
  const [minX, endY] = at(start);
  const [maxX] = at(start + sweep);
  const scaleText = "text-caption leading-4 text-ink-muted tabular-nums";

  return (
    <div ref={useMergedRefs(ref, forwarded)} className={`flex min-w-0 flex-col items-center gap-2 text-center ${className}`} {...rest}>
      <div
        role="meter"
        aria-labelledby={`${uid}-label`}
        aria-describedby={description || target !== undefined ? `${uid}-description` : undefined}
        aria-valuemin={min}
        aria-valuemax={top}
        aria-valuenow={clamp(value, min, top)}
        aria-valuetext={valueText}
        className="relative max-w-full"
        style={{ width: size, height: half ? height + 20 : height }}
      >
        <svg aria-hidden width={size} height={height} viewBox={`0 0 ${size} ${height}`} className="block max-w-full overflow-visible">
          {/* Threshold bands: a thin ring just outside the track. */}
          {bands.map((b, i) => {
            const a0 = angle(b.from);
            const a1 = angle(bands[i + 1]?.from ?? top);
            return a1 - a0 > 0.5 ? <path key={`${b.from}-${b.label}`} d={arc(a0 + (i ? 1 : 0), a1, ringR)} fill="none" stroke={STROKE[b.tone]} strokeWidth={ringW} strokeLinecap="butt" /> : null;
          })}
          <path d={arc(start, start + sweep)} fill="none" stroke="var(--kiln-rail)" strokeWidth={thickness} strokeLinecap="round" />
          {filled > 0.001 && (
            <path d={arc(start, start + Math.max(filled * sweep, 0.01))} fill="none" stroke={STROKE[shownTone]} strokeWidth={thickness} strokeLinecap="round" style={{ transition: "stroke 200ms ease" }} />
          )}
          {target !== undefined && (
            <line
              x1={r2(at(angle(target), radius - thickness / 2 - 3)[0])}
              y1={r2(at(angle(target), radius - thickness / 2 - 3)[1])}
              x2={r2(at(angle(target), radius + thickness / 2 + 3)[0])}
              y2={r2(at(angle(target), radius + thickness / 2 + 3)[1])}
              stroke="var(--kiln-ink)"
              strokeWidth={2.5}
              strokeLinecap="round"
            />
          )}
        </svg>

        {/* The readout sits in the bowl of the arc. */}
        <div aria-hidden className={`pointer-events-none absolute inset-x-0 flex flex-col items-center ${half ? "" : "justify-center"}`} style={half ? { bottom: 20 } : { top: 0, height: size }}>
          <span className="font-medium leading-none tracking-[-0.02em] text-ink tabular-nums" style={{ fontSize: Math.max(20, Math.round(size * 0.15)) }}>
            {fmt(shown)}
          </span>
          {band && (
            <Badge tone={band.tone === "neutral" ? "neutral" : band.tone} size="sm" className="mt-2">
              {band.label}
            </Badge>
          )}
        </div>
        {half && (
          <div aria-hidden dir="ltr" className={`pointer-events-none absolute inset-x-0 flex justify-between whitespace-nowrap ${scaleText}`} style={{ top: endY + thickness / 2 + 4 }}>
            <span className="flex justify-center" style={{ width: thickness * 3, marginLeft: minX - (thickness * 3) / 2 }}>{fmt(min)}</span>
            <span className="flex justify-center" style={{ width: thickness * 3, marginRight: size - maxX - (thickness * 3) / 2 }}>{fmt(top)}</span>
          </div>
        )}
      </div>
      <div className="flex min-w-0 max-w-full flex-col items-center gap-0.5">
        <p id={`${uid}-label`} className="max-w-full truncate text-label font-medium leading-5 text-ink">
          {label}
        </p>
        {(description || target !== undefined) && (
          <p id={`${uid}-description`} className="max-w-full text-caption leading-4 text-ink-muted">
            {[description, target !== undefined ? `${targetLabel} ${fmt(target)}` : null].filter(Boolean).join(" · ")}
          </p>
        )}
      </div>
    </div>
  );
}
