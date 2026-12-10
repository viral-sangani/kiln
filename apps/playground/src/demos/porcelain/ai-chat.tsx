import { Button, GenerationProgress, type GenerationStatus } from "@kiln/ui/porcelain";
import { ArrowRight, RotateCcw } from "lucide-react";
import { useState } from "react";
import type { Demo } from "../types";

/* Generation progress: one scripted run of an AI writing release notes. The buttons step it along (or make it fail);
   the card's own Cancel, Retry and Start again buttons work too. */

const RELEASE_NOTES = [
  "Release 2.8 brings offline drafts, faster search and a cleaner share sheet.",
  "Offline drafts: anything you write without a connection syncs the moment you are back online.",
  "Faster search: results appear as you type, even in workspaces with thousands of pages.",
  "Share sheet: invite people, copy a link or export a PDF from one place.",
].join("\n");

/** The first `share` of the notes, cut back to the last whole word. */
const draft = (share: number) => {
  if (share >= 1) return RELEASE_NOTES;
  const cut = RELEASE_NOTES.slice(0, Math.round(RELEASE_NOTES.length * share));
  return cut.slice(0, Math.max(0, cut.search(/\s\S*$/))).trimEnd();
};

interface Step {
  status: Extract<GenerationStatus, "queued" | "generating" | "done">;
  stage: number;
  progress: number;
  /** How much of the notes is written. */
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

function GenerationProgressDemo() {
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
        title="Writing release notes"
        doneTitle="Release notes ready"
        status={status}
        stage={step.stage}
        progress={step.progress}
        output={draft(step.share)}
        tokens={step.tokens}
        eta={step.eta}
        elapsed={step.elapsed}
        queuePosition={2}
        error="The model stopped responding. The draft so far is saved."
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

export const aiChatDemos: Demo[] = [
  {
    slug: "generation-progress",
    name: "Generation progress",
    category: "ai-chat",
    origin: "ported",
    summary: "A status card for a long AI job: its place in the queue, the stages, live output, then the result.",
    keywords: ["AI job status", "streaming output", "progress", "queue position", "stages", "LLM generation", "long-running task"],
    span: "wide",
    render: () => <GenerationProgressDemo />,
  },
];
