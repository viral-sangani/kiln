# Agent activity

Liquid Glass theme · AI agents · recipe · ported from beUI (MIT)

What an AI agent is doing, step by step and as it happens, that folds into a one-line summary when the run ends.

```tsx
import { AgentActivity } from "@kilnui/react/glass";
```

Search words: agent steps, chain of thought, run log, activity feed, agent progress, working indicator, trace.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { AgentActivity, Button, type AgentActivityStep } from "@kilnui/react/glass";
import { Play } from "lucide-react";
import { useEffect, useState } from "react";

/* A coding agent fixing a library catalogue's holds queue, one step at a time. Play it to watch each step start and
   finish; when the run ends the list folds into one line you can open again. One step failed and was retried. */
const RUN_STEPS: AgentActivityStep[] = [
  {
    id: "plan",
    kind: "thinking",
    label: "Planned the fix",
    duration: 2100,
    detail: "A hold should be filled by a copy returned to any branch; the copy then travels to the patron's pickup branch.",
  },
  { id: "search", kind: "searching", label: "Searched the code for", target: "pickupBranch", duration: 900, detail: "7 matches in 4 files, most in src/holds/." },
  { id: "read", kind: "reading", label: "Read", target: "src/holds/queue.ts", duration: 600 },
  { id: "edit", kind: "editing", label: "Edited", target: "src/holds/queue.ts", additions: 6, deletions: 3, duration: 1500 },
  { id: "test-1", kind: "running", label: "Ran", target: "pnpm test holds", status: "failed", duration: 2400, detail: "1 failed: the in-transit notice used the old template name." },
  { id: "fix", kind: "editing", label: "Edited", target: "src/notices/templates.ts", additions: 1, deletions: 1, duration: 700 },
  { id: "test-2", kind: "running", label: "Ran", target: "pnpm test holds", duration: 2900, detail: "12 tests passed in 2 files." },
];

const RUN_TIME = RUN_STEPS.reduce((sum, step) => sum + (step.duration ?? 0), 0);

export default function AgentActivityDemo() {
  // How many steps have finished; each running step takes as long as its duration.
  const [finished, setFinished] = useState(RUN_STEPS.length);
  const working = finished < RUN_STEPS.length;
  useEffect(() => {
    if (!working) return;
    const timer = setTimeout(() => setFinished((n) => n + 1), RUN_STEPS[finished].duration);
    return () => clearTimeout(timer);
  }, [working, finished]);
  const steps = RUN_STEPS.slice(0, finished + 1).map(
    (step, i): AgentActivityStep => (i < finished ? { ...step, status: step.status ?? "done" } : { ...step, status: "running", duration: undefined }),
  );
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <AgentActivity steps={steps} maxHeight={560} className="rounded-panel bg-panel p-4 shadow-resting" duration={working ? undefined : RUN_TIME} defaultOpen />
      <Button size="sm" variant="secondary" leadingIcon={<Play />} onClick={() => setFinished(0)}>
        {working ? "Start over" : "Play the run"}
      </Button>
    </div>
  );
}
```

## API

### AgentActivity

`AgentActivity(props: AgentActivityProps)`. Defaults: `defaultOpen = false`, `collapseOnComplete = true`, `defaultExpanded = []`, `maxHeight = 320`, `className = ""`.

```ts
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
```

### Types

```ts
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
```

Live demo: https://kiln.sidemaxx.ing/glass/ai-agents/agent-activity. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/ai-agents/agent-activity.tsx`.
