/* The same scene as Kiln's status-icon demo, built from the UI Stacks original.
 * Left out, as the original has no equivalent: the sync states (saving, saved, warning, offline). */
import { Button } from "../components/actions/button";
import { STATUS_LABELS, StatusIcon, WORKFLOW_STATUSES, type WorkflowStatus } from "../components/feedback/status-icon";
import { useId, useState } from "react";

/** The card most of these demos sit on, the way they would in an app. */
const card = "w-full rounded-[20px] bg-surface shadow-[var(--shadow-card)]";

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

export default function StatusIconDemo() {
  const [status, setStatus] = useState<WorkflowStatus>("in-progress");
  const captionId = useId();
  const next = NEXT_STEP[status];
  return (
    <div className={panel}>
      <div className="flex items-center gap-2.5 rounded-[14px] bg-subtle px-3 py-2.5">
        <StatusIcon status={status} />
        <span className="shrink-0 text-[12px] leading-4 tabular-nums text-fg-muted">KLN-142</span>
        <span className="min-w-0 truncate text-[14px] leading-5 text-fg">Checkout button overlaps the footer on phones</span>
      </div>
      <div className="mt-3">
        <Button size="sm" onClick={() => setStatus(next.to)}>
          {next.label}
        </Button>
      </div>
      <p id={captionId} className="mt-4 border-t border-border pt-3 text-[12px] leading-4 text-fg-muted">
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
    </div>
  );
}
