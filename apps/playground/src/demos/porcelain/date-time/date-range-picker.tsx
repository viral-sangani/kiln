"use client";

import { DateRangePicker, type DateRangePickerValue } from "@kiln/ui/porcelain";
import { useState } from "react";

/** Local midnight today, `days` from now. */
function dayFromToday(days = 0) {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
}

/* Date range picker: the period of a sales report, with presets and no future days. */
const count = new Intl.NumberFormat("en-US");

export default function DateRangePickerDemo() {
  const [period, setPeriod] = useState<DateRangePickerValue | null>(() => ({ from: dayFromToday(-6), to: dayFromToday() }));
  const days = period ? Math.round((period.to.getTime() - period.from.getTime()) / 86_400_000) + 1 : 0;
  return (
    <div className="flex w-full max-w-xs flex-col gap-3">
      <DateRangePicker label="Report period" value={period} onValueChange={setPeriod} max={dayFromToday()} name="period" />
      <p className="text-label text-ink-muted" aria-live="polite">
        {period ? `${count.format(days * 38)} orders across ${days} ${days === 1 ? "day" : "days"}` : "Showing all orders"}
      </p>
    </div>
  );
}
