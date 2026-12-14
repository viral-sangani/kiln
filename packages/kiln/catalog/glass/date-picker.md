# Date picker

Liquid Glass theme · Date and time · component · ported from Arc (MIT)

A form field that opens a calendar in a popover to pick one day, with a label, hint, error and clear button.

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

/** Local midnight today, `days` from now. */
function dayFromToday(days = 0) {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
}

const isWeekend = (date: Date) => date.getDay() === 0 || date.getDay() === 6;

/* Date picker: a delivery date on a checkout form, weekdays only from tomorrow. */
export default function DatePickerDemo() {
  const [delivery, setDelivery] = useState<Date | null>(null);
  return (
    <div className="flex w-full max-w-xs flex-col gap-4">
      <DatePicker
        label="Delivery date"
        hint="We deliver Monday to Friday."
        value={delivery}
        onValueChange={setDelivery}
        min={dayFromToday(1)}
        max={dayFromToday(60)}
        isDateDisabled={isWeekend}
        format={{ weekday: "short", month: "short", day: "numeric" }}
        name="delivery"
      />
      <DatePicker label="Date of birth" size="sm" max={dayFromToday()} placeholder="Month, day, year" />
    </div>
  );
}
```

## API

### DatePickerField

The field the date and time pickers open from: a label, a field-style trigger with a glyph, the value and a chevron,
an optional clear button, and a hint or error underneath, the way Input lays them out.

`DatePickerField(props: DatePickerFieldProps)`. Defaults: `popup = "dialog"`, `size = "md"`, `disabled = false`, `clearLabel = "Clear"`, `className = ""`.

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
  /** 32 or 36 px tall. */
  size?: DatePickerSize;
  disabled?: boolean;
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
}
```

### DatePicker

`DatePicker(props: DatePickerProps)`. Defaults: `defaultValue = null`, `defaultOpen = false`, `placeholder = "Pick a date"`, `size = "md"`, `format = DEFAULT_FORMAT`, `locale = "en-US"`, `showToday = false`, `monthYearPicker = true`, `clearable = true`, `closeOnSelect = true`, `disabled = false`, `className = ""`.

```ts
export interface DatePickerProps extends Omit<ComponentProps<"div">, "children" | "defaultValue" | "onChange" | "id" | "aria-label" | "placeholder"> {
  /** The picked day (local midnight), or null for none. */
  value?: Date | null;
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
  /** Shown while no day is picked. Default "Pick a date". */
  placeholder?: string;
  /** 32 or 36 px tall. */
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
  disabled?: boolean;
  /** Adds a hidden input so the day posts with a form, as "2026-03-09". */
  name?: string;
  /** The trigger's id, which the label points at. */
  id?: string;
  /** Names the field when there is no label. */
  "aria-label"?: string;
}
```

### Also exported

```ts
/** Classes and motion for the floating panel every picker opens, so they look and move alike. */
function datePickerPanelMotion(reduce: boolean, placement: string)
```

### Types

```ts
export type DatePickerSize = "sm" | "md";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/date-time/date-picker.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/date-time/date-picker` in the playground.
