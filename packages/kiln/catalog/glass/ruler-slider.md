# Ruler slider

Liquid Glass theme · Choice · component · ported from Arc (MIT)

Picks a precise number on a tape measure that slides under a fixed needle, with momentum, a rolling readout and a unit.

```tsx
import { RulerSlider } from "@kilnui/react/glass";
```

Search words: ruler, tape measure, scale picker, weight picker, height picker, number dial, measure slider, momentum slider.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { useState } from "react";
import { RulerSlider } from "@kilnui/react/glass";

/* Ruler slider: logging today's weight on a tape measure, against last week's. */
const LAST_WEEK_KG = 73.4;

export default function RulerSliderDemo() {
  const [weight, setWeight] = useState(72.5);
  const change = Math.round((weight - LAST_WEEK_KG) * 10) / 10;
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <RulerSlider label="Today's weight" unit="kg" min={30} max={180} step={0.5} majorEvery={10} spacing={12} value={weight} onValueChange={setWeight} name="weight" />
      <p className="text-center text-caption leading-4 text-ink-muted">
        {change === 0 ? "Same as" : `${Math.abs(change).toFixed(1)} kg ${change < 0 ? "down on" : "up on"}`} last week ({LAST_WEEK_KG} kg)
      </p>
    </div>
  );
}
```

## API

### RulerSlider

A precise value picked on a tape measure: a ruler of ticks slides under a fixed needle. Drag it one to one, flick it
and it coasts onto a tick, pull it past an end and it rubber-bands back, or tap a tick to glide it to the needle. The
readout's digits roll as the tape passes. Arrows step one tick, Shift with an arrow and Page keys one labelled tick,
Home and End go to the ends, and sideways trackpad scrolling moves the tape. For weights, heights, doses and tips.

`RulerSlider(props: RulerSliderProps)`. Defaults: `min = 0`, `max = 100`, `step = 1`, `majorEvery = 10`, `spacing = 10`, `locale = "en-US"`, `disabled = false`, `className = ""`.

```ts
export interface RulerSliderProps extends Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "children"> {
  /** The visible label above the readout, e.g. "Weight". It also names the control. */
  label?: ReactNode;
  /** The value under the needle, when you control it, e.g. 72.5. */
  value?: number;
  /** The starting value when uncontrolled, e.g. 70. */
  defaultValue?: number;
  /** Called as each tick passes the needle: while dragging, while the tape coasts after a flick, and for keys. */
  onValueChange?: (value: number) => void;
  /** Called once the tape comes to rest after a drag, a flick, a tap or a key: for work too heavy for every tick. */
  onValueCommit?: (value: number) => void;
  /** The lowest value (default 0). */
  min?: number;
  /** The highest value (default 100). It is always reachable, even when `step` does not divide the range. */
  max?: number;
  /** The value of one small tick (default 1), e.g. 0.5 for half kilos. The tape always rests on a tick. */
  step?: number;
  /** How far Page Up, Page Down and Shift with an arrow move. Defaults to one labelled tick. */
  largeStep?: number;
  /** Small ticks from one labelled tick to the next (default 10). */
  majorEvery?: number;
  /** Pixels between small ticks (default 10). Wider spacing gives finer control. */
  spacing?: number;
  /** Turns the value into the readout and the spoken value, e.g. `(v) => v.toFixed(1)`. */
  format?: (value: number) => string;
  /** Turns a labelled tick's value into its label (default: the number, with only the decimals the labels need). */
  formatTick?: (value: number) => string;
  /** BCP 47 locale for the readout and the tick labels, e.g. "de-DE" for 2,5. Default "en-US". Ignored with `format`. */
  locale?: string;
  /** The unit after the readout, also spoken with the value, e.g. "kg" or "cm". */
  unit?: string;
  /** Posts the value under this name. A disabled ruler posts nothing. */
  name?: string;
  /** The id of the form to post with, when the ruler sits outside it. */
  form?: string;
  /** Greys the ruler out and ignores input. */
  disabled?: boolean;
  /** Names the ruler when there is no visible label, e.g. "Height". */
  "aria-label"?: string;
  /** The words it writes itself, to translate them, e.g. `{ value: "Wert" }`. */
  labels?: Partial<RulerSliderLabels>;
}
```

### Types

```ts
/** Every word Ruler slider writes itself. */
export interface RulerSliderLabels {
  /** Names the ruler with no label or `aria-label`: "Value". */
  value: string;
  /** The value read out with a `unit`: "{value} {unit}". */
  withUnit: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/choice/ruler-slider. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/choice/ruler-slider.tsx`.
