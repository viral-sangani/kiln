# Time input

Liquid Glass theme · Text entry · component · ported from UI Stacks (MIT)

A time field with hour and minute segments, an AM/PM switch, suggested times and an “in 2 hours” hint.

```tsx
import { TimeInput, formatTime } from "@kiln/ui/glass";
```

Search words: time picker, time field, schedule, hour and minute, AM PM, reminder time.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { TimeInput, formatTime } from "@kiln/ui/glass";
import { useState } from "react";

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const minutesOf = (v: string) => {
  const hit = /^(\d{2}):(\d{2})$/.exec(v);
  return hit ? Number(hit[1]) * 60 + Number(hit[2]) : null;
};

const lengthOf = (m: number) => (m % 60 === 0 ? count(m / 60, "hour", "hours") : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`);

const clockNow = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

export default function TimeInputDemo() {
  // The start counts from the real time, so its hint reads "In 3 hours" and so on.
  const [now] = useState(clockNow);
  const [start, setStart] = useState("14:00");
  const [end, setEnd] = useState("15:00");
  const a = minutesOf(start);
  const b = minutesOf(end);
  const ordered = a !== null && b !== null && b > a;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start gap-3">
        <TimeInput label="Starts" value={start} onValueChange={setStart} suggestions={30} min="08:00" max="20:00" relativeTo={now} />
        <TimeInput
          label="Ends"
          value={end}
          onValueChange={setEnd}
          suggestions={30}
          min="08:00"
          max="20:00"
          error={a !== null && b !== null && !ordered ? `Pick a time after ${formatTime(a)}.` : undefined}
        />
      </div>
      <p role="status" className="text-label text-ink-muted">
        {ordered ? `Design review, ${formatTime(a)} to ${formatTime(b)} (${lengthOf(b - a)})` : "Pick when the review starts and ends."}
      </p>
    </div>
  );
}
```

## API

### TimeInput

`TimeInput(props: TimeInputProps)`. Defaults: `defaultValue = ""`, `hourCycle = 12`, `step = 1`, `size = "md"`, `disabled = false`, `"aria-label" = "Time"`, `className = ""`.

```ts
export interface TimeInputProps {
  /** "HH:MM" on a 24-hour clock ("16:30"), or "" until both the hour and the minutes are filled. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** 12 shows 1–12 with an AM/PM toggle, 24 shows 00–23. The value is always 24-hour. */
  hourCycle?: HourCycle;
  /** Minutes per arrow press on the minutes. Typed minutes can be anything. */
  step?: number;
  /** Adds a list of suggested times every this many minutes (15 or 30), opened by the chevron or Alt + ↓. */
  suggestions?: number;
  /** The earliest allowed time, "HH:MM". Earlier times show an error and are left out of the suggestions. */
  min?: string;
  /** The latest allowed time, "HH:MM". */
  max?: string;
  /** A time to count from, "HH:MM" (usually now): the hint reads "In 2 hours", wrapping past midnight. */
  relativeTo?: string;
  /** 32 or 36 px tall. */
  size?: TimeInputSize;
  label?: ReactNode;
  /** Helper text under the field, shown while there is no "In 2 hours" line. An error takes its place. */
  hint?: ReactNode;
  /** Error text under the field. Without it, a time outside min / max explains the range. */
  error?: ReactNode;
  disabled?: boolean;
  /** Adds a hidden input so the "HH:MM" value posts with a form. */
  name?: string;
  /** The id of the hour field, which the label points at. */
  id?: string;
  /** Names the field when there is no label. */
  "aria-label"?: string;
  ref?: Ref<TimeInputHandle>;
  className?: string;
}
```

### Also exported

```ts
/** 990 → "4:30 PM" (12-hour) or "16:30" (24-hour). */
function formatTime(t: number, cycle: HourCycle = 12)
```

### Types

```ts
export type TimeInputSize = "sm" | "md";

export type HourCycle = 12 | 24;

/** Drive the suggestions from code, e.g. in a product tour. None of these move focus except `focus`. */
export interface TimeInputHandle {
  /** Focuses the hour. */
  focus: () => void;
  setOpen: (open: boolean) => void;
  /** Highlights a suggestion ("16:30") as if the pointer were over it; null clears it. */
  highlight: (time: string | null) => void;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/text-entry/time-input.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/text-entry/time-input` in the playground.
