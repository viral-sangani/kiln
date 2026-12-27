"use client";

import { Badge, Button, type BadgeTone } from "@kilnui/react/porcelain";
import { useEffect, useState } from "react";

/** The card most of these demos sit on, the way they would in an app. */
const card = "w-full rounded-panel bg-panel shadow-resting";

const panel = `${card} p-4`;

// Saturday's orders at the bakery, each with where it stands.
const ORDERS: { name: string; number: string; total: string; status: string; tone: BadgeTone }[] = [
  { name: "Ruth Abbott", number: "Order 214", total: "£9.40", status: "Ready", tone: "success" },
  { name: "The Corner Café", number: "Order 209", total: "£42.00", status: "In the oven", tone: "warning" },
  { name: "Joe Marsh", number: "Order 203", total: "£6.80", status: "Not paid", tone: "danger" },
  { name: "Frank Elliott", number: "Phone order", total: "£3.20", status: "Draft", tone: "neutral" },
];

type SyncState = "idle" | "syncing" | "synced";

const SYNC: Record<SyncState, { tone: BadgeTone; label: string }> = {
  idle: { tone: "neutral", label: "Updated 2 h ago" },
  syncing: { tone: "accent", label: "Updating" },
  synced: { tone: "success", label: "Updated just now" },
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
        <p className="text-body font-medium leading-5 text-ink">Saturday</p>
        <Badge tone="accent" variant="solid" size="sm">
          1 unpaid
        </Badge>
      </div>
      <ul className="mt-2 divide-y divide-line">
        {ORDERS.map((order) => (
          <li key={order.name} className="flex items-center gap-3 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-body leading-5 text-ink">{order.name}</p>
              <p className="text-caption leading-4 tabular-nums text-ink-muted">{order.number}</p>
            </div>
            <span className="text-body leading-5 tabular-nums text-ink">{order.total}</span>
            {/* A draft is not an order yet, so it gets the quieter outline. */}
            {/* Not paid pulses: it is the one that needs someone now. */}
            <Badge tone={order.tone} variant={order.tone === "neutral" ? "outline" : "soft"} dot={order.tone !== "neutral"} pulse={order.status === "Not paid"}>
              {order.status}
            </Badge>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="text-label leading-5 text-ink-muted">Card reader</span>
          <Badge tone="pro" size="sm">
            New
          </Badge>
          {/* A dot at rest, a spinner while it works, and the tone's own check once it lands. */}
          <Badge live tone={SYNC[sync].tone} dot={sync === "idle"} loading={sync === "syncing"} statusIcon={sync === "synced"}>
            {SYNC[sync].label}
          </Badge>
        </div>
        <Button size="xs" variant="secondary" loading={sync === "syncing"} onClick={() => setSync("syncing")}>
          Update now
        </Button>
      </div>
    </div>
  );
}
