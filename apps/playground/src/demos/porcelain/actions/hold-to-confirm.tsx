"use client";

import { Button, HoldToConfirm } from "@kiln/ui/porcelain";
import { Send } from "lucide-react";
import { useState } from "react";

export default function HoldToConfirmDemo() {
  const [deleted, setDeleted] = useState(false);
  return (
    <div className="flex flex-col items-center gap-3">
      <HoldToConfirm label="Hold to delete project" holdingLabel="Keep holding" confirmedLabel="Project deleted" tone="danger" confirmed={deleted} onConfirmedChange={setDeleted} />
      <HoldToConfirm label="Hold to publish" confirmedLabel="Published" icon={<Send />} direction="vertical" duration={900} />
      <Button size="sm" variant="ghost" disabled={!deleted} onClick={() => setDeleted(false)}>
        Reset
      </Button>
    </div>
  );
}
