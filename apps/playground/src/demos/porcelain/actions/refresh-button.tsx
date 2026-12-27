"use client";

import { RefreshButton } from "@kilnui/react/porcelain";
import { useState } from "react";

// Stands in for a network call in these examples.
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const ROUNDS = [
  ["Blood oranges", "Purple sprouting broccoli", "Forced rhubarb"],
  ["Wild garlic", "Jersey Royals", "Forced rhubarb"],
];

export default function RefreshButtonDemo() {
  const [round, setRound] = useState(0);
  const [updated, setUpdated] = useState("Updated 12 minutes ago");
  return (
    <div className="w-full max-w-xs rounded-panel bg-panel px-4 py-3 shadow-resting">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-body font-medium leading-5 text-ink">In season at your market</p>
          <p className="text-caption text-ink-muted">{updated}</p>
        </div>
        <RefreshButton
          variant="ghost"
          size="sm"
          aria-label="Refresh what’s in season"
          onRefresh={async () => {
            await wait(1200);
            setRound((r) => (r + 1) % ROUNDS.length);
            setUpdated("Updated just now");
          }}
        />
      </div>
      <ul className="mt-2 flex flex-col gap-1">
        {ROUNDS[round].map((item) => (
          <li key={item} className="text-label text-ink">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
