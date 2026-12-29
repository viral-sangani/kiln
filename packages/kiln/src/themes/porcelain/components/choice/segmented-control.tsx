/*!
 * Kiln · Porcelain · Segmented control
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/segmented-control/segmented-control.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities instead of the CSS module; Kiln's API (controlled or uncontrolled value, sizes,
 * shape, full width, icons, a hidden form input); a radio group instead of pressed buttons, so screen readers hear one
 * choice; disabled options and a disabled control (Arc issue #43), skipped by the arrow keys; the shared reduced-motion
 * hook.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useId, useRef, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { LayoutGroup, motion } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { isRtl, logicalKey, rovingIndex } from "../../../../core/controls.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { useControllableState } from "../../../../core/state.js";
import { FormValue, useFieldsetDisabled, useFormReset } from "../../../../core/form-fields.js";

export interface SegmentedControlOption {
  /** The value reported when this segment is chosen, e.g. "week". */
  value: string;
  /** The segment's text, e.g. "Week". With `hideLabel` it becomes the accessible name and the tooltip instead. */
  label: string;
  /** A 16 px glyph before the label, e.g. `<CalendarDays />`. */
  icon?: ReactNode;
  /** Shows only the icon; the label is still read by screen readers and shown on hover. */
  hideLabel?: boolean;
  /** Content after the label, such as a count: `<span>12</span>`. */
  accessory?: ReactNode;
  /** Greys this segment out and skips it with the arrow keys, e.g. a view the current plan lacks. */
  disabled?: boolean;
}

export type SegmentedControlSize = "sm" | "md" | "lg";
export type SegmentedControlShape = "rounded" | "pill";

export interface SegmentedControlProps extends Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "children" | "role"> {
  /** The segments, in order: `[{ value: "day", label: "Day" }, { value: "week", label: "Week" }]`. */
  options: SegmentedControlOption[];
  /** The chosen value, when you control it, e.g. "week". */
  value?: string;
  /** The value chosen at first when uncontrolled. Defaults to the first enabled segment. */
  defaultValue?: string;
  /** Called with the new value when a segment is chosen by click or arrow key. */
  onValueChange?: (value: string) => void;
  /** 32, 36 or 40 px tall (default md, 36). */
  size?: SegmentedControlSize;
  /** Rounded corners or a pill. Defaults to a pill in Liquid Glass and rounded corners in Porcelain. */
  shape?: SegmentedControlShape;
  /** Stretches across its container, the segments sharing the width equally. */
  fullWidth?: boolean;
  /** Greys out the whole control and ignores input. */
  disabled?: boolean;
  /** Posts the value under this name, e.g. "calendarView". A disabled control posts nothing. */
  name?: string;
  /** The id of the form to post with, when the control sits outside it. */
  form?: string;
  /** Names the group when there is no visible label, e.g. "Calendar view". */
  "aria-label"?: string;
  /** Points at a visible label's id instead of `aria-label`. */
  "aria-labelledby"?: string;
}

const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

const SIZES: Record<SegmentedControlSize, { track: string; item: string; icon: string; square: string }> = {
  sm: { track: "h-8 p-0.5", item: "h-7 gap-1.5 px-2.5 text-label leading-5", icon: "[&_svg]:size-4", square: "w-7 px-0" },
  md: { track: "h-9 p-1", item: "h-7 gap-1.5 px-3 text-label leading-5", icon: "[&_svg]:size-4", square: "w-8 px-0" },
  lg: { track: "h-10 p-1", item: "h-8 gap-2 px-3.5 text-body leading-5", icon: "[&_svg]:size-4", square: "w-9 px-0" },
};

// Leave breathing room around the travelling selection even in compact rows.
const LENS_SIZES: typeof SIZES = {
  sm: { ...SIZES.sm, track: "h-8 p-[3px]", item: "h-[26px] gap-1.5 px-2.5 text-label leading-5" },
  md: { ...SIZES.md, track: "h-10 p-1", item: "h-8 gap-1.5 px-3 text-label leading-5" },
  lg: { ...SIZES.lg, track: "h-12 p-1", item: "h-10 gap-2 px-4 text-body leading-5", square: "w-10 px-0" },
};

const RADII: Record<SegmentedControlSize, { track: string; item: string }> = {
  sm: { track: "rounded-control-sm", item: "rounded-control-xs" },
  md: { track: "rounded-control", item: "rounded-control-xs" },
  lg: { track: "rounded-control", item: "rounded-control-xs" },
};

/**
 * One choice from a few, shown side by side on a sunken track; a highlight follows the chosen segment. A radio
 * group: Tab reaches the chosen segment, and the arrow keys, Home and End move the choice.
 */
export function SegmentedControl({
  options,
  value,
  defaultValue,
  onValueChange,
  size = "md",
  shape,
  fullWidth = false,
  disabled: disabledProp = false,
  name,
  form,
  className = "",
  ref,
  ...rest
}: SegmentedControlProps) {
  const id = useId();
  const reduce = useReduceMotion();
  const isOff = (i: number) => disabled || Boolean(options[i]?.disabled);
  const start = () => defaultValue ?? options.find((o) => !o.disabled)?.value ?? options[0]?.value;
  const [current, setCurrent, setOwn] = useControllableState<string | undefined>(value, start, onValueChange as ((v: string | undefined) => void) | undefined);
  const root = useRef<HTMLDivElement>(null);
  const disabled = useFieldsetDisabled(root) || disabledProp;
  const track = useSkin("track", "segmented", disabled || reduce, current);
  const s = track ? LENS_SIZES[size] : SIZES[size];
  const pill = shape === "pill" || (shape === undefined && !!track);
  const radius = pill ? { track: "rounded-full", item: "rounded-full" } : RADII[size];
  const setRoot = useMergedRefs(root, ref);
  useFormReset(root, () => setOwn(start()), form);
  const selected = options.findIndex((o) => o.value === current);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  // The chosen segment is the tab stop; with none chosen (or a disabled one), the first enabled segment is.
  const tabStop = selected >= 0 && !isOff(selected) ? selected : rovingIndex("Home", 0, options.length, (i) => !isOff(i));

  const choose = (i: number) => {
    const next = options[i];
    if (!next || isOff(i)) return;
    setCurrent(next.value);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const to = rovingIndex(logicalKey(e.key, isRtl(e.currentTarget)), i, options.length, (j) => !isOff(j));
    if (to < 0) return;
    e.preventDefault();
    buttons.current[to]?.focus();
    choose(to);
  };

  return (
    <div
      {...rest}
      {...track?.host}
      ref={setRoot}
      role="radiogroup"
      aria-disabled={disabled || undefined}
      className={`relative isolate max-w-full shrink-0 items-center gap-0.5 bg-tint transition-opacity duration-200 dark:bg-inset dark:shadow-[inset_0_0_0_1px_var(--kiln-line)] ${fullWidth ? "flex w-full" : "inline-flex"} ${s.track} ${radius.track} ${disabled ? "opacity-50" : ""} ${className}`}
    >
      {track?.layer}
      <LayoutGroup id={id}>
        {options.map((o, i) => {
          const on = i === selected;
          const off = isOff(i);
          return (
            <button
              key={o.value}
              ref={(el) => {
                buttons.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={o.hideLabel ? o.label : undefined}
              title={o.hideLabel ? o.label : undefined}
              disabled={off}
              tabIndex={i === tabStop ? 0 : -1}
              onClick={() => choose(i)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={`group/segment relative isolate flex min-w-0 items-center justify-center whitespace-nowrap font-medium tracking-[-0.003em] transition-colors duration-150 disabled:cursor-not-allowed ${
                fullWidth ? "flex-1" : "shrink-0"
              } ${s.item} ${s.icon} ${o.hideLabel ? s.square : ""} ${radius.item} ${
                on || (track && !off) ? "text-ink" : off ? "text-ink-faint" : "text-ink-muted hover:text-ink"
              } ${off && !disabled ? "opacity-60" : ""} ${ring}`}
            >
              {on && (track ? (
                <span aria-hidden data-glass-highlight="" className={`absolute inset-0 -z-10 ${radius.item}`} />
              ) : (
                <motion.span
                  aria-hidden
                  layoutId="thumb"
                  layoutDependency={current}
                  transition={reduce ? { duration: 0 } : springs.glide}
                  className={`absolute inset-0 -z-10 bg-panel shadow-button dark:bg-float ${radius.item}`}
                />
              ))}
              {o.icon && <span className={`flex shrink-0 ${on ? "" : "opacity-90"}`}>{o.icon}</span>}
              {!o.hideLabel && <span className="min-w-0 truncate">{o.label}</span>}
              {o.accessory}
            </button>
          );
        })}
      </LayoutGroup>
      <FormValue name={name} value={current ?? null} form={form} disabled={disabled} />
    </div>
  );
}
