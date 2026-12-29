/*!
 * Kiln · Porcelain · Textarea
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/text-entry/textarea.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 * Also: auto-grow measures again when the field is first shown or changes width, so it no longer shrinks to one line
 * inside a closed dialog.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useId, useLayoutEffect, useRef, type ComponentProps, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CircleAlert, CircleCheck } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { useNativeValue } from "../../../../core/form-fields.js";

export type TextareaSize = "sm" | "md" | "lg";
export type TextareaVariant = "outline" | "filled";
export type TextareaValidation = "none" | "error" | "success";

/** The words Textarea says, in English by default. */
export const textareaLabels = {
  /** Read after the counter, e.g. "120/280 characters used". */
  used: "characters used",
  /** Announced once the text reaches `maxLength`. */
  limit: "Character limit reached",
};

export type TextareaLabels = typeof textareaLabels;

export interface TextareaProps extends Omit<ComponentProps<"textarea">, "size"> {
  label?: ReactNode;
  /** Helper text under the field. An error message takes its place. */
  hint?: ReactNode;
  /** Error message under the field. Setting it turns the field red. */
  error?: ReactNode;
  /** Mark the field without a message. `error` wins over this. */
  validation?: TextareaValidation;
  /** Outline: surface with a 1 px border. Filled: a grey well that turns white on focus. */
  variant?: TextareaVariant;
  /** Text and padding: sm with label text, md with body text, lg with larger text and four rows. */
  size?: TextareaSize;
  /** Grow with the text from `minRows` up to `maxRows`, then scroll. Default true. */
  autoGrow?: boolean;
  /** Visible lines when empty. Default 3 (sm, md) or 4 (lg). */
  minRows?: number;
  maxRows?: number;
  /** Show "used/limit" in the corner when `maxLength` is set. Default true. */
  counter?: boolean;
  /** Buttons on the left of the footer, e.g. bold, italic, list, link. */
  toolbar?: ReactNode;
  /** Called with the text on every change. */
  onValueChange?: (value: string) => void;
  /** The words it says; see `textareaLabels`. */
  labels?: Partial<TextareaLabels>;
  /** Class for the wrapper that holds the label, the field and the message. */
  className?: string;
}

const spring = springs.snap;

const SIZES: Record<TextareaSize, { box: string; text: string; count: string; rows: number }> = {
  sm: { box: "p-0.5", text: "text-label leading-5", count: "text-caption leading-4", rows: 3 },
  md: { box: "p-1", text: "text-body leading-5", count: "text-caption leading-4", rows: 3 },
  lg: { box: "p-1.5", text: "text-body-lg leading-[22px]", count: "text-label leading-5", rows: 4 },
};

export function Textarea({
  label,
  hint,
  error,
  validation = "none",
  variant = "outline",
  size = "md",
  autoGrow = true,
  minRows,
  maxRows = 8,
  counter = true,
  toolbar,
  onValueChange,
  className = "",
  id,
  ref,
  value,
  defaultValue,
  onChange,
  disabled,
  readOnly,
  maxLength,
  "aria-describedby": describedBy,
  labels,
  ...rest
}: TextareaProps) {
  const fieldSkin = useSkin("field", readOnly ? "plain" : "control");
  const words = { ...textareaLabels, ...labels };
  const autoId = useId();
  const fieldId = id ?? autoId;
  const msgId = `${fieldId}-message`;
  const countId = `${fieldId}-count`;
  const inner = useRef<HTMLTextAreaElement>(null);
  const refs = useMergedRefs(inner, ref);
  // Without `value` the field is the browser's own; the counter and the height follow what is really in it, including
  // text a form library writes through the ref, autofill and a form reset.
  const current = useNativeValue(inner, value, defaultValue);
  const reduce = useReduceMotion();

  const s = SIZES[size];
  const rows = minRows ?? s.rows;
  const state: TextareaValidation = error ? "error" : validation;
  const message = error || hint;
  const showCount = counter && maxLength !== undefined;
  const footer = Boolean(toolbar) || showCount || state !== "none";

  // grow with the text, then scroll past maxRows
  useLayoutEffect(() => {
    const el = inner.current;
    if (!el || !autoGrow) return;
    const fit = () => {
      el.style.height = "auto";
      // Not laid out (a closed dialog, a hidden tab): it keeps its rows, and is measured when it shows.
      if (!el.scrollHeight) return;
      const cs = getComputedStyle(el);
      const max = parseFloat(cs.lineHeight) * maxRows + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
      el.style.height = `${Math.min(el.scrollHeight, max)}px`;
      el.style.overflowY = el.scrollHeight > max ? "auto" : "hidden";
    };
    fit();
    if (typeof ResizeObserver === "undefined") return;
    // A new width wraps the text differently. The height is ours, so only the width is worth a new measure.
    let width = el.offsetWidth;
    const watch = new ResizeObserver(() => {
      if (el.offsetWidth === width) return;
      width = el.offsetWidth;
      fit();
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, [current, autoGrow, maxRows, rows]);

  const filled = variant === "filled" && !readOnly;
  const fill = readOnly
    ? "bg-inset"
    : filled
      ? `bg-tint focus-within:bg-panel ${disabled ? "" : "hover:not-focus-within:bg-rail"}`
      : `bg-panel ${disabled ? "" : "hover:not-focus-within:bg-inset"}`;
  const edge =
    state === "error" ? "shadow-[0_0_0_1px_var(--kiln-critical)]" : filled ? "focus-within:shadow-control" : "shadow-control";
  const ring = `has-[textarea:focus-visible]:ring-2 has-[textarea:focus-visible]:ring-offset-2 has-[textarea:focus-visible]:ring-offset-page ${
    state === "error" ? "has-[textarea:focus-visible]:ring-critical" : "has-[textarea:focus-visible]:ring-signal"
  }`;
  const pop = reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 };

  return (
    <div className={`flex w-full flex-col ${className}`}>
      {label && (
        <label htmlFor={fieldId} className="mb-1.5 w-fit text-body font-medium leading-5 text-ink">
          {label}
        </label>
      )}

      <div
        {...fieldSkin?.host}
        className={`flex flex-col rounded-control transition-[background-color,box-shadow] duration-150 ${s.box} ${fill} ${edge} ${ring} ${
          disabled ? "cursor-not-allowed opacity-50" : "cursor-text"
        }`}
        onMouseDown={(e) => {
          // a click on the padding or the footer focuses the text
          if (e.target === e.currentTarget && !disabled) {
            e.preventDefault();
            inner.current?.focus();
          }
        }}
      >
        {fieldSkin?.layer}
        <textarea
          ref={refs}
          id={fieldId}
          rows={rows}
          value={value}
          defaultValue={defaultValue}
          disabled={disabled}
          readOnly={readOnly}
          maxLength={maxLength}
          aria-invalid={state === "error" || undefined}
          aria-describedby={[describedBy, message ? msgId : undefined, showCount ? countId : undefined].filter(Boolean).join(" ") || undefined}
          onChange={(e) => {
            onChange?.(e);
            onValueChange?.(e.target.value);
          }}
          className={`block w-full resize-none bg-transparent px-2 pt-2 text-ink outline-none placeholder:text-ink-faint disabled:cursor-not-allowed ${
            footer ? "pb-1" : "pb-2"
          } ${s.text}`}
          {...rest}
        />

        {footer && (
          <div className="pointer-events-none flex h-8 shrink-0 items-center gap-2">
            {toolbar && <div className="pointer-events-auto flex items-center gap-0.5">{toolbar}</div>}
            <div className={`ms-auto flex items-center gap-1 pe-2 tabular-nums ${s.count} ${state === "error" ? "text-critical" : "text-ink-faint"}`}>
              <AnimatePresence initial={false} mode="popLayout">
                {state !== "none" && (
                  <motion.span
                    key={state}
                    aria-hidden
                    initial={pop}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={pop}
                    transition={spring}
                    className={`flex ${state === "error" ? "text-critical" : "text-positive"}`}
                  >
                    {state === "error" ? <CircleAlert size={16} strokeWidth={1.5} /> : <CircleCheck size={16} strokeWidth={1.5} />}
                  </motion.span>
                )}
              </AnimatePresence>
              {showCount && (
                // Amber in the last 10% before the limit, red at it.
                <span id={countId} className={current.length >= maxLength ? "text-critical-ink" : current.length >= maxLength * 0.9 ? "text-caution-ink" : undefined}>
                  {current.length}/{maxLength}
                  <span className="sr-only"> {words.used}</span>
                </span>
              )}
            </div>
          </div>
        )}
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
            <p id={msgId} className={`pt-1.5 text-label leading-5 ${state === "error" ? "text-critical-ink" : "text-ink-muted"}`}>
              {message}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
      {/* The counter is read with the field; only reaching the limit is announced, never each keystroke. */}
      {showCount && (
        <span className="sr-only" role="status" aria-live="polite">
          {current.length >= maxLength ? words.limit : ""}
        </span>
      )}
    </div>
  );
}
