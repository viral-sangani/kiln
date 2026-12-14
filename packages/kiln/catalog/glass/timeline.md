# Timeline

Liquid Glass theme · Data display · component · ported from UI Stacks (MIT)

A record's history as dated events, grouped by day, with attachments and a fold for older entries.

```tsx
import { Timeline } from "@kiln/ui/glass";
```

Search words: activity feed, history, audit log, events, changelog, feed.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Badge, Button, Timeline, type TimelineEvent } from "@kiln/ui/glass";
import { BadgeCheck, CircleCheck, Eye, FilePlus, Mail, Send, StickyNote } from "lucide-react";
import { useRef, useState } from "react";

/** The card most of these demos sit on, the way they would in an app. */
const panel = "w-full rounded-panel bg-panel p-4 shadow-resting";

// ─── Timeline ───────────────────────────────────────────────────────────────────────────────────
const INVOICE_ACTIVITY: TimelineEvent[] = [
  {
    id: "paid",
    day: "Today",
    title: "Payment of $1,250.00 received",
    time: "10:42 AM",
    dateTime: "2026-12-10T10:42",
    icon: <CircleCheck strokeWidth={1.5} />,
    tone: "success",
    body: "Paid by card ending 4821. The payout lands on Dec 12.",
  },
  {
    id: "reminder",
    day: "Today",
    title: "Reminder sent to Mara Okafor",
    time: "9:00 AM",
    dateTime: "2026-12-10T09:00",
    icon: <Mail strokeWidth={1.5} />,
    body: "Sent automatically, 2 days before the due date.",
  },
  { id: "viewed", day: "Dec 8", title: "Mara Okafor viewed the invoice", time: "4:07 PM", dateTime: "2026-12-08T16:07", icon: <Eye strokeWidth={1.5} /> },
  {
    id: "sent",
    day: "Dec 6",
    title: "Invoice INV-2041 sent",
    time: "11:30 AM",
    dateTime: "2026-12-06T11:30",
    icon: <Send strokeWidth={1.5} />,
    attachments: [{ name: "INV-2041.pdf", meta: "84 KB" }],
  },
  { id: "approved", day: "Dec 6", title: "Approved by Priya Raman", time: "11:12 AM", dateTime: "2026-12-06T11:12", icon: <BadgeCheck strokeWidth={1.5} /> },
  {
    id: "created",
    day: "Dec 5",
    title: "Draft created by Tomas Lindqvist",
    time: "3:48 PM",
    dateTime: "2026-12-05T15:48",
    icon: <FilePlus strokeWidth={1.5} />,
    body: "Brand refresh, phase 2 · 1 line · $1,250.00",
  },
];

const NOTES = [
  "Mara asked for the next invoice to be split into two payments.",
  "Payout matched to the bank statement.",
  "Sent Halden Studio a thank-you for paying early.",
];

export default function TimelineDemo() {
  const [events, setEvents] = useState(INVOICE_ACTIVITY);
  const [expanded, setExpanded] = useState(false);
  const added = useRef(0);

  const addNote = () => {
    const n = added.current++;
    const note: TimelineEvent = {
      id: `note-${n}`,
      day: "Today",
      title: "You added a note",
      time: "Just now",
      icon: <StickyNote strokeWidth={1.5} />,
      body: NOTES[n % NOTES.length],
    };
    setEvents((all) => [note, ...all]);
  };

  return (
    <div className={panel}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <p className="truncate text-body font-medium leading-5 text-ink">INV-2041 · Halden Studio</p>
          <Badge tone="success" dot>
            Paid
          </Badge>
        </div>
        <Button size="xs" variant="secondary" leadingIcon={<StickyNote />} onClick={addNote}>
          Add note
        </Button>
      </div>
      <Timeline events={events} visible={4} expanded={expanded} onExpandedChange={setExpanded} aria-label="Invoice INV-2041 activity" />
    </div>
  );
}
```

## API

### Timeline

`Timeline(props: TimelineProps)`. Defaults: `defaultExpanded = false`, `` moreLabel = (n) => `Show ${n} more` ``, `lessLabel = "Show less"`, `"aria-label" = "Activity"`, `className = ""`.

```ts
export interface TimelineProps {
  /** In display order, newest first or oldest first. */
  events: TimelineEvent[];
  /** Events shown before the "Show N more" fold. Leave it out to show them all. */
  visible?: number;
  /** Whether the fold is open. */
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /** Fold button text for the hidden count. */
  moreLabel?: (hidden: number) => string;
  lessLabel?: string;
  "aria-label"?: string;
  className?: string;
}
```

### Types

```ts
export type TimelineTone = "neutral" | "select" | "success" | "warning" | "danger";

export interface TimelineAttachment {
  name: string;
  /** Small text after the name, e.g. "240 KB". */
  meta?: string;
  /** 16 px icon; a paperclip by default. */
  icon?: ReactNode;
  /** Makes the chip a link. */
  href?: string;
}

export interface TimelineEvent {
  id: string;
  title: ReactNode;
  /** Shown on the right, e.g. "10:42 AM". */
  time?: string;
  /** Machine-readable time for the <time> element. */
  dateTime?: string;
  /** Events in a row with the same day share one day label ("Today", "Nov 6"). */
  day?: string;
  /** 16 px lucide icon in the dot. Without one the dot is a small filled circle. */
  icon?: ReactNode;
  /** Colours the dot; keep it neutral unless the event means something (paid, failed). */
  tone?: TimelineTone;
  body?: ReactNode;
  attachments?: TimelineAttachment[];
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/timeline.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/data-display/timeline` in the playground.
