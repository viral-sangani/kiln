"use client";

import { useState } from "react";
import { SegmentedControl, type SegmentedControlOption } from "@kilnui/react/porcelain";
import { Columns3, LayoutList } from "lucide-react";

/* Segmented control: a calendar header's view switch (Year is on a higher plan) and a layout switch, plus a
   full-width billing period with a saving tag. */
const CALENDAR_VIEWS: SegmentedControlOption[] = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
  { value: "year", label: "Year", disabled: true },
];

const CALENDAR_LAYOUTS: SegmentedControlOption[] = [
  { value: "list", label: "List", icon: <LayoutList />, hideLabel: true },
  { value: "board", label: "Board", icon: <Columns3 />, hideLabel: true },
];

const EVENTS_IN_VIEW: Record<string, string> = { day: "3 events today", week: "14 events this week", month: "52 events in December" };

export default function SegmentedControlDemo() {
  const [view, setView] = useState("week");
  const [layout, setLayout] = useState("list");
  const [billing, setBilling] = useState("yearly");
  return (
    <div className="flex w-full max-w-md flex-col gap-5">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SegmentedControl aria-label="Calendar view" options={CALENDAR_VIEWS} value={view} onValueChange={setView} />
          <SegmentedControl aria-label="Layout" size="sm" shape="pill" options={CALENDAR_LAYOUTS} value={layout} onValueChange={setLayout} />
        </div>
        <p className="text-label text-ink-muted">
          {EVENTS_IN_VIEW[view]}, as a {layout}. Year view comes with the Team plan.
        </p>
      </div>
      <SegmentedControl
        aria-label="Billing period"
        fullWidth
        options={[
          { value: "monthly", label: "Monthly" },
          { value: "yearly", label: "Yearly", accessory: <span className="rounded-full bg-positive-wash px-1.5 text-caption leading-4 text-positive-ink">−20%</span> },
        ]}
        value={billing}
        onValueChange={setBilling}
      />
    </div>
  );
}
