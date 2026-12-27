"use client";

import { Button } from "@kiln/ui/porcelain";
import { useState } from "react";
import { AgentActivity, type AgentActivityStep } from "@kiln/ui/porcelain";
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
