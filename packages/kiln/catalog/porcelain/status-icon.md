# Status icon

Porcelain theme · Feedback · component · ported from UI Stacks (MIT)

A distinct shape for each step of an issue workflow, so the status reads without relying on colour.

```tsx
import { StatusIcon, WORKFLOW_STATUSES, STATUS_LABELS } from "@kiln/ui/porcelain";
```

Search words: issue status, workflow state, todo in progress done, status glyph, kanban status.

## Example

```tsx
"use client";

import {
  Button,
  STATUS_LABELS,
  StatusIcon,
  WORKFLOW_STATUSES,
  type WorkflowStatus,
} from "@kiln/ui/porcelain";
import { useId, useState } from "react";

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

export default function StatusIconDemo() {
  const [status, setStatus] = useState<WorkflowStatus>("in-progress");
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
    </div>
  );
}
```

## API

### StatusIcon

`StatusIcon(props: StatusIconProps)`. Defaults: `status = "backlog"`, `size = 16`, `className = ""`.

```ts
export interface StatusIconProps extends Omit<ComponentProps<"svg">, "children"> {
  status?: WorkflowStatus;
  /** 16 for rows, menus and boards; 14 for badges, chips and mentions. */
  size?: StatusIconSize;
  /**
   * The accessible name and hover tooltip, "Status: In review" by default. Pass `null` when a visible label already
   * says it; the glyph is then hidden from assistive tech.
   */
  label?: string | null;
}
```

### Also exported

```ts
/** The workflow order, Backlog to Done, then the two side exits. */
const WORKFLOW_STATUSES: WorkflowStatus[] = ["backlog", "todo", "in-progress", "in-review", "ready", "done", "canceled", "blocked"]

const STATUS_LABELS: Record<WorkflowStatus, string> = {
  backlog: "Backlog",
  todo: "Todo",
  "in-progress": "In progress",
  "in-review": "In review",
  ready: "Ready",
  done: "Done",
  canceled: "Canceled",
  blocked: "Blocked",
}
```

### Types

```ts
export type WorkflowStatus = "backlog" | "todo" | "in-progress" | "in-review" | "ready" | "done" | "canceled" | "blocked";

export type StatusIconSize = 14 | 16;
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/feedback/status-icon.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=porcelain#/feedback/status-icon` in the playground.
