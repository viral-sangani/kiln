/*!
 * Kiln · Porcelain · Rating
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/choice/rating.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 */
"use client";

import { useId, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent } from "react";
import { motion } from "motion/react";
import { Star } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { fillLabel, isRtl, logicalKey } from "../../../../core/controls.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { useControllableState } from "../../../../core/state.js";
import { FormValue, useFieldsetDisabled, useFormReset } from "../../../../core/form-fields.js";
import { springs } from "../../../../core/motion.js";

export type RatingSize = "sm" | "md" | "lg";
export type RatingVariant = "stars" | "compact";

/** Every word Rating writes itself. `{value}`, `{max}`, `{count}` and `{name}` are filled in. */
export const ratingLabels = {
  name: "Rating",
  value: "{value} of {max} stars",
  named: "{name}: {value} of {max} stars",
  count: "{count} reviews",
};

export type RatingLabels = typeof ratingLabels;

export interface RatingProps extends Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "children"> {
  /** The rating, 0 to `max`. Read-only ratings can carry any decimal (4.6); the stars round it to the nearest half. */
  value?: number;
  /** Starting rating when uncontrolled; a form reset goes back to it. */
  defaultValue?: number;
  /** Called with the new rating. */
  onValueChange?: (value: number) => void;
  /** Number of stars (5). */
  max?: number;
  /** 0.5 allows half stars: the left half of a star picks .5. */
  step?: 0.5 | 1;
  /** Shows the rating without letting anyone change it. */
  readOnly?: boolean;
  disabled?: boolean;
  /** Clicking the current value again clears it to 0. */
  allowClear?: boolean;
  /** Stars: a row of stars. Compact: one star with the number, for lists and tables. */
  variant?: RatingVariant;
  /** Star size: 16, 20 or 24 px. */
  size?: RatingSize;
  /** The number beside the stars (4.6). It follows the hover preview when interactive. */
  showValue?: boolean;
  /** Reviews behind the rating; shows “4.6 · 2,184 reviews” (`labels.count`). */
  count?: number;
  /** BCP 47 locale for the numbers, e.g. "id-ID" for 1.250. Default "en-US". */
  locale?: string;
  /** A word per whole star, e.g. ["Poor", "Fair", "Good", "Great", "Excellent"]; shown beside the stars. */
  levels?: string[];
  /** Posts the rating under this name; no rating posts "". A disabled rating posts nothing. */
  name?: string;
  /** The id of the form to post with, when the rating sits outside it. */
  form?: string;
  /** Stops the form from being sent until a star is picked. */
  required?: boolean;
  /** Words to replace, e.g. `{ count: "{count} avis" }`. */
  labels?: Partial<RatingLabels>;
  /** Class for the root. */
  className?: string;
}

const spring = springs.snap;
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";
const SIZE: Record<RatingSize, { px: number; gap: number; text: string }> = {
  sm: { px: 16, gap: 2, text: "text-label leading-5" },
  md: { px: 20, gap: 4, text: "text-body leading-5" },
  lg: { px: 24, gap: 4, text: "text-lead leading-6" },
};
const PAD = 4; // the slider row's padding, which keeps the focus ring off the stars

const clampTo = (v: number, max: number, step: number) => Math.min(max, Math.max(0, Math.round(v / step) * step));

/** One star: an empty star with a filled copy on top, cut to `fill` (0, 0.5 or 1). */
function StarCell({ px, fill, tone, pop, reduce }: { px: number; fill: number; tone: string; pop: number; reduce: boolean }) {
  return (
    <motion.span
      aria-hidden
      className="relative block shrink-0"
      style={{ width: px, height: px }}
      // A star that just got picked pops once; `pop` changes on each pick.
      key={pop}
      initial={reduce || !pop ? false : { scale: 0.7 }}
      animate={{ scale: 1 }}
      transition={springs.wobble}
    >
      <Star size={px} strokeWidth={1.5} strokeLinejoin="round" className="absolute inset-0 fill-current text-[color-mix(in_srgb,var(--kiln-ink)_13%,transparent)]" />
      <motion.span
        className="absolute inset-y-0 start-0 overflow-hidden"
        initial={false}
        animate={{ width: `${fill * 100}%` }}
        transition={reduce ? { duration: 0 } : spring}
      >
        <Star size={px} strokeWidth={1.5} strokeLinejoin="round" className="block max-w-none fill-current" style={{ color: tone }} />
      </motion.span>
    </motion.span>
  );
}

export function Rating({
  value: valueProp,
  defaultValue = 0,
  onValueChange,
  max = 5,
  step = 0.5,
  readOnly = false,
  disabled: disabledProp = false,
  allowClear = true,
  variant = "stars",
  size = "md",
  showValue,
  count,
  locale = "en-US",
  levels,
  name,
  form,
  required,
  labels,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  className = "",
  ref,
  ...rest
}: RatingProps) {
  const uid = useId();
  const reduce = useReduceMotion();
  const nf = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const one = useMemo(() => new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }), [locale]);
  const text = { ...ratingLabels, ...labels };
  const [current, setCurrent, setOwn] = useControllableState(valueProp, defaultValue, onValueChange);
  const value = Math.min(max, Math.max(0, current));
  const [hover, setHover] = useState<number | null>(null);
  const [pop, setPop] = useState<{ at: number; n: number }>({ at: -1, n: 0 });
  const row = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLElement>(null);
  const disabled = useFieldsetDisabled(rootRef) || disabledProp;
  const setRoot = useMergedRefs<HTMLElement>(rootRef, ref as never);
  useFormReset(rootRef, () => setOwn(defaultValue), form);
  const s = SIZE[size];
  const interactive = !readOnly && !disabled;
  const shown = interactive && hover !== null ? hover : value;
  // Read-only decimals (4.6) draw as the nearest half star.
  const drawn = Math.round(shown * 2) / 2;
  const tone = interactive ? "var(--kiln-signal)" : "var(--kiln-ink)";
  // A half star keeps the word of the whole star below it (3.5 is still "Good"), never rounds up.
  const wordFor = (v: number) => (levels && v > 0 ? levels[Math.min(levels.length, Math.max(1, Math.floor(v))) - 1] : undefined);
  const word = wordFor(shown);
  const stated = (v: number) => fillLabel(ariaLabel ? text.named : text.value, { value: one.format(v), max: nf.format(max), name: ariaLabel ?? "" });
  const valueText = `${fillLabel(text.value, { value: one.format(value), max: nf.format(max) })}${wordFor(value) ? `, ${wordFor(value)}` : ""}`;
  const countText = count === undefined ? "" : fillLabel(text.count, { count: nf.format(count) });
  const withValue = showValue ?? (readOnly || count !== undefined);

  const commit = (next: number) => {
    const v = clampTo(next, max, step);
    const final = allowClear && v === value ? 0 : v;
    setCurrent(final);
    setPop((p) => ({ at: Math.ceil(final) - 1, n: p.n + 1 }));
  };

  // Which value the pointer is over: the left half of a star is .5 when half steps are on.
  const fromPointer = (e: { clientX: number }) => {
    const el = row.current;
    if (!el) return 0;
    const box = el.getBoundingClientRect();
    const pitch = s.px + s.gap;
    // From the start edge: the left in left-to-right, the right in right-to-left.
    const from = isRtl(el) ? box.right - e.clientX : e.clientX - box.left;
    const x = Math.min(max * pitch - s.gap - 0.01, Math.max(0, from - PAD));
    const i = Math.min(max - 1, Math.floor(x / pitch));
    const inStar = (x - i * pitch) / s.px;
    return step === 0.5 && inStar <= 0.5 ? i + 0.5 : i + 1;
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!interactive) return;
    const k = logicalKey(e.key, isRtl(e.currentTarget));
    let next: number | null = null;
    if (k === "ArrowRight" || k === "ArrowUp") next = value + step;
    else if (k === "ArrowLeft" || k === "ArrowDown") next = value - step;
    else if (k === "Home") next = 0;
    else if (k === "End") next = max;
    else if (/^\d$/.test(k) && Number(k) <= max) next = Number(k);
    if (next === null) return;
    e.preventDefault();
    const v = clampTo(next, max, step);
    if (v === value) return;
    setCurrent(v);
    if (v > value) setPop((p) => ({ at: Math.ceil(v) - 1, n: p.n + 1 }));
  };

  const meta = (
    <>
      {withValue && (
        <span className={`relative inline-grid font-medium tabular-nums ${hover !== null && interactive ? "text-ink-muted" : "text-ink"} ${s.text}`} aria-hidden>
          {one.format(shown)}
        </span>
      )}
      {word && (
        <span aria-hidden className={`whitespace-nowrap text-ink-muted ${size === "lg" ? "text-body-lg leading-6" : s.text}`}>
          {word}
        </span>
      )}
      {count !== undefined && withValue && (
        <span aria-hidden className={`-mx-0.5 text-ink-faint ${s.text}`}>
          ·
        </span>
      )}
      {count !== undefined && (
        <span className={`whitespace-nowrap text-ink-muted ${s.text}`}>
          {countText}
        </span>
      )}
    </>
  );

  if (variant === "compact") {
    return (
      <span
        role="img"
        {...(rest as ComponentProps<"span">)}
        ref={setRoot}
        aria-label={`${stated(value)}${count !== undefined ? `, ${countText}` : ""}`}
        className={`inline-flex h-7 items-center gap-1 rounded-full bg-inset ps-2 pe-2.5 ${className}`}
      >
        <Star aria-hidden size={16} strokeWidth={1.5} strokeLinejoin="round" className="shrink-0 fill-current text-ink" />
        <span aria-hidden className="text-label font-medium leading-5 tabular-nums text-ink">
          {one.format(value)}
        </span>
        {count !== undefined && (
          <span aria-hidden className="text-label leading-5 tabular-nums text-ink-muted">
            ({nf.format(count)})
          </span>
        )}
      </span>
    );
  }

  const stars = Array.from({ length: max }, (_, i) => (
    <StarCell key={i} px={s.px} fill={Math.min(1, Math.max(0, drawn - i))} tone={tone} pop={i <= pop.at ? pop.n : 0} reduce={reduce} />
  ));

  if (readOnly) {
    return (
      <div {...rest} ref={setRoot} className={`inline-flex items-center gap-1.5 ${className}`}>
        <div role="img" aria-label={stated(value)} className="flex items-center" style={{ gap: s.gap }}>
          {stars}
        </div>
        {meta}
      </div>
    );
  }

  return (
    <div {...rest} ref={setRoot} className={`relative inline-flex items-center gap-2 ${disabled ? "opacity-50" : ""} ${className}`}>
      <div
        ref={row}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={ariaLabelledby ? undefined : (ariaLabel ?? text.name)}
        aria-labelledby={ariaLabelledby}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={valueText}
        aria-disabled={disabled || undefined}
        aria-describedby={count !== undefined ? `${uid}-count` : undefined}
        onKeyDown={onKeyDown}
        onPointerMove={(e) => interactive && e.pointerType === "mouse" && setHover(fromPointer(e))}
        onPointerLeave={() => setHover(null)}
        onClick={(e) => interactive && commit(fromPointer(e))}
        className={`-m-1 flex items-center rounded-chip p-1 ${interactive ? "cursor-pointer" : "cursor-not-allowed"} ${focusRing}`}
        style={{ gap: s.gap }}
      >
        {stars}
      </div>
      <span id={`${uid}-count`} className="contents">
        {meta}
      </span>
      <FormValue name={name} value={value > 0 ? String(value) : ""} form={form} disabled={disabled} required={required} onMissing={() => row.current?.focus()} />
    </div>
  );
}
