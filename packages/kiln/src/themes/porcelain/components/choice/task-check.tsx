/*!
 * Kiln · Porcelain · Task check
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/task-check.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens instead of shadcn colours (the box fills with the solid accent under an on-contrast check, and
 * its empty ring is 5:1 on the panel); a `description` line that is not struck; Kiln's motion tokens and reduced-motion
 * hook (everything lands at once, with no ripple or nudge); the native box holds the state unless `checked` is given,
 * so form libraries and resets show; no sounds.
 */
"use client";

import { useId, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { motion, type Transition } from "motion/react";
import { easings } from "../../../../core/motion.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { useFormReset } from "../../../../core/form-fields.js";

export interface TaskCheckProps extends Omit<ComponentProps<"input">, "type" | "checked" | "defaultChecked" | "children" | "className" | "size"> {
  /** Whether the task is done, for controlled use, e.g. `checked={task.done}`. */
  checked?: boolean;
  /** Whether the task starts done when uncontrolled. */
  defaultChecked?: boolean;
  /** Called with the next state when the task is checked or unchecked, e.g. `(done) => complete(task.id, done)`. */
  onCheckedChange?: (checked: boolean) => void;
  /** The task, e.g. "Send the invoice to Northwind". It labels the checkbox, is struck through when done and truncates
   *  to one line. */
  children?: ReactNode;
  /** A muted line under the task that is not struck through, e.g. "Due Friday · Finance". */
  description?: ReactNode;
  /** Classes for the row (the label element). */
  className?: string;
}

const CHECK = "M6 12.5l4 4L18 8";
// The strike is a pen stroke: it draws in wavy, then settles straight. Both paths share their commands, so `d` morphs
// point for point, in a 100 by 6 box stretched over the text.
const WAVY = "M0 3C8 0.6 17 5.4 25 3S42 0.6 50 3S67 5.4 75 3S92 0.6 100 3";
const FLAT = "M0 3C8 3 17 3 25 3S42 3 50 3S67 3 75 3S92 3 100 3";

// Checking is one beat: the fill pops in from the centre, the mark springs in as it draws, a ring ripples out, then the
// pen strikes across the text. Unchecking mirrors it, faster.
const FILL = { type: "spring", stiffness: 520, damping: 14, mass: 0.6 } as const;
const MARK = { type: "spring", stiffness: 600, damping: 13, mass: 0.5, delay: 0.06 } as const;
const FILL_OUT = { duration: 0.14, ease: easings.out, delay: 0.08 } as const;
const MARK_IN = { duration: 0.22, ease: easings.out, delay: 0.06 } as const;
const MARK_OUT = { duration: 0.12, ease: easings.out, delay: 0.04 } as const;
const RIPPLE: Transition = { duration: 0.45, ease: easings.out };
const STRIKE_IN = { duration: 0.3, ease: easings.out, delay: 0.16 } as const;
const STRIKE_OUT = { duration: 0.16, ease: easings.out } as const;
const STRAIGHTEN = { type: "spring", stiffness: 260, damping: 11, mass: 0.6, delay: 0.42 } as const;
const NUDGE: Transition = { duration: 0.36, ease: easings.out, times: [0, 0.4, 1], delay: 0.2 };
const INSTANT = { duration: 0 } as const;

/**
 * A to-do row. Checking fills the round box, draws the check in and strikes a pen line through the task as the text
 * dims; unchecking takes the line back right to left and clears the box. It is a native checkbox labelled by the text,
 * so it works in forms, with react-hook-form's `register`, and with Space. The ref goes to the checkbox.
 */
export function TaskCheck({ checked, defaultChecked = false, onCheckedChange, children, description, className = "", disabled, onChange, id, ref, "aria-describedby": describedBy, ...rest }: TaskCheckProps) {
  const reduce = useReduceMotion();
  const controlled = checked !== undefined;
  const box = useRef<HTMLInputElement>(null);
  const setBox = useMergedRefs(box, ref);
  // Uncontrolled, the native box holds the state; this copy only drives the drawing, and follows the box when a form
  // library writes to it or the form resets.
  const [own, setOwn] = useState(defaultChecked);
  const on = controlled ? checked : own;
  useLayoutEffect(() => {
    if (!controlled && box.current && box.current.checked !== own) setOwn(box.current.checked);
  });
  useFormReset(box, () => {
    if (!controlled) setOwn(defaultChecked);
  });
  const ownId = useId();
  const descId = useId();
  const textId = useId();
  // Counts checks, so each one remounts the ripple and plays it again.
  const [ripples, setRipples] = useState(0);

  // Disabled dims the box and the text, not the description: that is where the reason stands.
  const dim = disabled ? "opacity-50" : "";
  return (
    <motion.label
      htmlFor={id ?? ownId}
      initial="rest"
      animate="rest"
      whileTap={reduce || disabled ? undefined : "press"}
      className={`group inline-flex min-w-0 max-w-full select-none items-start gap-3 ${disabled ? "cursor-not-allowed" : "cursor-pointer"} ${className}`}
    >
      <input
        {...rest}
        ref={setBox}
        id={id ?? ownId}
        type="checkbox"
        className="peer sr-only"
        {...(controlled ? { checked } : { defaultChecked })}
        disabled={disabled}
        aria-labelledby={rest["aria-label"] || rest["aria-labelledby"] ? rest["aria-labelledby"] : textId}
        aria-describedby={[describedBy, description ? descId : null].filter(Boolean).join(" ") || undefined}
        onChange={(event) => {
          onChange?.(event);
          if (event.defaultPrevented) return;
          const next = event.target.checked;
          if (next) setRipples((n) => n + 1);
          if (!controlled) setOwn(next);
          onCheckedChange?.(next);
        }}
      />
      {/* Press feedback, driven by the label so a tap on the text presses the box too. */}
      <motion.span
        aria-hidden
        variants={{ rest: { scale: 1 }, press: { scale: 0.9 } }}
        transition={{ type: "spring", stiffness: 520, damping: 34 }}
        className={`relative mt-px inline-flex size-[18px] shrink-0 rounded-full peer-focus-visible:ring-2 peer-focus-visible:ring-signal peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-panel ${dim}`}
      >
        <span className={`relative inline-flex size-[18px] items-center justify-center rounded-full border-[1.5px] transition-colors duration-200 ${on ? "border-signal-ink" : "border-ink-faint group-hover:border-ink-muted"}`}>
          {ripples > 0 && !reduce && (
            <motion.span
              key={ripples}
              className="pointer-events-none absolute -inset-0.5 rounded-full border-2 border-signal"
              initial={{ scale: 1, opacity: 0.5 }}
              animate={{ scale: 2, opacity: 0 }}
              transition={RIPPLE}
            />
          )}
          <motion.span
            className="absolute -inset-0.5 rounded-full bg-signal-ink"
            initial={false}
            animate={reduce ? { opacity: on ? 1 : 0, scale: 1 } : { opacity: on ? 1 : 0, scale: on ? 1 : 0 }}
            transition={reduce ? INSTANT : on ? { scale: FILL, opacity: { duration: 0.08 } } : { scale: FILL_OUT, opacity: FILL_OUT }}
          />
          <motion.svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="relative size-3 text-on-contrast"
            initial={false}
            animate={{ scale: reduce || on ? 1 : 0.4 }}
            transition={reduce ? INSTANT : on ? MARK : MARK_OUT}
          >
            <motion.path
              d={CHECK}
              initial={false}
              animate={reduce ? { pathLength: 1, opacity: on ? 1 : 0 } : { pathLength: on ? 1 : 0, opacity: on ? 1 : 0 }}
              transition={reduce ? INSTANT : on ? MARK_IN : MARK_OUT}
            />
          </motion.svg>
        </span>
      </motion.span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <motion.span
          id={textId}
          initial={false}
          animate={{ x: on && !reduce ? [0, 2, 0] : 0 }}
          transition={on && !reduce ? NUDGE : INSTANT}
          className={`relative block min-w-0 truncate text-body leading-5 transition-colors duration-200 ${on ? "text-ink-muted" : "text-ink"} ${dim}`}
          style={{ transitionDelay: on && !reduce ? "160ms" : "0ms" }}
        >
          {children}
          {/* The strike, drawn by a clip wiping left to right (a non-scaling stroke's dashes count in screen pixels, so a
              pathLength draw would stop short). It stretches with the text and keeps its weight. */}
          <motion.svg
            aria-hidden
            viewBox="0 0 100 6"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-x-0 top-[calc(50%+0.5px)] h-1.5 w-full -translate-y-1/2 overflow-visible"
            initial={false}
            animate={{ clipPath: reduce || on ? "inset(-2px 0% -2px -2px)" : "inset(-2px 100% -2px -2px)", opacity: on ? 1 : 0 }}
            transition={
              reduce
                ? INSTANT
                : on
                  ? { clipPath: STRIKE_IN, opacity: { ...STRIKE_IN, duration: 0.05 } }
                  : { clipPath: STRIKE_OUT, opacity: { ...STRIKE_OUT, delay: 0.12, duration: 0.04 } }
            }
          >
            <motion.path
              fill="none"
              stroke="currentColor"
              strokeWidth={1.25}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              initial={false}
              animate={{ d: reduce || on ? FLAT : WAVY }}
              transition={reduce ? INSTANT : on ? STRAIGHTEN : { duration: 0, delay: 0.2 }}
            />
          </motion.svg>
        </motion.span>
        {description && (
          <span id={descId} className="truncate text-caption leading-4 text-ink-muted">
            {description}
          </span>
        )}
      </span>
    </motion.label>
  );
}
