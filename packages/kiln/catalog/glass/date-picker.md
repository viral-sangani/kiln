# Date picker

Liquid Glass theme · Date and time · component · ported from Arc (MIT)

A form field that opens a calendar to pick one day, with limits, days that can't be picked, a hint and a clear button.

```tsx
import { DatePickerField, DatePicker, datePickerPanelMotion } from "@kiln/ui/glass";
```

Search words: date picker, datepicker, date input, date field, calendar popover, birthday, due date.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { DatePicker } from "@kiln/ui/glass";
import { useState } from "react";

/* Date picker: the start of a guided week, which only sets off on Saturdays in summer. */
const SEASON_START = new Date(2027, 4, 29);
const SEASON_END = new Date(2027, 8, 25);
const notSaturday = (date: Date) => date.getDay() !== 6;

export default function DatePickerDemo() {
  const [start, setStart] = useState<Date | null>(null);
  return (
    <div className="flex w-full max-w-xs flex-col gap-4">
      <DatePicker
        label="Group sets off"
        hint="Guided weeks start on a Saturday, end of May to late September."
        value={start}
        onValueChange={setStart}
        min={SEASON_START}
        max={SEASON_END}
        isDateDisabled={notSaturday}
        format={{ weekday: "short", day: "numeric", month: "short" }}
        locale="en-GB"
        name="setsOff"
        required
      />
      <DatePicker label="Date of birth, for the insurance" size="sm" locale="en-GB" name="birthday" />
    </div>
  );
}
```

## API

### DatePickerField

The field the date and time pickers open from: a label, a field-style trigger with a glyph, the value and a chevron,
an optional clear button, and a hint or error underneath, the way Input lays them out.

`DatePickerField(props: DatePickerFieldProps)`. Defaults: `popup = "dialog"`, `size = "md"`, `disabled = false`, `emptyLabel = "none"`, `clearLabel = "Clear"`, `className = ""`.

```ts
export interface DatePickerFieldProps extends Omit<ComponentProps<"div">, "children" | "defaultValue" | "onChange" | "id" | "aria-label" | "placeholder"> {
  /** The anchored panel from `usePickerLayer` (core/date-time.ts), which this field lines up. */
  layer: PickerLayer;
  /** Whether the panel is open: the chevron turns and the trigger reports it. */
  open: boolean;
  /** Called when the trigger is pressed. */
  onToggle: () => void;
  /** Keys on the trigger, e.g. ArrowDown to open. */
  onTriggerKeyDown?: (event: KeyboardEvent<HTMLButtonElement>) => void;
  /** Ref to the trigger button, which gets focus back when the panel closes. */
  triggerRef: Ref<HTMLButtonElement>;
  /** The id of the open panel, for `aria-controls`. */
  panelId: string;
  /** What the panel is, for `aria-haspopup`: a "dialog" (a calendar) or a "listbox" (a list of times). Default "dialog". */
  popup?: "dialog" | "listbox";
  /** The glyph at the start, e.g. `<CalendarDays />`; sized for you. */
  icon: ReactNode;
  /** The value as text, e.g. "Mar 9, 2026"; empty shows the placeholder. */
  text: string;
  /** Shown while there is no value, e.g. "Pick a date". */
  placeholder: string;
  label?: ReactNode;
  /** Helper text under the field. An error message takes its place. */
  hint?: ReactNode;
  /** Error message under the field. Setting it turns the edge red and is announced. */
  error?: ReactNode;
  /** 32, 36, 40 or 48 px tall, matching Input. */
  size?: DatePickerSize;
  disabled?: boolean;
  /** Read out after the label when there is no value. Default "none". */
  emptyLabel?: string;
  /** Called by the clear button, which shows while there is a value. Leave it out for no clear button. */
  onClear?: () => void;
  /** Names the clear button, e.g. "Clear date". */
  clearLabel?: string;
  /** The trigger's id, which the label points at. */
  id?: string;
  /** Names the field when there is no label. */
  "aria-label"?: string;
  /** The panel and any hidden form inputs. */
  children?: ReactNode;
  /**
   * Fields typed in place of the value, such as hour and minute boxes. The field then holds them, and the trigger
   * becomes a small button at its end named by `triggerLabel`.
   */
  control?: ReactNode;
  /** The id the label points at when there is a `control`, e.g. its first box. */
  labelFor?: string;
  /** Names the trigger when there is a `control`, e.g. "Show times". */
  triggerLabel?: string;
}
```

### DatePicker

A field that opens a calendar to pick one day. It posts the day as "2026-03-09", like `<input type="date">`, and
never shifts it with the time zone: every day is a local calendar day. ArrowDown opens it; Escape closes it.

`DatePicker(props: DatePickerProps)`. Defaults: `defaultValue = null`, `defaultOpen = false`, `size = "md"`, `format = DEFAULT_FORMAT`, `locale = "en-US"`, `showToday = false`, `monthYearPicker = true`, `clearable = true`, `closeOnSelect = true`, `disabled = false`, `className = ""`.

```ts
export interface DatePickerProps extends Omit<ComponentProps<"div">, "children" | "defaultValue" | "onChange" | "id" | "aria-label" | "placeholder"> {
  /** The picked day (local midnight), or null for none. */
  value?: Date | null;
  /** Starting day when uncontrolled; a form reset goes back to it. */
  defaultValue?: Date | null;
  /** Called with the day someone picks, or null when they clear it. */
  onValueChange?: (value: Date | null) => void;
  /** Whether the calendar is open, for controlled use. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  label?: ReactNode;
  /** Helper text under the field, e.g. "We deliver Monday to Friday." An error takes its place. */
  hint?: ReactNode;
  /** Error message under the field. Setting it turns the edge red. */
  error?: ReactNode;
  /** Shown while no day is picked. Default `labels.placeholder`. */
  placeholder?: string;
  /** 32, 36, 40 or 48 px tall, matching Input. */
  size?: DatePickerSize;
  /** How the field writes the day, e.g. `{ dateStyle: "full" }`. Default `{ month: "short", day: "numeric", year: "numeric" }` ("Mar 9, 2026"). */
  format?: Intl.DateTimeFormatOptions;
  /** The earliest day that can be picked, e.g. `new Date()` for no past dates. */
  min?: Date;
  /** The latest day that can be picked. */
  max?: Date;
  /** Days that can't be picked, e.g. weekends: `(d) => d.getDay() === 0 || d.getDay() === 6`. */
  isDateDisabled?: (date: Date) => boolean;
  /** The calendar's first column: 0 Sunday … 6 Saturday. Defaults to the locale's. */
  weekStartsOn?: CalendarWeekday;
  /** BCP 47 locale for the field and the calendar, e.g. "en-GB". Default "en-US". */
  locale?: string;
  /** A Today button in the calendar's header. */
  showToday?: boolean;
  /** The calendar's month title opens month and year grids (for far-off dates such as birthdays). Default true. */
  monthYearPicker?: boolean;
  /** Today, for the calendar's marker. Defaults to the viewer's clock. */
  today?: Date;
  /** Show a clear button while a day is picked. Default true. */
  clearable?: boolean;
  /** Close the calendar once a day is picked. Default true. */
  closeOnSelect?: boolean;
  /** Turns the field off; a disabled field posts nothing. */
  disabled?: boolean;
  /** Posts the day under this name, as "2026-03-09", the way `<input type="date">` does. */
  name?: string;
  /** The id of the form to post with, when the field sits outside it. */
  form?: string;
  /** Stops the form from being sent until a day is picked. */
  required?: boolean;
  /** The trigger's id, which the label points at. */
  id?: string;
  /** Names the field when there is no label. */
  "aria-label"?: string;
  /** Words to replace: the field's, and the calendar's (see `calendarLabels`). */
  labels?: Partial<DatePickerLabels & CalendarLabels>;
}
```

### Also exported

```ts
/** Classes and motion for the floating panel every picker opens, so they look and move alike. */
function datePickerPanelMotion(reduce: boolean, placement: string)

/** Every word Date picker writes or reads out, besides its calendar's. `{label}` is the field's name. */
const datePickerLabels = {
  placeholder: "Pick a date",
  clear: "Clear date",
  none: "none",
  panel: "{label}, choose a date",
  panelUnnamed: "Choose a date",
}
```

### Types

```ts
export type DatePickerSize = "sm" | "md" | "lg" | "xl";

export type DatePickerLabels = typeof datePickerLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/date-time/date-picker. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/date-time/date-picker.tsx`.
