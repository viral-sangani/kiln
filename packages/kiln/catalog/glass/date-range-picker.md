# Date range picker

Liquid Glass theme · Date and time · component · ported from Arc (MIT)

A field for a start and end date, such as a trip or a report period: two months side by side, optional presets, then Apply.

```tsx
import { DateRangePicker, dateRangePickerPresets } from "@kiln/ui/glass";
```

Search words: date range, range picker, from to dates, report period, presets, check-in check-out, analytics filter.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { DateRangePicker, type DateRangePickerValue } from "@kiln/ui/glass";
import { useState } from "react";

/* Date range picker: the dates of a self-guided trek, inside the season the huts are open. */
const HUTS_OPEN = new Date(2027, 5, 12);
const HUTS_CLOSE = new Date(2027, 8, 26);
const DAY = 86_400_000;
const NO_PRESETS: never[] = [];

export default function DateRangePickerDemo() {
  const [trip, setTrip] = useState<DateRangePickerValue | null>({ from: new Date(2027, 6, 3), to: new Date(2027, 6, 13) });
  // Whole days between local midnights; rounding absorbs a clock change in between.
  const nights = trip ? Math.round((trip.to.getTime() - trip.from.getTime()) / DAY) : 0;
  return (
    <div className="flex w-full max-w-xs flex-col gap-3">
      <DateRangePicker
        label="Trek dates"
        value={trip}
        onValueChange={setTrip}
        min={HUTS_OPEN}
        max={HUTS_CLOSE}
        presets={NO_PRESETS}
        locale="en-GB"
        name="trek"
      />
      <p className="text-label text-ink-muted" aria-live="polite">
        {trip ? `${nights} ${nights === 1 ? "night" : "nights"} in huts, ${nights + 1} days of walking` : "Huts open 12 June to 26 September"}
      </p>
    </div>
  );
}
```

## API

### DateRangePicker

`DateRangePicker(props: DateRangePickerProps)`. Defaults: `defaultValue = null`, `defaultOpen = false`, `presets = dateRangePickerPresets`, `confirm = true`, `numberOfMonths = "auto"`, `size = "md"`, `format = DEFAULT_FORMAT`, `locale = "en-US"`, `clearable = true`, `disabled = false`, `className = ""`.

```ts
export interface DateRangePickerProps extends Omit<ComponentProps<"div">, "children" | "defaultValue" | "onChange" | "id" | "aria-label" | "placeholder"> {
  label?: ReactNode;
  /** Helper text under the field. An error message takes its place. */
  hint?: ReactNode;
  /** Error message under the field. Setting it turns the edge red and is announced. */
  error?: ReactNode;
  /** 32, 36, 40 or 48 px tall, matching Input. */
  size?: DatePickerSize;
  /** Turns the field off; a disabled field posts nothing. */
  disabled?: boolean;
  /** The trigger's id, which the label points at. */
  id?: string;
  /** Names the field when there is no label. */
  "aria-label"?: string;
  /** The applied range, or null for none. */
  value?: DateRangePickerValue | null;
  /** Starting range when uncontrolled; a form reset goes back to it. */
  defaultValue?: DateRangePickerValue | null;
  /** Called with the range once it is applied (or picked, with `confirm={false}`), and with null when cleared. */
  onValueChange?: (value: DateRangePickerValue | null) => void;
  /** Whether the panel is open, for controlled use. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Shortcuts beside the months, e.g. `[{ label: "Next 7 days", range: (t) => ({ from: t, to: addDays(t, 6) }) }]`. Default `dateRangePickerPresets`; `[]` hides them. */
  presets?: DateRangePickerPreset[];
  /** Apply and Cancel buttons under the months (default). With `false` a range applies as soon as its end (or a preset) is picked. */
  confirm?: boolean;
  /** Months side by side: 1, 2, or "auto" for two when the window is at least 768 px wide. Default "auto". */
  numberOfMonths?: 1 | 2 | "auto";
  /** Shown while no range is picked. Default `labels.placeholder`. */
  placeholder?: string;
  /** How the field writes the range, e.g. `{ month: "short", day: "numeric" }`. Default "Mar 3 – 9, 2026". */
  format?: Intl.DateTimeFormatOptions;
  /** The earliest day that can be picked. */
  min?: Date;
  /** The latest day that can be picked, e.g. `new Date()` for no future dates in a report. */
  max?: Date;
  /** Days that can't be picked, e.g. booked nights. A range can't span them. */
  isDateDisabled?: (date: Date) => boolean;
  /** The calendar's first column: 0 Sunday … 6 Saturday. Defaults to the locale's. */
  weekStartsOn?: CalendarWeekday;
  /** BCP 47 locale for the field, the months and the summary, e.g. "en-GB". Default "en-US". */
  locale?: string;
  /** Today, for the presets and the calendar's marker. Defaults to the viewer's clock. */
  today?: Date;
  /** Show a clear button while a range is applied. Default true. */
  clearable?: boolean;
  /** Posts the range under this name, as an ISO 8601 interval: "2026-03-03/2026-03-09". */
  name?: string;
  /** The id of the form to post with, when the field sits outside it. */
  form?: string;
  /** Stops the form from being sent until a range is applied. */
  required?: boolean;
  /** Words to replace: the field's, and the calendar's (see `calendarLabels`). Preset names come with `presets`. */
  labels?: Partial<DateRangePickerLabels & CalendarLabels>;
}
```

### Also exported

```ts
/** The presets a report filter usually wants: Today, Yesterday, Last 7 and 30 days, This and Last month, This quarter, Year to date. */
const dateRangePickerPresets: DateRangePickerPreset[] = [
  { label: "Today", range: (t) => ({ from: t, to: t }) },
  { label: "Yesterday", range: (t) => ({ from: addDays(t, -1), to: addDays(t, -1) }) },
  { label: "Last 7 days", range: (t) => ({ from: addDays(t, -6), to: t }) },
  { label: "Last 30 days", range: (t) => ({ from: addDays(t, -29), to: t }) },
  { label: "This month", range: (t) => ({ from: startOfMonth(t), to: t }) },
  { label: "Last month", range: (t) => ({ from: addMonths(startOfMonth(t), -1), to: addDays(startOfMonth(t), -1) }) },
  { label: "This quarter", range: (t) => ({ from: new Date(t.getFullYear(), Math.floor(t.getMonth() / 3) * 3, 1), to: t }) },
  { label: "Year to date", range: (t) => ({ from: new Date(t.getFullYear(), 0, 1), to: t }) },
]

/** Every word Date range picker writes or reads out, besides its calendar's and its presets'. `{label}` and `{count}` are filled in. */
const dateRangePickerLabels = {
  placeholder: "Pick dates",
  clear: "Clear dates",
  none: "none",
  name: "Date range",
  panel: "{label}, choose a range",
  presets: "Presets",
  nothingPicked: "No dates picked",
  pickStart: "Pick a start date",
  pickEnd: "Pick an end date",
  cancel: "Cancel",
  apply: "Apply",
}
```

### Types

```ts
/** An inclusive range of whole days, `from` on or before `to`. */
export interface DateRangePickerValue {
  from: Date;
  to: Date;
}

/** A shortcut in the presets list. `range` gets the viewer's today (local midnight). */
export interface DateRangePickerPreset {
  label: string;
  range: (today: Date) => DateRangePickerValue;
}

export type DateRangePickerLabels = typeof dateRangePickerLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/date-time/date-range-picker. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/date-time/date-range-picker.tsx`.
