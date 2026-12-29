/*!
 * Kiln · Porcelain · Input
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/text-entry/input.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 * Also: the clear button catches pointers over 32 px, and a clearable search field hides the browser's own clear glyph.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useId, useRef, type ComponentProps, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CircleAlert, CircleCheck, X } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { setNativeValue, useNativeValue } from "../../../../core/form-fields.js";

export type InputSize = "sm" | "md" | "lg" | "xl";
export type InputVariant = "outline" | "filled";
export type InputValidation = "none" | "error" | "success";

/** The words Input says, in English by default. */
export const inputLabels = {
  /** The clear button's name. */
  clear: "Clear",
  /** Read with the field when `validation` is "success". */
  valid: "Valid",
};

export type InputLabels = typeof inputLabels;

export interface InputProps extends Omit<ComponentProps<"input">, "size" | "prefix"> {
  label?: ReactNode;
  /** Helper text under the field. An error message takes its place. */
  hint?: ReactNode;
  /** Error message under the field. Setting it turns the field red. */
  error?: ReactNode;
  /** Mark the field without a message. `error` wins over this. */
  validation?: InputValidation;
  /** Outline: surface with a 1 px border. Filled: a grey well that turns white on focus. */
  variant?: InputVariant;
  /** 32, 36 or 40 px tall. */
  size?: InputSize;
  /** Icon at the start, sized for you (16 px up to md, 20 px from lg). */
  leadingIcon?: ReactNode;
  /** Muted text before the value, e.g. "$". */
  prefix?: ReactNode;
  /** Muted text after the value, e.g. "USD". */
  suffix?: ReactNode;
  /** Anything at the end: a shortcut key, a unit picker, a button. */
  trailing?: ReactNode;
  /** Show a clear button while the field has a value. */
  clearable?: boolean;
  onClear?: () => void;
  /** Called with the text on every change, and with "" on clear. */
  onValueChange?: (value: string) => void;
  /** The words it says; see `inputLabels`. */
  labels?: Partial<InputLabels>;
  /** Class for the wrapper that holds the label, the field and the message. */
  className?: string;
}

const spring = springs.snap;

// The status icon steps with the leading icon: 16 px up to md, 20 px from lg.
const SIZES: Record<InputSize, { field: string; text: string; icon: string; status: number }> = {
  sm: { field: "h-8 gap-2 rounded-control-sm px-2.5", text: "text-label leading-5", icon: "[&_svg]:size-4", status: 16 },
  md: { field: "h-9 gap-2 rounded-control px-3", text: "text-body leading-5", icon: "[&_svg]:size-4", status: 16 },
  lg: { field: "h-10 gap-2 rounded-control px-3", text: "text-body-lg leading-[22px]", icon: "[&_svg]:size-5", status: 20 },
  xl: { field: "h-12 gap-2.5 rounded-control px-3.5", text: "text-lead leading-6", icon: "[&_svg]:size-5", status: 20 },
};

export function Input({
  label,
  hint,
  error,
  validation = "none",
  variant = "outline",
  size = "md",
  leadingIcon,
  prefix,
  suffix,
  trailing,
  clearable = false,
  onClear,
  onValueChange,
  className = "",
  id,
  ref,
  value,
  defaultValue,
  onChange,
  disabled,
  readOnly,
  "aria-describedby": describedBy,
  labels,
  ...rest
}: InputProps) {
  const fieldSkin = useSkin("field", readOnly ? "plain" : "control");
  const words = { ...inputLabels, ...labels };
  const autoId = useId();
  const inputId = id ?? autoId;
  const msgId = `${inputId}-message`;
  const okId = `${inputId}-ok`;
  const inner = useRef<HTMLInputElement>(null);
  const refs = useMergedRefs(inner, ref);
  // Without `value` the field is the browser's own, so what a form library writes through the ref, autofill and a
  // form reset show; the clear button follows what is really in it.
  const current = useNativeValue(inner, value, defaultValue);
  const reduce = useReduceMotion();

  const state: InputValidation = error ? "error" : validation;
  const message = error || hint;
  const s = SIZES[size];
  const interactive = !disabled && !readOnly;
  const showClear = clearable && interactive && current.length > 0;
  const pop = reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 };

  // As if the text were deleted: onChange and onValueChange run with "", and so does a form library's listener.
  const clear = () => {
    if (inner.current) setNativeValue(inner.current, "");
    onClear?.();
    inner.current?.focus();
  };

  const filled = variant === "filled" && !readOnly;
  const fill = readOnly
    ? "bg-inset"
    : filled
      ? `bg-tint focus-within:bg-panel ${disabled ? "" : "hover:not-focus-within:bg-rail"}`
      : `bg-panel ${disabled ? "" : "hover:not-focus-within:bg-inset"}`;
  // the 1 px edge: red in error, hidden on a filled field until it has focus
  const edge =
    state === "error" ? "shadow-[0_0_0_1px_var(--kiln-critical)]" : filled ? "focus-within:shadow-control" : "shadow-control";
  const ring = `has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-offset-2 has-[input:focus-visible]:ring-offset-page ${
    state === "error" ? "has-[input:focus-visible]:ring-critical" : "has-[input:focus-visible]:ring-signal"
  }`;

  return (
    <div className={`flex w-full flex-col ${className}`}>
      {label && (
        <label htmlFor={inputId} className={`mb-1.5 w-fit font-medium text-ink ${size === "sm" ? "text-label leading-5" : "text-body leading-5"}`}>
          {label}
        </label>
      )}

      <div
        {...fieldSkin?.host}
        className={`flex items-center transition-[background-color,box-shadow] duration-150 ${s.field} ${fill} ${edge} ${ring} ${
          disabled ? "cursor-not-allowed opacity-50" : "cursor-text"
        }`}
        onMouseDown={(e) => {
          // a click on the padding or an icon focuses the text
          if (e.target === e.currentTarget && !disabled) {
            e.preventDefault();
            inner.current?.focus();
          }
        }}
      >
        {fieldSkin?.layer}
        {leadingIcon && <span className={`pointer-events-none flex shrink-0 text-ink-muted ${s.icon}`}>{leadingIcon}</span>}
        {prefix && <span className={`pointer-events-none shrink-0 text-ink-faint ${s.text}`}>{prefix}</span>}

        <input
          ref={refs}
          id={inputId}
          value={value}
          defaultValue={defaultValue}
          disabled={disabled}
          readOnly={readOnly}
          aria-invalid={state === "error" || undefined}
          aria-describedby={[describedBy, message ? msgId : undefined, state === "success" ? okId : undefined].filter(Boolean).join(" ") || undefined}
          onChange={(e) => {
            onChange?.(e);
            onValueChange?.(e.target.value);
          }}
          className={`h-full min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-ink-faint disabled:cursor-not-allowed ${clearable ? "[&::-webkit-search-cancel-button]:hidden" : ""} ${s.text}`}
          // No spell-check squiggle under addresses (a spellCheck prop still wins).
          spellCheck={rest.type === "email" || rest.type === "url" ? false : undefined}
          {...rest}
        />

        {suffix && <span className={`pointer-events-none shrink-0 text-ink-faint ${s.text}`}>{suffix}</span>}

        <AnimatePresence initial={false} mode="popLayout">
          {showClear && (
            <motion.button
              key="clear"
              type="button"
              aria-label={words.clear}
              onClick={clear}
              initial={pop}
              animate={{ opacity: 1, scale: 1 }}
              exit={pop}
              transition={spring}
              className="relative grid size-6 shrink-0 place-items-center rounded-full text-ink-faint transition-colors before:absolute before:-inset-1 before:rounded-full hover:bg-tint hover:text-ink outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page"
            >
              <X size={16} strokeWidth={1.5} />
            </motion.button>
          )}
          {state !== "none" && (
            <motion.span
              key={state}
              aria-hidden
              initial={pop}
              animate={{ opacity: 1, scale: 1 }}
              exit={pop}
              transition={spring}
              className={`pointer-events-none flex shrink-0 ${state === "error" ? "text-critical" : "text-positive"}`}
            >
              {state === "error" ? <CircleAlert size={s.status} strokeWidth={1.5} /> : <CircleCheck size={s.status} strokeWidth={1.5} />}
            </motion.span>
          )}
        </AnimatePresence>

        {trailing && <span className="flex shrink-0 items-center">{trailing}</span>}
      </div>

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
            <p id={msgId} className={`pt-1.5 ${size === "sm" ? "text-caption leading-4" : "text-label leading-5"} ${state === "error" ? "text-critical-ink" : "text-ink-muted"}`}>
              {message}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
      {/* The success icon is decorative, so the state is also given in words. */}
      {state === "success" && (
        <span id={okId} className="sr-only">
          {words.valid}
        </span>
      )}
      {/* Announces an error when it appears (the visible message may already be mounted as a hint). */}
      <span className="sr-only" role="status" aria-live="polite">
        {state === "error" ? error : null}
      </span>
    </div>
  );
}
