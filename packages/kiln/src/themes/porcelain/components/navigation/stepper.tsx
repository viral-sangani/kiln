/*!
 * Kiln · Porcelain · Stepper
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/stepper/stepper.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities instead of a CSS module, with container queries for the folded layout; Kiln's
 * value / defaultValue / onValueChange pair and a `navigable` switch instead of `current` and `onStepSelect`; the
 * shared motion tokens; markers coloured like Kiln's Checkbox. Kept from Arc: connectors that fill one after another on
 * a jump, the ring that grows behind the current step, glyphs that pop and draw, text that rises in, arrow keys between
 * the steps you can reach, and the caption for the current step once the labels no longer fit.
 */
"use client";

import { useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { AnimatePresence, animate, motion, useMotionValue } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { guidanceClamp, useGuidanceObserveSize } from "../../../../core/guidance.js";

export type StepperOrientation = "horizontal" | "vertical";
export type StepperStatus = "complete" | "current" | "upcoming" | "error";

export interface StepperStep {
  /** Stable key, so each step keeps its own motion when the list changes, e.g. "billing". */
  id: string;
  /** The step's name, e.g. "Billing". */
  label: string;
  /** A short hint under the label, e.g. "Card or invoice". */
  description?: string;
  /** Marks the step as failed: the marker turns into an alert and this replaces the description, e.g. "Card declined". */
  error?: string;
}

type NativeDiv = Omit<ComponentProps<"div">, "children" | "defaultValue" | "onChange" | "ref" | "role">;

export interface StepperProps extends NativeDiv {
  /** The steps in order, e.g. [{ id: "account", label: "Account" }, { id: "plan", label: "Plan" }]. */
  steps: StepperStep[];
  /** Controlled: the step in progress, by position. `steps.length` marks the whole flow complete. */
  value?: number;
  /** Uncontrolled: the step in progress at first. */
  defaultValue?: number;
  /** Called with a completed step's position when someone goes back to it (with `navigable`). */
  onValueChange?: (index: number) => void;
  /** Lets people go back to a completed step by click or keyboard. Off: a read-only indicator. */
  navigable?: boolean;
  /** Above the step content (horizontal) or beside it (vertical). */
  orientation?: StepperOrientation;
  /** "current" shows only the current step's description, for tight spaces. Errors always show. */
  details?: "all" | "current";
  /** Markers only, with the current step named underneath. A horizontal stepper folds like this on its own below 30rem. */
  compact?: boolean;
  /** The stepper's accessible name, e.g. "Checkout progress". */
  label?: string;
  /** Announced, and shown in the caption, once every step is complete, e.g. "Order placed". */
  completeLabel?: string;
  /** The other words it writes itself, e.g. { position: (n, count, label) => `Étape ${n} sur ${count} : ${label}` }. */
  labels?: Partial<StepperLabels>;
  /** The root: a <nav> when navigable, else a <div>. */
  ref?: Ref<HTMLElement>;
}

type GlyphKind = "number" | "check" | "error";

/** Seconds between one connector filling and the next, on a jump across several steps. */
const STAGGER = 0.06;
const still = { duration: 0 } as const;
const leave = { duration: durations.fast, ease: easings.out } as const;
const settle = { duration: durations.base, ease: easings.out } as const;
const glyphFrom = { opacity: 0, scale: 0.5, filter: "blur(2px)" };
const glyphRest = { opacity: 1, scale: 1, filter: "blur(0px)" };
/** The words Stepper writes itself, besides `label` and `completeLabel`. */
export interface StepperLabels {
  /** Read after a completed step's name. */
  complete: string;
  /** Read after a step not reached yet. */
  upcoming: string;
  /** Read after a step with an error. */
  error: string;
  /** Announced when the step in progress changes, e.g. (n, count, label) => `Step ${n} of ${count}: ${label}`. */
  position: (n: number, count: number, label: string) => string;
}

const LABELS: StepperLabels = {
  complete: "Completed",
  upcoming: "Not started",
  error: "Error",
  position: (n, count, label) => `Step ${n} of ${count}: ${label}`,
};

/** Text that rises in when it changes. Its slot springs to the new height for a moment after a change, so a message that
 *  wraps eases the steps below it down; other resizes (fonts, the container) follow at once. */
function SwapText({ text, className, reduce }: { text?: string; className: string; reduce: boolean }) {
  const inner = useRef<HTMLSpanElement>(null);
  const armedUntil = useRef(0);
  const measured = useRef(false);
  const height = useMotionValue<number | "auto">("auto");
  useLayoutEffect(() => {
    armedUntil.current = performance.now() + 700;
  }, [text]);
  useGuidanceObserveSize(inner, (_, h) => {
    if (!measured.current || reduce || performance.now() > armedUntil.current) {
      measured.current = true;
      height.jump(h);
      return;
    }
    animate(height, h, springs.glide);
  });
  return (
    <motion.span className="block" style={{ height }}>
      <span ref={inner} className="relative block">
        <AnimatePresence mode="popLayout" initial={false}>
          {text ? (
            <motion.span
              key={text}
              className={`block [overflow-wrap:anywhere] ${className}`}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: "0.3em", filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={reduce ? { opacity: 0, transition: still } : { opacity: 0, y: "-0.3em", filter: "blur(2px)", transition: leave }}
              transition={reduce ? still : settle}
            >
              {text}
            </motion.span>
          ) : null}
        </AnimatePresence>
      </span>
    </motion.span>
  );
}

/** The number, the check and the alert share one spot: the old glyph shrinks away while the next pops in and draws. */
function Glyph({ kind, number, delay, reduce }: { kind: GlyphKind; number: number; delay: number; reduce: boolean }) {
  const pop = reduce ? still : { scale: { ...springs.snap, delay }, opacity: { duration: durations.fast, delay }, filter: { duration: durations.fast, delay } };
  const exit = { ...glyphFrom, transition: reduce ? still : leave };
  const draw = reduce ? still : { duration: durations.base, ease: easings.out, delay: delay + 0.04 };
  if (kind === "number") {
    return (
      <motion.span className="col-start-1 row-start-1 grid place-items-center" initial={glyphFrom} animate={glyphRest} exit={exit} transition={pop}>
        {number}
      </motion.span>
    );
  }
  return (
    <motion.svg className="col-start-1 row-start-1 size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" initial={glyphFrom} animate={glyphRest} exit={exit} transition={pop}>
      {kind === "check" ? (
        <motion.path d="M5.5 12.5l4.25 4.25L18.5 8" initial={{ pathLength: reduce ? 1 : 0 }} animate={{ pathLength: 1 }} transition={draw} />
      ) : (
        <>
          <motion.path d="M12 6.75v6.5" initial={{ pathLength: reduce ? 1 : 0 }} animate={{ pathLength: 1 }} transition={draw} />
          <motion.circle cx={12} cy={17.4} r={1.4} fill="currentColor" stroke="none" initial={{ scale: reduce ? 1 : 0 }} animate={{ scale: 1 }} transition={reduce ? still : { ...springs.snap, delay: delay + 0.16 }} />
        </>
      )}
    </motion.svg>
  );
}

const DISC: Record<StepperStatus, string> = {
  upcoming: "bg-panel text-ink-muted shadow-[inset_0_0_0_1px_var(--kiln-ink-faint)] dark:bg-float",
  current: "bg-panel text-ink shadow-[inset_0_0_0_1.5px_var(--kiln-signal)] dark:bg-float",
  complete: "bg-signal text-white shadow-[inset_0_1px_0_color-mix(in_srgb,var(--kiln-glint)_12%,transparent)]",
  error: "bg-critical-wash text-critical-ink shadow-[inset_0_0_0_1.5px_var(--kiln-critical)]",
};

const LABEL: Record<StepperStatus, string> = {
  upcoming: "text-ink-faint",
  current: "text-ink",
  complete: "text-ink-muted",
  error: "text-ink",
};

/** The ring grows out from behind the disc once progress arrives, so the eye lands on the new step after the connector fills. */
function Marker({ number, kind, status, current, pressable, glyphDelay, ringDelay, reduce }: { number: number; kind: GlyphKind; status: StepperStatus; current: boolean; pressable: boolean; glyphDelay: number; ringDelay: number; reduce: boolean }) {
  return (
    <span aria-hidden className="relative grid size-7 shrink-0 place-items-center">
      <AnimatePresence initial={false}>
        {current && (
          <motion.span
            key="ring"
            className={`absolute -inset-1 rounded-full ${status === "error" ? "bg-critical-wash" : "bg-signal-wash"}`}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.6, transition: reduce ? still : leave }}
            transition={reduce ? still : { scale: { ...springs.snap, delay: ringDelay }, opacity: { duration: durations.fast, delay: ringDelay } }}
          />
        )}
      </AnimatePresence>
      <span className={`relative grid size-full place-items-center rounded-full text-caption font-medium leading-none tabular-nums transition-[background-color,box-shadow,color,scale] duration-200 ${pressable && !reduce ? "group-active/step:scale-[0.92]" : ""} ${DISC[status]}`}>
        <AnimatePresence initial={false}>
          <Glyph key={kind} kind={kind} number={number} delay={glyphDelay} reduce={reduce} />
        </AnimatePresence>
      </span>
    </span>
  );
}

/**
 * A steps indicator for onboarding, checkout and setup flows. Put it above (horizontal) or beside (vertical) the step
 * content and move it on with `value`; set `value` to `steps.length` once everything is done. With `navigable`,
 * people can go back to a completed step by click or arrow keys.
 */
export function Stepper({
  steps,
  value,
  defaultValue = 0,
  onValueChange,
  navigable = false,
  orientation = "horizontal",
  details = "all",
  compact = false,
  label = "Progress",
  completeLabel = "All steps complete",
  labels: labelsProp,
  className = "",
  ref,
  ...rest
}: StepperProps) {
  const reduce = useReduceMotion();
  const labels = { ...LABELS, ...labelsProp };
  const [raw, setValue] = useControllableState(value, defaultValue, onValueChange);
  const count = steps.length;
  const active = guidanceClamp(Math.round(raw), 0, count);
  // Where progress came from, so a jump across several steps fills or drains its connectors one after another.
  const [travel, setTravel] = useState({ to: active, from: active });
  if (travel.to !== active) setTravel({ to: active, from: travel.to });
  const from = travel.from;
  const delayAt = (index: number) => {
    if (reduce) return 0;
    if (active > from) return index >= from && index < active ? (index - from) * STAGGER : 0;
    return index >= active && index < from ? (from - 1 - index) * STAGGER : 0;
  };
  const ringDelay = reduce ? 0 : Math.max(0, Math.abs(active - from) - 1) * STAGGER + 0.12;
  const vertical = orientation === "vertical";
  const now = active >= count ? undefined : steps[active];

  /** Arrow keys move between the steps you can reach; Home and End jump to the first and the current one. */
  function onKeyDown(event: KeyboardEvent<HTMLOListElement>) {
    const rtl = !vertical && getComputedStyle(event.currentTarget).direction === "rtl";
    const back = ["ArrowUp", rtl ? "ArrowRight" : "ArrowLeft"];
    const ahead = ["ArrowDown", rtl ? "ArrowLeft" : "ArrowRight"];
    if (![...back, ...ahead, "Home", "End"].includes(event.key)) return;
    const targets = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>("button[data-reachable]"));
    const at = targets.indexOf(event.target as HTMLButtonElement);
    if (at < 0) return;
    event.preventDefault();
    const next = event.key === "Home" ? 0 : event.key === "End" ? targets.length - 1 : back.includes(event.key) ? Math.max(0, at - 1) : Math.min(targets.length - 1, at + 1);
    targets[next]?.focus();
  }

  const Root = (navigable ? "nav" : "div") as "div";
  const folded = compact ? "sr-only" : vertical ? "" : "@max-[30rem]:sr-only";
  const showCaption = compact ? "grid" : "hidden @max-[30rem]:grid";

  return (
    <Root
      {...rest}
      ref={ref as Ref<HTMLDivElement>}
      role={navigable ? undefined : "group"}
      aria-label={label}
      data-orientation={orientation}
      className={`min-w-0 text-ink ${vertical ? "" : "@container w-full"} ${className}`}
    >
      <ol
        className="m-0 grid list-none p-0"
        style={vertical ? undefined : { gridTemplateColumns: count > 1 ? `repeat(${count - 1}, minmax(0, 1fr)) auto` : "auto" }}
        onKeyDown={navigable ? onKeyDown : undefined}
      >
        {steps.map((step, index) => {
          const isCurrent = index === active;
          const status: StepperStatus = step.error ? "error" : index < active ? "complete" : isCurrent ? "current" : "upcoming";
          const clickable = navigable && index < active;
          const detail = step.error ?? (details === "all" || isCurrent ? step.description : undefined);
          const kind: GlyphKind = step.error ? "error" : index < active ? "check" : "number";
          const last = index === count - 1;
          const content: ReactNode = (
            <>
              <Marker number={index + 1} kind={kind} status={status} current={isCurrent} pressable={clickable} glyphDelay={delayAt(index)} ringDelay={ringDelay} reduce={reduce} />
              <span className={`grid min-w-0 ${vertical ? "pt-1" : ""} ${folded}`}>
                <span className={`block text-body font-medium leading-5 [overflow-wrap:anywhere] transition-colors duration-200 ${LABEL[status]} ${clickable ? "group-hover/step:text-ink" : ""}`}>{step.label}</span>
                {status !== "current" && <span className="sr-only">, {labels[status]}</span>}
                <SwapText text={detail} className={`pt-0.5 text-caption leading-4 ${step.error ? "text-critical-ink" : "text-ink-muted"}`} reduce={reduce} />
              </span>
            </>
          );
          const head = `group/step grid rounded-chip text-start outline-none ${vertical ? "w-full grid-cols-[1.75rem_minmax(0,1fr)] items-start gap-x-3" : "w-fit max-w-full justify-items-start gap-y-3"} ${compact && vertical ? "grid-cols-[1.75rem] gap-x-0" : ""}`;
          return (
            <li key={step.id} data-status={status} className={`relative min-w-0 ${last ? "" : vertical ? (compact ? "pb-6" : "pb-5") : "pe-4"}`}>
              {!last && (
                <span
                  aria-hidden
                  className={`pointer-events-none absolute overflow-hidden rounded-full bg-line ${vertical ? "bottom-1.5 start-[13px] top-[34px] w-0.5" : "start-9 end-2 top-[13px] h-0.5"}`}
                >
                  <motion.span
                    key={orientation}
                    className={`absolute inset-0 rounded-[inherit] bg-signal ${vertical ? "origin-top" : "origin-left rtl:origin-right"}`}
                    initial={false}
                    animate={vertical ? { scaleY: index < active ? 1 : 0 } : { scaleX: index < active ? 1 : 0 }}
                    transition={reduce ? still : { ...springs.glide, delay: delayAt(index) }}
                  />
                </span>
              )}
              {navigable ? (
                <button
                  type="button"
                  data-reachable={index <= active || undefined}
                  aria-current={isCurrent ? "step" : undefined}
                  aria-disabled={clickable ? undefined : true}
                  tabIndex={clickable ? undefined : -1}
                  onClick={clickable ? () => setValue(index) : undefined}
                  className={`${head} ${clickable ? "cursor-pointer" : "cursor-default"} focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-4 focus-visible:ring-offset-page`}
                >
                  {content}
                </button>
              ) : (
                <span className={head} aria-current={isCurrent ? "step" : undefined}>
                  {content}
                </span>
              )}
            </li>
          );
        })}
      </ol>
      {!vertical && (
        <span aria-hidden className={`mt-3 ${showCaption}`}>
          <SwapText text={now?.label ?? completeLabel} className="text-body font-medium leading-5 text-ink" reduce={reduce} />
          <SwapText text={now?.error ?? now?.description} className={`pt-0.5 text-caption leading-4 ${now?.error ? "text-critical-ink" : "text-ink-muted"}`} reduce={reduce} />
        </span>
      )}
      <span className="sr-only" aria-live="polite">
        {now ? labels.position(active + 1, count, now.label) : completeLabel}
      </span>
    </Root>
  );
}
