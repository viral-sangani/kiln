# Time picker

Liquid Glass theme · Date and time · component · ported from Arc (MIT)

A field that opens a list of times, or hour and minute columns, with a step, earliest and latest times and booked slots.

```tsx
import { TimePicker } from "@kiln/ui/glass";
```

Search words: time picker, time select, clock, appointment slots, hour minute, AM PM, schedule.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { TimePicker } from "@kiln/ui/glass";
import { useState } from "react";

/* Time picker: an appointment slot from a list, and a reminder set in columns. */
const BOOKED = ["10:30", "11:00", "14:00"];

export default function TimePickerDemo() {
  const [slot, setSlot] = useState<string | null>("09:30");
  const [reminder, setReminder] = useState<string | null>(null);
  return (
    <div className="flex w-full max-w-xs flex-col gap-4">
      <TimePicker
        label="Appointment"
        hint="Every half hour, 9 AM to 5 PM. Struck-out times are booked."
        value={slot}
        onValueChange={setSlot}
        step={30}
        min="09:00"
        max="17:00"
        isTimeDisabled={(time) => BOOKED.includes(time)}
        name="appointment"
      />
      <TimePicker label="Daily reminder" view="columns" step={5} value={reminder} onValueChange={setReminder} placeholder="No reminder" />
    </div>
  );
}
```

## API

### TimePicker

`TimePicker(props: TimePickerProps)`. Defaults: `defaultValue = null`, `defaultOpen = false`, `view = "list"`, `step = 15`, `placeholder = "Pick a time"`, `size = "md"`, `locale = "en-US"`, `clearable = true`, `disabled = false`, `className = ""`.

```ts
export interface TimePickerProps extends Omit<ComponentProps<"div">, "children" | "defaultValue" | "onChange" | "id" | "aria-label" | "placeholder"> {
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
  /** The picked time as 24-hour "HH:MM", e.g. "14:30", or null for none. */
  value?: string | null;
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
  /** Shown while no time is picked. Default "Pick a time". */
  placeholder?: string;
  /** BCP 47 locale for the times and the AM/PM names, e.g. "en-GB". Default "en-US". */
  locale?: string;
  /** Show a clear button while a time is picked. Default true. */
  clearable?: boolean;
  /** Adds a hidden input so the time posts with a form, as "14:30". */
  name?: string;
}
```

### Types

```ts
/** "list": one scrolling list of times. "columns": hour, minute and AM/PM columns. */
export type TimePickerView = "list" | "columns";

/** 12 for "4:30 PM", 24 for "16:30". */
export type TimePickerHourCycle = 12 | 24;
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/date-time/time-picker.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/date-time/time-picker` in the playground.
