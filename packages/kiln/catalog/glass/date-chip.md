# Date chip

Liquid Glass theme · Feedback · component · based on UI Stacks (MIT)

A due date that reads as upcoming, due soon, overdue or done, worked out from today's date.

```tsx
import { DateChip, getDateChipState, dateChipLabels } from "@kiln/ui/glass";
```

Search words: due date, deadline, overdue, date badge, relative date.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Checkbox, DateChip } from "@kiln/ui/glass";
import { useState } from "react";

/** The card most of these demos sit on, the way they would in an app. */
const card = "w-full rounded-panel bg-panel shadow-resting";

const panel = `${card} p-4`;

// A fixed "today" for the example, so the page reads the same on the server and in every browser. In an app, leave
// `now` out and the chips follow the viewer's own clock after the page loads.
const TODAY = "2027-03-04";

type Task = { id: string; title: string; due: string; doneAt: string | null };

const TASKS: Task[] = [
  { id: "flour", title: "Order rye flour from the mill", due: "2027-03-05", doneAt: null },
  { id: "list", title: "Print Saturday's baking list", due: "2027-03-12", doneAt: null },
  { id: "hygiene", title: "Renew the food hygiene certificate", due: "2027-03-01", doneAt: null },
  { id: "easter", title: "Post the Easter opening hours", due: "2027-03-02", doneAt: "2027-03-03" },
];

export default function DateChipDemo() {
  const [tasks, setTasks] = useState(TASKS);
  const setDone = (id: string, done: boolean) => setTasks((all) => all.map((t) => (t.id === id ? { ...t, doneAt: done ? TODAY : null } : t)));

  return (
    <div className={panel}>
      <p className="text-body font-medium leading-5 text-ink">This week at the bakery</p>
      <ul className="mt-1 divide-y divide-line">
        {tasks.map((t) => (
          <li key={t.id} className="flex items-center justify-between gap-3 py-2.5">
            <Checkbox
              size="sm"
              className="min-w-0"
              checked={t.doneAt !== null}
              onCheckedChange={(on) => setDone(t.id, on)}
              label={<span className={t.doneAt ? "text-ink-muted line-through" : undefined}>{t.title}</span>}
            />
            <DateChip date={t.due} doneAt={t.doneAt} now={TODAY} />
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
        <span className="text-label leading-5 text-ink-muted">Market stall licence</span>
        <DateChip variant="pill" size="md" date="2027-04-03" now={TODAY} label="Renews" />
      </div>
    </div>
  );
}
```

## API

### DateChip

`DateChip(props: DateChipProps)`. Defaults: `dueSoonDays = 2`, `variant = "plain"`, `size = "sm"`, `fill = "muted"`, `icon = true`, `locale = "en-US"`, `className = ""`.

```ts
export interface DateChipProps extends Omit<ComponentProps<"span">, "children"> {
  /**
   * The due or target date: a Date, or "YYYY-MM-DD" (read as a local date, never shifted by time zone). A value that
   * does not parse renders nothing (or `children`, in the plain upcoming tone) instead of throwing.
   */
  date: DateInput;
  /** When the item was closed. The chip then reads "Done Oct 20", whatever the due date was. */
  doneAt?: DateInput | null;
  /** Today. Defaults to the viewer's clock, read after hydration and rolled over at midnight. */
  now?: DateInput;
  /** How many days before the date count as due soon: "In 2 days", "Tomorrow", "Today". */
  dueSoonDays?: number;
  /** Force a state instead of working it out from the dates. */
  state?: DateChipState;
  /** Plain sits in dense rows and board cards; Pill in property panels. */
  variant?: "plain" | "pill";
  size?: "sm" | "md";
  /** The pill's fill: muted on white cards, surface on grey panels. */
  fill?: "muted" | "surface";
  /** The glyph before the words. */
  icon?: boolean;
  /** What the date is, read before it by screen readers: "Due Friday, October 31". Default `labels.due`. */
  label?: string;
  /** BCP 47 locale for the date and the plural rules, e.g. "id-ID" for "31 Okt". Default "en-US". */
  locale?: string;
  /** Replace any built-in word, e.g. for another language: `{ today: "Heute", tomorrow: "Morgen" }`. */
  labels?: Partial<DateChipLabels>;
  /** Replace the words; the state still sets the glyph and the tone. */
  children?: ReactNode;
}
```

### Also exported

```ts
/**
 * The state the chip shows for a date: Upcoming until `dueSoonDays` before it, then Due soon; Overdue from the day
 * after until the item is closed; Done once it has a close date.
 */
function getDateChipState(date: DateInput, { now, doneAt, dueSoonDays = 2 }: { now: DateInput; doneAt?: DateInput | null; dueSoonDays?: number }): DateChipState

/** Every word the chip shows or reads out. `{date}`, `{count}` and `{label}` are filled in. */
const dateChipLabels // 19 keys
```

### Types

```ts
export type DateChipState = "upcoming" | "due-soon" | "overdue" | "done";

export type DateInput = Date | string;

export type DateChipLabels = typeof dateChipLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/feedback/date-chip. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/feedback/date-chip.tsx`.
