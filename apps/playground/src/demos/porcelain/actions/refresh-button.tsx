"use client";

import { RefreshButton } from "@kiln/ui/porcelain";
import { useState } from "react";

// Stands in for a network call in these examples.
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// ─── Refresh button ─────────────────────────────────────────────────────────────────────────────
export default function RefreshButtonDemo() {
  const [updated, setUpdated] = useState("Updated 12 minutes ago");
  return (
    <div className="flex w-full max-w-xs items-center justify-between gap-3 rounded-panel bg-panel px-4 py-3 shadow-resting">
      <div>
        <p className="text-body font-medium leading-5 text-ink">Open invoices</p>
        <p className="text-caption text-ink-muted">{updated}</p>
      </div>
      <RefreshButton
        variant="ghost"
        size="sm"
        onRefresh={async () => {
          await wait(1200);
          setUpdated("Updated just now");
        }}
      />
    </div>
  );
}
