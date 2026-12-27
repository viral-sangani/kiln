"use client";

import { Button, WaveReveal } from "@kilnui/react/porcelain";
import { Check, CreditCard } from "lucide-react";
import { useState } from "react";

/* Wave reveal: paying for tickets, where a wave from the Pay button carries in the confirmation. */
export default function WaveRevealDemo() {
  const [paid, setPaid] = useState(false);
  return (
    <WaveReveal
      revealed={paid}
      className="w-full max-w-sm rounded-panel bg-panel shadow-resting"
      revealedContent={
        <div className="flex min-h-64 flex-col items-center justify-center gap-3 p-6 text-center">
          <span className="grid size-10 place-items-center rounded-full bg-positive-wash text-positive-ink" aria-hidden>
            <Check size={20} />
          </span>
          <div>
            <p className="text-lead font-medium leading-6 text-ink">You&rsquo;re booked for Friday</p>
            <p className="mt-1 text-body leading-5 text-ink-muted">Two seats at 20:30. Your tickets are in your email.</p>
          </div>
          <Button size="sm" variant="secondary" onClick={() => setPaid(false)}>
            Done
          </Button>
        </div>
      }
    >
      <div className="flex min-h-64 flex-col justify-between gap-4 p-6">
        <div>
          <p className="text-label leading-5 text-ink-muted">Your booking</p>
          <div className="mt-3 flex items-center justify-between text-body leading-5 text-ink">
            <span>Open night, 2 adults</span>
            <span className="tabular-nums">£16.00</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-label leading-5 text-ink-muted">
            <span>Friday 13 March, 20:30</span>
            <span>Main dome</span>
          </div>
        </div>
        <Button leadingIcon={<CreditCard />} onClick={() => setPaid(true)} className="self-stretch">
          Pay £16.00
        </Button>
      </div>
    </WaveReveal>
  );
}
