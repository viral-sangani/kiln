"use client";

import { Button, RollingNumber } from "@kiln/ui/porcelain";
import { ArrowDownLeft, ArrowUpRight, Eye } from "lucide-react";
import { useState } from "react";
import { IconButton } from "@kiln/ui/porcelain";
import { EyeOff } from "lucide-react";

/** The card most of these demos sit on, the way they would in an app. */
const panel = "w-full rounded-panel bg-panel p-4 shadow-resting";

// ─── Rolling number: the seed library fund, overdue packets and the plant fair gate ────────────
export default function RollingNumberDemo() {
  // Whole cents, so every sum stays exact.
  const [balance, setBalance] = useState(84_215);
  const [hidden, setHidden] = useState(false);
  const [tickets, setTickets] = useState(17);
  const [visitors, setVisitors] = useState(1_386);
  return (
    <div className={`${panel} flex flex-col gap-5`}>
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-1">
          <p className="text-label leading-5 text-ink-muted">Seed library fund</p>
          <IconButton
            size="xs"
            variant="ghost"
            aria-label={hidden ? "Show the fund" : "Hide the fund"}
            aria-pressed={hidden}
            onClick={() => setHidden((h) => !h)}
          >
            {hidden ? <EyeOff /> : <Eye />}
          </IconButton>
        </div>
        {/* Masked, the digits turn to dots and the chip hides; screen readers hear the mask label instead. */}
        <RollingNumber value={balance / 100} currency="GBP" locale="en-GB" label="Seed library fund" masked={hidden} maskLabel="Fund hidden" />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" leadingIcon={<ArrowDownLeft />} onClick={() => setBalance((b) => b + 2_500)}>
            Donation of £25.00
          </Button>
          <Button size="sm" variant="secondary" leadingIcon={<ArrowUpRight />} disabled={balance < 1_240} onClick={() => setBalance((b) => b - 1_240)}>
            Envelopes, £12.40
          </Button>
        </div>
      </div>
      <div className="flex flex-col gap-1 border-t border-line pt-4">
        <p className="text-label leading-5 text-ink-muted">Packets overdue</p>
        {/* Fewer overdue packets is the good news here, so a drop shows green. */}
        <RollingNumber
          value={tickets}
          size="md"
          format={(v) => Math.round(v).toLocaleString("en-US")}
          goodDirection="down"
          label="Packets overdue"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="xs" variant="secondary" disabled={tickets === 0} onClick={() => setTickets((t) => Math.max(0, t - 3))}>
            3 come back
          </Button>
          <Button size="xs" variant="ghost" onClick={() => setTickets((t) => t + 1)}>
            1 more late
          </Button>
        </div>
      </div>
      <div className="flex flex-col gap-1 border-t border-line pt-4">
        <p className="text-label leading-5 text-ink-muted">At the spring plant fair now</p>
        {/* Each digit rolls on its own reel, the first time in view and on every change after. */}
        <RollingNumber
          value={visitors}
          size="md"
          animation="roll"
          startOnView
          delta={false}
          announce={false}
          format={(v) => Math.round(v).toLocaleString("en-US")}
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="xs" variant="secondary" onClick={() => setVisitors((v) => v + 38)}>
            A coach of 38 arrives
          </Button>
          <Button size="xs" variant="ghost" disabled={visitors < 90} onClick={() => setVisitors((v) => v - 90)}>
            90 head home
          </Button>
        </div>
      </div>
    </div>
  );
}
