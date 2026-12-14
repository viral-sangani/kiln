# Agent activity

Liquid Glass theme · AI agents · component · ported from beUI (MIT)

What an AI agent is doing, step by step and as it happens, that folds into a one-line summary when the run ends.

```tsx
import { AgentActivity } from "@kiln/ui/glass";
```

Search words: agent steps, chain of thought, run log, activity feed, agent progress, working indicator, trace.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button } from "@kiln/ui/glass";
import { useState } from "react";
import { AgentActivity, type AgentActivityStep } from "@kiln/ui/glass";
import { Play } from "lucide-react";
import { useEffect } from "react";

/* Agent activity: a coding agent's run, one step at a time. Play it to watch each step start and finish; when the
   run ends the list folds into one line you can open again. */
const RUN_STEPS: AgentActivityStep[] = [
  {
    id: "plan",
    kind: "thinking",
    label: "Planned the change",
    duration: 1800,
    detail: "Free shipping should start at $75, and an empty cart should never be charged for shipping.",
  },
  {
    id: "search",
    kind: "searching",
    label: "Searched the code for",
    target: "FREE_SHIPPING_OVER",
    duration: 900,
    detail: "3 matches: src/lib/pricing.ts, src/lib/pricing.test.ts and docs/pricing.md",
  },
  { id: "read", kind: "reading", label: "Read", target: "src/lib/pricing.ts", duration: 600 },
  { id: "edit", kind: "editing", label: "Edited", target: "src/lib/pricing.ts", additions: 4, deletions: 2, duration: 1500 },
  { id: "test", kind: "running", label: "Ran", target: "pnpm test pricing", duration: 2600, detail: "28 tests passed in 3 files." },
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
    (step, i): AgentActivityStep => (i < finished ? { ...step, status: "done" } : { ...step, status: "running", duration: undefined }),
  );
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <AgentActivity steps={steps} duration={working ? undefined : RUN_TIME} defaultOpen />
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
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/ai-agents/agent-activity.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/ai-agents/agent-activity` in the playground.
