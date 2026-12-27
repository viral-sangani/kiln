"use client";

import { Button, TextShimmer } from "@kilnui/react/porcelain";
import { Check, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";

/* Text shimmer: the status line of an assistant planning tonight's targets, shimmering while it works. */
const STEPS = ["Reading the cloud forecast", "Checking what is above the trees", "Ordering targets by height"];

export default function TextShimmerDemo() {
  const [step, setStep] = useState(0);
  const done = step >= STEPS.length;
  useEffect(() => {
    if (done) return;
    const id = setTimeout(() => setStep((s) => s + 1), 1300);
    return () => clearTimeout(id);
  }, [step, done]);
  return (
    <div className="flex w-full max-w-xs flex-col gap-3 rounded-panel bg-panel p-5 shadow-resting">
      <div className="flex items-center gap-2">
        {done ? <Check size={16} className="text-positive" aria-hidden /> : <Sparkles size={16} className="text-ai" aria-hidden />}
        <TextShimmer text={done ? "Plan ready: 6 targets" : STEPS[step]!} active={!done} className="text-body font-medium leading-5" />
      </div>
      <p className="text-label leading-5 text-ink-muted">{done ? "Starting with Jupiter at 21:10." : "This takes a few seconds."}</p>
      <Button size="sm" variant="secondary" className="self-start" disabled={!done} onClick={() => setStep(0)}>
        Plan again
      </Button>
    </div>
  );
}
