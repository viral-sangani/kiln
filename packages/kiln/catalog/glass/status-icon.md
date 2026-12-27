# Status icon

Liquid Glass theme · Feedback · component · ported from UI Stacks (MIT)

A distinct shape for each step of an issue workflow, plus sync states that morph from a spinning arc into done, warning or failed, so status reads without relying on colour.

```tsx
import { StatusIcon } from "@kilnui/react/glass";
```

Search words: issue status, workflow state, todo in progress done, status glyph, kanban status, sync status, saving indicator, autosave.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import {
  Button,
  STATUS_LABELS,
  StatusIcon,
  WORKFLOW_STATUSES,
  type StatusIconSyncStatus,
  type WorkflowStatus,
} from "@kilnui/react/glass";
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
```

## API

### StatusIcon

`StatusIcon(props: StatusIconProps)`. Defaults: `status = "backlog"`, `size = 16`, `className = ""`.

```ts
export interface StatusIconProps extends Omit<ComponentProps<"svg">, "children"> {
  /**
   * A workflow stage, e.g. "in-review", or a sync state that morphs: "syncing" spins an arc, and "success", "warning"
   * or "error" closes it into a filled ring whose check, "!" or cross draws in; "idle" is a faint ring.
   */
  status?: WorkflowStatus | StatusIconSyncStatus;
  /** 16 for rows, menus and boards; 14 for badges, chips and mentions. */
  size?: StatusIconSize;
  /**
   * The accessible name and hover tooltip, "Status: In review" by default. Pass `null` when a visible label already
   * says it; the glyph is then hidden from assistive tech.
   */
  label?: string | null;
  /** The words it writes itself, to translate them, e.g. `{ "in-review": "In Prüfung", name: "Status: {status}" }`. */
  labels?: Partial<StatusIconLabels>;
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

/** The sync states in order: idle, syncing, then the three ways it can settle. */
const STATUS_ICON_SYNC_STATUSES: StatusIconSyncStatus[] = ["idle", "syncing", "success", "warning", "error"]

const STATUS_ICON_SYNC_LABELS: Record<StatusIconSyncStatus, string> = {
  idle: "Idle",
  syncing: "Syncing",
  success: "Done",
  warning: "Needs attention",
  error: "Failed",
}
```

### Types

```ts
export type WorkflowStatus = "backlog" | "todo" | "in-progress" | "in-review" | "ready" | "done" | "canceled" | "blocked";

export type StatusIconSize = 14 | 16;

/** States for work that runs on its own, such as saving, syncing or a build. One icon morphs between them. */
export type StatusIconSyncStatus = "idle" | "syncing" | "success" | "warning" | "error";

/** Every word Status icon writes itself: each state's word, and the name made from it. */
export interface StatusIconLabels {
  /** "Backlog". */
  backlog: string;
  /** "Todo". */
  todo: string;
  /** "In progress". */
  "in-progress": string;
  /** "In review". */
  "in-review": string;
  /** "Ready". */
  ready: string;
  /** "Done". */
  done: string;
  /** "Canceled". */
  canceled: string;
  /** "Blocked". */
  blocked: string;
  /** The idle sync state: "Idle". */
  idle: string;
  /** The syncing state: "Syncing". */
  syncing: string;
  /** The success sync state: "Done". */
  success: string;
  /** The warning sync state: "Needs attention". */
  warning: string;
  /** The error sync state: "Failed". */
  error: string;
  /** The name; `{status}` is the state's word: "Status: {status}". */
  name: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/feedback/status-icon. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/feedback/status-icon.tsx`.
