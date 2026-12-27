/*!
 * Kiln · Porcelain · Reasoning
 * Ported from beUI (https://github.com/starc007/ui-components), components/agents/loading-states/reasoning-text.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/agents/loading-states/thinking-shimmer.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Also from beUI (https://github.com/starc007/ui-components), lib/text-shimmer.ts @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: a disclosure that holds the model's reasoning instead of a status line of cycling phrases;
 * "Thinking…" with beUI's shimmer sweep, drawn in Kiln's ink tokens, while it works, then "Thought for 12 s" from the
 * duration you pass or its own clock; open, defaultOpen and onOpenChange; the change is announced once. With reduced
 * motion the label holds still and the panel opens and closes at once.
 */
"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Brain, ChevronDown } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";

/** "thinking": the model is still reasoning. "done": it has finished. */
export type ReasoningStatus = "thinking" | "done";

export interface ReasoningProps extends Omit<ComponentProps<"div">, "children"> {
  /** The model's reasoning: text (line breaks kept) or nodes. It can keep growing while `status` is "thinking". */
  children?: ReactNode;
  /** Default "done". While "thinking", the label reads "Thinking…" and shimmers. */
  status?: ReasoningStatus;
  /** How long it thought, in seconds, e.g. 12. Leave it out and it times itself from "thinking" to "done". */
  duration?: number;
  /** Whether the reasoning shows, when you control it. */
  open?: boolean;
  /** Show the reasoning at first when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the reasoning is shown or hidden. */
  onOpenChange?: (open: boolean) => void;
  /** The label while it works. Default "Thinking…". */
  thinkingLabel?: string;
  /** The label once done, from the seconds (undefined when unknown), e.g. (s) => `Thought for ${s} s`. */
  doneLabel?: (seconds: number | undefined) => string;
  /** The words it writes itself, to translate them, e.g. `{ thinking: "Denkt nach…" }`. `thinkingLabel` and `doneLabel` win. */
  labels?: Partial<ReasoningLabels>;
}

/** Every word Reasoning writes itself. */
export interface ReasoningLabels {
  /** The label while it works: "Thinking…". */
  thinking: string;
  /** The label once done, from the seconds (undefined when unknown): "Thought for 12 s", "Thought for a few seconds". */
  done: (seconds: number | undefined) => string;
  /** Announced once done, from the seconds: "Thought for 12 seconds", "Thought for a few seconds". */
  doneSaid: (seconds: number | undefined) => string;
}

const DEFAULT_LABELS: ReasoningLabels = {
  thinking: "Thinking…",
  done: (s) => (s === undefined ? "Thought for a few seconds" : `Thought for ${s} s`),
  doneSaid: (s) => (s === undefined ? "Thought for a few seconds" : `Thought for ${s} seconds`),
};

const KEYFRAMES = "@keyframes kiln-reasoning-shimmer{from{background-position:200% 0}to{background-position:-200% 0}}";
// The sweep: muted text with a band of full ink passing through it. Both ends read at AA on a panel.
const SHIMMER =
  "bg-[linear-gradient(110deg,var(--kiln-ink-muted)_35%,var(--kiln-ink)_50%,var(--kiln-ink-muted)_65%)] bg-[length:200%_100%] bg-clip-text text-transparent";

export function Reasoning({
  children,
  status = "done",
  duration,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  thinkingLabel: thinkingLabelProp,
  doneLabel: doneLabelProp,
  labels,
  className = "",
  ...rest
}: ReasoningProps) {
  const t = { ...DEFAULT_LABELS, ...labels };
  const thinkingLabel = thinkingLabelProp ?? t.thinking;
  const doneLabel = doneLabelProp ?? t.done;
  const reduce = useReduceMotion();
  const panelId = useId();
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = openProp ?? ownOpen;
  const toggle = () => {
    if (openProp === undefined) setOwnOpen(!open);
    onOpenChange?.(!open);
  };
  const thinking = status === "thinking";

  // Its own clock, from the moment it starts thinking to the moment it is done. The change is said once, when it
  // happens: "Thinking…" as it starts, then how long it took.
  const started = useRef<number | null>(null);
  const [timed, setTimed] = useState<number | undefined>(undefined);
  const [said, setSaid] = useState("");
  const was = useRef<boolean | null>(null);
  useEffect(() => {
    const before = was.current;
    was.current = thinking;
    if (before === thinking) return;
    if (thinking) {
      started.current = performance.now();
      setTimed(undefined);
      setSaid(thinkingLabel);
      return;
    }
    let secs = duration !== undefined ? Math.max(0, Math.round(duration)) : undefined;
    if (started.current !== null) {
      const took = Math.max(1, Math.round((performance.now() - started.current) / 1000));
      started.current = null;
      setTimed(took);
      secs ??= took;
    }
    if (before !== null) setSaid(doneLabelProp ? doneLabelProp(secs) : t.doneSaid(secs));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the status changes, not on every label change
  }, [thinking]);
  const seconds = duration !== undefined ? Math.max(0, Math.round(duration)) : timed;
  const label = thinking ? thinkingLabel : doneLabel(seconds);

  return (
    <div {...rest} data-status={status} className={`min-w-0 ${className}`}>
      {thinking && !reduce && <style>{KEYFRAMES}</style>}
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={toggle}
        className="-ms-1 inline-flex h-7 max-w-full items-center gap-1.5 rounded-full px-1 text-label font-medium leading-5 text-ink-muted outline-none transition-colors hover:text-ink focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel"
      >
        <Brain size={16} strokeWidth={1.5} aria-hidden className="shrink-0" />
        <span
          className={`truncate ${thinking && !reduce ? SHIMMER : ""}`}
          style={thinking && !reduce ? { animation: "kiln-reasoning-shimmer 2.2s linear infinite" } : undefined}
        >
          {label}
        </span>
        <motion.span aria-hidden className="grid shrink-0" initial={false} animate={{ rotate: open ? 180 : 0 }} transition={reduce ? { duration: 0 } : springs.snap}>
          <ChevronDown size={14} strokeWidth={1.75} />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="reasoning"
            id={panelId}
            className="overflow-hidden"
            initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { height: 0, opacity: 0 }}
            transition={reduce ? { duration: 0 } : springs.glide}
          >
            <div className={`mt-1.5 border-s-2 border-line py-0.5 ps-3 text-label leading-5 text-ink-muted ${typeof children === "string" ? "whitespace-pre-wrap" : ""}`}>
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <span className="sr-only" role="status">
        {said}
      </span>
    </div>
  );
}
