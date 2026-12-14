# Date chip

Liquid Glass theme · Feedback · component · ported from UI Stacks (MIT)

A due date that reads as upcoming, due soon, overdue or done, worked out from today's date.

```tsx
import { DateChip, getDateChipState } from "@kiln/ui/glass";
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

// ─── Date chip ──────────────────────────────────────────────────────────────────────────────────
/** Local midnight `n` days from today, so the chips always read the same relative to the viewer's clock. */
function daysFromToday(n: number) {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

type Task = { id: string; title: string; due: Date; doneAt: Date | null };

export default function DateChipDemo() {
  const [tasks, setTasks] = useState<Task[]>(() => [
    { id: "invoices", title: "Send Q4 invoices to Halden Studio", due: daysFromToday(9), doneAt: null },
    { id: "emails", title: "Review the onboarding emails", due: daysFromToday(1), doneAt: null },
    { id: "certificate", title: "Renew the payments certificate", due: daysFromToday(-3), doneAt: null },
    { id: "notes", title: "Publish the release notes", due: daysFromToday(-2), doneAt: daysFromToday(-1) },
  ]);
  const [renewal] = useState(() => daysFromToday(30));
  const setDone = (id: string, done: boolean) =>
    setTasks((all) => all.map((t) => (t.id === id ? { ...t, doneAt: done ? new Date() : null } : t)));

  return (
    <div className={panel}>
      <p className="text-body font-medium leading-5 text-ink">Your tasks</p>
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
            <DateChip date={t.due} doneAt={t.doneAt} />
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
        <span className="text-label leading-5 text-ink-muted">Contract renewal</span>
        <DateChip variant="pill" size="md" date={renewal} label="Renews" />
      </div>
    </div>
  );
}
```

## API

### DateChip

`DateChip(props: DateChipProps)`. Defaults: `dueSoonDays = 2`, `variant = "plain"`, `size = "sm"`, `fill = "muted"`, `icon = true`, `label = "Due"`, `locale = "en-US"`, `className = ""`.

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
  /** What the date is, read before it by screen readers: "Due Friday, October 31". */
  label?: string;
  /** BCP 47 locale for the date itself, e.g. "id-ID" for "31 Okt". The words around it ("Due", "Tomorrow") stay English; use `children` and `label` for those. Default "en-US". */
  locale?: string;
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
```

### Types

```ts
export type DateChipState = "upcoming" | "due-soon" | "overdue" | "done";

export type DateInput = Date | string;
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/feedback/date-chip.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/feedback/date-chip` in the playground.
