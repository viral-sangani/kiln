# Date range picker

Liquid Glass theme · Date and time · component · ported from Arc (MIT)

A field that opens two months and presets such as Last 7 days to pick a start and end date, then Apply.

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

/** Local midnight today, `days` from now. */
function dayFromToday(days = 0) {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
}

/* Date range picker: the period of a sales report, with presets and no future days. */
const count = new Intl.NumberFormat("en-US");

export default function DateRangePickerDemo() {
  const [period, setPeriod] = useState<DateRangePickerValue | null>(() => ({ from: dayFromToday(-6), to: dayFromToday() }));
  const days = period ? Math.round((period.to.getTime() - period.from.getTime()) / 86_400_000) + 1 : 0;
  return (
    <div className="flex w-full max-w-xs flex-col gap-3">
      <DateRangePicker label="Report period" value={period} onValueChange={setPeriod} max={dayFromToday()} name="period" />
      <p className="text-label text-ink-muted" aria-live="polite">
        {period ? `${count.format(days * 38)} orders across ${days} ${days === 1 ? "day" : "days"}` : "Showing all orders"}
      </p>
    </div>
  );
}
```

## API

### DateRangePicker

`DateRangePicker(props: DateRangePickerProps)`. Defaults: `defaultValue = null`, `defaultOpen = false`, `presets = dateRangePickerPresets`, `confirm = true`, `numberOfMonths = "auto"`, `placeholder = "Pick dates"`, `size = "md"`, `format = DEFAULT_FORMAT`, `locale = "en-US"`, `clearable = true`, `disabled = false`, `className = ""`.

```ts
export interface DateRangePickerProps extends Omit<ComponentProps<"div">, "children" | "defaultValue" | "onChange" | "id" | "aria-label" | "placeholder"> {
  label?: ReactNode;
  /** Helper text under the field. An error message takes its place. */
  hint?: ReactNode;
  /** Error message under the field. Setting it turns the edge red and is announced. */
  error?: ReactNode;
  /** 32 or 36 px tall. */
  size?: DatePickerSize;
  disabled?: boolean;
  /** The trigger's id, which the label points at. */
  id?: string;
  /** Names the field when there is no label. */
  "aria-label"?: string;
  /** The applied range, or null for none. */
  value?: DateRangePickerValue | null;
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
  /** Shown while no range is picked. Default "Pick dates". */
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
  /** Adds a hidden input so the range posts with a form, as an ISO 8601 interval: "2026-03-03/2026-03-09". */
  name?: string;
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
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/date-time/date-range-picker.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/date-time/date-range-picker` in the playground.
