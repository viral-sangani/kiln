"use client";

import { Button, HoldToConfirm } from "@kilnui/react/porcelain";
import { useState } from "react";

export default function HoldToConfirmDemo() {
  const [cleared, setCleared] = useState(false);
  return (
    <div className="flex w-full max-w-xs flex-col gap-3 rounded-panel bg-panel p-4 shadow-resting">
      <div>
        <p className="text-body font-medium text-ink">Shopping list</p>
        <p className="text-caption text-ink-muted">{cleared ? "Empty. Add ingredients from any recipe." : "23 items from 4 recipes"}</p>
      </div>
      <div className="flex items-center justify-between gap-2">
        <HoldToConfirm label="Hold to clear list" holdingLabel="Keep holding" confirmedLabel="List cleared" tone="danger" confirmed={cleared} onConfirmedChange={setCleared} />
        <Button size="sm" variant="ghost" disabled={!cleared} onClick={() => setCleared(false)}>
          Undo
        </Button>
      </div>
    </div>
  );
}
