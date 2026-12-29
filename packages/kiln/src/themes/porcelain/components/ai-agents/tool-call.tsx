/*!
 * Kiln · Porcelain · Tool call
 * Ported from beUI (https://github.com/starc007/ui-components), components/agents/tool-result.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: Porcelain tokens and utilities; Kiln's Copy button, Icon button and code colours instead of shiki;
 * plain English props instead of the translation helpers; the arguments as formatted JSON beside the result; a
 * "pending" status and a running clock; a failed call stays open with its error; the result is a focusable region
 * that follows streamed output, and a finished call is announced once instead of the whole output being live.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useEffect, useId, useRef, type ComponentProps, type ReactNode, type Ref } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Ban, Braces, ChevronDown, CircleAlert, CircleCheck, CircleDashed, CircleX, FileText, LoaderCircle, RotateCcw, Search, SquareTerminal, Wrench } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { AgentCodeTokens, AgentDisclosure, followEnd, formatAgentDuration, useAnnouncer, useRunClock, useStatusOpen } from "../../../../core/ai-agents.js";
import { tokenize } from "../data-display/code-block.js";
import { CopyButton } from "../actions/copy-button.js";
import { IconButton } from "../actions/icon-button.js";

export type ToolCallStatus = "pending" | "running" | "done" | "failed" | "canceled";
export type ToolCallKind = "tool" | "terminal" | "request" | "search" | "file";
export type ToolCallResultFormat = "text" | "json" | "terminal";

export interface ToolCallProps extends Omit<ComponentProps<"div">, "title" | "children"> {
  /** The tool's name as the model calls it, shown in monospace, e.g. "search_docs". */
  name: string;
  /** What the call does, in words, e.g. "Searched the help center". Leave it out to lead with the name. */
  title?: ReactNode;
  /** Picks the icon when `icon` is not set: "terminal" for shell commands, "request" for HTTP calls, "search", "file". */
  kind?: ToolCallKind;
  /** A 16 px icon in place of the kind's, e.g. `<Database />`. */
  icon?: ReactNode;
  /** Where the call is. A finished call ("done", "failed", "canceled") is announced to screen readers. */
  status?: ToolCallStatus;
  /** How long it took, in milliseconds, e.g. 1240 shows "1.2s". While running without it, the row keeps its own clock. */
  duration?: number;
  /** The arguments the model passed. An object shows as formatted JSON, a string as it is, e.g. `{ query: "refunds" }`. */
  args?: unknown;
  /** What came back. A string shows as text or terminal output; anything else as formatted JSON. */
  result?: unknown;
  /** How to show `result`: "text", "json" or "terminal" (a "$ " line is the command). Default: JSON for objects, text for strings. */
  resultFormat?: ToolCallResultFormat;
  /** Why it failed, shown above the result, e.g. "Rate limited. Try again in 30 seconds." */
  error?: string;
  /** Whether the details are open (controlled). */
  open?: boolean;
  /** Whether the details start open (uncontrolled). They also open when the call starts running. */
  defaultOpen?: boolean;
  /** Called when the details open or close, from the header or from a status change. */
  onOpenChange?: (open: boolean) => void;
  /** Fold the details when a running call finishes. A failed call stays open to show its error. */
  collapseOnComplete?: boolean;
  /** Scroll the result past this height, in px, e.g. 240. */
  maxHeight?: number;
  /** Show a Copy button for the result. */
  copyable?: boolean;
  /** Shows a Run again button once the call has finished. */
  onRetry?: () => void;
  /** Replaces the words it writes itself, e.g. `{ done: "Fertig", copy: "Ausgabe kopieren" }`. English by default. */
  labels?: Partial<ToolCallLabels>;
}

/** Words a ToolCall writes itself: one per status, and the names of its parts and buttons. */
export interface ToolCallLabels extends Record<ToolCallStatus, string> {
  /** The heading over the arguments. Default "Arguments". */
  arguments: string;
  /** The heading over the result. Default "Result". */
  result: string;
  /** Names the Copy button. Default "Copy result". */
  copy: string;
  /** Names the Run again button. Default "Run again". */
  retry: string;
  /** Shown while a running call has no result yet. Default "Waiting for the result…". */
  waiting: string;
}

export const toolCallLabels: ToolCallLabels = {
  pending: "Waiting",
  running: "Running",
  done: "Done",
  failed: "Failed",
  canceled: "Canceled",
  arguments: "Arguments",
  result: "Result",
  copy: "Copy result",
  retry: "Run again",
  waiting: "Waiting for the result…",
};

const STATUS_TONE: Record<ToolCallStatus, string> = {
  pending: "text-ink-muted",
  running: "text-ai-ink",
  done: "text-positive-ink",
  failed: "text-critical-ink",
  canceled: "text-ink-muted",
};

const KIND_ICON: Record<ToolCallKind, ReactNode> = {
  tool: <Wrench />,
  terminal: <SquareTerminal />,
  request: <Braces />,
  search: <Search />,
  file: <FileText />,
};

const ring = "outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal";
const spring = springs.glide;

/** A value as text: strings as they are, everything else as indented JSON. */
const asText = (value: unknown) => {
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value, null, 2) ?? String(value);
  } catch {
    return String(value);
  }
};

function StatusGlyph({ status, reduce }: { status: ToolCallStatus; reduce: boolean }) {
  const glyph =
    status === "running" ? (
      <LoaderCircle className={reduce ? "" : "animate-spin"} />
    ) : status === "done" ? (
      <CircleCheck />
    ) : status === "failed" ? (
      <CircleX />
    ) : status === "canceled" ? (
      <Ban />
    ) : (
      <CircleDashed />
    );
  return (
    <span aria-hidden className="relative grid size-3.5 place-items-center [&_svg]:size-3.5 [&_svg]:stroke-[1.75]">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={status}
          className="grid place-items-center"
          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.6 }}
          transition={reduce ? { duration: 0 } : springs.snap}
        >
          {glyph}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** Code in Kiln's colours: JSON, plain text, or terminal output where a "$ " line is the command. */
function CodeView({ text, format, label, maxHeight, viewportRef }: { text: string; format: ToolCallResultFormat; label: string; maxHeight?: number; viewportRef?: Ref<HTMLPreElement> }) {
  const lines = format === "json" ? tokenize(text, "json") : text.split("\n");
  return (
    <pre
      ref={viewportRef}
      tabIndex={0}
      aria-label={label}
      style={{ maxHeight }}
      className={`overflow-auto rounded-control bg-inset px-3 py-2.5 font-mono text-caption leading-5 whitespace-pre-wrap break-words ${format === "terminal" ? "text-ink-muted" : "text-ink"} ${ring}`}
    >
      <code>
        {lines.map((line, n) => (
          <span key={n} className="block min-h-5">
            {typeof line === "string" ? (
              format === "terminal" && line.startsWith("$ ") ? (
                <>
                  <span aria-hidden className="select-none text-ink-muted">
                    ${" "}
                  </span>
                  <span className="font-medium text-ink">{line.slice(2)}</span>
                </>
              ) : (
                line
              )
            ) : (
              <AgentCodeTokens tokens={line} />
            )}
          </span>
        ))}
      </code>
    </pre>
  );
}

export function ToolCall({
  name,
  title,
  kind = "tool",
  icon,
  status = "done",
  duration,
  args,
  result,
  resultFormat,
  error,
  open,
  defaultOpen = false,
  onOpenChange,
  collapseOnComplete = true,
  maxHeight = 240,
  copyable = true,
  onRetry,
  labels,
  className = "",
  ...rest
}: ToolCallProps) {
  const cardSkin = useSkin("card", "raised");
  const reduce = useReduceMotion();
  const id = useId();
  const triggerId = `${id}-trigger`;
  const contentId = `${id}-content`;
  const words = { ...toolCallLabels, ...labels };
  const statusWord = words[status];
  const running = status === "running";
  const finished = status === "done" || status === "failed" || status === "canceled";

  // Opens when the call starts running; folds when it finishes, if asked to. A failure stays open to show the error.
  const [isOpen, setOpen] = useStatusOpen({
    status,
    open,
    defaultOpen,
    onOpenChange,
    decide: (previous, next) => {
      if (previous !== "running" && next === "running") return true;
      if (previous === "running" && next === "failed") return true;
      if (previous === "running" && (next === "done" || next === "canceled") && collapseOnComplete) return false;
      return undefined;
    },
  });

  const clock = useRunClock(running && duration === undefined);
  const time = duration !== undefined ? formatAgentDuration(duration) : running ? formatAgentDuration(clock) : null;

  // A finished call is announced once; the output itself is not live, so a long log is never read out line by line.
  const [said, say] = useAnnouncer();
  const lastStatus = useRef(status);
  useEffect(() => {
    if (lastStatus.current === status) return;
    lastStatus.current = status;
    if (finished) say(`${name}: ${statusWord}${duration !== undefined ? `, ${formatAgentDuration(duration)}` : ""}`);
  }, [status, finished, name, statusWord, duration, say]);

  const resultText = result === undefined ? "" : asText(result);
  const format: ToolCallResultFormat = resultFormat ?? (typeof result === "string" ? "text" : "json");
  const viewport = useRef<HTMLPreElement>(null);
  useEffect(() => (isOpen && running ? followEnd(viewport.current, reduce) : undefined), [isOpen, running, resultText, reduce]);

  const hasResult = result !== undefined && resultText !== "";
  const showActions = (copyable && hasResult) || (onRetry && finished);

  return (
    <div
      {...cardSkin?.host}
      {...rest}
      data-status={status}
      aria-busy={running || undefined}
      className={`@container w-full max-w-[560px] rounded-panel bg-panel shadow-resting ${className}`}
    >
      {cardSkin?.layer}
      <button
        id={triggerId}
        type="button"
        aria-expanded={isOpen}
        aria-controls={contentId}
        onClick={() => setOpen(!isOpen)}
        className={`group flex min-h-14 w-full items-center gap-3 px-3 py-2.5 text-start transition-colors hover:bg-ink/[0.02] ${isOpen ? "rounded-t-panel" : "rounded-panel"} ${ring}`}
      >
        <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-control-sm bg-inset text-ink-muted [&_svg]:size-4 [&_svg]:stroke-[1.5]">
          {icon ?? KIND_ICON[kind]}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          {title ? (
            <>
              <span className="wrap-anywhere text-body font-medium leading-5 text-ink">{title}</span>
              <span className="wrap-anywhere font-mono text-caption leading-4 text-ink-muted">{name}</span>
            </>
          ) : (
            <span className="truncate font-mono text-label font-medium leading-5 text-ink">{name}</span>
          )}
        </span>
        <span className={`flex shrink-0 items-center gap-1.5 text-caption font-medium leading-4 ${STATUS_TONE[status]}`}>
          <StatusGlyph status={status} reduce={reduce} />
          {/* A narrow row keeps the glyph and the time; the word stays for screen readers. */}
          <span className="@max-[22rem]:sr-only">{statusWord}</span>
          {time && <span className="font-normal tabular-nums text-ink-muted">{time}</span>}
        </span>
        <motion.span aria-hidden className="flex shrink-0 text-ink-muted" animate={{ rotate: isOpen ? 180 : 0 }} transition={reduce ? { duration: 0 } : spring}>
          <ChevronDown size={16} strokeWidth={1.5} />
        </motion.span>
      </button>

      <AgentDisclosure id={contentId} role="region" aria-labelledby={triggerId} open={isOpen} reduce={reduce}>
        <div className="flex flex-col gap-3 px-3 pb-3 pt-0.5">
          {status === "failed" && error && (
            <p className="flex items-start gap-2 rounded-control bg-critical-wash px-3 py-2.5 text-label leading-5 text-critical-ink">
              <CircleAlert aria-hidden size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" />
              {error}
            </p>
          )}
          {args !== undefined && (
            <div className="flex flex-col gap-1.5">
              <p className="text-caption font-medium leading-4 text-ink-muted">{words.arguments}</p>
              <CodeView text={asText(args)} format={typeof args === "string" ? "text" : "json"} label={words.arguments} maxHeight={maxHeight} />
            </div>
          )}
          {(hasResult || running || showActions) && (
            <div className="flex flex-col gap-1.5">
              <div className="flex min-h-7 items-center gap-1">
                <p className="me-auto text-caption font-medium leading-4 text-ink-muted">{words.result}</p>
                {copyable && hasResult && <CopyButton value={resultText} aria-label={words.copy} size="sm" />}
                {onRetry && finished && (
                  <IconButton aria-label={words.retry} size="xs" onClick={onRetry}>
                    <RotateCcw strokeWidth={1.5} />
                  </IconButton>
                )}
              </div>
              {hasResult ? (
                <CodeView text={resultText} format={format} label={words.result} maxHeight={maxHeight} viewportRef={viewport} />
              ) : (
                running && <p className="rounded-control bg-inset px-3 py-2.5 text-caption leading-5 text-ink-muted">{words.waiting}</p>
              )}
            </div>
          )}
        </div>
      </AgentDisclosure>
      <span className="sr-only" role="status" aria-live="polite">
        {said}
      </span>
    </div>
  );
}
