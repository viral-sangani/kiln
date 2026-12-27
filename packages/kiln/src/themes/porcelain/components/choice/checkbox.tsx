/*!
 * Kiln · Porcelain · Checkbox
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/choice/checkbox.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 * Also: the box draws what the native input holds (CSS on :checked and :indeterminate), so a value written through the
 * ref, a form reset or react-hook-form's defaults show without React state.
 */
"use client";

import { useId, useLayoutEffect, useReducer, useRef, type ComponentProps, type ReactNode } from "react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { useFormReset } from "../../../../core/form-fields.js";

/** `"mixed"` draws a dash: some of the items it controls are on. */
export type CheckedState = boolean | "mixed";

export interface CheckboxProps extends Omit<ComponentProps<"input">, "type" | "size" | "checked" | "defaultChecked"> {
  /** Controlled state. Leave it out and the browser keeps the state, so form libraries and form resets work. */
  checked?: CheckedState;
  /** Starting state when uncontrolled. */
  defaultChecked?: CheckedState;
  /** Called with the new value. A mixed box always turns on. */
  onCheckedChange?: (checked: boolean) => void;
  /** The box: 16 px for sm, 18 px for md. Either way the whole row is the target. */
  size?: "md" | "sm";
  /** Error turns the box and the description red. */
  validation?: "none" | "error";
  /** Text beside the box that names it. Without one, pass aria-label. */
  label?: ReactNode;
  /** A muted line under the label. */
  description?: ReactNode;
  /** Error message in the description's place. Setting it turns the box red and announces the message. */
  error?: ReactNode;
  /** Class for the row (a label) that holds the box and its text. */
  className?: string;
}

const CHECK = "M2.75 8.25 6.25 11.75 13.25 4.5";
const DASH = "M3.75 8h8.5";

/**
 * A check box with a label. Without `checked` the native input keeps its own state, as a plain `<input
 * type="checkbox">` does: `register` from react-hook-form, `defaultChecked` and form resets all show. Other input
 * props (name, value, required, form, onChange) go to the input; className goes to the row.
 */
export function Checkbox({
  checked,
  defaultChecked = false,
  onCheckedChange,
  size = "md",
  validation = "none",
  label,
  description: descriptionProp,
  error: errorMessage,
  className = "",
  id,
  ref,
  disabled,
  onChange,
  "aria-describedby": describedBy,
  ...rest
}: CheckboxProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const labelId = `${inputId}-label`;
  const descId = `${inputId}-description`;
  const inner = useRef<HTMLInputElement>(null);
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const setRef = useMergedRefs(inner, ref);
  const reduce = useReduceMotion();
  const controlled = checked !== undefined;

  const error = Boolean(errorMessage) || validation === "error";
  const description = errorMessage || descriptionProp;
  const md = size === "md";

  // Only the DOM property carries "mixed", to assistive tech and to the :indeterminate the box draws from. A click
  // clears it, as it should: a mixed box turns on. If the caller keeps it mixed, the redraw puts that back.
  useLayoutEffect(() => {
    if (!inner.current) return;
    if (controlled) inner.current.indeterminate = checked === "mixed";
  });
  useLayoutEffect(() => {
    if (inner.current && !controlled && defaultChecked === "mixed") inner.current.indeterminate = true;
    // Once, on mount: after that the box is the browser's.
  }, []);
  // A reset puts the checked state back by itself; "mixed" is only a property, so put that back too.
  useFormReset(inner, () => {
    if (inner.current && !controlled) inner.current.indeterminate = defaultChecked === "mixed";
  });

  const fill = error ? "peer-checked:bg-critical peer-indeterminate:bg-critical" : "peer-checked:bg-signal peer-indeterminate:bg-signal";
  const hover = disabled
    ? ""
    : `group-hover:bg-inset ${
        error
          ? "group-hover:peer-checked:bg-[color-mix(in_oklab,var(--kiln-critical)_88%,white)] group-hover:peer-indeterminate:bg-[color-mix(in_oklab,var(--kiln-critical)_88%,white)]"
          : "group-hover:peer-checked:bg-[color-mix(in_oklab,var(--kiln-signal)_88%,white)] group-hover:peer-indeterminate:bg-[color-mix(in_oklab,var(--kiln-signal)_88%,white)]"
      }`;
  const edge = error ? "shadow-[inset_0_0_0_1px_var(--kiln-critical)]" : "shadow-[inset_0_0_0_1px_var(--kiln-ink-faint)]";
  const glint = "peer-checked:shadow-[inset_0_1px_0_color-mix(in_srgb,var(--kiln-glint)_12%,transparent)] peer-indeterminate:shadow-[inset_0_1px_0_color-mix(in_srgb,var(--kiln-glint)_12%,transparent)]";
  // The mark draws itself in (stroke-dashoffset on a path of length 1) or, with reduced motion, fades.
  const mark = `pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-white opacity-0 [stroke-dasharray:1_2] ${
    reduce ? "[stroke-dashoffset:0] transition-opacity duration-150" : "[stroke-dashoffset:1] transition-[stroke-dashoffset,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
  } ${md ? "size-3.5" : "size-3"}`;
  const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

  // Disabled dims the box and its label, not the description: that is where the reason stands.
  const dim = disabled ? "opacity-50" : "";
  return (
    <label className={`group inline-flex items-start gap-2 ${disabled ? "cursor-not-allowed" : "cursor-pointer"} ${className}`}>
      <span className={`relative flex h-5 shrink-0 items-center ${dim}`}>
        <input
          ref={setRef}
          id={inputId}
          type="checkbox"
          {...(controlled ? { checked: checked === true } : { defaultChecked: defaultChecked === true })}
          disabled={disabled}
          aria-labelledby={label ? labelId : undefined}
          aria-describedby={[describedBy, description ? descId : undefined].filter(Boolean).join(" ") || undefined}
          aria-invalid={error || undefined}
          onChange={(e) => {
            onChange?.(e);
            if (controlled) redraw();
            onCheckedChange?.(e.target.checked);
          }}
          // 4 px past the box on every side, so the box alone is a 24 px target.
          className="peer absolute -inset-1 m-0 cursor-[inherit] opacity-0"
          {...rest}
        />
        <span
          aria-hidden
          className={`grid shrink-0 place-items-center rounded-key bg-panel transition-[background-color,box-shadow,scale] duration-150 motion-safe:group-active:scale-95 ${
            md ? "size-[18px]" : "size-4"
          } ${edge} ${fill} ${glint} ${hover} peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-page ${
            error ? "peer-focus-visible:ring-critical" : "peer-focus-visible:ring-signal"
          }`}
        />
        <svg {...svg} className={`${mark} peer-[:checked:not(:indeterminate)]:opacity-100 peer-[:checked:not(:indeterminate)]:[stroke-dashoffset:0]`}>
          <path d={CHECK} pathLength={1} />
        </svg>
        <svg {...svg} className={`${mark} peer-indeterminate:opacity-100 peer-indeterminate:[stroke-dashoffset:0]`}>
          <path d={DASH} pathLength={1} />
        </svg>
      </span>

      {(label || description) && (
        <span className="flex min-w-0 flex-col gap-0.5">
          {label && (
            <span id={labelId} className={`text-ink ${md ? "text-body leading-5" : "text-label leading-5"} ${dim}`}>
              {label}
            </span>
          )}
          {description && (
            <span id={descId} className={`${md ? "text-label leading-5" : "text-caption leading-4"} ${error ? "text-critical-ink" : "text-ink-muted"}`}>
              {description}
            </span>
          )}
        </span>
      )}
      <span className="sr-only" role="status" aria-live="polite">
        {errorMessage || null}
      </span>
    </label>
  );
}
