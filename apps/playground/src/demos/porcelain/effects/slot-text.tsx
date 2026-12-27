"use client";

import { useState } from "react";
import { Button, SegmentedControl } from "@kiln/ui/porcelain";
import { SlotText } from "@kiln/ui/porcelain";
import { Rocket } from "lucide-react";

const tile = "w-full rounded-panel bg-panel p-5 shadow-resting";

// ─── Slot text ──────────────────────────────────────────────────────────────────────────────────
const PRICES = { monthly: 24, yearly: 19 };

const LAUNCH_STATES = ["Ready", "Launching", "Live"];

const formatPrice = (n: number) => `$${n}`;

export default function SlotTextDemo() {
  const [period, setPeriod] = useState<"monthly" | "yearly">("monthly");
  const [launch, setLaunch] = useState(0);
  const [visitors, setVisitors] = useState(12_480);
  return (
    <div className={`${tile} flex flex-col gap-5`}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-label leading-5 text-ink-muted">Team plan</p>
          <p className="flex items-baseline gap-1 text-ink">
            <SlotText value={PRICES[period]} format={formatPrice} announce className="text-display font-semibold" />
            <span className="text-body leading-5 text-ink-muted">per seat / month</span>
          </p>
        </div>
        <SegmentedControl
          size="sm"
          aria-label="Billing period"
          value={period}
          onValueChange={(v) => setPeriod(v as "monthly" | "yearly")}
          options={[
            { value: "monthly", label: "Monthly" },
            { value: "yearly", label: "Yearly" },
          ]}
        />
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line pt-4">
        <p className="text-body leading-6 text-ink-muted">
          Visitors today: <SlotText value={visitors} className="font-medium text-ink" />
        </p>
        <Button size="xs" variant="secondary" onClick={() => setVisitors((v) => v + 137)}>
          Refresh
        </Button>
        <p className="text-body leading-6 text-ink-muted">
          Status: <SlotText value={LAUNCH_STATES[launch]!} effect="cascade" className="font-medium text-ink" />
        </p>
        <Button size="xs" variant="ghost" leadingIcon={<Rocket />} onClick={() => setLaunch((l) => (l + 1) % LAUNCH_STATES.length)}>
          Next step
        </Button>
      </div>
    </div>
  );
}
