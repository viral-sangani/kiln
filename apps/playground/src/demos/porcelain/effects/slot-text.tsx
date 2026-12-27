"use client";

import { Button, SegmentedControl, SlotText } from "@kilnui/react/porcelain";
import { RefreshCw } from "lucide-react";
import { useState } from "react";

/* Slot text: a ticket price that spins to its new value, and a dome status that rolls letter by letter. */
const PRICES = { adult: 8, child: 4, member: 0 } as const;
type Visitor = keyof typeof PRICES;
const DOME = ["Closed", "Opening", "Open"];

const pounds = (n: number) => (n === 0 ? "Free" : `£${n}`);

export default function SlotTextDemo() {
  const [visitor, setVisitor] = useState<Visitor>("adult");
  const [dome, setDome] = useState(0);
  const [seats, setSeats] = useState(38);
  return (
    <div className="flex w-full max-w-md flex-col gap-5 rounded-panel bg-panel p-5 shadow-resting">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-label leading-5 text-ink-muted">Friday open night</p>
          <p className="flex items-baseline gap-1.5 text-ink">
            <SlotText value={PRICES[visitor]} format={pounds} announce className="text-display font-semibold" />
            <span className="text-body leading-5 text-ink-muted">a seat</span>
          </p>
        </div>
        <SegmentedControl
          size="sm"
          aria-label="Ticket"
          value={visitor}
          onValueChange={(v) => setVisitor(v as Visitor)}
          options={[
            { value: "adult", label: "Adult" },
            { value: "child", label: "Child" },
            { value: "member", label: "Member" },
          ]}
        />
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-line pt-4 text-body leading-6 text-ink-muted">
        <p>
          Seats left: <SlotText value={seats} className="font-medium text-ink" />
        </p>
        <Button size="xs" variant="secondary" leadingIcon={<RefreshCw />} onClick={() => setSeats((s) => Math.max(0, s - 3))}>
          Refresh
        </Button>
        <p>
          Dome: <SlotText value={DOME[dome]!} effect="cascade" className="font-medium text-ink" />
        </p>
        <Button size="xs" variant="ghost" onClick={() => setDome((d) => (d + 1) % DOME.length)}>
          Next
        </Button>
      </div>
    </div>
  );
}
