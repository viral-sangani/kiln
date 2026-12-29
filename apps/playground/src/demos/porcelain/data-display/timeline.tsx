"use client";

import { Badge, Button, Timeline, type TimelineEvent } from "@kilnui/react/porcelain";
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
