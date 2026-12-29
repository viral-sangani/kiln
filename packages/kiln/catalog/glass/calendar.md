# Calendar

Liquid Glass theme · Date and time · primitive · ported from Arc (MIT)

A month grid for picking one day, several days or a range, with unavailable days, locales and full keyboard support.

```tsx
import { Calendar } from "@kilnui/react/glass";
```

Search words: calendar, month view, date grid, day picker, react-day-picker, booking calendar, range calendar, availability.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Calendar } from "@kilnui/react/glass";
import { useState } from "react";

/* Calendar: a night at a mountain hut, open from mid-June to mid-September; struck-out nights are already full. */
const OPENS = new Date(2027, 5, 14);
const CLOSES = new Date(2027, 8, 19);
const FULL_NIGHTS = ["2027-07-02", "2027-07-03", "2027-07-09", "2027-07-10", "2027-07-16", "2027-07-17", "2027-07-24"];
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const longDate = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" });

export default function CalendarDemo() {
  const [night, setNight] = useState<Date | null>(new Date(2027, 6, 13));
  return (
    <div className="flex flex-col items-center gap-3">
      <Calendar
        value={night}
        onValueChange={setNight}
        min={OPENS}
        max={CLOSES}
        isDateDisabled={(d) => FULL_NIGHTS.includes(iso(d))}
        locale="en-GB"
        aria-label="Night at Refuge du Lac Blanc"
        className="rounded-panel bg-panel p-3 shadow-control"
      />
      <p className="text-label text-ink-muted" aria-live="polite">
        {night ? `Bed booked for ${longDate.format(night)}` : "Pick a night at the hut"}
      </p>
    </div>
  );
}
```

## API

### Calendar

`Calendar(props: CalendarProps)`.

```ts
export type CalendarProps = CalendarNative & CalendarOwnProps & (CalendarSingleProps | CalendarMultipleProps | CalendarRangeProps);
```

### Also exported

```ts
/** Every word Calendar writes or reads out. `{date}`, `{month}`, `{year}`, `{from}`, `{to}`, `{range}`, `{count}` and `{days}` are filled in. */
const calendarLabels // 20 keys
```

### Types

```ts
export type CalendarMode = "single" | "multiple" | "range";

export type CalendarWeekday = Weekday;

/** An inclusive range of days. `to` is missing while only the start has been picked. */
export interface CalendarRange {
  from: Date;
  to?: Date;
}

export type CalendarLabels = typeof calendarLabels;

export interface CalendarOwnProps {
  /** The month on screen (any day in it), for controlled use; with several months, the first. */
  month?: Date;
  /** The month shown first when uncontrolled, e.g. `new Date(2026, 2, 1)`. Defaults to the selection's month, else today's. */
  defaultMonth?: Date;
  /** Called with the 1st of the month whenever someone moves to another month. */
  onMonthChange?: (month: Date) => void;
  /** The earliest day that can be picked, e.g. `new Date()` for no past dates. */
  min?: Date;
  /** The latest day that can be picked, e.g. a year from today. */
  max?: Date;
  /** Days that can't be picked, e.g. `(d) => d.getDay() === 0 || d.getDay() === 6` for weekends. The keyboard skips them and a range can't span them. */
  isDateDisabled?: (date: Date) => boolean;
  /** The first column: 0 Sunday … 6 Saturday. Defaults to the locale's first day (Sunday in "en-US", Monday in "en-GB"). */
  weekStartsOn?: CalendarWeekday;
  /** BCP 47 locale for month and weekday names, digits and the dates read to screen readers, e.g. "de-DE". Default "en-US". */
  locale?: string;
  /** Months side by side, e.g. 2 for a booking range. They wrap onto new rows when the space is narrow. Default 1. */
  numberOfMonths?: number;
  /** Fill the first and last weeks with the neighbouring months' days, dimmed. Only with one month. Default true. */
  showOutsideDays?: boolean;
  /** A Today button in the header that jumps back to the current month (and picks today in single mode). */
  showToday?: boolean;
  /** Make the month title a button that opens month and year grids, for jumping far (birthdays). Only with one month. Default true. */
  monthYearPicker?: boolean;
  /** Today, marked with a dot. Defaults to the viewer's clock, read after hydration and rolled over at midnight. */
  today?: Date;
  /** Turns off every day and control. */
  disabled?: boolean;
  /** Focus the selected day (or today) when the calendar mounts, e.g. as a picker's panel opens. */
  autoFocus?: boolean;
  /** Names the calendar. Default `labels.calendar`. */
  "aria-label"?: string;
  /** Words to replace, e.g. `{ previousMonth: "Vorheriger Monat", today: "Heute" }`. Names come from `locale`. */
  labels?: Partial<CalendarLabels>;
}

export interface CalendarSingleProps {
  /** Single: one day is picked at a time. */
  mode?: "single";
  /** The picked day (local midnight), or null for none. */
  value?: Date | null;
  defaultValue?: Date | null;
  /** Called with the day someone picks. */
  onValueChange?: (value: Date | null) => void;
}

export interface CalendarMultipleProps {
  /** Multiple: each day toggles on and off, e.g. days off or shift dates. */
  mode: "multiple";
  /** The picked days, earliest first. */
  value?: Date[];
  defaultValue?: Date[];
  /** Called with every picked day, earliest first, after each toggle. */
  onValueChange?: (value: Date[]) => void;
}

export interface CalendarRangeProps {
  /** Range: the first press sets the start, the second the end; the range previews under the pointer in between. */
  mode: "range";
  /** The range, with `to` missing while only the start is picked; null for none. */
  value?: CalendarRange | null;
  defaultValue?: CalendarRange | null;
  /** Called with `{ from }` after the first press and `{ from, to }` (in order) after the second. */
  onValueChange?: (value: CalendarRange | null) => void;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/date-time/calendar. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/date-time/calendar.tsx`.
