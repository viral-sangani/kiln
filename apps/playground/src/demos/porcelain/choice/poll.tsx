"use client";

import { Poll, type PollOption } from "@kilnui/react/porcelain";
import { useState } from "react";

// ─── Poll ───────────────────────────────────────────────────────────────────────────────────────
const OFFSITE_OPTIONS: PollOption[] = [
  { id: "lisbon", label: "Lisbon", votes: 18 },
  { id: "kyoto", label: "Kyoto", votes: 11 },
  { id: "oaxaca", label: "Oaxaca", votes: 7 },
  { id: "tromso", label: "Tromsø", votes: 4 },
];

export default function PollDemo() {
  const [vote, setVote] = useState<string | null>(null);
  return (
    <div className="w-full max-w-sm rounded-panel bg-panel p-4 shadow-resting">
      <Poll question="Where should the spring offsite be?" caption="Closes Friday" options={OFFSITE_OPTIONS} value={vote} onValueChange={setVote} />
    </div>
  );
}
