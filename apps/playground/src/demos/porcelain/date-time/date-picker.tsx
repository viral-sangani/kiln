"use client";

import { DatePicker } from "@kiln/ui/porcelain";
import { useState } from "react";

/** Local midnight today, `days` from now. */
function dayFromToday(days = 0) {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
}

const isWeekend = (date: Date) => date.getDay() === 0 || date.getDay() === 6;

/* Date picker: a delivery date on a checkout form, weekdays only from tomorrow. */
export default function DatePickerDemo() {
  const [delivery, setDelivery] = useState<Date | null>(null);
  return (
    <div className="flex w-full max-w-xs flex-col gap-4">
      <DatePicker
        label="Delivery date"
        hint="We deliver Monday to Friday."
        value={delivery}
        onValueChange={setDelivery}
        min={dayFromToday(1)}
        max={dayFromToday(60)}
        isDateDisabled={isWeekend}
        format={{ weekday: "short", month: "short", day: "numeric" }}
        name="delivery"
      />
      <DatePicker label="Date of birth" size="sm" max={dayFromToday()} placeholder="Month, day, year" />
    </div>
  );
}
