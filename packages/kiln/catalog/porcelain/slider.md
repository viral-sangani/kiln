# Slider

Porcelain theme · Choice · component · ported from Arc (MIT)

Picks a number or a range by dragging thumbs along a track, with marks, a value bubble and an optional histogram for range filters.

```tsx
import { Slider } from "@kiln/ui/porcelain";
```

Search words: slider, range slider, range input, price filter, histogram slider, volume, dual thumb.

## Example

```tsx
"use client";

import { useState } from "react";
import { Slider } from "@kiln/ui/porcelain";

/* Slider: a stay search's filters. A price range over a histogram of the listings, and a single distance limit with
   labelled marks. */
// 360 made-up nightly prices in euros, skewed toward the cheaper end like real listings.
const NIGHTLY_PRICES = Array.from({ length: 360 }, (_, i) => {
  const a = Math.abs(Math.sin(i * 78.233) * 43758.5453) % 1;
  const b = Math.abs(Math.sin(i * 12.9898) * 24634.6345) % 1;
  return Math.round(40 + 440 * Math.pow((a + b) / 2, 1.6));
});

const euro = (n: number) => `€${n}`;

const DISTANCE_MARKS = [0, 5, 10, 15, 20].map((km) => ({ value: km, label: `${km} km` }));

export default function SliderDemo() {
  const [price, setPrice] = useState<[number, number]>([80, 260]);
  const [distance, setDistance] = useState(10);
  const matches = NIGHTLY_PRICES.filter((p, i) => p >= price[0] && p <= price[1] && i % 21 <= distance).length;
  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      <Slider
        label="Price per night"
        min={40}
        max={480}
        step={5}
        minStepsBetweenThumbs={4}
        value={price}
        onValueChange={setPrice}
        format={euro}
        histogram={NIGHTLY_PRICES}
        histogramBins={36}
        thumbLabels={["Minimum price", "Maximum price"]}
      />
      <Slider label="Distance from the centre" min={0} max={20} step={1} marks={DISTANCE_MARKS} value={distance} onValueChange={setDistance} format={(km) => `${km} km`} />
      <p aria-live="polite" className="border-t border-line pt-3 text-label text-ink-muted">
        <span className="font-medium tabular-nums text-ink">{matches}</span> stays match
      </p>
    </div>
  );
}
```

## API

### Slider

A value or a range on a track. The thumb follows the pointer one to one, stretches a little past its limits and
settles on the step grid with the release's speed; pressing the track springs the nearest thumb there. A bubble with
rolling digits rides the thumb while it is dragged or keyboard focused. Arrows, Shift with an arrow, Page Up, Page
Down, Home and End work as on a native range input. For a short scale of named levels, use Step slider instead.

`Slider<T extends SliderValue = number>(props: SliderProps<T>)`. Defaults: `min = 0`, `max = 100`, `step = 1`, `minStepsBetweenThumbs = 0`, `showValue = true`, `bubble = "auto"`, `histogramBins = 32`, `disabled = false`, `className = ""`.

```ts
export interface SliderProps<T extends SliderValue = number> extends Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "children"> {
  /** The visible label, e.g. "Volume". Range thumbs are named from it ("Price, minimum") unless `thumbLabels` says otherwise. */
  label?: ReactNode;
  /** A number for one thumb, a pair for a range, when you control it: `40` or `[120, 480]`. */
  value?: T;
  /** The starting value when uncontrolled. A pair makes it a range slider: `[120, 480]`. */
  defaultValue?: T;
  /** Called on every step while dragging or pressing keys, with a number or a pair. */
  onValueChange?: (value: T) => void;
  /** Called once a drag is released or a key changes the value: for work too heavy for every step, like a fetch. */
  onValueCommit?: (value: T) => void;
  /** The lowest value (default 0). */
  min?: number;
  /** The highest value (default 100). */
  max?: number;
  /** The grid values snap to (default 1), e.g. 0.5 or 25. */
  step?: number;
  /** How far Page Up, Page Down and Shift with an arrow move. Defaults to a tenth of the range, or one histogram bar. */
  largeStep?: number;
  /** Ticks on the track: `[0, 25, 50, 75, 100]`, or with labels: `[{ value: 0, label: "Off" }, { value: 100, label: "Max" }]`. */
  marks?: (number | SliderMark)[];
  /** Range only: how close the thumbs may get, in steps (default 0, so they may meet). */
  minStepsBetweenThumbs?: number;
  /** Turns a value into the text shown and read out, e.g. `(v) => `$${v}`` or `(v) => `${v}%``. */
  format?: (value: number) => string;
  /** Shows the value (or "low – high") beside the label. Default true. */
  showValue?: boolean;
  /** The value bubble over the thumb: while dragging or keyboard focused (auto, default), always, or never. */
  bubble?: SliderBubble;
  /** Accessible names for the two range thumbs, e.g. `["Minimum price", "Maximum price"]`. */
  thumbLabels?: [string, string];
  /** Raw data values to count into a histogram behind the track, e.g. every listing's nightly price. Bars in range light up. */
  histogram?: number[];
  /** How many bars the histogram draws (default 32). */
  histogramBins?: number;
  /** Content before the track, such as a quiet volume icon. */
  start?: ReactNode;
  /** Content after the track, such as a loud volume icon. */
  end?: ReactNode;
  /** Posts the value with a form: one hidden input per thumb, both with this name. */
  name?: string;
  /** Greys the slider out and ignores input. */
  disabled?: boolean;
  /** Names the slider when there is no visible label, e.g. "Volume". */
  "aria-label"?: string;
}
```

### Types

```ts
export type SliderValue = number | [number, number];

export interface SliderMark {
  /** Where the mark sits, in the slider's units, e.g. 50. */
  value: number;
  /** Printed under the track, e.g. "50%". A labelled mark is also a shortcut: pressing it moves the nearest thumb there. */
  label?: string;
}

export type SliderBubble = "auto" | "always" | "never";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/choice/slider.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=porcelain#/choice/slider` in the playground.
