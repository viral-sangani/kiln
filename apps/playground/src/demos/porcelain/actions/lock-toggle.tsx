"use client";

import { LockToggle } from "@kiln/ui/porcelain";
import { useState } from "react";

// ─── Lock toggle ────────────────────────────────────────────────────────────────────────────────
export default function LockToggleDemo() {
  const [locked, setLocked] = useState(true);
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center gap-2">
        <LockToggle locked={locked} onLockedChange={setLocked} label="Lock budget" lockedLabel="Budget locked" unlockedLabel="Budget unlocked" />
        <LockToggle showLabel={false} variant="ghost" defaultLocked={false} label="Lock aspect ratio" />
      </div>
      <p className="text-caption text-ink-muted">{locked ? "Only owners can edit the budget" : "Everyone on the team can edit"}</p>
    </div>
  );
}
