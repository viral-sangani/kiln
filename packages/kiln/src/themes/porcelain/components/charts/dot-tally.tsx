/*!
 * Kiln · Porcelain · Dot tally
 * Original Kiln work. A count shown as that many dots, out of a total: one dot per thing, not per percent (that is Waffle chart).
 */
"use client";

import { useState, type ComponentProps } from "react";
import { clamp, fillLabel } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";

export type DotTallySize = "sm" | "md" | "lg";

/** Every word Dot tally reads out. `{label}`, `{value}` and `{total}` are filled in. */
export const dotTallyLabels = {
  /** The chart's name for screen readers. */
  summary: "{label}: {value} of {total}",
};

export type DotTallyLabels = typeof dotTallyLabels;

export interface DotTallyProps extends Omit<ComponentProps<"div">, "children" | "role"> {
  /** How many are done, e.g. 17. */
  value: number;
  /** How many there are in all, one dot each, e.g. 28. Up to about 60 stay countable. */
  total: number;
  /** What is counted, for screen readers, e.g. "Jobs done today". */
  label: string;
  /** BCP 47 locale for the summary (default "en-US"). */
  locale?: string;
  /** Dots per row (default 7). */
  columns?: number;
  /** 6, 8 and 12 px dots (default md). */
  size?: DotTallySize;
  /** Paints the newest done dot in the accent, as the current item (default true). */
  markLatest?: boolean;
  /** Replaces the words it reads out, e.g. `{ summary: "{label}: {value} von {total}" }`. */
  labels?: Partial<DotTallyLabels>;
}

const SIZES: Record<DotTallySize, { dot: string; gap: string; radius: string }> = {
  sm: { dot: "size-1.5", gap: "gap-1", radius: "0.1875rem" },
  md: { dot: "size-2", gap: "gap-1.5", radius: "0.25rem" },
  lg: { dot: "size-3", gap: "gap-2", radius: "0.375rem" },
};
/** Ms between two dots that fill together. */
const STAGGER = 28;

/**
 * A small grid with a dot for each thing in a set: done ones in ink, the newest in the accent, the rest as empty track.
 * Use it beside a count, where a bar would hide that there are only a few. New dots fill one after another.
 */
export function DotTally({ value, total, label, locale = "en-US", columns = 7, size = "md", markLatest = true, labels, className = "", style, ...rest }: DotTallyProps) {
  const text = { ...dotTallyLabels, ...labels };
  const reduce = useReduceMotion();
  const count = Number.isFinite(total) ? Math.max(0, Math.round(total)) : 0;
  const done = Number.isFinite(value) ? clamp(Math.round(value), 0, count) : 0;
  // The count before this one, adjusted while rendering: the dots between the two fill in order.
  const [seen, setSeen] = useState({ done, from: done });
  if (seen.done !== done) setSeen({ done, from: seen.done });
  const from = seen.from;
  const s = SIZES[size];
  return (
    <div
      {...rest}
      role="img"
      aria-label={fillLabel(text.summary, { label, value: done.toLocaleString(locale), total: count.toLocaleString(locale) })}
      className={`inline-grid w-fit ${s.gap} ${className}`}
      style={{ gridTemplateColumns: `repeat(${Math.max(1, Math.round(columns))}, max-content)`, ...style }}
    >
      {Array.from({ length: count }, (_, i) => {
        const on = i < done;
        const latest = markLatest && i === done - 1;
        // Dots that change together go in order, whichever way the count moved.
        const step = done >= from ? i - from : from - 1 - i;
        return (
          <span
            key={i}
            data-state={latest ? "latest" : on ? "done" : "open"}
            className={`rounded-full transition-[background-color,scale] duration-300 ease-glide motion-reduce:transition-none ${s.dot} ${
              latest ? "bg-signal" : on ? "bg-ink" : "bg-rail-strong"
            }`}
            style={{
              // Border thickness still distinguishes filled and empty dots in forced colours.
              border: `${on ? s.radius : "1px"} solid transparent`,
              transitionDelay: reduce ? undefined : `${clamp(step, 0, 24) * STAGGER}ms`,
              transitionDuration: reduce ? "0s" : undefined,
            }}
          />
        );
      })}
    </div>
  );
}
