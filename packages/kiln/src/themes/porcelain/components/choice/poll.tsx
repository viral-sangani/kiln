/*!
 * Kiln · Porcelain · Poll
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/poll-vote.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens instead of shadcn colours (your pick takes the accent, the others a neutral fill); a question
 * as the fieldset's legend, a caption and a closed state that only shows results; whole-number shares that add up to
 * 100; Kiln's motion tokens and reduced-motion hook (the counts and bars land at once); the value pair through the shared
 * state hook; no sounds.
 */
"use client";

import { useEffect, useId, useState, type ComponentProps, type ReactNode } from "react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { socialPollShares } from "../../../../core/social.js";
import { microActionsFormatCount, microActionsTap } from "../../../../core/micro-actions.js";

export interface PollOption {
  /** Unique key, passed to `onValueChange` on a vote, e.g. "dark-mode". */
  id: string;
  /** The choice's text, e.g. "Dark mode for reports". */
  label: string;
  /** Votes before the viewer's, e.g. 128. Their vote adds one to this option's share. */
  votes: number;
}

export interface PollProps extends Omit<ComponentProps<"fieldset">, "defaultValue" | "onChange" | "children"> {
  /** The choices, in order. */
  options: PollOption[];
  /** The viewer's vote, or null before they vote, for controlled use. */
  value?: string | null;
  /** The starting vote when uncontrolled, e.g. null. */
  defaultValue?: string | null;
  /** Called with the option id when the viewer votes or moves their vote, e.g. `(id) => vote(poll.id, id)`. */
  onValueChange?: (value: string) => void;
  /** The question, shown above the choices and naming the group, e.g. "What should we build next?". */
  question?: ReactNode;
  /** A line after the vote total, e.g. "Closes in 2 days". */
  caption?: ReactNode;
  /** Results only: the choices can't be picked, and every share shows, e.g. once the poll has ended. */
  closed?: boolean;
  /** Turns the total into words, e.g. `(n) => `${n} responses``. Default: "1,284 votes". */
  formatTotal?: (total: number) => string;
  /** Names the group when there is no `question`, e.g. "Feature poll". */
  "aria-label"?: string;
}

// After a first vote your bar fills first and the rest follow a beat apart.
const STAGGER = 0.06;
const COUNT = { duration: 0.7, ease: easings.out } as const;
const DRAW = { duration: 0.26, ease: easings.out, delay: 0.08 } as const;
const DRAIN = { duration: 0.22, ease: [0.55, 0, 1, 0.45] } as const;
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel";

/** A number that counts to its value. */
function Count({ value, delay, reduce, format }: { value: number; delay: number; reduce: boolean; format: (value: number) => string }) {
  const shown = useMotionValue(value);
  const text = useTransform(shown, (current) => format(Math.round(current)));
  useEffect(() => {
    const controls = animate(shown, value, reduce ? { duration: 0 } : { ...COUNT, delay });
    return () => controls.stop();
  }, [value, delay, reduce, shown]);
  return <motion.span className="tabular-nums">{text}</motion.span>;
}

/** The radio ring: fills with a pop and draws a check when it is your pick. */
function Mark({ on, reduce }: { on: boolean; reduce: boolean }) {
  return (
    <span aria-hidden className={`relative grid size-4 shrink-0 place-items-center rounded-full border transition-colors duration-200 ${on ? "border-signal-ink" : "border-ink-faint"}`}>
      <motion.span
        className="absolute -inset-px rounded-full bg-signal-ink"
        initial={false}
        animate={{ scale: on || reduce ? 1 : 0, opacity: on ? 1 : 0 }}
        transition={on ? { scale: springs.snap, opacity: { duration: durations.base } } : { duration: 0.14 }}
      />
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" className="relative size-2.5 text-on-contrast">
        <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={false} animate={{ pathLength: on ? 1 : 0, opacity: on ? 1 : 0 }} transition={reduce ? { duration: 0 } : on ? DRAW : { duration: 0.1 }} />
      </svg>
    </span>
  );
}

/**
 * A poll answered with one tap. Your pick's ring fills and draws a check, your bar fills first and the rest follow in a
 * wave, each share slides in and counts up, and the total ticks over. Picking another choice moves every bar at once.
 */
export function Poll({
  options,
  value,
  defaultValue = null,
  onValueChange,
  question,
  caption,
  closed = false,
  formatTotal = (n) => `${microActionsFormatCount(n)} ${n === 1 ? "vote" : "votes"}`,
  "aria-label": ariaLabel,
  className = "",
  ...rest
}: PollProps) {
  const reduce = useReduceMotion();
  const legendId = useId();
  const [current, setCurrent] = useControllableState<string | null>(value, defaultValue, (next) => {
    if (next !== null) onValueChange?.(next);
  });
  const voted = current !== null;
  const showing = voted || closed;

  // Remember the vote before this one: a first vote fills in a wave, a moved vote shifts every bar together.
  const [last, setLast] = useState(current);
  const [from, setFrom] = useState<string | null>(current);
  if (last !== current) {
    setFrom(last);
    setLast(current);
  }
  const moved = from !== null && voted;

  const counts = options.map((option) => option.votes + (option.id === current ? 1 : 0));
  const shares = socialPollShares(counts);
  const total = counts.reduce((sum, n) => sum + n, 0);
  const chosen = options.find((option) => option.id === current);
  const chosenIndex = options.findIndex((option) => option.id === current);

  return (
    <fieldset
      {...rest}
      aria-label={question ? undefined : (ariaLabel ?? "Poll")}
      aria-labelledby={question ? legendId : undefined}
      className={`m-0 flex w-full min-w-0 flex-col gap-2 border-0 p-0 ${className}`}
    >
      {question && (
        <legend id={legendId} className="mb-1 p-0 text-body font-semibold leading-5 text-ink">
          {question}
        </legend>
      )}
      {options.map((option, index) => {
        const mine = option.id === current;
        const percent = showing ? shares[index]! : 0;
        // Your row leads; the others follow in order.
        const order = mine ? 0 : index < chosenIndex ? index + 1 : index;
        const delay = reduce || moved || !voted ? 0 : order * STAGGER;
        const body = (
          <>
            {/* The bar: a full-width layer scaled from the left to its share. */}
            <motion.span
              aria-hidden
              className={`absolute inset-0 -z-10 origin-left transition-colors duration-200 ${mine ? "bg-signal-wash" : "bg-tint"}`}
              initial={false}
              animate={{ scaleX: percent / 100 }}
              transition={reduce ? { duration: 0 } : showing ? { ...springs.glide, delay } : DRAIN}
            />
            <span className="flex min-w-0 items-center gap-2.5">
              {!closed || mine ? <Mark on={mine} reduce={reduce} /> : null}
              <span className="truncate">{option.label}</span>
            </span>
            {/* The share slides in from the right as it starts counting. */}
            <motion.span
              aria-hidden
              className={`shrink-0 ${mine ? "font-medium text-signal-ink" : "text-ink-muted"}`}
              initial={false}
              animate={{ opacity: showing ? 1 : 0, x: showing || reduce ? 0 : 6 }}
              transition={showing ? { duration: durations.base, ease: easings.out, delay } : { duration: 0.14 }}
            >
              <Count value={percent} delay={delay} reduce={reduce} format={(n) => `${n}%`} />
            </motion.span>
          </>
        );
        const row = `relative isolate flex h-10 items-center justify-between gap-3 overflow-hidden rounded-full px-3 text-left text-body leading-5 text-ink transition-[box-shadow,background-color] duration-200 ${
          mine ? "font-medium ring-1 ring-inset ring-signal/45" : "shadow-[inset_0_0_0_1px_var(--kiln-line-soft)] dark:shadow-[inset_0_0_0_1px_var(--kiln-line)]"
        }`;
        if (closed) {
          return (
            <div key={option.id} className={row} role="group" aria-label={`${option.label}, ${percent}%${mine ? ", your vote" : ""}`}>
              {body}
            </div>
          );
        }
        return (
          <motion.button
            key={option.id}
            type="button"
            aria-pressed={mine}
            aria-label={showing ? `${option.label}, ${percent}%` : option.label}
            whileTap={microActionsTap(reduce, mine)}
            transition={springs.snap}
            onClick={() => setCurrent(option.id)}
            className={`${row} ${focusRing} ${showing ? "" : "hover:bg-tint"}`}
          >
            {body}
          </motion.button>
        );
      })}
      <p className="m-0 flex flex-wrap items-center gap-x-1.5 px-1 text-caption leading-4 text-ink-muted">
        <Count value={total} delay={0} reduce={reduce} format={formatTotal} />
        {caption && (
          <>
            <span aria-hidden>·</span>
            <span>{caption}</span>
          </>
        )}
      </p>
      <span className="sr-only" aria-live="polite">
        {chosen && !closed ? `You voted for ${chosen.label}` : ""}
      </span>
    </fieldset>
  );
}
