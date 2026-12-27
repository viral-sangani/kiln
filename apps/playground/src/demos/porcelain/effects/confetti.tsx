"use client";

import { Button, Confetti } from "@kilnui/react/porcelain";
import { Check, Ticket } from "lucide-react";
import { useState } from "react";

/* Confetti: a burst from the button that books the seats, kept inside the booking card. */
export default function ConfettiDemo() {
  // Confetti fires each time this goes up, so nothing falls until the booking goes through.
  const [booked, setBooked] = useState(0);
  return (
    // `contained` keeps the pieces inside this positioned card instead of over the whole page.
    <div className="relative flex w-full max-w-sm flex-col gap-4 overflow-hidden rounded-panel bg-panel p-5 shadow-resting">
      <div>
        <p className="text-caption font-medium uppercase leading-4 tracking-wide text-ink-muted">Open night · Saturday 14 March</p>
        <p className="mt-1 text-lead font-medium leading-6 text-ink">Saturn at the 40 cm telescope</p>
        <p className="mt-1 text-body leading-5 text-ink-muted">Doors at 20:30. Two seats, £16 in total.</p>
      </div>
      <Confetti fire={booked} contained>
        <Button className="w-full" leadingIcon={booked ? <Check /> : <Ticket />} disabled={booked > 0} onClick={() => setBooked((n) => n + 1)}>
          {booked ? "Seats booked" : "Book 2 seats"}
        </Button>
      </Confetti>
    </div>
  );
}
