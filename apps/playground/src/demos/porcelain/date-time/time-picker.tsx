"use client";

import { TimePicker } from "@kilnui/react/porcelain";
import { useState } from "react";

/* Time picker: a ferry from the timetable, and a start time typed straight in. */
const FULL_SAILINGS = ["11:30", "12:00", "15:30"];

export default function TimePickerDemo() {
  const [ferry, setFerry] = useState<string | null>("10:30");
  const [setOff, setSetOff] = useState<string | null>("06:45");
  return (
    <div className="flex w-full max-w-xs flex-col gap-4">
      <TimePicker
        label="Ferry back to Portree"
        hint="Every half hour, 8 AM to 6 PM. Struck-out sailings are full."
        value={ferry}
        onValueChange={setFerry}
        step={30}
        min="08:00"
        max="18:00"
        isTimeDisabled={(time) => FULL_SAILINGS.includes(time)}
        name="ferry"
      />
      <TimePicker
        label="Leave the hut"
        hint="Type it, or open the list. Before 10 AM to reach the pass by noon."
        typeable
        value={setOff}
        onValueChange={setSetOff}
        step={15}
        min="05:00"
        max="10:00"
        name="setOff"
      />
    </div>
  );
}
