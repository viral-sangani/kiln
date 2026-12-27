"use client";

import { Button, TextMorph } from "@kilnui/react/porcelain";
import { useEffect, useState } from "react";

/* Text morph: the dome control's label and status morph from one word to the next as the roof opens. */
const STEPS = {
  closed: { status: "Closed", action: "Open the dome" },
  opening: { status: "Opening", action: "Opening the dome" },
  open: { status: "Open to the south", action: "Close the dome" },
} as const;
type Step = keyof typeof STEPS;

export default function TextMorphDemo() {
  const [step, setStep] = useState<Step>("closed");
  useEffect(() => {
    if (step !== "opening") return;
    const id = setTimeout(() => setStep("open"), 1400);
    return () => clearTimeout(id);
  }, [step]);
  return (
    <div className="flex w-full max-w-xs flex-col gap-4 rounded-panel bg-panel p-5 shadow-resting">
      <div>
        <p className="text-body font-medium leading-5 text-ink">Main dome</p>
        <p className="text-label leading-5 text-ink-muted">
          Roof: <TextMorph text={STEPS[step].status} className="font-medium text-ink" />
        </p>
      </div>
      <Button size="sm" className="self-start" disabled={step === "opening"} onClick={() => setStep(step === "open" ? "closed" : "opening")}>
        <TextMorph text={STEPS[step].action} />
      </Button>
    </div>
  );
}
