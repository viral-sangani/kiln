"use client";

import { Button, RollingNumber } from "@kiln/ui/porcelain";
import { ArrowDownLeft, ArrowUpRight, Eye } from "lucide-react";
import { useState } from "react";
import { IconButton } from "@kiln/ui/porcelain";
import { EyeOff } from "lucide-react";

/** The card most of these demos sit on, the way they would in an app. */
const panel = "w-full rounded-panel bg-panel p-4 shadow-resting";

// ─── Rolling number ─────────────────────────────────────────────────────────────────────────────
export default function RollingNumberDemo() {
  // Whole cents, so every sum stays exact.
  const [balance, setBalance] = useState(1_248_035);
  const [hidden, setHidden] = useState(false);
  const [tickets, setTickets] = useState(42);
  const [visitors, setVisitors] = useState(3_918);
  return (
    <div className={`${panel} flex flex-col gap-5`}>
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-1">
          <p className="text-label leading-5 text-ink-muted">Available balance</p>
          <IconButton
            size="xs"
            variant="ghost"
            aria-label={hidden ? "Show balance" : "Hide balance"}
            aria-pressed={hidden}
            onClick={() => setHidden((h) => !h)}
          >
            {hidden ? <EyeOff /> : <Eye />}
          </IconButton>
        </div>
        {/* Masked, the digits turn to dots and the chip hides; screen readers hear the mask label instead. */}
        <RollingNumber value={balance / 100} label="Available balance" masked={hidden} maskLabel="Balance hidden" />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" leadingIcon={<ArrowDownLeft />} onClick={() => setBalance((b) => b + 128_460)}>
            Receive $1,284.60
          </Button>
          <Button size="sm" variant="secondary" leadingIcon={<ArrowUpRight />} disabled={balance < 48_000} onClick={() => setBalance((b) => b - 48_000)}>
            Pay $480.00
          </Button>
        </div>
      </div>
      <div className="flex flex-col gap-1 border-t border-line pt-4">
        <p className="text-label leading-5 text-ink-muted">Open support tickets</p>
        {/* Fewer tickets is the good news here, so a drop shows green. */}
        <RollingNumber
          value={tickets}
          size="md"
          format={(v) => Math.round(v).toLocaleString("en-US")}
          goodDirection="down"
          label="Open support tickets"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="xs" variant="secondary" disabled={tickets === 0} onClick={() => setTickets((t) => Math.max(0, t - 5))}>
            Resolve 5
          </Button>
          <Button size="xs" variant="ghost" onClick={() => setTickets((t) => t + 2)}>
            2 new tickets
          </Button>
        </div>
      </div>
      <div className="flex flex-col gap-1 border-t border-line pt-4">
        <p className="text-label leading-5 text-ink-muted">Visitors right now</p>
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
          <Button size="xs" variant="secondary" onClick={() => setVisitors((v) => v + 47)}>
            47 arrive
          </Button>
          <Button size="xs" variant="ghost" disabled={visitors < 120} onClick={() => setVisitors((v) => v - 120)}>
            120 leave
          </Button>
        </div>
      </div>
    </div>
  );
}
