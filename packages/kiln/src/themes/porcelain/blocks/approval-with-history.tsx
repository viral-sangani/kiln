"use client";

/*
 * Kiln blocks · Approval with run history. Original Kiln work (not ported).
 * An agent's request for permission, next to the steps its run took to get there. The decision is
 * written into the history as it is made.
 */

import { useState, type ComponentProps, type ReactNode } from "react";
import { Ban, Check, Hand, Minus, ShieldCheck, X } from "lucide-react";
import { ApprovalRequest, type ApprovalRequestProps, type ApprovalStatus } from "../components/ai-agents/approval-request.js";
import { Timeline, type TimelineEvent } from "../components/data-display/timeline.js";
import { Panel, type HeadingLevel } from "./parts.js";

export type RunStepStatus = "done" | "failed" | "skipped";

export interface RunStep {
  id: string;
  title: ReactNode;
  /** A line under the title, e.g. the tool it called or what came back. */
  detail?: ReactNode;
  /** Shown on the right, e.g. "10:42 AM". */
  time?: string;
  /** Machine-readable time for the <time> element. */
  dateTime?: string;
  /** Done is neutral; Failed is red; Skipped is faint. Default "done". */
  status?: RunStepStatus;
}

export type ApprovalDecision = Exclude<ApprovalStatus, "pending">;

/** Words the block writes itself. */
export interface ApprovalWithHistoryLabels {
  /** The newest step while the request waits. */
  waiting: string;
  /** The newest step after "Approve once". */
  approved: string;
  /** The newest step after "Always allow". */
  always: string;
  /** The newest step after "Deny". */
  denied: string;
  /** The history's accessible name, from its heading. */
  history: (runLabel: string) => string;
}

export interface ApprovalWithHistoryProps extends Omit<ComponentProps<"div">, "children"> {
  /** What the agent asks for. The block owns the decision, so status and its callbacks are left out: use `onDecision`. */
  request: Omit<ApprovalRequestProps, "status" | "defaultStatus" | "onApprove" | "onDeny" | "className">;
  /** The run so far, oldest first. It is shown newest first, under the waiting step. */
  steps: RunStep[];
  /** The history's heading, e.g. "Run #4182". */
  runLabel?: string;
  /** Muted line under it, e.g. "Started 10:42 AM by the billing agent". */
  runDetail?: ReactNode;
  /** Steps shown before the "Show N more" fold (default 4). */
  visibleSteps?: number;
  /** The decision, when you control it. */
  status?: ApprovalStatus;
  defaultStatus?: ApprovalStatus;
  /** Called once, when the person decides. */
  onDecision?: (decision: ApprovalDecision) => void;
  /** Stamps the decision step when the person decides. Defaults to the time of the click, written in `locale`. */
  now?: () => { time: string; dateTime: string };
  /** The language the default decision time is written in (default "en-US"). */
  locale?: string;
  /** Words the block writes itself; English by default. */
  labels?: Partial<ApprovalWithHistoryLabels>;
  /** The heading level of the history (default 2). */
  headingLevel?: HeadingLevel;
}

const STEP_LOOK: Record<RunStepStatus, Pick<TimelineEvent, "tone" | "icon">> = {
  done: { tone: "neutral", icon: <Check aria-hidden strokeWidth={2} /> },
  failed: { tone: "danger", icon: <X aria-hidden strokeWidth={2} /> },
  skipped: { tone: "neutral", icon: <Minus aria-hidden strokeWidth={2} /> },
};

const DEFAULT_LABELS: ApprovalWithHistoryLabels = {
  waiting: "Waiting for your approval",
  approved: "You approved this once",
  always: "You allowed this from now on",
  denied: "You denied the request",
  history: (runLabel) => `${runLabel}, newest first`,
};

// Read only when someone decides, never while rendering.
const stampNow = (locale: string) => {
  const date = new Date();
  return { time: date.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" }), dateTime: date.toISOString() };
};

export function ApprovalWithHistory({
  request,
  steps,
  runLabel = "Run history",
  runDetail,
  visibleSteps = 4,
  status,
  defaultStatus = "pending",
  onDecision,
  now,
  locale = "en-US",
  labels,
  headingLevel = 2,
  className = "",
  ...rest
}: ApprovalWithHistoryProps) {
  const t = { ...DEFAULT_LABELS, ...labels };
  const [ownStatus, setOwnStatus] = useState<ApprovalStatus>(defaultStatus);
  const [stamp, setStamp] = useState<{ time: string; dateTime: string } | null>(null);
  const current = status ?? ownStatus;

  const decide = (decision: ApprovalDecision) => {
    setStamp(now ? now() : stampNow(locale));
    setOwnStatus(decision);
    onDecision?.(decision);
  };

  const head: TimelineEvent =
    current === "pending"
      ? { id: "decision", title: t.waiting, body: request.title, tone: "select", icon: <Hand aria-hidden strokeWidth={2} /> }
      : {
          id: "decision",
          title: t[current],
          body: request.title,
          tone: current === "denied" ? "danger" : "success",
          icon: current === "denied" ? <Ban aria-hidden strokeWidth={2} /> : <ShieldCheck aria-hidden strokeWidth={2} />,
          time: stamp?.time,
          dateTime: stamp?.dateTime,
        };

  const events: TimelineEvent[] = [
    head,
    ...[...steps].reverse().map((step): TimelineEvent => {
      const look = STEP_LOOK[step.status ?? "done"];
      return {
        id: step.id,
        title: step.status === "skipped" ? <span className="text-ink-muted">{step.title}</span> : step.title,
        body: step.detail,
        time: step.time,
        dateTime: step.dateTime,
        ...look,
      };
    }),
  ];

  return (
    <div {...rest} className={`@container ${className}`}>
      <div className="grid items-start gap-3 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,460px)]">
        <Panel title={runLabel} description={runDetail} level={headingLevel}>
          <Timeline className="mt-4" events={events} visible={visibleSteps + 1} aria-label={t.history(runLabel)} />
        </Panel>
        <ApprovalRequest
          {...request}
          className="max-w-none!"
          status={current}
          onApprove={(scope) => decide(scope === "always" ? "always" : "approved")}
          onDeny={() => decide("denied")}
        />
      </div>
    </div>
  );
}
