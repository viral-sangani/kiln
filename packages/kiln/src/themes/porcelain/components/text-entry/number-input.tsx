/*!
 * Kiln · Porcelain · Number input
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/text-entry/number-input.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from UI Stacks, components/choice/quantity-stepper.tsx @ 71248f2 (the pill look, and the minus that turns into
 * remove at the minimum).
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 * Also: typed text is read in the locale's own marks and a percent field takes what is typed as percent; the field can
 * be emptied (null); it posts a plain number through the shared form value, nothing while disabled, and goes back on a
 * form reset; every word is in `labels`.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useEffect, useId, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion, useAnimationControls } from "motion/react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { fillLabel } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { FormValue, useFormReset } from "../../../../core/form-fields.js";
import { decimalsOf, parseLocaleNumber } from "../../../../core/numbers.js";

export type NumberInputSize = "sm" | "md" | "lg";
/** split: − value +, with the value centred. end: the value at the start and both steppers at the end. pill: a compact
 *  rounded control for a cart line or a guest count. */
export type NumberInputVariant = "split" | "end" | "pill";

/** Every word the field says. `{name}` is filled in. */
export const numberInputLabels = {
  increase: "Increase",
  decrease: "Decrease",
  /** The minus button at the minimum when `onRemove` is set. `{name}` is the field's name, or "item". */
  remove: "Remove {name}",
  item: "item",
};

export type NumberInputLabels = typeof numberInputLabels;

type NativeInput = Omit<ComponentProps<"input">, "value" | "defaultValue" | "size" | "prefix" | "type" | "min" | "max" | "step" | "name" | "form" | "required">;

export interface NumberInputProps extends NativeInput {
  /** The number, when you control it; null when the field is empty. */
  value?: number | null;
  /** The number it starts with, e.g. 2. Null starts empty. Default: 0, or `min` when that is above 0. */
  defaultValue?: number | null;
  /** Called with the clamped, rounded number, or null once the field is emptied: on each step, and when typing is
   *  committed (Enter or leaving the field). */
  onValueChange?: (value: number | null) => void;
  /** The lowest number, e.g. 0. */
  min?: number;
  /** The highest number, e.g. 12. */
  max?: number;
  /** One press of a stepper or an arrow key, e.g. 0.5. Shift, Page Up and Page Down move ten steps. Default 1, or 0.01
   *  (one percent) in a percent field. */
  step?: number;
  /** Text after the number, e.g. "bikes", "%" or "kg". */
  unit?: ReactNode;
  /** Text before the number, e.g. "$". */
  prefix?: ReactNode;
  /** How the number reads when not being typed, e.g. `{ style: "percent" }`, where 0.6 shows 60% and typing 60 gives 0.6.
   *  Defaults to the locale's grouping with the step's decimals. */
  formatOptions?: Intl.NumberFormatOptions;
  /** The locale that writes and reads the number, e.g. "de-DE" for 1.250,5. Default "en-US". */
  locale?: string;
  variant?: NumberInputVariant;
  /** 32, 36 or 40 px tall, as Input. */
  size?: NumberInputSize;
  label?: ReactNode;
  /** Helper text under the field. An error takes its place. */
  hint?: ReactNode;
  /** Error text under the field; turns the edge red. */
  error?: ReactNode;
  disabled?: boolean;
  /** The name the plain number posts under, e.g. "quantity". */
  name?: string;
  /** The id of the form it posts with, when it sits outside it. */
  form?: string;
  /** Stops the form from sending while the field is empty. */
  required?: boolean;
  /** At the minimum, the minus turns into a remove button that calls this, as on a cart line. */
  onRemove?: () => void;
  /** Replace any word, e.g. for another language. */
  labels?: Partial<NumberInputLabels>;
  /** Class for the wrapper that holds the label, the field and the message. */
  className?: string;
}

const spring = springs.glide;
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

// The same heights as Input at each size; the steppers are 24 px or more.
const SIZES: Record<NumberInputSize, { box: string; btn: string; icon: number; text: string; pad: string }> = {
  sm: { box: "h-8 p-1 rounded-control-sm", btn: "size-6", icon: 16, text: "text-label leading-5", pad: "px-2" },
  md: { box: "h-9 p-1 rounded-control", btn: "size-7", icon: 16, text: "text-body leading-5", pad: "px-2.5" },
  lg: { box: "h-10 p-1 rounded-control", btn: "size-8", icon: 20, text: "text-body-lg leading-[22px]", pad: "px-2.5" },
};

// A one-character prefix or a %, ° unit sits tight against the number ($1,250, 80%); words get a space.
const symbol = (n: ReactNode) => typeof n === "string" && (n.length === 1 || /^[%°]/.test(n));

export function NumberInput({
  value,
  defaultValue,
  onValueChange,
  min = -Infinity,
  max = Infinity,
  step: stepProp,
  unit,
  prefix,
  formatOptions,
  locale = "en-US",
  variant = "split",
  size = "md",
  label,
  hint,
  error,
  disabled = false,
  name,
  form,
  required,
  onRemove,
  labels,
  id,
  ref,
  "aria-label": ariaLabel,
  "aria-describedby": describedBy,
  onKeyDown: onKeyDownProp,
  onBlur,
  onFocus,
  onChange,
  className = "",
  ...rest
}: NumberInputProps) {
  const fieldSkin = useSkin("field", "control");
  const text = { ...numberInputLabels, ...labels };
  const uid = useId();
  const inputId = id ?? `${uid}-input`;
  const msgId = `${uid}-message`;
  const reduce = useReduceMotion();
  const s = SIZES[size];
  const percent = formatOptions?.style === "percent";
  // What is typed is shown ×100 in a percent field: typing 60 means 0.6.
  const scale = percent ? 100 : 1;
  const step = stepProp ?? (percent ? 0.01 : 1);
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  const decimals = Math.max(decimalsOf(step), formatOptions?.maximumFractionDigits !== undefined ? formatOptions.maximumFractionDigits + (percent ? 2 : 0) : 0);
  const round = (n: number) => Number(n.toFixed(Math.min(20, decimals)));
  // Where a step from an empty field lands.
  const start = clamp(Number.isFinite(min) ? Math.max(0, min) : 0);

  const initial = () => (defaultValue === undefined ? start : defaultValue === null ? null : clamp(defaultValue));
  const [own, setOwn] = useState<number | null>(initial);
  const current = value !== undefined ? (value === null ? null : clamp(value)) : own;
  // The text being typed; null while the field shows the formatted number.
  const [draft, setDraft] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const refs = useMergedRefs(input, ref);
  const nudge = useAnimationControls();

  const fmt = new Intl.NumberFormat(locale, { maximumFractionDigits: Math.max(decimals - (percent ? 2 : 0), 0), minimumFractionDigits: 0, ...formatOptions });
  const shownText = current === null ? "" : fmt.format(current);

  // The latest value for the press-and-hold repeat, which runs outside React renders.
  const latest = useRef(current);
  useEffect(() => {
    latest.current = current;
  });
  const hold = useRef<{ t?: ReturnType<typeof setTimeout>; i?: ReturnType<typeof setInterval> }>({});
  const stopHold = () => {
    clearTimeout(hold.current.t);
    clearInterval(hold.current.i);
    hold.current = {};
  };
  useEffect(() => stopHold, []);

  // A form reset puts the starting number back and drops a half-typed one.
  useFormReset(input, () => {
    setDraft(null);
    if (value === undefined) {
      const back = initial();
      latest.current = back;
      setOwn(back);
    }
  }, form);

  /** A small sideways nudge when a value hits the limit. */
  const bump = () => {
    if (!reduce) nudge.start({ x: [0, -3, 3, -1.5, 0], transition: { duration: 0.32 } });
  };

  const set = (n: number | null) => {
    const next = n === null ? null : round(clamp(n));
    if (n !== null && next !== n && next === latest.current) bump();
    if (next === latest.current) return false;
    latest.current = next;
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
    return true;
  };

  /** Typed text becomes the value (clamped and rounded); empty text empties the field; junk puts the old value back. */
  const commit = () => {
    if (draft === null) return latest.current;
    setDraft(null);
    if (!draft.trim()) {
      set(null);
      return null;
    }
    const typed = parseLocaleNumber(draft, locale);
    if (typed === null) return latest.current;
    const n = typed / scale;
    set(n);
    if (round(clamp(n)) !== round(n)) bump();
    return latest.current;
  };

  const stepBy = (count: number) => {
    const base = commit();
    return set(base === null ? start : base + count * step);
  };

  const removable = Boolean(onRemove) && current !== null && current <= min;
  // Whether the minus button was already Remove when the pointer went down.
  const downRemovable = useRef(false);

  /** One step now, then repeat while the pointer stays down. */
  const press = (d: 1 | -1, shift: boolean) => {
    if (disabled) return;
    if (d < 0 && removable) return;
    const count = d * (shift ? 10 : 1);
    stepBy(count);
    stopHold();
    hold.current.t = setTimeout(() => {
      hold.current.i = setInterval(() => {
        if (!set((latest.current ?? start) + count * step)) stopHold();
      }, 70);
    }, 420);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    onKeyDownProp?.(e);
    if (e.defaultPrevented) return;
    const k = e.key;
    const big = e.shiftKey ? 10 : 1;
    if (k === "ArrowUp" || k === "ArrowDown") {
      e.preventDefault();
      stepBy((k === "ArrowUp" ? 1 : -1) * big);
    } else if (k === "PageUp" || k === "PageDown") {
      e.preventDefault();
      stepBy(k === "PageUp" ? 10 : -10);
    } else if ((k === "Home" && Number.isFinite(min)) || (k === "End" && Number.isFinite(max))) {
      e.preventDefault();
      setDraft(null);
      set(k === "Home" ? min : max);
    } else if (k === "Enter") {
      commit();
    } else if (k === "Escape" && draft !== null) {
      e.preventDefault();
      setDraft(null);
    } else if ((k === "Delete" || k === "Backspace") && removable && draft === null) {
      e.preventDefault();
      onRemove?.();
    }
  };

  const invalid = Boolean(error);
  const message = error || hint;
  const atMin = current !== null && current <= min;
  const atMax = current !== null && current >= max;
  const shown = draft ?? shownText;
  const tap = reduce || disabled ? undefined : { scale: 0.9 };
  const pill = variant === "pill";
  const btn = `relative grid ${s.btn} shrink-0 place-items-center rounded-full bg-panel text-ink shadow-button dark:bg-float after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:opacity-0 after:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_18%,transparent)] dark:after:opacity-100 transition-opacity disabled:cursor-not-allowed disabled:opacity-40 ${ring}`;
  const edge = invalid ? "shadow-[0_0_0_1px_var(--kiln-critical)]" : pill ? "" : "shadow-control";
  const focus = `has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-offset-2 has-[input:focus-visible]:ring-offset-page ${
    invalid ? "has-[input:focus-visible]:ring-critical" : "has-[input:focus-visible]:ring-signal"
  }`;
  const swap = reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6, rotate: -30 };
  const named = typeof ariaLabel === "string" ? ariaLabel : typeof label === "string" ? label : "";
  const removeName = fillLabel(text.remove, { name: named.replace(/^quantity\b,?\s*/i, "") || text.item });

  const stepper = (d: 1 | -1) => {
    const asRemove = d < 0 && removable;
    return (
      <motion.button
        type="button"
        tabIndex={-1}
        aria-label={asRemove ? removeName : d > 0 ? text.increase : text.decrease}
        disabled={disabled || (asRemove ? false : d > 0 ? atMax : atMin)}
        whileTap={tap}
        // keeps focus (and the caret) in the field
        onMouseDown={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          if (d < 0) downRemovable.current = removable;
          if (e.button === 0) press(d, e.shiftKey);
        }}
        onClick={(e) => {
          // A press that only stepped down to the minimum must not also remove the line on release.
          if (asRemove) {
            if (e.detail === 0 || downRemovable.current) onRemove?.();
            return;
          }
          // pointer presses were handled on pointer down; this is a keyboard or assistive click
          if (e.detail === 0) stepBy(d);
        }}
        className={btn}
      >
        {d > 0 ? (
          <Plus size={s.icon} strokeWidth={1.5} />
        ) : (
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span key={asRemove ? "remove" : "minus"} initial={swap} animate={{ opacity: 1, scale: 1, rotate: 0 }} exit={swap} transition={spring} className="flex">
              {asRemove ? <Trash2 size={s.icon - 2} strokeWidth={1.5} /> : <Minus size={s.icon} strokeWidth={1.5} />}
            </motion.span>
          </AnimatePresence>
        )}
      </motion.button>
    );
  };

  // The visible number sits in a span that sizes the box; the real input lies on top with clear text,
  // so the caret and selection line up while the number changes in place.
  const field = (
    <motion.span animate={nudge} className={`flex min-w-0 items-center ${variant === "end" ? "flex-1" : "flex-1 justify-center"} ${pill ? "px-1.5" : s.pad}`}>
      {prefix && <span className={`pointer-events-none shrink-0 text-ink-muted ${symbol(prefix) ? "me-px" : "me-1"} ${s.text}`}>{prefix}</span>}
      <span className={`relative inline-grid min-w-[1ch] max-w-full font-medium tabular-nums text-ink ${s.text}`}>
        <span aria-hidden className="truncate whitespace-pre">
          {shown || " "}
        </span>
        <input
          {...rest}
          ref={refs}
          id={inputId}
          type="text"
          inputMode={decimals > 0 || min < 0 ? "decimal" : "numeric"}
          autoComplete="off"
          spellCheck={false}
          role="spinbutton"
          aria-valuenow={current ?? undefined}
          aria-valuemin={Number.isFinite(min) ? min : undefined}
          aria-valuemax={Number.isFinite(max) ? max : undefined}
          aria-valuetext={current === null ? undefined : typeof unit === "string" ? `${shownText} ${unit}` : shownText}
          aria-label={label ? undefined : ariaLabel}
          aria-invalid={invalid || undefined}
          aria-required={required || undefined}
          aria-describedby={[describedBy, message ? msgId : undefined].filter(Boolean).join(" ") || undefined}
          disabled={disabled}
          value={shown}
          onChange={(e) => {
            setDraft(e.target.value);
            onChange?.(e);
          }}
          onKeyDown={onKeyDown}
          onBlur={(e) => {
            commit();
            onBlur?.(e);
          }}
          onFocus={(e) => {
            e.target.select();
            onFocus?.(e);
          }}
          className={`absolute inset-y-0 start-0 w-[calc(100%+2px)] bg-transparent p-0 text-transparent caret-ink outline-none selection:bg-signal-wash disabled:cursor-not-allowed ${
            variant === "end" ? "" : "text-center"
          }`}
        />
      </span>
      {unit && <span className={`pointer-events-none shrink-0 truncate text-ink-muted ${symbol(unit) ? "ms-px" : "ms-1"} ${s.text}`}>{unit}</span>}
    </motion.span>
  );

  return (
    <div className={`relative flex flex-col ${pill ? "w-fit" : "w-full"} ${className}`}>
      {label && (
        <label htmlFor={inputId} className="mb-1.5 w-fit text-body font-medium leading-5 text-ink">
          {label}
        </label>
      )}
      <div
        {...fieldSkin?.host}
        onPointerUp={stopHold}
        onPointerLeave={stopHold}
        onPointerCancel={stopHold}
        onMouseDown={(e) => {
          // a press on the padding focuses the number
          if (disabled || e.target === input.current) return;
          if (!(e.target as HTMLElement).closest("button")) {
            e.preventDefault();
            input.current?.focus();
          }
        }}
        className={`flex items-center gap-1 transition-[background-color,box-shadow] duration-150 ${s.box} ${pill ? "w-fit rounded-full bg-tint" : "w-full bg-panel"} ${edge} ${focus} ${
          disabled ? "cursor-not-allowed opacity-50" : `cursor-text ${pill ? "" : "hover:not-focus-within:bg-inset"}`
        }`}
      >
        {fieldSkin?.layer}
        {variant === "end" ? (
          <>
            {field}
            {stepper(-1)}
            {stepper(1)}
          </>
        ) : (
          <>
            {stepper(-1)}
            {pill ? <span className="grid min-w-8 place-items-center">{field}</span> : field}
            {stepper(1)}
          </>
        )}
      </div>
      <FormValue name={name} form={form} value={current === null ? null : String(current)} disabled={disabled} required={required} onMissing={() => input.current?.focus()} />
      <AnimatePresence initial={false}>
        {message && (
          <motion.div
            key="message"
            initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={spring}
            className="overflow-hidden"
          >
            <p id={msgId} className={`pt-1.5 text-label leading-5 ${invalid ? "text-critical-ink" : "text-ink-muted"}`}>
              {message}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
