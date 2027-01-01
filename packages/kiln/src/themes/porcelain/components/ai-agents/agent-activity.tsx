/*!
 * Kiln · Porcelain · Agent activity
 * Ported from beUI (https://github.com/starc007/ui-components), components/agents/agent-activity/index.tsx and activity-row.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/agents/loading-states/agent-progress.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: Porcelain tokens and utilities; one step type (thinking, searching, reading, editing, running or
 * a tool) with a status, a time and details that expand, in place of beUI's five item types; plain English props
 * instead of the translation helpers; a running clock and summary line; each finished step is announced politely.
 */
"use client";

import { useEffect, useId, useRef, type ComponentProps, type ReactNode } from "react";
import { motion } from "motion/react";
import { Brain, Check, ChevronDown, FileText, LoaderCircle, PencilLine, Search, SquareTerminal, Wrench, X } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { AgentDisclosure, followEnd, formatAgentDuration, useAnnouncer, useRunClock, useStatusOpen } from "../../../../core/ai-agents.js";
import { useControllableState } from "../../../../core/state.js";
import { fillLabel } from "../../../../core/controls.js";

export type AgentActivityKind = "thinking" | "searching" | "reading" | "editing" | "running" | "tool";
export type AgentActivityStepStatus = "pending" | "running" | "done" | "failed";
export type AgentActivityStatus = "working" | "done";

export interface AgentActivityStep {
  /** A stable key for the step. */
  id: string;
  /** What kind of work it is; it picks the icon. Default "tool". */
  kind?: AgentActivityKind;
  /** The step in a few words, e.g. "Read the checkout handler". It is also what gets announced when the step finishes. */
  label: string;
  /** The thing it worked on, in monospace, e.g. "src/checkout.ts" or "stripe webhook retries". */
  target?: string;
  /** Default "done". */
  status?: AgentActivityStepStatus;
  /** How long it took, in milliseconds, e.g. 2300. The running step keeps its own clock without it. */
  duration?: number;
  /** Lines added, for an edit, e.g. 12. */
  additions?: number;
  /** Lines removed, for an edit, e.g. 3. */
  deletions?: number;
  /** More about the step, shown when it expands: reasoning, search results, a command's output. */
  detail?: ReactNode;
  /** A 16 px icon in place of the kind's. */
  icon?: ReactNode;
}

export interface AgentActivityProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** The steps in order. Append and update them as events stream in. */
  steps: AgentActivityStep[];
  /** The run as a whole. Default: "working" while any step is pending or running. */
  status?: AgentActivityStatus;
  /** The whole run's time, in milliseconds, e.g. 42000. While working without it, the header keeps its own clock. */
  duration?: number;
  /** The header while working, e.g. "Fixing the flaky checkout test". Default: what the running step is doing, e.g. "Reading src/app.ts…". */
  title?: string;
  /** The header once done. Default: "Worked for 42s · 6 steps". */
  summary?: string;
  /** Whether the finished list is open (controlled). While working it is always open. */
  open?: boolean;
  /** Whether the finished list starts open (uncontrolled). */
  defaultOpen?: boolean;
  /** Called when the finished list opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Fold the list when the run finishes. */
  collapseOnComplete?: boolean;
  /** Ids of the steps whose details are open (controlled). */
  expanded?: string[];
  /** Ids of the steps whose details start open (uncontrolled). */
  defaultExpanded?: string[];
  /** Called with the ids of the open steps when one opens or closes. */
  onExpandedChange?: (expanded: string[]) => void;
  /** Scroll the list past this height, in px, e.g. 320. */
  maxHeight?: number;
  /** Status words, read with each step and in announcements, e.g. `{ done: "Finished" }`. English by default. */
  statusLabels?: Partial<Record<AgentActivityStepStatus, string>>;
  /** What a running step of each kind is doing, for the header, e.g. `{ searching: "Looking up" }`. English by default. */
  kindLabels?: Partial<Record<AgentActivityKind, string>>;
  /** The other words it writes itself, to translate them, e.g. `{ working: "Arbeitet…" }`. English by default. */
  labels?: Partial<AgentActivityLabels>;
}

/** The words Agent activity writes itself, besides `statusLabels` and `kindLabels`. */
export interface AgentActivityLabels {
  /** The header once done, without `summary`; gets the time, the steps and how many failed: "Worked for 42s · 6 steps · 1 failed". */
  workedFor: (duration: string, steps: number, failed: number) => string;
  /** The header while a step runs; gets what it is doing and on what: "Reading src/app.ts…". */
  doing: (action: string, target?: string) => string;
  /** The header while working with no step running: "Working…". */
  working: string;
  /** Announced when a step finishes; `{status}` is its status word, `{step}` its label: "{status}: {step}". */
  stepFinished: string;
  /** Read after a step's added lines: "{count} added". */
  added: string;
  /** Read after a step's removed lines: "{count} removed". */
  removed: string;
  /** Writes a time in ms, as in the header and next to each step: "4.2s", "1m 20s". */
  duration: (ms: number) => string;
}

const DEFAULT_LABELS: AgentActivityLabels = {
  workedFor: (duration, steps, failed) => `Worked for ${duration} · ${steps} ${steps === 1 ? "step" : "steps"}${failed ? ` · ${failed} failed` : ""}`,
  doing: (action, target) => `${action}${target ? ` ${target}` : ""}…`,
  working: "Working…",
  stepFinished: "{status}: {step}",
  added: "{count} added",
  removed: "{count} removed",
  duration: formatAgentDuration,
};

const KEYFRAMES = "@keyframes kiln-activity-shimmer{from{background-position:100% 0}to{background-position:0% 0}}";

const KIND_ICON: Record<AgentActivityKind, ReactNode> = {
  thinking: <Brain />,
  searching: <Search />,
  reading: <FileText />,
  editing: <PencilLine />,
  running: <SquareTerminal />,
  tool: <Wrench />,
};

// Steps are labelled after the fact ("Read", "Edited"); while one runs, the header says what it is doing.
const KIND_LABELS: Record<AgentActivityKind, string> = {
  thinking: "Thinking",
  searching: "Searching",
  reading: "Reading",
  editing: "Editing",
  running: "Running",
  tool: "Using a tool",
};

const STATUS_LABELS: Record<AgentActivityStepStatus, string> = {
  pending: "To do",
  running: "Running",
  done: "Done",
  failed: "Failed",
};

const spring = springs.glide;
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel";

/** Text with a soft light sweeping across it while the agent works; plain muted text with reduced motion. */
function Shimmer({ children, reduce }: { children: ReactNode; reduce: boolean }) {
  if (reduce) return <span className="truncate text-ink-muted">{children}</span>;
  return (
    <span
      className="truncate bg-[linear-gradient(90deg,var(--kiln-ink-muted)_40%,var(--kiln-ink)_50%,var(--kiln-ink-muted)_60%)] bg-[length:300%_100%] bg-clip-text text-transparent"
      style={{ animation: "kiln-activity-shimmer 2.2s linear infinite" }}
    >
      {children}
    </span>
  );
}

/** The step's kind icon in a ring that shows its status: dashed to do, filled and pulsing while running, then a check or a cross. */
function Marker({ step, reduce }: { step: AgentActivityStep; reduce: boolean }) {
  const status = step.status ?? "done";
  const tone =
    status === "running"
      ? "bg-ai-wash text-ai-ink"
      : status === "failed"
        ? "bg-critical-wash text-critical-ink"
        : status === "pending"
          ? "bg-panel text-ink-muted shadow-[inset_0_0_0_1px_var(--kiln-rail-strong)]"
          : "bg-inset text-ink-muted";
  return (
    <span aria-hidden className={`relative grid size-7 shrink-0 place-items-center rounded-full transition-colors duration-300 [&>svg]:size-4 [&>svg]:stroke-[1.5] ${tone}`}>
      {status === "running" && !reduce && (
        <motion.span className="absolute inset-0 rounded-full bg-ai/20" animate={{ scale: [1, 1.5], opacity: [0.6, 0] }} transition={{ duration: 1.4, repeat: Infinity, ease: "easeOut" }} />
      )}
      {step.icon ?? KIND_ICON[step.kind ?? "tool"]}
      {(status === "done" || status === "failed") && (
        <motion.span
          className={`absolute -bottom-0.5 -end-0.5 grid size-3.5 place-items-center rounded-full ring-2 ring-panel ${status === "done" ? "bg-positive" : "bg-critical"} text-panel`}
          initial={reduce ? false : { scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={springs.snap}
        >
          {status === "done" ? <Check size={10} strokeWidth={3} /> : <X size={10} strokeWidth={3} />}
        </motion.span>
      )}
    </span>
  );
}

export function AgentActivity({
  steps,
  status: statusProp,
  duration,
  title,
  summary,
  open,
  defaultOpen = false,
  onOpenChange,
  collapseOnComplete = true,
  expanded: expandedProp,
  defaultExpanded = [],
  onExpandedChange,
  maxHeight = 320,
  statusLabels,
  kindLabels,
  labels,
  className = "",
  ...rest
}: AgentActivityProps) {
  const t = { ...DEFAULT_LABELS, ...labels };
  const reduce = useReduceMotion();
  const id = useId();
  const headerId = `${id}-header`;
  const listId = `${id}-list`;
  const words = { ...STATUS_LABELS, ...statusLabels };
  const status: AgentActivityStatus = statusProp ?? (steps.some((s) => s.status === "pending" || s.status === "running") ? "working" : "done");
  const working = status === "working";

  // Once the run finishes the list folds (or stays), as asked; while working it is always open.
  const [isOpen, setOpen] = useStatusOpen({
    status,
    open,
    defaultOpen,
    onOpenChange,
    decide: (previous, next) => (previous === "working" && next === "done" ? !collapseOnComplete : previous === "done" && next === "working" ? true : undefined),
  });
  const shown = working || isOpen;

  const [expanded, setExpanded] = useControllableState(expandedProp, defaultExpanded, onExpandedChange);
  const toggleStep = (stepId: string) => setExpanded(expanded.includes(stepId) ? expanded.filter((x) => x !== stepId) : [...expanded, stepId]);

  const runningStep = steps.find((s) => s.status === "running");
  const total = useRunClock(working && duration === undefined, 1000);
  const stepClock = useRunClock(Boolean(runningStep) && runningStep?.duration === undefined, 100, runningStep?.id);
  const totalTime = duration ?? total;
  const failed = steps.filter((s) => s.status === "failed").length;
  const doneLine = summary ?? t.workedFor(t.duration(totalTime), steps.length, failed);
  const doing = runningStep ? { ...KIND_LABELS, ...kindLabels }[runningStep.kind ?? "tool"] : undefined;
  const workingLine = title ?? (runningStep && doing !== undefined ? t.doing(doing, runningStep.target) : t.working);

  // Each step that finishes is announced once, and so is the end of the run.
  const [said, say] = useAnnouncer();
  const seen = useRef(new Map(steps.map((s) => [s.id, s.status ?? "done"])));
  const seenRun = useRef(status);
  useEffect(() => {
    const lines: string[] = [];
    for (const s of steps) {
      const now = s.status ?? "done";
      const was = seen.current.get(s.id);
      if (was !== now && (now === "done" || now === "failed")) lines.push(fillLabel(t.stepFinished, { status: words[now], step: s.label }));
      seen.current.set(s.id, now);
    }
    if (seenRun.current !== status) {
      seenRun.current = status;
      if (status === "done") lines.push(doneLine);
    }
    if (lines.length) say(lines.join(". "));
  }, [steps, status, words, doneLine, say, t.stepFinished]);

  const viewport = useRef<HTMLDivElement>(null);
  useEffect(() => (working ? followEnd(viewport.current, reduce) : undefined), [working, steps, reduce]);

  return (
    <div {...rest} data-status={status} aria-busy={working || undefined} className={`@container w-full max-w-[560px] ${className}`}>
      <style>{KEYFRAMES}</style>
      {working ? (
        <div id={headerId} className="flex h-9 min-w-0 items-center gap-2.5 text-body font-medium leading-5">
          <LoaderCircle aria-hidden size={16} strokeWidth={1.5} className={`shrink-0 text-ai-ink ${reduce ? "" : "animate-spin"}`} />
          <Shimmer reduce={reduce}>{workingLine}</Shimmer>
          <span className="ms-auto shrink-0 text-caption font-normal tabular-nums text-ink-muted">{t.duration(totalTime)}</span>
        </div>
      ) : (
        <button
          id={headerId}
          type="button"
          aria-expanded={isOpen}
          aria-controls={listId}
          onClick={() => setOpen(!isOpen)}
          className={`group -mx-1.5 flex min-h-9 max-w-full items-center gap-1.5 rounded-control-sm px-1.5 text-start text-body font-medium leading-5 text-ink-muted transition-colors hover:text-ink ${ring}`}
        >
          <span className="wrap-anywhere">{doneLine}</span>
          <motion.span aria-hidden className="flex shrink-0" animate={{ rotate: isOpen ? 180 : 0 }} transition={reduce ? { duration: 0 } : spring}>
            <ChevronDown size={16} strokeWidth={1.5} />
          </motion.span>
        </button>
      )}

      <AgentDisclosure id={listId} open={shown} reduce={reduce}>
        <div ref={viewport} style={{ maxHeight }} className="overflow-y-auto pb-1 pt-1.5">
          <ol aria-labelledby={headerId} className="flex flex-col">
            {steps.map((step, i) => {
              const s = step.status ?? "done";
              const open = expanded.includes(step.id);
              const detailId = `${id}-d-${i}`;
              const time = step.duration !== undefined ? t.duration(step.duration) : s === "running" ? t.duration(stepClock) : null;
              const body = (
                <>
                  <Marker step={step} reduce={reduce} />
                  <span className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 py-1 @sm:flex @sm:gap-x-3">
                    <span className="contents min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-0.5 @sm:flex">
                      <span className={`min-w-0 wrap-anywhere text-body leading-5 ${s === "pending" ? "text-ink-muted" : "text-ink"}`}>{step.label}</span>
                      {step.target && <span className="col-span-full min-w-0 max-w-full justify-self-start wrap-anywhere rounded-chip bg-inset px-1.5 font-mono text-caption leading-5 text-ink-muted">{step.target}</span>}
                      <span className="sr-only">, {words[s]}</span>
                    </span>
                    {(step.additions !== undefined || step.deletions !== undefined) && (
                      <span className="col-span-full flex shrink-0 flex-wrap items-center gap-1.5 font-mono text-caption tabular-nums">
                        {step.additions !== undefined && (
                          <span className="text-positive-ink">
                            <span aria-hidden dir="ltr">+{step.additions}</span>
                            <span className="sr-only">, {fillLabel(t.added, { count: step.additions })}</span>
                          </span>
                        )}
                        {step.deletions !== undefined && (
                          <span className="text-critical-ink">
                            <span aria-hidden dir="ltr">−{step.deletions}</span>
                            <span className="sr-only">, {fillLabel(t.removed, { count: step.deletions })}</span>
                          </span>
                        )}
                      </span>
                    )}
                    {time && <span className="col-start-2 row-start-1 shrink-0 text-end text-caption tabular-nums text-ink-muted @sm:w-12">{time}</span>}
                  </span>
                </>
              );
              return (
                <motion.li
                  key={step.id}
                  className="relative"
                  initial={reduce ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={reduce ? { duration: 0 } : spring}
                >
                  {/* The rail from this step's marker down to the next one. */}
                  {i < steps.length - 1 && <span aria-hidden className="absolute bottom-0 start-[13.5px] top-8 w-px bg-line" />}
                  {step.detail ? (
                    <button
                      type="button"
                      aria-expanded={open}
                      aria-controls={detailId}
                      onClick={() => toggleStep(step.id)}
                      className={`group flex min-h-9 w-full items-center gap-1.5 rounded-control-sm py-1 pe-1 @sm:gap-3 text-start transition-colors hover:bg-ink/[0.03] ${ring}`}
                    >
                      {body}
                      <motion.span aria-hidden className="flex shrink-0 text-ink-muted" animate={{ rotate: open ? 180 : 0 }} transition={reduce ? { duration: 0 } : spring}>
                        <ChevronDown size={16} strokeWidth={1.5} />
                      </motion.span>
                    </button>
                  ) : (
                    <div className="flex min-h-9 items-center gap-1.5 py-1 pe-1 @sm:gap-3">
                      {body}
                      {/* Lines up the times with the rows that have a chevron. */}
                      {steps.some((x) => x.detail) && <span aria-hidden className="w-4 shrink-0" />}
                    </div>
                  )}
                  {step.detail && (
                    <AgentDisclosure id={detailId} open={open} reduce={reduce}>
                      <div className="pb-2 ps-10 pe-1 text-label leading-5 text-ink-muted">{step.detail}</div>
                    </AgentDisclosure>
                  )}
                </motion.li>
              );
            })}
          </ol>
        </div>
      </AgentDisclosure>
      <span className="sr-only" role="status" aria-live="polite">
        {said}
      </span>
    </div>
  );
}
