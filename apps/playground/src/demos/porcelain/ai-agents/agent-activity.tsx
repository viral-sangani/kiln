"use client";

import { AgentActivity, Button, type AgentActivityStep } from "@kilnui/react/porcelain";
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
      <AgentActivity steps={steps} maxHeight={480} className="rounded-panel bg-panel p-4 shadow-resting" duration={working ? undefined : RUN_TIME} defaultOpen />
      <Button size="sm" variant="secondary" leadingIcon={<Play />} onClick={() => setFinished(0)}>
        {working ? "Start over" : "Play the run"}
      </Button>
    </div>
  );
}
