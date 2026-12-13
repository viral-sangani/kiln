/* The same scene as Kiln's rolling-number demo, built from the UI Stacks original.
 * Left out, as the original has no equivalent: masking the figure and rolling digit reels. */
import { Button } from "../components/actions/button";
import { RollingNumber } from "../components/data-display/rolling-number";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { useState } from "react";

/** The card most of these demos sit on, the way they would in an app. */
const panel = "w-full rounded-[20px] bg-surface p-4 shadow-[var(--shadow-card)]";

// ─── Rolling number ─────────────────────────────────────────────────────────────────────────────
export default function RollingNumberDemo() {
  // Whole cents, so every sum stays exact.
  const [balance, setBalance] = useState(1_248_035);
  const [tickets, setTickets] = useState(42);
  const [visitors, setVisitors] = useState(3_918);
  return (
    <div className={`${panel} flex flex-col gap-5`}>
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-1">
          <p className="text-[13px] leading-5 text-fg-muted">Available balance</p>
        </div>
        <RollingNumber value={balance / 100} label="Available balance" />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" leadingIcon={<ArrowDownLeft />} onClick={() => setBalance((b) => b + 128_460)}>
            Receive $1,284.60
          </Button>
          <Button size="sm" variant="secondary" leadingIcon={<ArrowUpRight />} disabled={balance < 48_000} onClick={() => setBalance((b) => b - 48_000)}>
            Pay $480.00
          </Button>
        </div>
      </div>
      <div className="flex flex-col gap-1 border-t border-border pt-4">
        <p className="text-[13px] leading-5 text-fg-muted">Open support tickets</p>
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
      <div className="flex flex-col gap-1 border-t border-border pt-4">
        <p className="text-[13px] leading-5 text-fg-muted">Visitors right now</p>
        <RollingNumber
          value={visitors}
          size="md"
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
