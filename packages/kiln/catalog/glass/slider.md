# Slider

Liquid Glass theme · Choice · primitive · ported from Arc (MIT)

Picks a number or a range by dragging along a track, with marks, a value bubble, a histogram for range filters, an elastic feel, and inset, fluid and wave looks.

```tsx
import { Slider } from "@kilnui/react/glass";
```

Search words: slider, range slider, range input, price filter, histogram slider, volume, dual thumb, elastic slider, rubber band, detents, inline slider, fluid slider, wave slider, equalizer, brightness.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { useState } from "react";
import { Slider } from "@kilnui/react/glass";

/* Slider: a stay search's filters, a price range over a histogram of the listings and an elastic distance limit whose
   labelled marks are detents, beside a player's sound settings in the other looks: a fluid pill, an inset well and a
   wave. */
// 360 made-up nightly prices in euros, skewed toward the cheaper end like real listings.
const NIGHTLY_PRICES = Array.from({ length: 360 }, (_, i) => {
  const a = Math.abs(Math.sin(i * 78.233) * 43758.5453) % 1;
  const b = Math.abs(Math.sin(i * 12.9898) * 24634.6345) % 1;
  return Math.round(40 + 440 * Math.pow((a + b) / 2, 1.6));
});

const euro = (n: number) => `€${n}`;

const DISTANCE_MARKS = [0, 5, 10, 15, 20].map((km) => ({ value: km, label: `${km} km` }));

const SPEED_MARKS = [0.5, 1, 1.5, 2];

const decibels = (db: number) => `${db > 0 ? "+" : ""}${db} dB`;

export default function SliderDemo() {
  const [price, setPrice] = useState<[number, number]>([80, 260]);
  const [distance, setDistance] = useState(10);
  const [volume, setVolume] = useState(64);
  const matches = NIGHTLY_PRICES.filter((p, i) => p >= price[0] && p <= price[1] && i % 21 <= distance).length;
  return (
    <div className="grid w-full max-w-4xl gap-x-12 gap-y-10 @2xl:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-6">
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
        <Slider elastic label="Distance from the centre" min={0} max={20} step={1} marks={DISTANCE_MARKS} value={distance} onValueChange={setDistance} format={(km) => `${km} km`} />
        <p aria-live="polite" className="border-t border-line pt-3 text-label text-ink-muted">
          <span className="font-medium tabular-nums text-ink">{matches}</span> stays match
        </p>
      </div>
      <div className="flex min-w-0 flex-col gap-5">
        <Slider variant="fluid" label="Volume" value={volume} onValueChange={setVolume} format={(v) => `${v}%`} />
        <Slider variant="inset" label="Playback speed" min={0.5} max={2} step={0.05} defaultValue={1.25} marks={SPEED_MARKS} format={(v) => `${v.toFixed(2)}×`} />
        <Slider variant="wave" label="Bass" min={-12} max={12} defaultValue={4} format={decibels} />
      </div>
    </div>
  );
}
```

## API

### Slider

`Slider<T extends SliderValue = number>(props: SliderProps<T>)`. Defaults: `min = 0`, `max = 100`, `step = 1`, `minStepsBetweenThumbs = 0`, `showValue = true`, `bubble = "auto"`, `histogramBins = 32`, `variant = "track"`, `elastic = false`, `bars = 32`, `locale = "en-US"`, `disabled = false`, `className = ""`.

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
  /** Shows the value (or "low – high") beside the label, or inside the well for `inset` and `fluid`. Default true. */
  showValue?: boolean;
  /** Track only: the value bubble over the thumb, while dragging or keyboard focused (auto, default), always, or never. */
  bubble?: SliderBubble;
  /** Accessible names for the two range thumbs, e.g. `["Minimum price", "Maximum price"]`. */
  thumbLabels?: [string, string];
  /** Track only: raw data values to count into a histogram behind the track, e.g. every listing's nightly price. Bars in range light up. */
  histogram?: number[];
  /** How many bars the histogram draws (default 32). */
  histogramBins?: number;
  /**
   * How it looks: a thin track with round thumbs (`track`, the default); a 40 px well with the label and value inside
   * and a bar handle that parts around them (`inset`, for compact settings rows); a thumbless pill whose fill inverts
   * the text it covers (`fluid`, for volume or brightness); or bars that rise into a crest at the value (`wave`, for
   * audio). Inset, fluid and wave take one value: a range always uses the track.
   */
  variant?: SliderVariant;
  /**
   * Track only: makes the slider feel like rubber. Pulled past either end, the track stretches and snaps back with the
   * release; the thumb swells under the finger; the value tag trails the thumb and leans with its speed; and marks
   * become detents the thumb clicks into, e.g. `<Slider elastic marks={[0, 50, 100]} />`.
   */
  elastic?: boolean;
  /** Wave only: how many bars it draws (default 32). */
  bars?: number;
  /** Content before the track, such as a quiet volume icon. */
  start?: ReactNode;
  /** Content after the track, such as a loud volume icon. */
  end?: ReactNode;
  /** Posts the value under this name: one value per thumb, low first. A disabled slider posts nothing. */
  name?: string;
  /** The id of the form to post with, when the slider sits outside it. */
  form?: string;
  /** BCP 47 locale for the numbers it writes, e.g. "de-DE" for 2,5. Default "en-US". Ignored with `format`. */
  locale?: string;
  /** Greys the slider out and ignores input. */
  disabled?: boolean;
  /** Names the slider when there is no visible label, e.g. "Volume". */
  "aria-label"?: string;
  /** The words it writes itself, to translate them, e.g. `{ minimum: "{name}, Minimum" }`. `thumbLabels` wins. */
  labels?: Partial<SliderLabels>;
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

/** track: a thin track with round thumbs. inset: a well with the label and value inside. fluid: a pill that fills. wave: bars that crest at the value. */
export type SliderVariant = "track" | "inset" | "fluid" | "wave";

/** Every word Slider writes itself. */
export interface SliderLabels {
  /** Names a one-thumb slider with no label or `aria-label`: "Value". */
  value: string;
  /** Names a range with no label or `aria-label`, before the thumbs' names are made from it: "Range". */
  range: string;
  /** Names a range's low thumb; `{name}` is the slider's: "{name}, minimum". */
  minimum: string;
  /** Names a range's high thumb: "{name}, maximum". */
  maximum: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/choice/slider. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/choice/slider.tsx`.
