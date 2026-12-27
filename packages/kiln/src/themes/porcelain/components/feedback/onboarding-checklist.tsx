/*!
 * Kiln · Porcelain · Onboarding checklist
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/onboarding-checklist/onboarding-checklist.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities instead of a CSS module; the step action is Kiln's Button; controlled or
 * uncontrolled `completed` and `hidden`, so a project can keep progress on its server; a heading level; the count
 * rolls with the kit's shared roll and the labels swap with the family's shared swap; the motion tokens and the kit's
 * reduced-motion setting. Kept from Arc: a checked step strikes through, waits a beat, then folds into a completed
 * group that opens again; the next unfinished step opens and takes focus; a step's action can fail with a message.
 */
"use client";

import { useEffect, useId, useReducer, useRef, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion, useIsPresent, type Transition } from "motion/react";
import { ArrowRight, ChevronUp } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { MicroActionsRoll } from "../../../../core/micro-actions.js";
import { GuidanceSwap } from "../../../../core/guidance.js";
import { Button } from "../actions/button.js";

export interface OnboardingChecklistStep {
  /** Stable identity, kept in `completed`, e.g. "invite". */
  id: string;
  /** What to do, e.g. "Invite your team". */
  title: string;
  /** One or two sentences under the open step, e.g. "Teammates see the projects you share with them." */
  description?: string;
  /** The label of the button that does the step, e.g. "Send invites". Without it the step is checked off by hand. */
  actionLabel?: string;
  /** Does the step. Resolve to check it off; throw an Error to keep it open and show the error's message. */
  onAction?: () => void | Promise<void>;
}

export interface OnboardingChecklistProps extends Omit<ComponentProps<"section">, "title" | "children"> {
  /** The checklist's title, e.g. "Set up your workspace". */
  title: string;
  /** The title once every step is done, e.g. "You're all set". */
  doneTitle?: string;
  /** Three to eight steps, in order. */
  steps: OnboardingChecklistStep[];
  /** The ids of the finished steps (controlled), e.g. ["profile"]. */
  completed?: string[];
  /** The finished steps on first render (uncontrolled). */
  defaultCompleted?: string[];
  /** Called with every finished id, in step order, whenever a step is checked or unchecked. */
  onCompletedChange?: (completed: string[]) => void;
  /** Whether the list is folded away under its header (controlled). */
  hidden?: boolean;
  /** Folded away on first render (uncontrolled). */
  defaultHidden?: boolean;
  /** Called when Hide or Show is pressed. */
  onHiddenChange?: (hidden: boolean) => void;
  /** The title's heading level, to fit the page's outline, e.g. 2. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** Replace any built-in word, e.g. for another language. */
  labels?: Partial<OnboardingChecklistLabels>;
}

/** Every word the checklist shows or reads out. `{done}`, `{total}`, `{count}` and `{step}` are filled in. */
export const onboardingChecklistLabels = {
  /** Names the ring. */
  progress: "Setup progress",
  progressValue: "{done} of {total} steps done",
  /** Under the title. */
  count: "{done} of {total} done",
  show: "Show",
  hide: "Hide",
  showChecklist: "Show checklist",
  hideChecklist: "Hide checklist",
  todo: "Steps to do",
  /** The completed group's button. */
  completed: "{count} completed",
  completedList: "Completed steps",
  /** Read out as steps are checked and unchecked. */
  stepDone: "{step} done. {done} of {total} complete.",
  allDone: "All {total} steps done.",
  stepUndone: "{step} marked as not done. {done} of {total} complete.",
  /** Shown when a step's action fails without a message. */
  failed: "That didn’t work. Try again.",
};

export type OnboardingChecklistLabels = typeof onboardingChecklistLabels;

const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (all, key: string) => (key in values ? String(values[key]) : all));

/** A template with one live number in it, e.g. "{done} of {total} done": the text around it, split at the number. */
function around(text: string, key: string, values: Record<string, string | number>): [string, string] {
  const [before = "", after = ""] = text.split(`{${key}}`);
  return [fill(before, values), fill(after, values)];
}

/** How long a checked step stays in place, struck through, before it folds into the completed group. */
const SETTLE_MS = 720;

/** The step that opens once `from` is done: the next unfinished one after it, wrapping to the top. */
export function onboardingChecklistNext(order: string[], done: string[], from: string): string | null {
  const start = order.indexOf(from);
  for (let offset = 1; offset <= order.length; offset++) {
    const id = order[(start + offset + order.length) % order.length]!;
    if (!done.includes(id)) return id;
  }
  return null;
}

type State = { settled: string[]; expanded: string | null; pending: string[]; errors: Record<string, string>; groupOpen: boolean; message: string };
type Action =
  | { type: "settle"; id: string; order: string[]; done: string[] }
  | { type: "unsettle"; id: string; message: string }
  | { type: "expand"; id: string }
  | { type: "start"; id: string }
  | { type: "succeed"; id: string; message: string }
  | { type: "fail"; id: string; message: string }
  | { type: "group" };

const without = (ids: string[], id: string) => ids.filter((item) => item !== id);
const omit = (errors: Record<string, string>, id: string) => Object.fromEntries(Object.entries(errors).filter(([key]) => key !== id));
const ordered = (ids: readonly string[], order: string[]) => order.filter((id) => ids.includes(id));
/** The open step's row, skipping one that is folding away; ids are matched as text, so any id is safe. */
const rowOf = (root: HTMLElement, id: string) =>
  Array.from(root.querySelectorAll<HTMLElement>("[data-step]:not([data-leaving])")).find((row) => row.dataset.step === id) ?? null;

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "settle": {
      if (state.settled.includes(action.id)) return state;
      // The step that just finished hands the open panel to the next unfinished step.
      const expanded = state.expanded === action.id ? onboardingChecklistNext(action.order, action.done, action.id) : state.expanded;
      return { ...state, settled: ordered([...state.settled, action.id], action.order), expanded };
    }
    case "unsettle":
      return { ...state, settled: without(state.settled, action.id), expanded: state.expanded ?? action.id, message: action.message };
    case "expand":
      return { ...state, expanded: state.expanded === action.id ? null : action.id };
    case "start":
      return { ...state, pending: [...without(state.pending, action.id), action.id], errors: omit(state.errors, action.id) };
    case "succeed":
      return { ...state, pending: without(state.pending, action.id), errors: omit(state.errors, action.id), message: action.message };
    case "fail":
      return { ...state, pending: without(state.pending, action.id), errors: { ...state.errors, [action.id]: action.message }, message: action.message };
    case "group":
      return { ...state, groupOpen: !state.groupOpen };
  }
}

/** Rows open and close their height on a spring that never overshoots; closing is a little quicker than opening. */
const collapse = (reduce: boolean) => ({
  initial: { height: 0, opacity: 0 },
  animate: {
    height: "auto",
    opacity: 1,
    transition: reduce ? { height: { duration: 0 }, opacity: { duration: durations.fast } } : { height: springs.glide, opacity: { duration: durations.base, ease: easings.out, delay: 0.04 } },
  },
  exit: { height: 0, opacity: 0, transition: reduce ? { duration: 0 } : { height: { ...springs.glide, visualDuration: 0.32 }, opacity: { duration: durations.fast, ease: easings.out } } },
});

const iconSwap = (reduce: boolean) =>
  reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1, transition: { duration: durations.fast } }, exit: { opacity: 0, transition: { duration: 0 } } }
    : {
        initial: { opacity: 0, scale: 0.6, filter: "blur(2px)" },
        animate: { opacity: 1, scale: 1, filter: "blur(0px)", transition: { scale: springs.snap, opacity: { duration: durations.fast, ease: easings.out }, filter: { duration: durations.fast, ease: easings.out } } },
        exit: { opacity: 0, scale: 0.6, filter: "blur(2px)", transition: { duration: durations.instant, ease: easings.out } },
      };

/** The arc fills on a spring as steps are checked; once every step is done a tick draws in its centre. */
function ProgressRing({ done, total, reduce, label, valueText }: { done: number; total: number; reduce: boolean; label: string; valueText: string }) {
  const ratio = total ? done / total : 0;
  const complete = total > 0 && done === total;
  return (
    <span
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={done}
      aria-valuetext={valueText}
      className="relative grid size-10 text-signal [&>*]:[grid-area:1/1]"
    >
      <svg viewBox="0 0 40 40" fill="none" aria-hidden className="size-10">
        <circle cx="20" cy="20" r="17" strokeWidth={3} className="stroke-rail-strong" />
        <g transform="rotate(-90 20 20)">
          <motion.circle
            cx="20"
            cy="20"
            r="17"
            strokeWidth={3}
            strokeLinecap="round"
            className="stroke-signal"
            initial={false}
            animate={{ pathLength: ratio, opacity: ratio > 0 ? 1 : 0 }}
            transition={reduce ? { duration: 0 } : { pathLength: springs.glide, opacity: { duration: durations.instant } }}
          />
        </g>
      </svg>
      <AnimatePresence initial={false}>
        {complete && (
          <motion.svg key="tick" viewBox="0 0 40 40" fill="none" aria-hidden className="size-10" {...iconSwap(reduce)}>
            <motion.path
              d="M13.5 20.5 18 25l8.5-9.5"
              stroke="currentColor"
              strokeWidth={2.25}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={reduce ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: durations.base, ease: easings.out, delay: 0.12 }}
            />
          </motion.svg>
        )}
      </AnimatePresence>
    </span>
  );
}

/** The fill grows from the centre while the tick draws from its short stroke; unchecking retracts both quickly. */
function CheckButton({ checked, labelledBy, onToggle, reduce }: { checked: boolean; labelledBy: string; onToggle: () => void; reduce: boolean }) {
  const quick: Transition = { duration: durations.fast, ease: easings.out };
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      data-check=""
      onClick={onToggle}
      className="group/check grid size-10 place-items-center rounded-full outline-none [-webkit-tap-highlight-color:transparent] focus-visible:ring-2 focus-visible:ring-signal"
    >
      {/* Only the circle answers a press, so the row and its label never move. */}
      <span
        aria-hidden
        className={`relative block size-[22px] rounded-full bg-panel transition-[box-shadow,transform] duration-150 dark:bg-float ${reduce ? "" : "group-active/check:scale-[0.92]"} ${checked ? "shadow-[inset_0_0_0_1.5px_var(--kiln-signal)]" : "shadow-[inset_0_0_0_1.5px_var(--kiln-ink-faint)] group-hover/check:shadow-[inset_0_0_0_1.5px_var(--kiln-ink-muted)]"}`}
      >
        <motion.span
          className="absolute inset-0 rounded-full bg-signal"
          initial={false}
          animate={{ scale: checked ? 1 : 0.6, opacity: checked ? 1 : 0 }}
          transition={reduce ? { duration: 0 } : { scale: springs.snap, opacity: { duration: checked ? durations.instant : durations.fast } }}
        />
        <svg viewBox="0 0 22 22" fill="none" className="absolute inset-0 size-[22px] text-white">
          <motion.path
            d="M6.75 11.25 9.75 14.25 15.25 8.25"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={false}
            animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
            transition={
              reduce
                ? { duration: 0 }
                : checked
                  ? { pathLength: { duration: durations.base, ease: easings.out, delay: 0.05 }, opacity: { duration: 0.05, delay: 0.05 } }
                  : { pathLength: quick, opacity: quick }
            }
          />
        </svg>
      </span>
    </button>
  );
}

function ActionIcon({ state, reduce }: { state: "idle" | "pending" | "done"; reduce: boolean }) {
  const icon: ReactNode =
    state === "pending" ? (
      <span className={`size-3.5 rounded-full border-[1.5px] border-current border-r-transparent ${reduce ? "opacity-70" : "animate-spin"}`} />
    ) : state === "done" ? (
      <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: durations.base, ease: easings.out, delay: 0.05 }} />
      </svg>
    ) : (
      <ArrowRight size={16} strokeWidth={1.75} />
    );
  return (
    <span aria-hidden className="grid size-4 place-items-center [&>*]:[grid-area:1/1]">
      <AnimatePresence initial={false}>
        <motion.span key={state} className="grid size-4 place-items-center" {...iconSwap(reduce)}>
          {icon}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

const STRIKE =
  "bg-[linear-gradient(currentColor,currentColor)] bg-no-repeat bg-[length:0%_1px] bg-[position:0_60%] group-data-[done]/step:bg-[length:100%_1px] group-data-[done]/step:text-ink-muted";
const strikeMotion = (reduce: boolean) =>
  reduce ? "" : "transition-[background-size,color] duration-150 group-data-[done]/step:delay-75 group-data-[done]/step:duration-300";

interface StepItemProps {
  step: OnboardingChecklistStep;
  baseId: string;
  done: boolean;
  expanded: boolean;
  pending: boolean;
  error?: string;
  reduce: boolean;
  onToggle: () => void;
  onExpand: () => void;
  onRun: () => void;
}

function StepItem({ step, baseId, done, expanded, pending, error, reduce, onToggle, onExpand, onRun }: StepItemProps) {
  const present = useIsPresent();
  const titleId = `${baseId}-title-${step.id}`;
  const panelId = `${baseId}-panel-${step.id}`;
  const actionState = done ? "done" : pending ? "pending" : "idle";
  // A leaving step is inert, so neither Tab nor the arrow keys land on it while it folds away.
  return (
    <motion.li
      data-step={step.id}
      data-done={done || undefined}
      data-current={expanded || undefined}
      data-leaving={present ? undefined : ""}
      inert={!present}
      className="group/step overflow-hidden"
      {...collapse(reduce)}
    >
      <div className={`grid grid-cols-[40px_minmax(0,1fr)] gap-x-3 rounded-panel px-3 py-1 transition-colors duration-200 ${expanded ? "bg-tint" : "hover:bg-tint/60"}`}>
        <CheckButton checked={done} labelledBy={titleId} onToggle={onToggle} reduce={reduce} />
        <div className="grid min-w-0">
          <button
            type="button"
            data-title=""
            aria-expanded={expanded}
            aria-controls={panelId}
            onClick={onExpand}
            className="flex min-h-10 w-full items-center rounded-control-sm text-start text-body font-medium leading-5 text-ink outline-none [-webkit-tap-highlight-color:transparent] focus-visible:ring-2 focus-visible:ring-signal"
          >
            <span id={titleId} className={`${STRIKE} ${strikeMotion(reduce)}`}>
              {step.title}
            </span>
          </button>
          <AnimatePresence initial={false}>
            {expanded && (
              <motion.div key="panel" id={panelId} role="region" aria-labelledby={titleId} aria-busy={pending || undefined} className="overflow-hidden" {...collapse(reduce)}>
                <div className="pb-3">
                  {step.description && <p className="-mt-1 mb-0 max-w-[46ch] text-body leading-5 text-ink-muted">{step.description}</p>}
                  <AnimatePresence initial={false}>
                    {error && (
                      <motion.div key="error" className="overflow-hidden" {...collapse(reduce)}>
                        <p role="alert" className="m-0 pt-2 text-body leading-5 text-critical-ink">
                          {error}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  {step.actionLabel && (
                    <Button
                      size="sm"
                      data-primary=""
                      data-state={actionState}
                      aria-disabled={actionState !== "idle" || undefined}
                      onClick={onRun}
                      trailingIcon={<ActionIcon state={actionState} reduce={reduce} />}
                      className={`mt-3 ${actionState === "pending" ? "cursor-progress" : actionState === "done" ? "cursor-default" : ""}`}
                    >
                      {step.actionLabel}
                    </Button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.li>
  );
}

function CompletedItem({ step, baseId, reduce, onToggle }: { step: OnboardingChecklistStep; baseId: string; reduce: boolean; onToggle: () => void }) {
  const present = useIsPresent();
  const titleId = `${baseId}-done-${step.id}`;
  return (
    <motion.li data-completed-step={step.id} data-done="" inert={!present} className="group/step overflow-hidden" {...collapse(reduce)}>
      <div className="grid grid-cols-[40px_minmax(0,1fr)] gap-x-3 rounded-panel px-3 py-1">
        <CheckButton checked labelledBy={titleId} onToggle={onToggle} reduce={reduce} />
        <span className="flex min-h-10 min-w-0 items-center text-body font-medium leading-5">
          <span id={titleId} className={STRIKE}>
            {step.title}
          </span>
        </span>
      </div>
    </motion.li>
  );
}

/**
 * A getting-started checklist for a new account or workspace. The ring and count follow every check; finished steps
 * strike through and fold into a completed group that opens again; the next step opens and takes focus. Use it for a
 * short, one-time setup of three to eight steps; use a Stepper when the order is strict.
 */
export function OnboardingChecklist({
  title,
  doneTitle = "You’re all set",
  steps,
  completed: completedProp,
  defaultCompleted,
  onCompletedChange,
  hidden: hiddenProp,
  defaultHidden = false,
  onHiddenChange,
  headingLevel = 3,
  labels,
  className = "",
  ref,
  ...rest
}: OnboardingChecklistProps) {
  const text = { ...onboardingChecklistLabels, ...labels };
  const baseId = useId();
  const reduce = useReduceMotion();
  const order = steps.map((step) => step.id);
  const [completedRaw, setCompleted] = useControllableState(completedProp, defaultCompleted ?? [], onCompletedChange);
  const [hidden, setHidden] = useControllableState(hiddenProp, defaultHidden, onHiddenChange);
  const done = ordered(completedRaw, order);
  const [state, dispatch] = useReducer(reducer, null, () => ({ settled: done, expanded: steps.find((step) => !done.includes(step.id))?.id ?? null, pending: [], errors: {}, groupOpen: false, message: "" }));
  const root = useRef<HTMLElement>(null);
  const setRoot = useMergedRefs(root, ref);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const focusRequest = useRef<"next" | { id: string } | null>(null);
  const latest = useRef({ order, done });
  latest.current = { order, done };

  // Every finished step folds away after a beat, however it was finished: a check, an action, or a new `completed`.
  // A step that is unchecked while it waits stays where it is.
  const doneKey = done.join("\n");
  const settledKey = state.settled.join("\n");
  useEffect(() => {
    const live = timers.current;
    for (const [id, timer] of live) {
      if (!done.includes(id)) {
        clearTimeout(timer);
        live.delete(id);
      }
    }
    for (const id of done) {
      if (state.settled.includes(id) || live.has(id)) continue;
      live.set(
        id,
        setTimeout(() => {
          live.delete(id);
          if (root.current && rowOf(root.current, id)?.contains(document.activeElement)) focusRequest.current = "next";
          dispatch({ type: "settle", id, ...latest.current });
        }, SETTLE_MS),
      );
    }
    // The keys carry `done` and `state.settled`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doneKey, settledKey]);
  useEffect(() => {
    const live = timers.current;
    return () => live.forEach(clearTimeout);
  }, []);
  // A step that was unchecked from outside leaves the completed group too.
  const stale = state.settled.filter((id) => !done.includes(id));
  if (stale.length) for (const id of stale) dispatch({ type: "unsettle", id, message: state.message });

  // Focus moves after the commit that mounts its target: the next step's action, or the step reopened from the group.
  useEffect(() => {
    const request = focusRequest.current;
    const node = root.current;
    if (!request || !node) return;
    focusRequest.current = null;
    let target: HTMLElement | null = null;
    if (request === "next") {
      const next = state.expanded ? rowOf(node, state.expanded) : null;
      target = next?.querySelector<HTMLElement>("[data-primary]") ?? next?.querySelector<HTMLElement>("[data-title]") ?? node.querySelector<HTMLElement>("[data-group-toggle]");
    } else target = rowOf(node, request.id)?.querySelector<HTMLElement>("[data-check]") ?? null;
    target?.focus({ preventScroll: true });
  });

  const titleOf = (id: string) => steps.find((step) => step.id === id)?.title ?? id;
  const doneMessage = (id: string, count: number) => (count === total ? fill(text.allDone, { total }) : fill(text.stepDone, { step: titleOf(id), done: count, total }));
  const total = steps.length;

  function check(id: string) {
    if (done.includes(id)) return;
    const next = ordered([...done, id], order);
    setCompleted(next);
    dispatch({ type: "succeed", id, message: doneMessage(id, next.length) });
  }

  function uncheck(id: string, fromGroup: boolean) {
    if (!done.includes(id)) return;
    const next = done.filter((item) => item !== id);
    if (fromGroup) focusRequest.current = { id };
    setCompleted(next);
    dispatch({ type: "unsettle", id, message: fill(text.stepUndone, { step: titleOf(id), done: next.length, total }) });
  }

  async function run(step: OnboardingChecklistStep) {
    if (!step.onAction || state.pending.includes(step.id) || done.includes(step.id)) return;
    dispatch({ type: "start", id: step.id });
    try {
      await step.onAction();
      // Checked from the latest state, in case the step was finished some other way while the action ran.
      const now = latest.current.done;
      if (now.includes(step.id)) return;
      const next = ordered([...now, step.id], latest.current.order);
      setCompleted(next);
      dispatch({ type: "succeed", id: step.id, message: doneMessage(step.id, next.length) });
    } catch (error) {
      dispatch({ type: "fail", id: step.id, message: error instanceof Error && error.message ? error.message : text.failed });
    }
  }

  /** Up and Down walk the step titles; Home and End jump to the first and last. */
  function navigate(event: KeyboardEvent<HTMLUListElement>) {
    const target = event.target as HTMLElement;
    if (!target.matches("[data-title]") || !["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    const titles = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("li:not([data-leaving]) [data-title]"));
    const index = titles.indexOf(target);
    const next = event.key === "Home" ? 0 : event.key === "End" ? titles.length - 1 : (index + (event.key === "ArrowDown" ? 1 : -1) + titles.length) % titles.length;
    event.preventDefault();
    titles[next]?.focus();
  }

  const doneCount = done.length;
  const allDone = total > 0 && doneCount === total;
  const open = steps.filter((step) => !state.settled.includes(step.id));
  const finished = steps.filter((step) => state.settled.includes(step.id));
  const titleId = `${baseId}-title`;
  const bodyId = `${baseId}-body`;
  const groupId = `${baseId}-completed`;
  const Heading = `h${headingLevel}` as "h3";
  const countParts = around(text.count, "done", { total });
  const completedParts = around(text.completed, "count", {});
  const bodyTransition: Transition = reduce
    ? { duration: 0 }
    : hidden
      ? { height: { ...springs.glide, visualDuration: 0.34 }, opacity: { duration: durations.fast, ease: easings.out } }
      : { height: springs.glide, opacity: { duration: durations.base, ease: easings.out, delay: 0.05 } };
  const chevron = reduce ? { duration: 0 } : springs.snap;

  return (
    <section
      aria-labelledby={titleId}
      {...rest}
      ref={setRoot}
      data-complete={allDone || undefined}
      data-hidden={hidden || undefined}
      className={`@container w-full min-w-0 rounded-panel-lg bg-panel text-ink shadow-resting dark:bg-float ${className}`}
    >
      {/* The card has no padding of its own: the header pads itself, so a hidden body leaves an evenly padded bar. */}
      <div className="grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-x-3 p-5">
        <ProgressRing done={doneCount} total={total} reduce={reduce} label={text.progress} valueText={fill(text.progressValue, { done: doneCount, total })} />
        <div className="grid min-w-0 gap-px">
          <Heading id={titleId} className="m-0 text-body-lg font-medium leading-6 text-ink">
            <span className="sr-only">{allDone ? doneTitle : title}</span>
            <GuidanceSwap text={allDone ? doneTitle : title} sizers={[title, doneTitle]} reduce={reduce} />
          </Heading>
          <p className="m-0 text-label leading-5 text-ink-muted">
            <span className="sr-only">{fill(text.count, { done: doneCount, total })}</span>
            <span aria-hidden className="inline-flex items-baseline whitespace-pre tabular-nums">
              {countParts[0]}
              <MicroActionsRoll text={String(doneCount)} align="end" reduce={reduce} />
              {countParts[1]}
            </span>
          </p>
        </div>
        {/* Narrow cards keep the header on one line: the button keeps its spoken name and shows only the chevron. */}
        <button
          type="button"
          aria-expanded={!hidden}
          aria-controls={bodyId}
          onClick={() => setHidden(!hidden)}
          className="inline-flex h-8 items-center justify-center gap-1 rounded-control-sm ps-3 pe-2 text-label font-medium text-ink-muted outline-none transition-colors duration-150 [-webkit-tap-highlight-color:transparent] hover:bg-tint hover:text-ink focus-visible:ring-2 focus-visible:ring-signal @max-[380px]:w-8 @max-[380px]:p-0"
        >
          <span className="@max-[380px]:hidden">
            <GuidanceSwap text={hidden ? text.show : text.hide} sizers={[text.hide, text.show]} reduce={reduce} />
          </span>
          <span className="sr-only">{hidden ? text.showChecklist : text.hideChecklist}</span>
          <motion.span aria-hidden className="grid place-items-center" initial={false} animate={{ rotate: hidden ? 180 : 0 }} transition={chevron}>
            <ChevronUp size={16} strokeWidth={1.75} />
          </motion.span>
        </button>
      </div>
      <motion.div id={bodyId} className="overflow-hidden" initial={false} animate={hidden ? { height: 0, opacity: 0 } : { height: "auto", opacity: 1 }} transition={bodyTransition} inert={hidden}>
        <div className="border-t border-line-soft p-2">
          <ul aria-label={text.todo} aria-hidden={open.length ? undefined : true} onKeyDown={navigate} className="m-0 list-none p-0">
            <AnimatePresence initial={false}>
              {open.map((step) => (
                <StepItem
                  key={step.id}
                  step={step}
                  baseId={baseId}
                  done={done.includes(step.id)}
                  expanded={state.expanded === step.id}
                  pending={state.pending.includes(step.id)}
                  error={state.errors[step.id]}
                  reduce={reduce}
                  onToggle={() => (done.includes(step.id) ? uncheck(step.id, false) : check(step.id))}
                  onExpand={() => dispatch({ type: "expand", id: step.id })}
                  onRun={() => void run(step)}
                />
              ))}
            </AnimatePresence>
          </ul>
          <AnimatePresence initial={false}>
            {finished.length > 0 && (
              <motion.div key="completed" className="overflow-hidden" {...collapse(reduce)}>
                <button
                  type="button"
                  data-group-toggle=""
                  aria-expanded={state.groupOpen}
                  aria-controls={groupId}
                  onClick={() => dispatch({ type: "group" })}
                  className="mt-0.5 grid min-h-11 w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 rounded-panel ps-16 pe-3 text-start text-label font-medium text-ink-muted outline-none transition-colors duration-150 [-webkit-tap-highlight-color:transparent] hover:bg-tint/60 hover:text-ink focus-visible:ring-2 focus-visible:ring-signal"
                >
                  <span className="sr-only">{fill(text.completed, { count: finished.length })}</span>
                  <span aria-hidden className="inline-flex items-baseline whitespace-pre tabular-nums">
                    {completedParts[0]}
                    <MicroActionsRoll text={String(finished.length)} align="end" reduce={reduce} />
                    {completedParts[1]}
                  </span>
                  <motion.span aria-hidden className="grid place-items-center" initial={false} animate={{ rotate: state.groupOpen ? 0 : 180 }} transition={chevron}>
                    <ChevronUp size={16} strokeWidth={1.75} />
                  </motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {state.groupOpen && (
                    <motion.div key="list" id={groupId} className="overflow-hidden" {...collapse(reduce)}>
                      <ul aria-label={text.completedList} className="m-0 list-none p-0">
                        <AnimatePresence initial={false}>
                          {finished.map((step) => (
                            <CompletedItem key={step.id} step={step} baseId={baseId} reduce={reduce} onToggle={() => uncheck(step.id, true)} />
                          ))}
                        </AnimatePresence>
                      </ul>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
      <span role="status" className="sr-only">
        {state.message}
      </span>
    </section>
  );
}
