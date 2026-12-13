/* The same scene as Kiln's confetti demo, built from the UI Stacks original. */
import { Button } from "../components/actions/button";
import { Confetti } from "../components/effects/confetti";
import { PartyPopper } from "lucide-react";
import { useState } from "react";

// ─── Confetti ───────────────────────────────────────────────────────────────────────────────────
export default function ConfettiDemo() {
  // Each counter fires its confetti when it goes up, so nothing falls until a button is pressed.
  const [burst, setBurst] = useState(0);
  const [cannons, setCannons] = useState(0);
  return (
    // `contained` keeps the pieces inside this positioned box instead of over the whole page.
    <div className="relative flex min-h-56 w-full flex-col items-center justify-center gap-4 overflow-hidden rounded-[20px] bg-subtle p-6 text-center">
      <div>
        <p className="text-[16px] font-medium leading-6 text-fg">Invoice INV-2048 is paid</p>
        <p className="mt-1 text-[14px] leading-5 text-fg-muted">$2,400.00 received from Larkfield Studio.</p>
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
