"use client";

import { AnnouncementBar, Button, SegmentedControl, type AnnouncementBarMessage } from "@kilnui/react/porcelain";
import { useEffect, useState } from "react";

/* Announcement bar: two notices from the bakery, one counting down to when Easter orders close. */
const messages = (easterCloses: number): AnnouncementBarMessage[] => [
  { id: "weekly", message: "Weekly orders are here: choose your loaf once.", action: { label: "Set it up", onClick: () => {} } },
  { id: "easter", message: "Hot cross buns for Easter.", countdown: { to: easterCloses, label: "Orders close in" }, action: { label: "Order buns", onClick: () => {} } },
];

const BAR_VARIANTS = [
  { value: "subtle", label: "Subtle" },
  { value: "contrast", label: "Contrast" },
  { value: "accent", label: "Accent" },
];

export default function AnnouncementBarDemo() {
  const [variant, setVariant] = useState("subtle");
  const [open, setOpen] = useState(true);
  // Set in the browser, so the server's page and the first render agree.
  const [closes, setCloses] = useState<number>(NaN);
  useEffect(() => setCloses(Date.now() + (2 * 24 * 60 + 5 * 60 + 42) * 60_000), []);
  return (
    <div className="grid w-full gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <SegmentedControl aria-label="Band colour" size="sm" options={BAR_VARIANTS} value={variant} onValueChange={setVariant} />
        <Button size="sm" variant="ghost" disabled={open} onClick={() => setOpen(true)}>
          Show again
        </Button>
      </div>
      <div className="w-full overflow-hidden rounded-panel bg-panel shadow-resting dark:bg-float">
        <AnnouncementBar messages={messages(closes)} variant={variant as "subtle" | "contrast" | "accent"} controls open={open} onOpenChange={setOpen} />
        <div className="grid gap-2 p-5" aria-hidden>
          <div className="h-3 w-1/3 rounded-mini bg-rail-strong" />
          <div className="h-2.5 w-3/4 rounded-mini bg-rail" />
        </div>
      </div>
    </div>
  );
}
