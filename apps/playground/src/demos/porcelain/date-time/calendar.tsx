"use client";

import { Calendar } from "@kilnui/react/porcelain";
import { useState } from "react";

/* Calendar: a night at a mountain hut, open from mid-June to mid-September; struck-out nights are already full. */
const OPENS = new Date(2027, 5, 14);
const CLOSES = new Date(2027, 8, 19);
const FULL_NIGHTS = ["2027-07-02", "2027-07-03", "2027-07-09", "2027-07-10", "2027-07-16", "2027-07-17", "2027-07-24"];
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const longDate = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" });

export default function CalendarDemo() {
  const [night, setNight] = useState<Date | null>(new Date(2027, 6, 13));
  return (
    <div className="flex flex-col items-center gap-3">
      <Calendar
        value={night}
        onValueChange={setNight}
        min={OPENS}
        max={CLOSES}
        isDateDisabled={(d) => FULL_NIGHTS.includes(iso(d))}
        locale="en-GB"
        aria-label="Night at Refuge du Lac Blanc"
        className="rounded-panel bg-panel p-3 shadow-control"
      />
      <p className="text-label text-ink-muted" aria-live="polite">
        {night ? `Bed booked for ${longDate.format(night)}` : "Pick a night at the hut"}
      </p>
    </div>
  );
}
