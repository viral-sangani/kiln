"use client";

import { Button, MessageStatus, type MessageStatusValue } from "@kilnui/react/porcelain";
import { useEffect, useState } from "react";

// ─── Message status ─────────────────────────────────────────────────────────────────────────────
const STEPS: MessageStatusValue[] = ["sending", "sent", "delivered", "read"];

export default function MessageStatusDemo() {
  const [step, setStep] = useState(0);
  // The message moves along on its own, as it would with a real chat backend.
  useEffect(() => {
    if (step >= STEPS.length - 1) return;
    const id = setTimeout(() => setStep((current) => current + 1), 1200);
    return () => clearTimeout(id);
  }, [step]);
  return (
    <div className="flex w-full max-w-sm flex-col gap-3 rounded-panel bg-panel p-4 shadow-resting">
      <div className="flex flex-col items-end gap-1">
        <p className="max-w-[85%] rounded-panel bg-inset px-3.5 py-2 text-body leading-5 text-ink">Running ten minutes late, save me a seat by the window?</p>
        <div className="flex items-center gap-1.5 text-caption leading-4 text-ink-muted">
          <span>9:41</span>
          <MessageStatus status={STEPS[step]!} showLabel />
        </div>
      </div>
      <Button size="sm" variant="ghost" className="self-start" onClick={() => setStep(0)}>
        Send again
      </Button>
    </div>
  );
}
