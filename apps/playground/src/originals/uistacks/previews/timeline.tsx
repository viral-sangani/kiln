/* The same scene as Kiln's timeline demo, built from the UI Stacks original. */
import { Badge } from "../components/feedback/badge";
import { Button } from "../components/actions/button";
import { Timeline, type TimelineEvent } from "../components/data-display/timeline";
import { BadgeCheck, CircleCheck, Eye, FilePlus, Mail, Send, StickyNote } from "lucide-react";
import { useRef, useState } from "react";

/** The card most of these demos sit on, the way they would in an app. */
const panel = "w-full rounded-[20px] bg-surface p-4 shadow-[var(--shadow-card)]";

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
          <p className="truncate text-[14px] font-medium leading-5 text-fg">INV-2041 · Halden Studio</p>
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
