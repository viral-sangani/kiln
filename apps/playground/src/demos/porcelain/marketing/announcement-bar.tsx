"use client";

import { AnnouncementBar, Button, SegmentedControl, type AnnouncementBarMessage } from "@kiln/ui/porcelain";
import { useState } from "react";

/* Announcement bar: two campaign messages, one counting down. */
const SALE_ENDS = Date.now() + (2 * 24 * 60 + 5 * 60 + 42) * 60_000;

const ANNOUNCEMENTS: AnnouncementBarMessage[] = [
  { id: "workflows", message: "Workflows are now in public beta.", action: { label: "Try it", onClick: () => {} } },
  { id: "winter-sale", message: "Winter sale: 30% off annual plans.", countdown: { to: SALE_ENDS, label: "Ends in" }, action: { label: "See plans", onClick: () => {} } },
];

const BAR_VARIANTS = [
  { value: "subtle", label: "Subtle" },
  { value: "contrast", label: "Contrast" },
  { value: "accent", label: "Accent" },
];

export default function AnnouncementBarDemo() {
  const [variant, setVariant] = useState("subtle");
  const [open, setOpen] = useState(true);
  return (
    <div className="grid w-full gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <SegmentedControl aria-label="Band colour" size="sm" options={BAR_VARIANTS} value={variant} onValueChange={setVariant} />
        <Button size="sm" variant="ghost" disabled={open} onClick={() => setOpen(true)}>
          Show again
        </Button>
      </div>
      <div className="w-full overflow-hidden rounded-panel bg-panel shadow-resting dark:bg-float">
        <AnnouncementBar messages={ANNOUNCEMENTS} variant={variant as "subtle" | "contrast" | "accent"} controls open={open} onOpenChange={setOpen} />
        <div className="grid gap-2 p-5" aria-hidden>
          <div className="h-3 w-1/3 rounded-mini bg-rail-strong" />
          <div className="h-2.5 w-3/4 rounded-mini bg-rail" />
        </div>
      </div>
    </div>
  );
}
