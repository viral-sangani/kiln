/*!
 * Kiln · Porcelain · Color swatches
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/color-selector.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities; one component that takes its swatches as data instead of four parts;
 * Kiln's API (`size`, `shape`, `label`, `showValue`); the chosen colour's name beside the label, so the choice is
 * readable as well as seen; a selection ring mixed with ink so it keeps 3:1 on light and dark swatches alike; a
 * struck-through look for unavailable colours; Kiln's focus ring and motion tokens.
 */
"use client";

import { useId, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { LayoutGroup, arc, motion, type Transition } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { useFormReset } from "../../../../core/form-fields.js";
import { fillLabel } from "../../../../core/controls.js";
import { springs } from "../../../../core/motion.js";

export interface ColorSwatchesSwatch {
  /** What the swatches report and submit, e.g. "sage". */
  value: string;
  /** The colour's name, read out and shown beside the label when chosen, e.g. "Sage". */
  label: string;
  /** Any CSS colour, e.g. "#8BA888" or "var(--brand)". Defaults to `value`. */
  color?: string;
  /** Out of stock or not allowed: shown struck through and skipped by the arrow keys. */
  disabled?: boolean;
}

export type ColorSwatchesSize = "sm" | "md" | "lg";
export type ColorSwatchesShape = "circle" | "square";

export interface ColorSwatchesProps extends Omit<ComponentProps<"fieldset">, "onChange" | "defaultValue" | "children"> {
  /** The colours to choose from, in order: `[{ value: "sage", label: "Sage", color: "#8BA888" }, ...]`. */
  swatches: ColorSwatchesSwatch[];
  /** The chosen value, when you control it, e.g. "sage". */
  value?: string;
  /** The starting value when uncontrolled. Leave it out to start with nothing chosen. */
  defaultValue?: string;
  /** Called with the value of the swatch picked. */
  onValueChange?: (value: string) => void;
  /** The visible label, as the group's legend, e.g. "Colour". */
  label?: ReactNode;
  /** Shows the chosen colour's name after the label, e.g. "Colour · Sage". Default true. */
  showValue?: boolean;
  /** sm: 32 px swatches, md: 36 px (default), lg: 40 px, matching Button. */
  size?: ColorSwatchesSize;
  /** Round swatches (default) or rounded squares. */
  shape?: ColorSwatchesShape;
  /** The radio group's name for forms. One is made up when you leave it out. */
  name?: string;
  /** Asks for a choice before the form submits. */
  required?: boolean;
  /** Greys every swatch out and ignores input. */
  disabled?: boolean;
  /** Names the group when there is no visible label, e.g. "Label colour". */
  "aria-label"?: string;
  /** What a screen reader hears for a swatch that can't be picked; `{label}` is its name. Default "{label}, unavailable". */
  unavailableLabel?: string;
}

// The ring hops to the next swatch over a low arc instead of sliding: about 6 px to a neighbour, under 40 px across a
// row of eight. A negative strength bows it above the row in both directions.
const hop: Transition = { ...springs.glide, layout: { ...springs.glide, path: arc({ strength: -0.2 }) } };
const SIZES: Record<ColorSwatchesSize, { well: string; dot: string; gap: string }> = {
  sm: { well: "size-8", dot: "size-4", gap: "gap-2" },
  md: { well: "size-9", dot: "size-5", gap: "gap-2.5" },
  lg: { well: "size-10", dot: "size-6", gap: "gap-3" },
};
const SHAPES: Record<ColorSwatchesShape, { well: string; dot: string }> = {
  circle: { well: "rounded-full", dot: "rounded-full" },
  square: { well: "rounded-control-xs", dot: "rounded-mini" },
};

/**
 * One colour from a short palette, such as a product's finishes or a label's colour. Each swatch is a radio, so arrows
 * move the choice and forms submit it; the ring around the chosen one hops to the next over a low arc.
 */
export function ColorSwatches({
  swatches,
  value,
  defaultValue = "",
  onValueChange,
  label,
  showValue = true,
  size = "md",
  shape = "circle",
  name,
  required = false,
  disabled = false,
  form,
  "aria-label": ariaLabel,
  unavailableLabel = "{label}, unavailable",
  className = "",
  ref,
  ...rest
}: ColorSwatchesProps) {
  const reduce = useReduceMotion();
  const id = useId();
  const [internal, setInternal] = useState(defaultValue);
  const root = useRef<HTMLFieldSetElement>(null);
  const setRoot = useMergedRefs(root, ref);
  useFormReset(root, () => setInternal(defaultValue));
  const current = value ?? internal;
  const chosen = swatches.find((swatch) => swatch.value === current);
  const s = SIZES[size];
  const k = SHAPES[shape];
  const select = (next: string) => {
    if (next === current) return;
    if (value === undefined) setInternal(next);
    onValueChange?.(next);
  };

  return (
    <fieldset {...rest} ref={setRoot} form={form} disabled={disabled} aria-label={label ? undefined : ariaLabel} className={`m-0 min-w-0 border-0 p-0 ${className}`}>
      {label && (
        <legend className="mb-2.5 p-0 text-label font-medium leading-5 text-ink">
          {label}
          {/* The chosen name repeats the checked radio's name, so screen readers skip it. */}
          {showValue && chosen && (
            <span aria-hidden className="font-normal text-ink-muted">
              {" · "}
              {chosen.label}
            </span>
          )}
        </legend>
      )}
      <LayoutGroup id={id}>
        <div className={`flex flex-wrap items-center p-1 ${s.gap}`}>
          {swatches.map((swatch) => {
            const color = swatch.color ?? swatch.value;
            const selected = swatch.value === current;
            const unavailable = disabled || !!swatch.disabled;
            return (
              <motion.label
                key={swatch.value}
                whileTap={reduce || unavailable ? undefined : { scale: 0.92 }}
                transition={springs.snap}
                className={`relative inline-flex shrink-0 ${k.well} ${unavailable ? "cursor-not-allowed" : "cursor-pointer"}`}
              >
                <input
                  type="radio"
                  name={name ?? id}
                  value={swatch.value}
                  checked={selected}
                  disabled={unavailable}
                  required={required}
                  form={form}
                  aria-label={swatch.disabled ? fillLabel(unavailableLabel, { label: swatch.label }) : swatch.label}
                  onChange={() => select(swatch.value)}
                  className="peer sr-only"
                />
                <span
                  aria-hidden
                  className={`relative flex items-center justify-center border border-line bg-inset transition-shadow peer-focus-visible:ring-2 peer-focus-visible:ring-signal peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-page ${s.well} ${k.well} ${
                    unavailable ? "opacity-45" : ""
                  }`}
                >
                  {selected && (
                    // Mixed with ink, the ring is darker than any swatch in Light and lighter than any in Dark.
                    <motion.span
                      layoutId={reduce ? undefined : "swatch-ring"}
                      initial={false}
                      transition={hop}
                      className={`pointer-events-none absolute -inset-1 border-2 ${k.well}`}
                      style={{ borderColor: `color-mix(in oklab, ${color} 40%, var(--kiln-ink))` }}
                    />
                  )}
                  <span className={`${s.dot} ${k.dot} ring-1 ring-inset ring-ink/10`} style={{ backgroundColor: color }} />
                  {swatch.disabled && <span className="absolute h-px w-full -rotate-45 bg-ink-muted" />}
                </span>
              </motion.label>
            );
          })}
        </div>
      </LayoutGroup>
    </fieldset>
  );
}
