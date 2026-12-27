# Color swatches

Liquid Glass theme · Choice · component · ported from beUI (MIT)

Picks one colour from a small palette of swatches, such as a product's finishes, with a ring that hops to the choice.

```tsx
import { ColorSwatches } from "@kilnui/react/glass";
```

Search words: colour swatches, color selector, swatch picker, product color, variant picker, palette, label colour.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { useState } from "react";
import { ColorSwatches, type ColorSwatchesSwatch } from "@kilnui/react/glass";

/* Color swatches: a lamp's finishes, one sold out, and a smaller square palette for a calendar's colour. */
const FINISHES: ColorSwatchesSwatch[] = [
  { value: "chalk", label: "Chalk", color: "#EEE9DF" },
  { value: "sage", label: "Sage", color: "#8BA888" },
  { value: "clay", label: "Clay", color: "#C46F4E" },
  { value: "ochre", label: "Ochre", color: "#C99A3A", disabled: true },
  { value: "harbour", label: "Harbour blue", color: "#2E4A6B" },
  { value: "charcoal", label: "Charcoal", color: "#383838" },
];

const CALENDAR_COLORS: ColorSwatchesSwatch[] = [
  { value: "blue", label: "Blue", color: "#2F6BFF" },
  { value: "teal", label: "Teal", color: "#12A594" },
  { value: "amber", label: "Amber", color: "#F59E0B" },
  { value: "red", label: "Red", color: "#E5484D" },
  { value: "violet", label: "Violet", color: "#7C3AED" },
  { value: "slate", label: "Slate", color: "#64748B" },
];

export default function ColorSwatchesDemo() {
  const [finish, setFinish] = useState("sage");
  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <ColorSwatches label="Finish" swatches={FINISHES} value={finish} onValueChange={setFinish} size="lg" name="finish" />
      <ColorSwatches label="Calendar colour" swatches={CALENDAR_COLORS} defaultValue="teal" size="sm" shape="square" />
    </div>
  );
}
```

## API

### ColorSwatches

One colour from a short palette, such as a product's finishes or a label's colour. Each swatch is a radio, so arrows
move the choice and forms submit it; the ring around the chosen one hops to the next over a low arc.

`ColorSwatches(props: ColorSwatchesProps)`. Defaults: `defaultValue = ""`, `showValue = true`, `size = "md"`, `shape = "circle"`, `required = false`, `disabled = false`, `unavailableLabel = "{label}, unavailable"`, `className = ""`.

```ts
export interface ColorSwatchesProps extends Omit<ComponentProps<"fieldset">, "onChange" | "defaultValue" | "children"> {
  /** The colours to choose from, in order: `[{ value: "sage", label: "Sage", color: "#8BA888" }, ...]`. */
  swatches: ColorSwatchesSwatch[];
  /** The chosen value, when you control it, e.g. "sage". */
  value?: string;
  /** The starting value when uncontrolled. Leave it out to start with nothing chosen. */
  defaultValue?: string;
  /** Called with the value of the swatch picked. */
  onValueChange?: (value: string) => void;
  /** The visible label, as the group's legend, e.g. "Colour". */
  label?: ReactNode;
  /** Shows the chosen colour's name after the label, e.g. "Colour · Sage". Default true. */
  showValue?: boolean;
  /** sm: 32 px swatches, md: 36 px (default), lg: 40 px, matching Button. */
  size?: ColorSwatchesSize;
  /** Round swatches (default) or rounded squares. */
  shape?: ColorSwatchesShape;
  /** The radio group's name for forms. One is made up when you leave it out. */
  name?: string;
  /** Asks for a choice before the form submits. */
  required?: boolean;
  /** Greys every swatch out and ignores input. */
  disabled?: boolean;
  /** Names the group when there is no visible label, e.g. "Label colour". */
  "aria-label"?: string;
  /** What a screen reader hears for a swatch that can't be picked; `{label}` is its name. Default "{label}, unavailable". */
  unavailableLabel?: string;
}
```

### Types

```ts
export interface ColorSwatchesSwatch {
  /** What the swatches report and submit, e.g. "sage". */
  value: string;
  /** The colour's name, read out and shown beside the label when chosen, e.g. "Sage". */
  label: string;
  /** Any CSS colour, e.g. "#8BA888" or "var(--brand)". Defaults to `value`. */
  color?: string;
  /** Out of stock or not allowed: shown struck through and skipped by the arrow keys. */
  disabled?: boolean;
}

export type ColorSwatchesSize = "sm" | "md" | "lg";

export type ColorSwatchesShape = "circle" | "square";
```

Live demo: https://kiln.sidemaxx.ing/glass/choice/color-swatches. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/choice/color-swatches.tsx`.
