"use client";

import { TimePicker } from "@kiln/ui/porcelain";
import { useState } from "react";

/* Time picker: an appointment slot from a list, and a reminder set in columns. */
const BOOKED = ["10:30", "11:00", "14:00"];

export default function TimePickerDemo() {
  const [slot, setSlot] = useState<string | null>("09:30");
  const [reminder, setReminder] = useState<string | null>(null);
  return (
    <div className="flex w-full max-w-xs flex-col gap-4">
      <TimePicker
        label="Appointment"
        hint="Every half hour, 9 AM to 5 PM. Struck-out times are booked."
        value={slot}
        onValueChange={setSlot}
        step={30}
        min="09:00"
        max="17:00"
        isTimeDisabled={(time) => BOOKED.includes(time)}
        name="appointment"
      />
      <TimePicker label="Daily reminder" view="columns" step={5} value={reminder} onValueChange={setReminder} placeholder="No reminder" />
    </div>
  );
}
