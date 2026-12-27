"use client";

import { Button, Confetti } from "@kiln/ui/porcelain";
import { PartyPopper } from "lucide-react";
import { useState } from "react";

// ─── Confetti ───────────────────────────────────────────────────────────────────────────────────
export default function ConfettiDemo() {
  // Each counter fires its confetti when it goes up, so nothing falls until a button is pressed.
  const [burst, setBurst] = useState(0);
  const [cannons, setCannons] = useState(0);
  return (
    // `contained` keeps the pieces inside this positioned box instead of over the whole page.
    <div className="relative flex min-h-56 w-full flex-col items-center justify-center gap-4 overflow-hidden rounded-panel bg-inset p-6 text-center">
      <div>
        <p className="text-lead font-medium leading-6 text-ink">Invoice INV-2048 is paid</p>
        <p className="mt-1 text-body leading-5 text-ink-muted">$2,400.00 received from Larkfield Studio.</p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Confetti fire={burst} contained>
          <Button leadingIcon={<PartyPopper />} onClick={() => setBurst((n) => n + 1)}>
            Celebrate
          </Button>
        </Confetti>
        <Button variant="secondary" onClick={() => setCannons((n) => n + 1)}>
          Fire cannons
        </Button>
      </div>
      <Confetti fire={cannons} mode="cannons" contained />
    </div>
  );
}
