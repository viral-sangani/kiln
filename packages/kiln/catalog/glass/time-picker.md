# Time picker

Liquid Glass theme · Date and time · component · ported from Arc (MIT)

A field for one time of day: pick it from a list or hour and minute columns, or type it into hour and minute boxes, with a step, limits and times that are taken.

```tsx
import { TimePicker } from "@kilnui/react/glass";
```

Search words: time picker, time input, time field, time select, clock, appointment slots, hour minute, AM PM, typed time.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { TimePicker } from "@kilnui/react/glass";
import { useState } from "react";

/* Time picker: a ferry from the timetable, and a start time typed straight in. */
const FULL_SAILINGS = ["11:30", "12:00", "15:30"];

export default function TimePickerDemo() {
  const [ferry, setFerry] = useState<string | null>("10:30");
  const [setOff, setSetOff] = useState<string | null>("06:45");
  return (
    <div className="flex w-full max-w-xs flex-col gap-4">
      <TimePicker
        label="Ferry back to Portree"
        hint="Every half hour, 8 AM to 6 PM. Struck-out sailings are full."
        value={ferry}
        onValueChange={setFerry}
        step={30}
        min="08:00"
        max="18:00"
        isTimeDisabled={(time) => FULL_SAILINGS.includes(time)}
        name="ferry"
      />
      <TimePicker
        label="Leave the hut"
        hint="Type it, or open the list. Before 10 AM to reach the pass by noon."
        typeable
        value={setOff}
        onValueChange={setSetOff}
        step={15}
        min="05:00"
        max="10:00"
        name="setOff"
      />
    </div>
  );
}
```

## API

### TimePicker

A field that opens a list of times (or hour, minute and AM/PM columns) to pick one; with `typeable`, hour and minute
boxes to type it. It posts "14:30", like `<input type="time">`, and writes times in the locale's own clock.

`TimePicker(props: TimePickerProps)`. Defaults: `defaultValue = null`, `defaultOpen = false`, `view = "list"`, `step = 15`, `typeable = false`, `size = "md"`, `locale = "en-US"`, `clearable = true`, `disabled = false`, `className = ""`.

```ts
export interface TimePickerProps extends Omit<ComponentProps<"div">, "children" | "defaultValue" | "onChange" | "id" | "aria-label" | "placeholder"> {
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
  /** The picked time as 24-hour "HH:MM", e.g. "14:30", or null for none. */
  value?: string | null;
  /** Starting time when uncontrolled; a form reset goes back to it. */
  defaultValue?: string | null;
  /** Called with the picked time as "HH:MM", or null when it is cleared. */
  onValueChange?: (value: string | null) => void;
  /** Whether the panel is open, for controlled use. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** "list" (default): one list of times, picked with a press. "columns": hour, minute and AM/PM columns with Cancel and Set, for fine steps such as `step={5}`. */
  view?: TimePickerView;
  /** 12 ("4:30 PM") or 24 ("16:30"). Defaults to the locale's clock. */
  hourCycle?: TimePickerHourCycle;
  /** Minutes between times, e.g. 30 for half-hour slots. Default 15. In the columns view it should divide 60. */
  step?: number;
  /** The earliest time that can be picked, e.g. "09:00". */
  min?: string;
  /** The latest time that can be picked, e.g. "17:30". */
  max?: string;
  /** Times that can't be picked, e.g. booked slots: `(time) => booked.includes(time)`. Gets "HH:MM". */
  isTimeDisabled?: (time: string) => boolean;
  /** Shown while no time is picked. Default `labels.placeholder`. */
  placeholder?: string;
  /**
   * Type the time into hour and minute boxes (digits, ↑ ↓, Home, End, A and P, or a pasted "4:30 pm"); the button at
   * the end opens the list or columns. For times people know by heart: a start time, an alarm, a departure.
   */
  typeable?: boolean;
  /** Words to replace, e.g. `{ placeholder: "Uhrzeit wählen", set: "OK" }`. AM and PM come from `locale`. */
  labels?: Partial<TimePickerLabels>;
  /** BCP 47 locale for the times and the AM/PM names, e.g. "en-GB". Default "en-US". */
  locale?: string;
  /** Show a clear button while a time is picked. Default true. */
  clearable?: boolean;
  /** Posts the time under this name, as "14:30", the way `<input type="time">` does. */
  name?: string;
  /** The id of the form to post with, when the field sits outside it. */
  form?: string;
  /** Stops the form from being sent until a time is picked. */
  required?: boolean;
}
```

### Also exported

```ts
/** Every word Time picker writes or reads out. `{label}`, `{from}`, `{to}` and `{period}` are filled in. */
const timePickerLabels // 19 keys
```

### Types

```ts
export type TimePickerLabels = typeof timePickerLabels;

/** "list": one scrolling list of times. "columns": hour, minute and AM/PM columns. */
export type TimePickerView = "list" | "columns";

/** 12 for "4:30 PM", 24 for "16:30". */
export type TimePickerHourCycle = 12 | 24;
```

Live demo: https://kiln.sidemaxx.ing/glass/date-time/time-picker. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/date-time/time-picker.tsx`.
