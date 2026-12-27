"use client";

import { Calendar } from "@kiln/ui/porcelain";
import { useState } from "react";

/** Local midnight today, `days` from now. */
function dayFromToday(days = 0) {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
}

/* Calendar: a booking calendar for a two-week window, closed on Sundays. */
const longDate = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" });

export default function CalendarDemo() {
  const [today] = useState(() => dayFromToday());
  const [day, setDay] = useState<Date | null>(() => dayFromToday(2));
  return (
    <div className="flex flex-col items-center gap-3">
      <Calendar
        value={day}
        onValueChange={setDay}
        min={today}
        max={dayFromToday(13)}
        isDateDisabled={(d) => d.getDay() === 0}
        showToday
        aria-label="Pickup day"
        className="rounded-panel bg-panel p-3 shadow-control"
      />
      <p className="text-label text-ink-muted" aria-live="polite">
        {day ? `Pickup on ${longDate.format(day)}` : "Pick a day for pickup"}
      </p>
    </div>
  );
}
