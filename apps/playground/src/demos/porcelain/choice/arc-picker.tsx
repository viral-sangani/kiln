"use client";

import { useState } from "react";
import { ArcPicker, Button, type ArcPickerOption } from "@kilnui/react/porcelain";

/* Arc picker: a table booking's party size on a dial; groups over eight call the restaurant instead. */
const PARTY_SIZES: ArcPickerOption[] = Array.from({ length: 10 }, (_, i) => ({
  value: String(i + 1),
  label: `${i + 1} ${i === 0 ? "guest" : "guests"}`,
  disabled: i + 1 > 8,
}));

export default function ArcPickerDemo() {
  const [guests, setGuests] = useState("2");
  return (
    <div className="grid w-full max-w-md grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
      <ArcPicker aria-label="Party size" options={PARTY_SIZES} value={guests} onValueChange={setGuests} name="guests" radius={240} visibleCount={5} />
      <div className="flex flex-col items-end gap-3 text-right">
        <p className="text-label leading-5 text-ink-muted">
          Friday, 8:00 pm
          <br />
          <span className="font-medium text-ink">Table for {guests}</span>
        </p>
        <Button size="sm">Reserve</Button>
      </div>
    </div>
  );
}
