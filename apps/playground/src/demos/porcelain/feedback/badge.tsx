"use client";

import { Badge, Button, type BadgeTone } from "@kiln/ui/porcelain";
import { useEffect, useState } from "react";

/** The card most of these demos sit on, the way they would in an app. */
const card = "w-full rounded-panel bg-panel shadow-resting";

const panel = `${card} p-4`;

// ─── Badge ──────────────────────────────────────────────────────────────────────────────────────
const INVOICES: { client: string; number: string; amount: string; status: string; tone: BadgeTone }[] = [
  { client: "Halden Studio", number: "INV-2041", amount: "$1,250.00", status: "Paid", tone: "success" },
  { client: "Fernhill Bakery", number: "INV-2042", amount: "$480.00", status: "Due in 3 days", tone: "warning" },
  { client: "Quill & Ink Co.", number: "INV-2038", amount: "$2,175.50", status: "Overdue", tone: "danger" },
  { client: "Brightwater Clinic", number: "INV-2043", amount: "$960.00", status: "Draft", tone: "neutral" },
];

type SyncState = "idle" | "syncing" | "synced";

const SYNC: Record<SyncState, { tone: BadgeTone; label: string }> = {
  idle: { tone: "neutral", label: "Synced 2 h ago" },
  syncing: { tone: "accent", label: "Syncing" },
  synced: { tone: "success", label: "Synced just now" },
};

export default function BadgeDemo() {
  const [sync, setSync] = useState<SyncState>("idle");
  useEffect(() => {
    if (sync !== "syncing") return;
    const id = setTimeout(() => setSync("synced"), 1400);
    return () => clearTimeout(id);
  }, [sync]);

  return (
    <div className={panel}>
      <div className="flex items-center gap-2">
        <p className="text-body font-medium leading-5 text-ink">Invoices</p>
        <Badge tone="accent" variant="solid" size="sm">
          2 unpaid
        </Badge>
      </div>
      <ul className="mt-2 divide-y divide-line">
        {INVOICES.map((inv) => (
          <li key={inv.number} className="flex items-center gap-3 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-body leading-5 text-ink">{inv.client}</p>
              <p className="text-caption leading-4 tabular-nums text-ink-muted">{inv.number}</p>
            </div>
            <span className="text-body leading-5 tabular-nums text-ink">{inv.amount}</span>
            {/* A draft is not a payment state yet, so it gets the quieter outline. */}
            {/* Overdue pulses: it is the one that needs someone now. */}
            <Badge tone={inv.tone} variant={inv.tone === "neutral" ? "outline" : "soft"} dot={inv.tone !== "neutral"} pulse={inv.status === "Overdue"}>
              {inv.status}
            </Badge>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="text-label leading-5 text-ink-muted">Bank feed</span>
          <Badge tone="pro" size="sm">
            Pro
          </Badge>
          {/* A dot at rest, a spinner while it works, and the tone's own check once it lands. */}
          <Badge live tone={SYNC[sync].tone} dot={sync === "idle"} loading={sync === "syncing"} statusIcon={sync === "synced"}>
            {SYNC[sync].label}
          </Badge>
        </div>
        <Button size="xs" variant="secondary" loading={sync === "syncing"} onClick={() => setSync("syncing")}>
          Sync now
        </Button>
      </div>
    </div>
  );
}
