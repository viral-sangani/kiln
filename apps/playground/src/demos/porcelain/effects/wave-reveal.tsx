"use client";

import { useState } from "react";
import { Button } from "@kiln/ui/porcelain";
import { WaveReveal } from "@kiln/ui/porcelain";
import { Check, CreditCard } from "lucide-react";

// ─── Wave reveal ────────────────────────────────────────────────────────────────────────────────
export default function WaveRevealDemo() {
  const [paid, setPaid] = useState(false);
  return (
    <WaveReveal
      revealed={paid}
      className="w-full rounded-panel bg-panel shadow-resting"
      revealedContent={
        <div className="flex min-h-64 flex-col items-center justify-center gap-3 p-6 text-center">
          <span className="grid size-10 place-items-center rounded-full bg-positive-wash text-positive-ink" aria-hidden>
            <Check size={20} />
          </span>
          <div>
            <p className="text-lead font-medium leading-6 text-ink">Payment received</p>
            <p className="mt-1 text-body leading-5 text-ink-muted">$48.00 to Larkspur Studio. A receipt is on its way.</p>
          </div>
          <Button size="sm" variant="secondary" onClick={() => setPaid(false)}>
            Done
          </Button>
        </div>
      }
    >
      <div className="flex min-h-64 flex-col justify-between gap-4 p-6">
        <div>
          <p className="text-label leading-5 text-ink-muted">Order summary</p>
          <div className="mt-3 flex items-center justify-between text-body leading-5 text-ink">
            <span>Brand workshop, 2 seats</span>
            <span className="tabular-nums">$48.00</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-label leading-5 text-ink-muted">
            <span>Card ending 4242</span>
            <span>Visa</span>
          </div>
        </div>
        <Button leadingIcon={<CreditCard />} onClick={() => setPaid(true)} className="self-stretch">
          Pay $48.00
        </Button>
      </div>
    </WaveReveal>
  );
}
