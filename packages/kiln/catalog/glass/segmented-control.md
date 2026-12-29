# Segmented control

Liquid Glass theme · Choice · primitive · ported from Arc (MIT)

One choice from a few options side by side, with a thumb that slides under the chosen one, for views, periods and modes.

```tsx
import { SegmentedControl } from "@kilnui/react/glass";
```

Search words: segmented control, segmented button, button group, view switcher, tabs toggle, radio buttons, pill switch.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { useState } from "react";
import { SegmentedControl, type SegmentedControlOption } from "@kilnui/react/glass";
import { Columns3, LayoutList } from "lucide-react";

/* Segmented control: a calendar header's view switch (Year is on a higher plan) and a layout switch, plus a
   full-width billing period with a saving tag. */
const CALENDAR_VIEWS: SegmentedControlOption[] = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
  { value: "year", label: "Year", disabled: true },
];

const CALENDAR_LAYOUTS: SegmentedControlOption[] = [
  { value: "list", label: "List", icon: <LayoutList />, hideLabel: true },
  { value: "board", label: "Board", icon: <Columns3 />, hideLabel: true },
];

const EVENTS_IN_VIEW: Record<string, string> = { day: "3 events today", week: "14 events this week", month: "52 events in December" };

export default function SegmentedControlDemo() {
  const [view, setView] = useState("week");
  const [layout, setLayout] = useState("list");
  const [billing, setBilling] = useState("yearly");
  return (
    <div className="flex w-full max-w-md flex-col gap-5">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SegmentedControl aria-label="Calendar view" options={CALENDAR_VIEWS} value={view} onValueChange={setView} />
          <SegmentedControl aria-label="Layout" size="sm" shape="pill" options={CALENDAR_LAYOUTS} value={layout} onValueChange={setLayout} />
        </div>
        <p className="text-label text-ink-muted">
          {EVENTS_IN_VIEW[view]}, as a {layout}. Year view comes with the Team plan.
        </p>
      </div>
      <SegmentedControl
        aria-label="Billing period"
        fullWidth
        options={[
          { value: "monthly", label: "Monthly" },
          { value: "yearly", label: "Yearly", accessory: <span className="rounded-full bg-positive-wash px-1.5 text-caption leading-4 text-positive-ink">−20%</span> },
        ]}
        value={billing}
        onValueChange={setBilling}
      />
    </div>
  );
}
```

## API

### SegmentedControl

One choice from a few, shown side by side on a sunken track; a highlight follows the chosen segment. A radio
group: Tab reaches the chosen segment, and the arrow keys, Home and End move the choice.

`SegmentedControl(props: SegmentedControlProps)`. Defaults: `size = "md"`, `fullWidth = false`, `disabled = false`, `className = ""`.

```ts
export interface SegmentedControlProps extends Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "children" | "role"> {
  /** The segments, in order: `[{ value: "day", label: "Day" }, { value: "week", label: "Week" }]`. */
  options: SegmentedControlOption[];
  /** The chosen value, when you control it, e.g. "week". */
  value?: string;
  /** The value chosen at first when uncontrolled. Defaults to the first enabled segment. */
  defaultValue?: string;
  /** Called with the new value when a segment is chosen by click or arrow key. */
  onValueChange?: (value: string) => void;
  /** 32, 36 or 40 px tall (default md, 36). */
  size?: SegmentedControlSize;
  /** Rounded corners or a pill. Defaults to a pill in Liquid Glass and rounded corners in Liquid Glass. */
  shape?: SegmentedControlShape;
  /** Stretches across its container, the segments sharing the width equally. */
  fullWidth?: boolean;
  /** Greys out the whole control and ignores input. */
  disabled?: boolean;
  /** Posts the value under this name, e.g. "calendarView". A disabled control posts nothing. */
  name?: string;
  /** The id of the form to post with, when the control sits outside it. */
  form?: string;
  /** Names the group when there is no visible label, e.g. "Calendar view". */
  "aria-label"?: string;
  /** Points at a visible label's id instead of `aria-label`. */
  "aria-labelledby"?: string;
}
```

### Types

```ts
export interface SegmentedControlOption {
  /** The value reported when this segment is chosen, e.g. "week". */
  value: string;
  /** The segment's text, e.g. "Week". With `hideLabel` it becomes the accessible name and the tooltip instead. */
  label: string;
  /** A 16 px glyph before the label, e.g. `<CalendarDays />`. */
  icon?: ReactNode;
  /** Shows only the icon; the label is still read by screen readers and shown on hover. */
  hideLabel?: boolean;
  /** Content after the label, such as a count: `<span>12</span>`. */
  accessory?: ReactNode;
  /** Greys this segment out and skips it with the arrow keys, e.g. a view the current plan lacks. */
  disabled?: boolean;
}

export type SegmentedControlSize = "sm" | "md" | "lg";

export type SegmentedControlShape = "rounded" | "pill";
```

Live demo: https://kiln.sidemaxx.ing/glass/choice/segmented-control. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/choice/segmented-control.tsx`.
