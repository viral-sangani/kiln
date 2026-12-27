"use client";

import { SlideToConfirm } from "@kiln/ui/porcelain";
import { useState } from "react";

export default function SlideToConfirmDemo() {
  const [paid, setPaid] = useState(0);
  return (
    <div className="flex flex-col items-center gap-3">
      <SlideToConfirm label="Slide to pay $48.00" completeLabel="Paid" onComplete={() => setPaid((n) => n + 1)} />
      <p className="text-caption text-ink-muted">{paid === 0 ? "No payments yet" : `${paid} payment${paid === 1 ? "" : "s"} sent`}</p>
    </div>
  );
}
