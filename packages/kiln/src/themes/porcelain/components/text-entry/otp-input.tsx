/*!
 * Kiln · Porcelain · Otp input
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/text-entry/otp-input.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 * Also: posts through the shared form value (nothing while disabled, `required`), goes back on a form reset, sizes on
 * Input's scale, native props on the group, every word in `labels`.
 */
"use client";

import { useEffect, useId, useRef, useState, type ClipboardEvent, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion, useAnimate } from "motion/react";
import { fillLabel } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { FormValue, useFormReset } from "../../../../core/form-fields.js";

export type OtpInputMode = "numeric" | "alphanumeric";
/** The cells' height: 32, 36, 40 or 48 px, as Input's sizes. */
export type OtpInputSize = "sm" | "md" | "lg" | "xl";

/** Every word the field says. `{index}` and `{length}` are filled in. */
export const otpInputLabels = {
  /** Names the group when there is no label or `aria-label`. */
  group: "Verification code",
  cell: "Character {index} of {length}",
};

export type OtpInputLabels = typeof otpInputLabels;

export interface OtpInputProps extends Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "children"> {
  /** Number of cells. */
  length?: number;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Called once every cell is filled, with the full code. */
  onComplete?: (code: string) => void;
  /** Numeric takes digits only; alphanumeric takes letters and digits (upper-cased). */
  mode?: OtpInputMode;
  /** Split the cells into two halves with a short dash, e.g. 3 · 3. */
  split?: boolean;
  /** Show dots instead of the characters. */
  mask?: boolean;
  label?: ReactNode;
  /** Helper text under the cells. An error message takes its place. */
  hint?: ReactNode;
  /** Error message under the cells. Setting it turns the cells red and shakes them once. */
  error?: ReactNode;
  disabled?: boolean;
  autoFocus?: boolean;
  /** The name the joined code posts under, e.g. "code". Nothing posts while disabled. */
  name?: string;
  /** The id of the form it posts with, when it sits outside it. */
  form?: string;
  /** Stops the form from sending until every cell is filled. */
  required?: boolean;
  /** The cells' height, as Input's sizes. Default xl (48 px). */
  size?: OtpInputSize;
  /** Replace any word, e.g. for another language. */
  labels?: Partial<OtpInputLabels>;
  "aria-label"?: string;
  className?: string;
}

const SIZES: Record<OtpInputSize, { cell: string; text: string; caret: string; gap: string }> = {
  sm: { cell: "h-8 w-7 rounded-control-sm", text: "text-body leading-5", caret: "h-4", gap: "gap-1.5" },
  md: { cell: "h-9 w-8 rounded-control", text: "text-lead leading-6", caret: "h-5", gap: "gap-1.5" },
  lg: { cell: "h-10 w-9 rounded-control", text: "text-title-sm leading-6", caret: "h-5", gap: "gap-2" },
  xl: { cell: "h-12 w-10 rounded-control sm:w-11", text: "text-title leading-7", caret: "h-6", gap: "gap-2" },
};

const spring = springs.snap;

export function OtpInput({
  length = 6,
  value,
  defaultValue = "",
  onValueChange,
  onComplete,
  mode = "numeric",
  split = false,
  mask = false,
  label,
  hint,
  error,
  disabled = false,
  autoFocus = false,
  name,
  form,
  required,
  size = "xl",
  labels,
  "aria-label": ariaLabel,
  "aria-describedby": describedBy,
  ref,
  className = "",
  ...rest
}: OtpInputProps) {
  const words = { ...otpInputLabels, ...labels };
  const sz = SIZES[size];
  const uid = useId();
  const labelId = `${uid}-label`;
  const msgId = `${uid}-message`;
  const reduce = !!useReduceMotion();
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const refs = useMergedRefs(scope, ref);
  const cells = useRef<(HTMLInputElement | null)[]>([]);
  const [own, setOwn] = useState(defaultValue);
  const code = (value ?? own).slice(0, length);
  const [focused, setFocused] = useState(-1);
  // The code as last written, for focus handlers that run before React re-renders.
  const latest = useRef(code);
  useEffect(() => {
    latest.current = code;
  });

  const invalid = Boolean(error);
  const message = error || hint;

  // A form reset puts the starting code back.
  useFormReset(scope, () => {
    latest.current = defaultValue.slice(0, length);
    if (value === undefined) setOwn(defaultValue);
  }, form);

  // Shake once each time the field turns invalid.
  useEffect(() => {
    if (!invalid || reduce || !scope.current) return;
    animate(scope.current, { x: [0, -8, 7, -5, 3, 0] }, { duration: 0.42, ease: "easeOut" });
  }, [invalid, reduce, animate, scope]);

  const clean = (s: string) => (mode === "numeric" ? s.replace(/\D/g, "") : s.replace(/[^a-z0-9]/gi, "").toUpperCase());

  const focusCell = (i: number) => {
    const el = cells.current[Math.max(0, Math.min(length - 1, i))];
    el?.focus();
    el?.select();
  };

  const commit = (next: string) => {
    const v = next.slice(0, length);
    latest.current = v;
    if (value === undefined) setOwn(v);
    onValueChange?.(v);
    if (v.length === length && !v.includes(" ")) onComplete?.(v);
  };

  /** Writes text starting at cell i (typing or a paste) and moves focus after it. */
  const writeAt = (i: number, text: string) => {
    const chars = clean(text);
    if (!chars) return;
    const code = latest.current;
    const arr = code.padEnd(length, " ").split("");
    let at = Math.min(i, code.length); // never leave holes before the first empty cell
    for (const c of chars) {
      if (at >= length) break;
      arr[at++] = c;
    }
    commit(arr.join("").trimEnd());
    focusCell(at);
  };

  const onKeyDown = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    const k = e.key;
    const code = latest.current;
    if (k === "Backspace") {
      e.preventDefault();
      // delete this cell, or the one before if this one is empty
      const at = code[i] && code[i] !== " " ? i : i - 1;
      if (at < 0) return;
      const arr = code.split("");
      arr.splice(at, 1);
      commit(arr.join(""));
      focusCell(at);
    } else if (k === "Delete") {
      e.preventDefault();
      const arr = code.split("");
      arr.splice(i, 1);
      commit(arr.join(""));
    } else if (k === "ArrowLeft") {
      e.preventDefault();
      focusCell(i - 1);
    } else if (k === "ArrowRight") {
      e.preventDefault();
      focusCell(Math.min(i + 1, code.length));
    } else if (k === "Home") {
      e.preventDefault();
      focusCell(0);
    } else if (k === "End") {
      e.preventDefault();
      focusCell(Math.min(code.length, length - 1));
    } else if (k.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey && clean(k) && clean(k) === code[i]) {
      // Typing the character a cell already holds changes nothing, so no change event would move focus on.
      e.preventDefault();
      writeAt(i, k);
    }
  };

  const onPaste = (i: number, e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const text = e.clipboardData.getData("text");
    // a full code always fills from the first cell
    writeAt(clean(text).length >= length ? 0 : i, text);
  };

  const half = Math.ceil(length / 2);
  // A digit lands in place with a quick fade, never a slide. (A slow fade from a tiny scale left a pale
  // "ghost" digit visible in still frames and on background tabs.)
  const pop = { opacity: 0 };
  const land = { opacity: { duration: 0.12, ease: "easeOut" } } as const;

  return (
    <div className={`relative flex w-fit flex-col ${className}`}>
      {label && (
        <span id={labelId} className="mb-1.5 w-fit text-body font-medium leading-5 text-ink">
          {label}
        </span>
      )}

      <div
        {...rest}
        ref={refs}
        role="group"
        aria-labelledby={label ? labelId : undefined}
        aria-label={label ? undefined : (ariaLabel ?? words.group)}
        aria-describedby={[describedBy, message ? msgId : undefined].filter(Boolean).join(" ") || undefined}
        className={`flex items-center ${sz.gap}`}
      >
        {Array.from({ length }, (_, i) => {
          const ch = code[i] && code[i] !== " " ? code[i] : "";
          const active = focused === i;
          const edge = invalid ? "shadow-[0_0_0_1px_var(--kiln-critical)]" : "shadow-control";
          const ring = active
            ? `ring-2 ring-offset-2 ring-offset-page ${invalid ? "ring-critical" : "ring-signal"}`
            : "";
          return (
            <div key={i} className="contents">
              {split && i === half && <span aria-hidden className="h-0.5 w-2.5 shrink-0 rounded-full bg-ink-faint" />}
              <div
                className={`relative shrink-0 bg-panel transition-[background-color,box-shadow] duration-150 ${sz.cell} ${edge} ${ring} ${
                  disabled ? "cursor-not-allowed opacity-50" : active ? "" : "hover:bg-inset"
                }`}
              >
                <input
                  ref={(el) => {
                    cells.current[i] = el;
                  }}
                  type="text"
                  inputMode={mode === "numeric" ? "numeric" : "text"}
                  autoComplete={i === 0 ? "one-time-code" : "off"}
                  autoCapitalize="characters"
                  spellCheck={false}
                  autoFocus={autoFocus && i === 0}
                  disabled={disabled}
                  aria-label={fillLabel(words.cell, { index: i + 1, length })}
                  aria-invalid={invalid || undefined}
                  maxLength={length}
                  value={ch}
                  onFocus={(e) => {
                    // jump to the first empty cell instead of leaving a hole
                    if (i > latest.current.length) return focusCell(latest.current.length);
                    setFocused(i);
                    e.target.select();
                  }}
                  onBlur={() => setFocused(-1)}
                  onKeyDown={(e) => onKeyDown(i, e)}
                  onPaste={(e) => onPaste(i, e)}
                  onChange={(e) => {
                    // the new character is whatever differs from the old one; autofill can bring the whole code
                    const raw = e.target.value;
                    const typed = raw.length > 1 && raw.startsWith(ch) ? raw.slice(ch.length) : raw;
                    if (clean(typed).length >= length) return writeAt(0, typed);
                    writeAt(i, typed);
                  }}
                  className={`absolute inset-0 size-full rounded-[inherit] bg-transparent text-center font-medium text-transparent caret-transparent outline-none selection:bg-transparent disabled:cursor-not-allowed ${sz.text}`}
                />
                <span aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center overflow-hidden">
                  <AnimatePresence initial={false} mode="popLayout">
                    {ch ? (
                      <motion.span
                        key={`c-${ch}`}
                        initial={pop}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0, transition: { duration: 0.08 } }}
                        transition={land}
                        className={`font-medium tabular-nums ${sz.text} ${invalid ? "text-critical-ink" : "text-ink"}`}
                      >
                        {mask ? <span className="block size-2.5 rounded-full bg-current" /> : ch}
                      </motion.span>
                    ) : active ? (
                      <motion.span
                        key="caret"
                        className={`block w-px rounded-full bg-ink ${sz.caret}`}
                        initial={{ opacity: 0 }}
                        animate={reduce ? { opacity: 1 } : { opacity: [1, 1, 0, 0] }}
                        transition={reduce ? { duration: 0 } : { duration: 1, repeat: Infinity, times: [0, 0.5, 0.5, 1] }}
                      />
                    ) : null}
                  </AnimatePresence>
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <FormValue
        name={name}
        form={form}
        value={code.replace(/ /g, "")}
        disabled={disabled}
        required={required}
        // Required means every cell.
        incomplete={code.replace(/ /g, "").length < length}
        onMissing={() => focusCell(latest.current.length)}
      />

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
            <p id={msgId} role={invalid ? "alert" : undefined} className={`pt-2 text-label leading-5 ${invalid ? "text-critical-ink" : "text-ink-muted"}`}>
              {message}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
