# Calendar

Liquid Glass theme · Date and time · component · ported from Arc (MIT)

A month grid for picking one day, several days or a range, with unavailable days, locales and full keyboard support.

```tsx
import { Calendar } from "@kiln/ui/glass";
```

Search words: calendar, month view, date grid, day picker, react-day-picker, booking calendar, range calendar.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Calendar } from "@kiln/ui/glass";
import { useState } from "react";

/** Local midnight today, `days` from now. */
function dayFromToday(days = 0) {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
}

/* Calendar: a booking calendar for a two-week window, closed on Sundays. */
const longDate = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" });

export default function CalendarDemo() {
  const [today] = useState(() => dayFromToday());
  const [day, setDay] = useState<Date | null>(() => dayFromToday(2));
  return (
    <div className="flex flex-col items-center gap-3">
      <Calendar
        value={day}
        onValueChange={setDay}
        min={today}
        max={dayFromToday(13)}
        isDateDisabled={(d) => d.getDay() === 0}
        showToday
        aria-label="Pickup day"
        className="rounded-panel bg-panel p-3 shadow-control"
      />
      <p className="text-label text-ink-muted" aria-live="polite">
        {day ? `Pickup on ${longDate.format(day)}` : "Pick a day for pickup"}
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

### Types

```ts
export type CalendarMode = "single" | "multiple" | "range";

export type CalendarWeekday = Weekday;

/** An inclusive range of days. `to` is missing while only the start has been picked. */
export interface CalendarRange {
  from: Date;
  to?: Date;
}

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
  /** Names the calendar. Default "Calendar". */
  "aria-label"?: string;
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

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/date-time/calendar.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/date-time/calendar` in the playground.
