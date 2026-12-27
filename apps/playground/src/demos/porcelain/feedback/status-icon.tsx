"use client";

import {
  Button,
  STATUS_LABELS,
  StatusIcon,
  WORKFLOW_STATUSES,
  type StatusIconSyncStatus,
  type WorkflowStatus,
} from "@kilnui/react/porcelain";
import { useEffect, useId, useState } from "react";

/** The card most of these demos sit on, the way they would in an app. */
const card = "w-full rounded-panel bg-panel shadow-resting";

const panel = `${card} p-4`;

// ─── Status icon ────────────────────────────────────────────────────────────────────────────────
/** The one obvious next step from each status. */
const NEXT_STEP: Record<WorkflowStatus, { label: string; to: WorkflowStatus }> = {
  backlog: { label: "Move to Todo", to: "todo" },
  todo: { label: "Start work", to: "in-progress" },
  "in-progress": { label: "Request review", to: "in-review" },
  "in-review": { label: "Approve", to: "ready" },
  ready: { label: "Mark done", to: "done" },
  done: { label: "Reopen", to: "todo" },
  canceled: { label: "Restore", to: "backlog" },
  blocked: { label: "Unblock", to: "in-progress" },
};

const SAVE_COPY: Record<StatusIconSyncStatus, string> = {
  idle: "No changes yet",
  syncing: "Saving…",
  success: "Saved to the cloud",
  warning: "Saved, with one conflict to review",
  error: "Couldn't save; you're offline",
};

export default function StatusIconDemo() {
  const [status, setStatus] = useState<WorkflowStatus>("in-progress");
  // The sync states morph: the arc spins while saving, then closes into the outcome.
  const [save, setSave] = useState<StatusIconSyncStatus>("idle");
  const [outcome, setOutcome] = useState<"success" | "warning" | "error">("success");
  useEffect(() => {
    if (save !== "syncing") return;
    const id = setTimeout(() => setSave(outcome), 1600);
    return () => clearTimeout(id);
  }, [save, outcome]);
  const saveAs = (next: "success" | "warning" | "error") => {
    setOutcome(next);
    setSave("syncing");
  };
  const captionId = useId();
  const next = NEXT_STEP[status];
  return (
    <div className={panel}>
      <div className="flex items-center gap-2.5 rounded-control bg-inset px-3 py-2.5">
        <StatusIcon status={status} />
        <span className="shrink-0 text-caption leading-4 tabular-nums text-ink-muted">KLN-142</span>
        <span className="min-w-0 truncate text-body leading-5 text-ink">Checkout button overlaps the footer on phones</span>
      </div>
      <div className="mt-3">
        <Button size="sm" onClick={() => setStatus(next.to)}>
          {next.label}
        </Button>
      </div>
      <p id={captionId} className="mt-4 border-t border-line pt-3 text-caption leading-4 text-ink-muted">
        Move to
      </p>
      <div role="group" aria-labelledby={captionId} className="mt-2 grid grid-cols-2 justify-items-start gap-1">
        {WORKFLOW_STATUSES.map((s) => (
          <Button
            key={s}
            size="sm"
            variant={s === status ? "secondary" : "ghost"}
            aria-pressed={s === status}
            leadingIcon={<StatusIcon status={s} label={null} />}
            onClick={() => setStatus(s)}
          >
            {STATUS_LABELS[s]}
          </Button>
        ))}
      </div>
      <div className="mt-4 flex items-center gap-2.5 border-t border-line pt-3">
        <StatusIcon status={save} label={null} />
        <span className="min-w-0 truncate text-body leading-5 text-ink" role="status">
          {SAVE_COPY[save]}
        </span>
      </div>
      <div className="mt-2 flex flex-wrap gap-1">
        <Button size="sm" variant="secondary" onClick={() => saveAs("success")}>
          Save
        </Button>
        <Button size="sm" variant="ghost" onClick={() => saveAs("warning")}>
          Save with a conflict
        </Button>
        <Button size="sm" variant="ghost" onClick={() => saveAs("error")}>
          Save offline
        </Button>
      </div>
    </div>
  );
}
