# Generation progress

Liquid Glass theme · AI chat · component · ported from UI Stacks (MIT)

A status card for a long AI job: its place in the queue, the stages, live output, then the result.

```tsx
import { AiSparkle, GenerationProgress } from "@kilnui/react/glass";
```

Search words: AI job status, streaming output, progress, queue position, stages, LLM generation, long-running task.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button, GenerationProgress, type GenerationStatus } from "@kilnui/react/glass";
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
```

## API

### AiSparkle

The AI mark: an outlined 4-point star, a small filled star and a dot. It is decorative (aria-hidden), so
 say in text what it marks.

`AiSparkle(props: AiSparkleProps)`. Defaults: `size = 20`, `className = ""`, `tone = "text-ai"`.

```ts
export interface AiSparkleProps extends Omit<ComponentProps<"svg">, "children"> {
  /** Width and height in px, e.g. 16 inside a 28 px avatar. Default 20. */
  size?: number;
  /** A text colour class for the mark, e.g. "text-ai-ink" on an `ai-wash` tile. Default "text-ai". */
  tone?: string;
  className?: string;
}
```

### GenerationProgress

`GenerationProgress(props: GenerationProgressProps)`. Defaults: `stages = DEFAULT_STAGES`, `stage = 0`, `progress = 0`, `output = ""`, `defaultOutputOpen = false`, `locale = "en-US"`, `className = ""`.

```ts
export interface GenerationProgressProps extends Omit<ComponentProps<"section">, "children" | "title" | "onCopy" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd"> {
  /** What is being made, e.g. "Writing release notes". */
  title: string;
  /** The title once it is done, e.g. "Release notes ready". Defaults to `title`. */
  doneTitle?: string;
  /** Where the job is: queued, generating, done, failed or canceled. */
  status: GenerationStatus;
  /** The stages on the rail. Default: Understanding, Drafting, Refining, Finishing. */
  stages?: string[];
  /** Index of the stage that is running now. */
  stage?: number;
  /** 0 to 1. The bar eases to it. */
  progress?: number;
  /** The output so far. The last lines show live under the bar; new words fade in. */
  output?: string;
  /** Tokens written so far; the count rolls. */
  tokens?: number;
  /** Seconds left, shown as "about 12s left". */
  eta?: number;
  /** Seconds since it started. Leave it out and the component keeps its own clock while generating. */
  elapsed?: number;
  /** Jobs ahead of this one while queued. */
  queuePosition?: number;
  /** Why it failed, shown with Retry. */
  error?: string;
  /** Whether the done summary shows the full output. */
  outputOpen?: boolean;
  /** Whether the done summary starts with the full output open (uncontrolled). */
  defaultOutputOpen?: boolean;
  /** Called when the full output opens or closes. */
  onOutputOpenChange?: (open: boolean) => void;
  /** Called by Cancel while it is queued or generating. */
  onCancel?: () => void;
  /** Retry after a failure, or Start again after a cancel. */
  onRetry?: () => void;
  /** Replace the built-in clipboard copy of the output. */
  onCopy?: (output: string) => void;
  /** The locale counts are written in, e.g. "de-DE". Default "en-US", so a page built on a server matches. */
  locale?: string;
  /** Replaces the words it writes and announces, e.g. `{ cancel: "Abbrechen" }`. `{stage}`, `{seconds}` and the rest are filled in. */
  labels?: Partial<GenerationProgressLabels>;
  className?: string;
}
```

### Also exported

```ts
/** Every word a GenerationProgress writes or announces. `{stage}`, `{count}`, `{seconds}`, `{time}`, `{title}` and `{error}` are filled in. */
const generationProgressLabels // 28 keys
```

### Types

```ts
export type GenerationStatus = "queued" | "generating" | "done" | "failed" | "canceled";

export type GenerationProgressLabels = typeof generationProgressLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/ai-chat/generation-progress. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/ai-chat/generation-progress.tsx`.
