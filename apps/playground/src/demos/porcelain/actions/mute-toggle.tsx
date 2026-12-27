"use client";

import { MuteToggle } from "@kiln/ui/porcelain";
import { useState } from "react";

// ─── Mute toggle ────────────────────────────────────────────────────────────────────────────────
export default function MuteToggleDemo() {
  const [muted, setMuted] = useState(false);
  return (
    <div className="flex items-center gap-3 rounded-full bg-panel py-1.5 pr-4 pl-1.5 shadow-resting">
      <MuteToggle muted={muted} onMutedChange={setMuted} aria-label="Mute preview" />
      <span className="text-body leading-5 text-ink">{muted ? "Preview muted" : "Preview sound on"}</span>
    </div>
  );
}
