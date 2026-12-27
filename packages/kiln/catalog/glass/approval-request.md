# Approval request

Liquid Glass theme · AI agents · component · ported from UI Stacks (MIT)

Asks a person to allow or deny an action an AI agent wants to take, with its risk and the details.

```tsx
import { ApprovalRequest } from "@kilnui/react/glass";
```

Search words: human in the loop, permission prompt, tool call approval, consent, allow or deny, agent action, risk level.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { ApprovalRequest, Button, type ApprovalRequestProps, type ApprovalStatus } from "@kilnui/react/glass";
import { GitPullRequest, RotateCcw } from "lucide-react";
import { useState } from "react";

/* A coding agent working on a library catalogue asks before it acts. Pick a low or a high risk request, answer it on
   the card, then ask again to see it arrive fresh. */
type RequestKind = "pull" | "migration";

const REQUESTS: Record<RequestKind, Omit<ApprovalRequestProps, "status" | "defaultStatus" | "onApprove" | "onDeny" | "onStatusChange">> = {
  pull: {
    overline: "Coding agent · shelfmark/catalogue",
    title: "Open a pull request for the holds fix",
    description: "Pushes the branch fix/holds-any-branch and opens a draft pull request that closes #1184 and #1201.",
    risk: "low",
    expiry: "Expires in 9 min",
    icon: <GitPullRequest size={20} strokeWidth={1.5} />,
    details: [
      { label: "Tool", value: "github.create_pull_request", mono: true },
      { label: "Branch", value: "fix/holds-any-branch", mono: true },
      { label: "Changes", value: "3 files, +41 −12" },
    ],
  },
  migration: {
    overline: "Coding agent · Production",
    title: "Run migration 0087 on the live catalogue",
    description: "Re-queues 1,312 holds that were skipped since October so the next returned copy fills them, oldest first.",
    warning: "Patrons get a notice for every hold that is filled. It can't be called back.",
    risk: "high",
    expiry: "Expires in 4 min",
    details: [
      { label: "Tool", value: "db.migrate", mono: true },
      { label: "Database", value: "catalogue-prod (read replica paused)" },
      { label: "Rows", value: "1,312 holds" },
    ],
  },
};

export default function ApprovalRequestDemo() {
  const [kind, setKind] = useState<RequestKind>("pull");
  const [status, setStatus] = useState<ApprovalStatus>("pending");
  // A new round remounts the card, so it arrives again with its entrance.
  const [round, setRound] = useState(0);
  const ask = (next: RequestKind) => {
    setKind(next);
    setStatus("pending");
    setRound((r) => r + 1);
  };
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <ApprovalRequest key={`${kind}-${round}`} {...REQUESTS[kind]} status={status} onStatusChange={setStatus} />
      <div className="flex flex-wrap justify-center gap-2">
        <Button size="sm" variant={kind === "pull" ? "secondary" : "ghost"} aria-pressed={kind === "pull"} onClick={() => ask("pull")}>
          Low risk request
        </Button>
        <Button size="sm" variant={kind === "migration" ? "secondary" : "ghost"} aria-pressed={kind === "migration"} onClick={() => ask("migration")}>
          High risk request
        </Button>
        <Button size="sm" variant="ghost" leadingIcon={<RotateCcw />} disabled={status === "pending"} onClick={() => ask(kind)}>
          Ask again
        </Button>
      </div>
    </div>
  );
}
```

## API

### ApprovalRequest

`ApprovalRequest(props: ApprovalRequestProps)`. Defaults: `risk = "low"`, `allowAlways = true`, `defaultStatus = "pending"`, `className = ""`.

```ts
export interface ApprovalRequestProps extends Omit<ComponentProps<"div">, "children" | "title" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd"> {
  /** The agent and the app, above the title. */
  overline?: string;
  /** What the agent wants to do, e.g. "Create a refund of $86.40". */
  title: string;
  /** One or two sentences of context under the title. */
  description?: string;
  /** A short red line about what can't be undone (high risk). */
  warning?: string;
  /** High risk paints the pill red and hides "Always allow". Default "low". */
  risk?: "low" | "high";
  /** Shown with a timer under the details while the request is pending, e.g. "Expires in 9 min". */
  expiry?: string;
  /** `mono` sets the value in the mono face, for a tool name such as `payments.create`. */
  details?: { label: string; value: string; mono?: boolean }[];
  /** The glyph beside the overline, e.g. the tool's logo. */
  icon?: ReactNode;
  /** Show the "Always allow" button. */
  allowAlways?: boolean;
  /** The decision (controlled). */
  status?: ApprovalStatus;
  /** The decision it starts with (uncontrolled). Default "pending". */
  defaultStatus?: ApprovalStatus;
  /** Called with the new decision, whichever button made it. */
  onStatusChange?: (status: ApprovalStatus) => void;
  /** Called when the person allows it, once or always. */
  onApprove?: (scope: "once" | "always") => void;
  /** Called when the person denies it. */
  onDeny?: () => void;
  /** Replaces the words on its buttons, pill and outcome, e.g. `{ deny: "Ablehnen" }`. */
  labels?: Partial<ApprovalRequestLabels>;
  className?: string;
}
```

### Also exported

```ts
/** Every word an ApprovalRequest writes itself. */
const approvalRequestLabels = {
  deny: "Deny",
  allowAlways: "Always allow",
  allowOnce: "Allow once",
  highRisk: "High risk",
  lowRisk: "Low risk",
  approved: "Allowed once",
  always: "Always allowed for this tool",
  denied: "Denied",
}
```

### Types

```ts
export type ApprovalStatus = "pending" | "approved" | "always" | "denied";

export type ApprovalRequestLabels = typeof approvalRequestLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/ai-agents/approval-request. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/ai-agents/approval-request.tsx`.
