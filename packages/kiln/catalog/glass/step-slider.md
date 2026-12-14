# Step slider

Liquid Glass theme · Choice · component · ported from UI Stacks (MIT)

A slider that snaps to a few named levels, with a recommended stop and labelled ends.

```tsx
import { StepSlider } from "@kiln/ui/glass";
```

Search words: slider, range, discrete slider, levels, snap points, setting strength.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { StepSlider, type StepSliderLevel } from "@kiln/ui/glass";
import { useState } from "react";

/* Step slider: how long AI meeting summaries run, with a preview of the chosen level. */
const SUMMARY_LEVELS: StepSliderLevel[] = [
  { value: "headlines", label: "Headlines" },
  { value: "brief", label: "Brief" },
  { value: "standard", label: "Standard" },
  { value: "detailed", label: "Detailed" },
  { value: "full", label: "Full notes" },
];

const SUMMARY_PREVIEW: Record<string, string> = {
  headlines: "Three bullet points: the decisions and who owns them.",
  brief: "About 80 words: decisions, owners and due dates.",
  standard: "About 200 words: decisions, open questions and next steps.",
  detailed: "About 400 words, with the reasoning behind each decision.",
  full: "Notes on every agenda item, with quotes and timestamps.",
};

export default function StepSliderDemo() {
  const [length, setLength] = useState("standard");
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <StepSlider
        label="Summary length"
        help="Applies to meetings recorded from now on. Earlier summaries keep their length."
        levels={SUMMARY_LEVELS}
        value={length}
        onValueChange={setLength}
        recommended="standard"
        startLabel="Shorter"
        endLabel="Longer"
      />
      <p className="rounded-control bg-inset px-3 py-2.5 text-label text-ink-muted">{SUMMARY_PREVIEW[length]}</p>
    </div>
  );
}
```

## API

### StepSlider

One level on a short ordered scale: stops on a rail, the fill and the level name moving together.

`StepSlider(props: StepSliderProps)`. Defaults: `recommendedLabel = "Recommended"`, `disabled = false`, `className = ""`.

```ts
export interface StepSliderProps {
  /** The levels from low to high. The kit draws 3 or 5; 2 to 7 fit. A plain string is both value and label. */
  levels: (string | StepSliderLevel)[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, index: number) => void;
  /** The setting's name, top left. */
  label?: ReactNode;
  /** Shows a help icon after the label; this text appears on hover or focus. */
  help?: ReactNode;
  /** The words under the two ends of the track ("Brief" and "Detailed"). Pressing one jumps to that end. */
  startLabel?: ReactNode;
  endLabel?: ReactNode;
  /** The value of the recommended level: its stop gets a ring, and the readout adds the tag while the thumb sits on it. */
  recommended?: string;
  /** The tag next to the level name on the recommended stop. */
  recommendedLabel?: string;
  disabled?: boolean;
  /** Posts the value with a form through a hidden input. */
  name?: string;
  className?: string;
  /** Names the slider when there is no label. */
  "aria-label"?: string;
}
```

### Types

```ts
export interface StepSliderLevel {
  value: string;
  /** The level name in the readout, e.g. "Standard". */
  label: string;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/choice/step-slider.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/choice/step-slider` in the playground.
