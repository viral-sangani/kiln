"use client";

import { DateRangePicker, type DateRangePickerValue } from "@kilnui/react/porcelain";
import { useState } from "react";

/* Date range picker: the dates of a self-guided trek, inside the season the huts are open. */
const HUTS_OPEN = new Date(2027, 5, 12);
const HUTS_CLOSE = new Date(2027, 8, 26);
const DAY = 86_400_000;
const NO_PRESETS: never[] = [];

export default function DateRangePickerDemo() {
  const [trip, setTrip] = useState<DateRangePickerValue | null>({ from: new Date(2027, 6, 3), to: new Date(2027, 6, 13) });
  // Whole days between local midnights; rounding absorbs a clock change in between.
  const nights = trip ? Math.round((trip.to.getTime() - trip.from.getTime()) / DAY) : 0;
  return (
    <div className="flex w-full max-w-xs flex-col gap-3">
      <DateRangePicker
        label="Trek dates"
        value={trip}
        onValueChange={setTrip}
        min={HUTS_OPEN}
        max={HUTS_CLOSE}
        presets={NO_PRESETS}
        locale="en-GB"
        name="trek"
      />
      <p className="text-label text-ink-muted" aria-live="polite">
        {trip ? `${nights} ${nights === 1 ? "night" : "nights"} in huts, ${nights + 1} days of walking` : "Huts open 12 June to 26 September"}
      </p>
    </div>
  );
}
