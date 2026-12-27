# Wheel picker

Liquid Glass theme · Choice · component · ported from beUI (MIT)

Picks one option on a turning 3D drum, like a phone's date wheels, by flick, scroll, tap, keys or typing.

```tsx
import { WheelPicker } from "@kilnui/react/glass";
```

Search words: picker wheel, drum picker, scroll picker, ios picker, date wheel, spinner, slot picker, rotating list.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { useMemo, useState } from "react";
import { WheelPicker } from "@kilnui/react/glass";

/* Wheel picker: a date of birth on three wheels; the day wheel follows the month's length. */
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const YEARS = Array.from({ length: 90 }, (_, i) => String(2010 - i));

export default function WheelPickerDemo() {
  const [month, setMonth] = useState("June");
  const [day, setDay] = useState("14");
  const [year, setYear] = useState("1994");
  const length = new Date(Number(year), MONTHS.indexOf(month) + 1, 0).getDate();
  const days = useMemo(() => Array.from({ length }, (_, i) => String(i + 1)), [length]);
  const shownDay = Number(day) > length ? String(length) : day;
  return (
    <fieldset className="m-0 w-full max-w-sm min-w-0 border-0 p-0">
      <legend className="mb-3 p-0 text-label font-medium leading-5 text-ink">Date of birth</legend>
      <div className="grid grid-cols-[1.5fr_0.8fr_1fr] gap-2">
        <WheelPicker aria-label="Month" options={MONTHS} value={month} onValueChange={setMonth} />
        <WheelPicker aria-label="Day" options={days} value={shownDay} onValueChange={setDay} />
        <WheelPicker aria-label="Year" options={YEARS} value={year} onValueChange={setYear} />
      </div>
      <p className="mt-3 text-caption leading-4 text-ink-muted">
        {month} {shownDay}, {year}
      </p>
    </fieldset>
  );
}
```

## API

### WheelPicker

One choice from a list on a turning drum, like a phone's date and time wheels. Drag or flick it and it coasts to a
row with a small bounce, scroll it, tap a row to turn it to the centre, or use Up, Down, Page Up, Page Down, Home,
End and typing. Put several side by side for a date or a duration.

`WheelPicker(props: WheelPickerProps)`. Defaults: `visibleCount = 5`, `itemHeight = 36`, `disabled = false`, `className = ""`.

```ts
export interface WheelPickerProps extends Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "children"> {
  /** The rows, top to bottom, as strings or `{ value, label, disabled }`: `["January", "February", ...]` or `[{ value: "07", label: "7 am" }]`. */
  options: WheelPickerOption[];
  /** The selected value, when you control it, e.g. "March". */
  value?: string;
  /** The starting value when uncontrolled. Defaults to the first enabled row. */
  defaultValue?: string;
  /** Called as each row reaches the centre: while dragging, while a flick coasts, and for keys. */
  onValueChange?: (value: string) => void;
  /** A visible label above the wheel, e.g. "Month". It also names the list. */
  label?: ReactNode;
  /** Rows seen through the window, odd (default 5). More rows flatten the curve. */
  visibleCount?: number;
  /** Row height in px (default 36). */
  itemHeight?: number;
  /** Posts the value under this name. A disabled wheel posts nothing. */
  name?: string;
  /** The id of the form to post with, when the wheel sits outside it. */
  form?: string;
  /** Greys the wheel out and ignores input. */
  disabled?: boolean;
  /** Names the wheel when there is no visible label, e.g. "Minutes". */
  "aria-label"?: string;
  /** The words it writes itself, to translate them, e.g. `{ options: "Optionen" }`. */
  labels?: Partial<WheelPickerLabels>;
}
```

### Types

```ts
export type WheelPickerOption = string | { value: string; label: string; disabled?: boolean };

/** Every word Wheel picker writes itself. */
export interface WheelPickerLabels {
  /** Names the wheel with no label or `aria-label`: "Options". */
  options: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/choice/wheel-picker. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/choice/wheel-picker.tsx`.
