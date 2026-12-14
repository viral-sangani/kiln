# Scrub input

Liquid Glass theme · Text entry · component · ported from Arc (MIT)

A number field you change by dragging its label, as in design tools, that still takes typing, sums and arrow keys.

```tsx
import { ScrubInput, scrubInputEvaluate } from "@kiln/ui/glass";
```

Search words: drag to change number, scrubber, design tool input, number slider, inspector field, dial input.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { useState } from "react";
import { ScrubInput } from "@kiln/ui/glass";
import { Blend, RotateCw } from "lucide-react";

const SIZE_UNITS = ["px", "%"] as const;

export default function ScrubInputDemo() {
  const [width, setWidth] = useState(320);
  const [unit, setUnit] = useState("px");
  const [radius, setRadius] = useState(12);
  const [rotation, setRotation] = useState(0);
  const [opacity, setOpacity] = useState(85);
  return (
    <div className="flex w-full max-w-xs flex-col gap-3">
      <div className="grid grid-cols-2 gap-2">
        <ScrubInput label="W" aria-label="Width" value={width} onValueChange={setWidth} unit={unit} units={SIZE_UNITS} onUnitChange={setUnit} min={0} max={unit === "%" ? 100 : 1200} resetValue={320} />
        <ScrubInput label="R" aria-label="Corner radius" value={radius} onValueChange={setRadius} unit="px" min={0} max={48} resetValue={12} />
        <ScrubInput label={<RotateCw />} aria-label="Rotation" value={rotation} onValueChange={setRotation} unit="°" min={0} max={360} wrap resetValue={0} />
        <ScrubInput label={<Blend />} aria-label="Opacity" value={opacity} onValueChange={setOpacity} unit="%" min={0} max={100} resetValue={100} />
      </div>
      <p className="text-label text-ink-muted">Drag a label, or type a sum such as 240 + 16. Shift steps by ten, Alt by a tenth.</p>
    </div>
  );
}
```

## API

### ScrubInput

`ScrubInput(props: ScrubInputProps)`. Defaults: `defaultValue = 0`, `min = -Infinity`, `max = Infinity`, `step = 1`, `pixelsPerStep = 2`, `wrap = false`, `size = "md"`, `pointerLock = true`, `className = ""`.

```ts
/**
 * A compact number field for inspectors and property panels. Drag the label sideways to scrub the value (the pointer locks
 * where the browser allows it, so a long drag never runs out of screen), or click in and type. Typed text may be arithmetic
 * such as `12*2` or `(100-24)/2`, and may carry a unit from `units`, such as `50%`. Shift moves ten times coarser and Alt ten
 * times finer. At `min` and `max` the field strains past the limit and springs back. It stays a spinbutton: the arrows step,
 * Page Up and Page Down take coarse steps, Home and End jump to the limits, Enter commits, Escape restores the last value,
 * and a double click on the label restores `resetValue`.
 */
export interface ScrubInputProps
  extends Omit<ComponentProps<"input">, "value" | "defaultValue" | "onChange" | "type" | "size" | "min" | "max" | "step" | "prefix"> {
  /** The drag handle before the number: a short word such as "W", or a 16 px icon. With an icon, give the field an `aria-label`. */
  label: ReactNode;
  /** The number, e.g. 240. */
  value?: number;
  /** The starting number when uncontrolled, e.g. 0. */
  defaultValue?: number;
  /** Every change, including each step of a drag, e.g. (n, { source }) => setWidth(n). */
  onValueChange?: (value: number, details: ScrubInputChangeDetails) => void;
  /** Once a change settles (a drag ends, Enter or blur commits typing, a key steps), e.g. to save it. */
  onValueCommit?: (value: number, details: ScrubInputChangeDetails) => void;
  /** Lowest value, e.g. 0. */
  min?: number;
  /** Highest value, e.g. 100. */
  max?: number;
  /** One arrow press, or one step of a drag, e.g. 1. */
  step?: number;
  /** The step with Alt held, e.g. 0.1. Defaults to a tenth of `step`. */
  fineStep?: number;
  /** The step with Shift held, and for Page Up and Page Down, e.g. 10. Defaults to ten times `step`. */
  coarseStep?: number;
  /** Decimal places kept, e.g. 2. Defaults to the precision of `fineStep`. */
  precision?: number;
  /** Pointer travel in px for one step of a drag, e.g. 4 for slower scrubbing. */
  pixelsPerStep?: number;
  /** Wrap from `max` round to `min`, as an angle does, e.g. with min 0 and max 360. Needs both limits. */
  wrap?: boolean;
  /** The unit after the number, e.g. "px". With more than one of `units` it is a button that cycles them. */
  unit?: string;
  /** The starting unit when uncontrolled, e.g. "px". */
  defaultUnit?: string;
  /** Units the field accepts and cycles, e.g. ["px", "%", "rem"]. Typing "50%" switches to %. */
  units?: readonly string[];
  /** Called when the unit changes, e.g. setUnit. */
  onUnitChange?: (unit: string) => void;
  /** Where a double click on the label returns to, e.g. 0. */
  resetValue?: number;
  /** A quiet fill for where the value sits between `min` and `max`. On by default when both are set. */
  track?: boolean;
  /** 32 px (sm) or 36 px (md) tall. */
  size?: ScrubInputSize;
  /** Lock the pointer during a drag where the browser allows it. On by default. */
  pointerLock?: boolean;
  /** Classes for the wrapper. */
  className?: string;
}
```

### Also exported

```ts
/**
 * Evaluates + - * / and parentheses over numbers that may carry one of `units`, e.g. "12*2", "(100-24)/2" or "50%".
 * Returns the value and the unit it named, or null for anything else (an unknown unit too).
 */
function scrubInputEvaluate(text: string, units: readonly string[]): { value: number; unit?: string } | null
```

### Types

```ts
export type ScrubInputSource = "scrub" | "type" | "key" | "reset";

export type ScrubInputSize = "sm" | "md";

export interface ScrubInputChangeDetails {
  /** What made the change: a drag on the label, typed text, a key, or a double click on the label. */
  source: ScrubInputSource;
  /** The unit in effect after the change, e.g. "px". */
  unit: string;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/text-entry/scrub-input.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/text-entry/scrub-input` in the playground.
