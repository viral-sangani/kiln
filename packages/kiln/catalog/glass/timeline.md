# Timeline

Liquid Glass theme · Data display · primitive · ported from UI Stacks (MIT)

A record's history as dated events, grouped by day, with attachments and a fold for older entries.

```tsx
import { Timeline } from "@kilnui/react/glass";
```

Search words: activity feed, history, audit log, events, changelog, feed.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Badge, Button, Timeline, type TimelineEvent } from "@kilnui/react/glass";
import { Archive, BookOpen, HandHeart, Package, Sprout, StickyNote, Wind } from "lucide-react";
import { useRef, useState } from "react";

/** The card most of these demos sit on, the way they would in an app. */
const panel = "w-full rounded-panel bg-panel p-4 shadow-resting";

// ─── Timeline: one seed lot's way from the garden to the library shelf ─────────────────────────
const LOT_HISTORY: TimelineEvent[] = [
  {
    id: "shelved",
    day: "Today",
    title: "Shelved in drawer T-4",
    time: "10:42 AM",
    dateTime: "2026-12-10T10:42",
    icon: <Archive strokeWidth={1.5} />,
    tone: "success",
    body: "64 packets of 25 seeds, ready to lend from the first of February.",
  },
  {
    id: "germination",
    day: "Today",
    title: "Germination test: 92% sprouted",
    time: "9:15 AM",
    dateTime: "2026-12-10T09:15",
    icon: <Sprout strokeWidth={1.5} />,
    body: "46 of 50 seeds on damp paper after 7 days at 24 °C.",
    attachments: [{ name: "germination-test-SL-0612.jpg", meta: "1.2 MB" }],
  },
  { id: "packed", day: "Dec 3", title: "Counted and packed by Kalani Akana", time: "2:20 PM", dateTime: "2026-12-03T14:20", icon: <Package strokeWidth={1.5} /> },
  {
    id: "dried",
    day: "Oct 2",
    title: "Cleaned and dried",
    time: "6:05 PM",
    dateTime: "2026-10-02T18:05",
    icon: <Wind strokeWidth={1.5} />,
    body: "Fermented for three days, rinsed, then dried on plates for a week.",
  },
  {
    id: "returned",
    day: "Sep 24",
    title: "Returned by Wren Adeyemi",
    time: "11:30 AM",
    dateTime: "2026-09-24T11:30",
    icon: <HandHeart strokeWidth={1.5} />,
    body: "From 6 plants grown 40 m from the nearest other tomato.",
  },
  { id: "lent", day: "Feb 14", title: "Lent to Wren Adeyemi", time: "10:00 AM", dateTime: "2026-02-14T10:00", icon: <BookOpen strokeWidth={1.5} /> },
];

const NOTES = [
  "Two packets set aside for the school garden in March.",
  "Seed coat looks clean; no sign of canker.",
  "Ask Wren to grow it out again in 2028 to keep the line fresh.",
];

export default function TimelineDemo() {
  const [events, setEvents] = useState(LOT_HISTORY);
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
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <p className="text-body font-medium leading-5 text-ink">Cherokee Purple, 2026</p>
          <Badge tone="success" dot>
            On the shelf
          </Badge>
        </div>
        <Button size="xs" variant="secondary" leadingIcon={<StickyNote />} onClick={addNote}>
          Add note
        </Button>
      </div>
      <Timeline events={events} visible={4} expanded={expanded} onExpandedChange={setExpanded} aria-label="Seed lot SL-0612 history" />
    </div>
  );
}
```

## API

### Timeline

`Timeline(props: TimelineProps)`. Defaults: `defaultExpanded = false`, `"aria-label" = "Activity"`, `className = ""`.

```ts
export interface TimelineProps extends Omit<ComponentProps<"div">, "children"> {
  /** In display order, newest first or oldest first. */
  events: TimelineEvent[];
  /** Events shown before the "Show N more" fold. Leave it out to show them all. */
  visible?: number;
  /** Whether the fold is open. */
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /** Fold button text for the hidden count. Defaults to `labels.more`. */
  moreLabel?: (hidden: number) => string;
  /** Fold button text while open. Defaults to `labels.less`. */
  lessLabel?: string;
  /** Every word the timeline writes itself, e.g. `{ less: "Afficher moins", newEvent: "Nouveau : {title}" }`. */
  labels?: Partial<TimelineLabels>;
  "aria-label"?: string;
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

/** Every word Timeline writes itself. `{name}` slots are filled in. */
export interface TimelineLabels {
  /** "Show 3 more": the fold button while closed. */
  more: (hidden: number) => string;
  /** "Show less": the fold button while open. */
  less: string;
  /** "New: {title}": announced for an event added with a text title. */
  newEvent: string;
  /** "New: {title}, {time}": the same, with a time. */
  newEventAt: string;
  /** "2 new events": announced for events added without text titles. */
  newEvents: (count: number) => string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/data-display/timeline. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/timeline.tsx`.
