# Progress

Liquid Glass theme · Feedback · component · based on UI Stacks (MIT)

Shows how far a task has got, as a bar, a row of steps or a ring, with an indeterminate mode for unknown lengths.

```tsx
import { Progress } from "@kilnui/react/glass";
```

Search words: progress bar, loader, steps, progress ring, percent complete, indeterminate, spinner.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button, Progress } from "@kilnui/react/glass";
import { useEffect, useState } from "react";

/** The card most of these demos sit on, the way they would in an app. */
const card = "w-full rounded-panel bg-panel shadow-resting";

const panel = `${card} p-4`;

// Bringing the bakery's old order book into the new shop.
const ROWS = 1240;

const number = new Intl.NumberFormat("en-GB");
const count = (n: number) => number.format(n);

type ImportPhase = "paused" | "reading" | "importing" | "done";

export default function ProgressDemo() {
  const [phase, setPhase] = useState<ImportPhase>("paused");
  const [rows, setRows] = useState(768);

  useEffect(() => {
    if (phase === "reading") {
      const id = setTimeout(() => setPhase("importing"), 900);
      return () => clearTimeout(id);
    }
    if (phase === "importing") {
      const id = setInterval(() => setRows((r) => Math.min(ROWS, r + 62)), 150);
      return () => clearInterval(id);
    }
  }, [phase]);
  useEffect(() => {
    if (phase === "importing" && rows >= ROWS) setPhase("done");
  }, [phase, rows]);

  const label =
    phase === "reading"
      ? "Reading order-book.xlsx"
      : phase === "done"
        ? `Imported ${count(ROWS)} past orders`
        : `${phase === "paused" ? "Paused at" : "Importing"} ${count(rows)} of ${count(ROWS)} past orders`;
  // Importing is step 4 of 5 in setting up the shop.
  const steps = phase === "done" ? 4 : 3;
  const running = phase === "reading" || phase === "importing";

  return (
    <div className={`${panel} flex flex-col gap-5`}>
      <Progress label={label} value={rows} max={ROWS} indeterminate={phase === "reading"} tone={phase === "done" ? "success" : "default"} />
      <Progress type="segments" label="Shop setup" value={steps} max={5} segments={5} valueText={`${steps} of 5 steps`} size="sm" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Progress type="circle" size="sm" tone="accent" value={7} max={10} label="Saturday: 7 of 10 trays booked" />
        <Button
          size="sm"
          variant={running ? "secondary" : "primary"}
          onClick={() => {
            if (running) setPhase("paused");
            else if (phase === "done") {
              setRows(0);
              setPhase("reading");
            } else setPhase("importing");
          }}
        >
          {running ? "Pause" : phase === "done" ? "Import again" : "Resume import"}
        </Button>
      </div>
    </div>
  );
}
```

## API

### Progress

`Progress(props: ProgressProps)`. Defaults: `value = 0`, `max = 100`, `type = "bar"`, `tone = "default"`, `size = "md"`, `indeterminate = false`, `showValue = true`, `segments = 5`, `locale = "en-US"`, `fallbackLabel = "Progress"`, `className = ""`.

```ts
export interface ProgressProps extends Omit<ComponentProps<"div">, "children"> {
  /** From 0 to max. Changes animate. */
  value?: number;
  max?: number;
  /** Bar for lists and cards, Segments for a known number of steps, Circle for compact summaries. */
  type?: ProgressType;
  /** Default is monochrome. Accent for a highlighted task, Success when done, Danger when it failed. */
  tone?: ProgressTone;
  size?: ProgressSize;
  /** Unknown length: the fill loops until you pass a value. */
  indeterminate?: boolean;
  /** What is running, e.g. "Importing transactions". Also names the progressbar for screen readers. */
  label?: ReactNode;
  /** Show the percent (default true). */
  showValue?: boolean;
  /** Replaces the percent, e.g. "3 of 5 steps". Screen readers read it too. */
  valueText?: string;
  /** Number of segments for type="segments" (default 5). */
  segments?: number;
  /** BCP 47 locale for the percent, e.g. "de-DE" for "40 %". Default "en-US". */
  locale?: string;
  /** The name read out when there is no `label` or `aria-label`. Default "Progress". */
  fallbackLabel?: string;
}
```

### Types

```ts
export type ProgressType = "bar" | "segments" | "circle";

export type ProgressTone = "default" | "accent" | "success" | "danger";

export type ProgressSize = "sm" | "md" | "lg";
```

Live demo: https://kiln.sidemaxx.ing/glass/feedback/progress. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/feedback/progress.tsx`.
