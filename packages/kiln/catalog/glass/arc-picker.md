# Arc picker

Liquid Glass theme · Choice · component · ported from beUI (MIT)

Picks one option from a short list laid along a curve that you drag or scroll like a dial, with brackets around the choice.

```tsx
import { ArcPicker } from "@kilnui/react/glass";
```

Search words: dial picker, radial picker, curved list, rotary selector, party size, carousel select, radio group.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { useState } from "react";
import { ArcPicker, Button, type ArcPickerOption } from "@kilnui/react/glass";

/* Arc picker: a table booking's party size on a dial; groups over eight call the restaurant instead. */
const PARTY_SIZES: ArcPickerOption[] = Array.from({ length: 10 }, (_, i) => ({
  value: String(i + 1),
  label: `${i + 1} ${i === 0 ? "guest" : "guests"}`,
  disabled: i + 1 > 8,
}));

export default function ArcPickerDemo() {
  const [guests, setGuests] = useState("2");
  return (
    <div className="grid w-full max-w-md grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
      <ArcPicker aria-label="Party size" options={PARTY_SIZES} value={guests} onValueChange={setGuests} name="guests" radius={240} visibleCount={5} />
      <div className="flex flex-col items-end gap-3 text-right">
        <p className="text-label leading-5 text-ink-muted">
          Friday, 8:00 pm
          <br />
          <span className="font-medium text-ink">Table for {guests}</span>
        </p>
        <Button size="sm">Reserve</Button>
      </div>
    </div>
  );
}
```

## API

### ArcPicker

One choice from a short list laid along a curve, like a dial: drag or scroll the arc and it coasts to a choice with
momentum, or click one. The chosen label sits between two brackets that stretch while the arc moves. The arc bows
toward any side. Arrows, Shift with an arrow, Page Up, Page Down, Home and End move the choice, as in a radio group.

`ArcPicker(props: ArcPickerProps)`. Defaults: `side = "right"`, `radius = 280`, `itemHeight = 48`, `visibleCount = 7`, `disabled = false`, `emptyLabel = "No options"`, `className = ""`, `"aria-label" = "Choose an option"`.

```ts
export interface ArcPickerProps extends Omit<ComponentProps<"div">, "children" | "defaultValue" | "onChange"> {
  /** The choices along the arc, in order: `[{ value: "2", label: "2 guests" }, ...]`. */
  options: readonly ArcPickerOption[];
  /** The selected value, when you control it, e.g. "4". */
  value?: string;
  /** The starting value when uncontrolled. Defaults to the first enabled option. */
  defaultValue?: string;
  /** Called for each enabled choice crossed while scrolling, dragging and coasting, and for keys and clicks. */
  onValueChange?: (value: string) => void;
  /** The side the arc bows toward (default right). Top and bottom run sideways and scroll horizontally. */
  side?: ArcPickerSide;
  /** The arc's radius in px (default 280). Larger radii give a gentler curve. */
  radius?: number;
  /** The least spacing along the arc in px (default 48). Sideways arcs also make room for the widest label. */
  itemHeight?: number;
  /** How many options show at once (default 7). */
  visibleCount?: number;
  /** Greys the picker out and ignores input. */
  disabled?: boolean;
  /** Posts the value under this name. A disabled picker posts nothing. */
  name?: string;
  /** The id of the form to post with, when the picker sits outside it. */
  form?: string;
  /** Read to screen readers after the name, to explain the gestures. Defaults to an English hint that fits `side`. */
  instructions?: string;
  /** Shown when there are no options (default "No options"). */
  emptyLabel?: string;
  /** The words it writes itself, to translate them, e.g. `{ hintVertical: "Ziehen oder scrollen, um zu wählen." }`. `instructions` wins. */
  labels?: Partial<ArcPickerLabels>;
}
```

### Types

```ts
export interface ArcPickerOption {
  /** What the picker reports and submits, e.g. "4". */
  value: string;
  /** The text on the arc, e.g. "4 guests". */
  label: string;
  /** Shown dimmed and skipped by keys, drags and scrolling. */
  disabled?: boolean;
}

export type ArcPickerSide = ArcSide;

/** Every word Arc picker writes itself, besides `emptyLabel` and the name. */
export interface ArcPickerLabels {
  /** The gesture hint when the arc runs across: "Drag sideways or scroll to choose. Arrow keys move, Home and End jump to the ends." */
  hintHorizontal: string;
  /** The gesture hint when the arc runs up and down: "Drag up or down or scroll to choose. Arrow keys move, Home and End jump to the ends." */
  hintVertical: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/choice/arc-picker. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/choice/arc-picker.tsx`.
