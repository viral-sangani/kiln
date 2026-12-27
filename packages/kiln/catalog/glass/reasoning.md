# Reasoning

Liquid Glass theme · AI chat · component · ported from beUI (MIT)

A fold for a model's reasoning: “Thinking…” with a shimmer while it works, then “Thought for 12 s” with the steps inside.

```tsx
import { Reasoning } from "@kilnui/react/glass";
```

Search words: thinking, chain of thought, reasoning trace, thought process, collapsible, disclosure, shimmer, AI thinking indicator.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button, Reasoning, type ReasoningStatus } from "@kilnui/react/glass";
import { Brain } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/* A research assistant's working, folded under "Thought for 12 s". Think again runs it for a few seconds: the label
   shimmers, then it times itself. */
const REASONING = [
  "The question is how much honey one hive makes in a year.",
  "Yields vary a lot with climate and forage: 10 to 30 kg is a common range for a managed hive in a temperate garden.",
  "The colony itself eats far more than that, so the harvest is only the surplus.",
  "The beekeeper is in their first year, and first-year colonies are building comb, so I should say to expect little or none.",
].join("\n");

export default function ReasoningDemo() {
  const [status, setStatus] = useState<ReasoningStatus>("done");
  const [duration, setDuration] = useState<number | undefined>(12);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const think = () => {
    setDuration(undefined);
    setStatus("thinking");
    timer.current = window.setTimeout(() => setStatus("done"), 2600);
  };
  return (
    <div className="flex w-full max-w-md flex-col items-center gap-4">
      <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
        <Reasoning status={status} duration={duration} defaultOpen>
          {REASONING}
        </Reasoning>
        <p className="mt-3 text-body leading-6 text-ink">In a good year a hive gives 10 to 30 kg of surplus honey, but a first-year colony needs most of what it makes for itself.</p>
      </div>
      <Button size="sm" variant="secondary" leadingIcon={<Brain />} disabled={status === "thinking"} onClick={think}>
        Think again
      </Button>
    </div>
  );
}
```

## API

### Reasoning

`Reasoning(props: ReasoningProps)`. Defaults: `status = "done"`, `defaultOpen = false`, `className = ""`.

```ts
export interface ReasoningProps extends Omit<ComponentProps<"div">, "children"> {
  /** The model's reasoning: text (line breaks kept) or nodes. It can keep growing while `status` is "thinking". */
  children?: ReactNode;
  /** Default "done". While "thinking", the label reads "Thinking…" and shimmers. */
  status?: ReasoningStatus;
  /** How long it thought, in seconds, e.g. 12. Leave it out and it times itself from "thinking" to "done". */
  duration?: number;
  /** Whether the reasoning shows, when you control it. */
  open?: boolean;
  /** Show the reasoning at first when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the reasoning is shown or hidden. */
  onOpenChange?: (open: boolean) => void;
  /** The label while it works. Default "Thinking…". */
  thinkingLabel?: string;
  /** The label once done, from the seconds (undefined when unknown), e.g. (s) => `Thought for ${s} s`. */
  doneLabel?: (seconds: number | undefined) => string;
  /** The words it writes itself, to translate them, e.g. `{ thinking: "Denkt nach…" }`. `thinkingLabel` and `doneLabel` win. */
  labels?: Partial<ReasoningLabels>;
}
```

### Types

```ts
/** "thinking": the model is still reasoning. "done": it has finished. */
export type ReasoningStatus = "thinking" | "done";

/** Every word Reasoning writes itself. */
export interface ReasoningLabels {
  /** The label while it works: "Thinking…". */
  thinking: string;
  /** The label once done, from the seconds (undefined when unknown): "Thought for 12 s", "Thought for a few seconds". */
  done: (seconds: number | undefined) => string;
  /** Announced once done, from the seconds: "Thought for 12 seconds", "Thought for a few seconds". */
  doneSaid: (seconds: number | undefined) => string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/ai-chat/reasoning. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/ai-chat/reasoning.tsx`.
