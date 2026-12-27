"use client";

import { Button, GenerationProgress, type GenerationStatus } from "@kilnui/react/porcelain";
import { ArrowRight, RotateCcw } from "lucide-react";
import { useState } from "react";

/* One scripted run of a research assistant summarising papers on bumblebee decline. The buttons step it along (or make
   it fail); the card's own Cancel, Retry and Start again buttons work too. */
const SUMMARY = [
  "Twelve studies from 2015 to 2026 agree that bumblebee numbers are falling in most of Europe and North America.",
  "Habitat loss: fewer wildflower margins and hay meadows means less food from spring to autumn.",
  "Heat: species at the warm edge of their range are disappearing first, and moving uphill where they can.",
  "Pesticides and disease: both weaken colonies, most of all when they come together with poor forage.",
].join("\n");

/** The first `share` of the summary, cut back to the last whole word. */
const draft = (share: number) => {
  if (share >= 1) return SUMMARY;
  const cut = SUMMARY.slice(0, Math.round(SUMMARY.length * share));
  return cut.slice(0, Math.max(0, cut.search(/\s\S*$/))).trimEnd();
};

interface Step {
  status: Extract<GenerationStatus, "queued" | "generating" | "done">;
  stage: number;
  progress: number;
  /** How much of the summary is written. */
  share: number;
  tokens: number;
  eta?: number;
  elapsed: number;
}

const RUN: Step[] = [
  { status: "queued", stage: 0, progress: 0, share: 0, tokens: 0, elapsed: 0 },
  { status: "generating", stage: 0, progress: 0.08, share: 0, tokens: 24, eta: 26, elapsed: 2 },
  { status: "generating", stage: 1, progress: 0.4, share: 0.42, tokens: 286, eta: 15, elapsed: 9 },
  { status: "generating", stage: 2, progress: 0.72, share: 0.84, tokens: 571, eta: 7, elapsed: 16 },
  { status: "generating", stage: 3, progress: 0.94, share: 1, tokens: 702, eta: 2, elapsed: 21 },
  { status: "done", stage: 3, progress: 1, share: 1, tokens: 718, elapsed: 23 },
];

export default function GenerationProgressDemo() {
  const [at, setAt] = useState(2);
  // A failure or a cancel stops the run where it is.
  const [stopped, setStopped] = useState<"failed" | "canceled" | null>(null);
  const step = RUN[at];
  const status: GenerationStatus = stopped ?? step.status;
  const last = at === RUN.length - 1;
  const restart = () => {
    setStopped(null);
    setAt(1);
  };
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <GenerationProgress
        title="Summarising 12 papers on bumblebee decline"
        doneTitle="Summary ready"
        stages={["Reading", "Comparing", "Drafting", "Checking"]}
        status={status}
        stage={step.stage}
        progress={step.progress}
        output={draft(step.share)}
        tokens={step.tokens}
        eta={step.eta}
        elapsed={step.elapsed}
        queuePosition={2}
        error="Two of the papers could not be opened. The summary so far is saved."
        onCancel={() => setStopped("canceled")}
        onRetry={restart}
      />
      <div className="flex flex-wrap justify-center gap-2">
        <Button
          size="sm"
          variant="secondary"
          disabled={stopped !== null}
          trailingIcon={last ? undefined : <ArrowRight />}
          leadingIcon={last ? <RotateCcw /> : undefined}
          onClick={() => setAt(last ? 0 : at + 1)}
        >
          {last ? "Run again" : "Next step"}
        </Button>
        <Button size="sm" variant="ghost" disabled={status !== "generating"} onClick={() => setStopped("failed")}>
          Make it fail
        </Button>
      </div>
    </div>
  );
}
