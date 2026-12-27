"use client";

import { useEffect, useState } from "react";
import { Button } from "@kiln/ui/porcelain";
import { TextMorph } from "@kiln/ui/porcelain";
import { Check, Send } from "lucide-react";

const tile = "w-full rounded-panel bg-panel p-5 shadow-resting";

// ─── Text morph ─────────────────────────────────────────────────────────────────────────────────
const PUBLISH_LABELS = { draft: "Publish", busy: "Publishing", done: "Published" } as const;

export default function TextMorphDemo() {
  const [step, setStep] = useState<keyof typeof PUBLISH_LABELS>("draft");
  useEffect(() => {
    if (step !== "busy") return;
    const id = window.setTimeout(() => setStep("done"), 1400);
    return () => window.clearTimeout(id);
  }, [step]);
  return (
    <div className={`${tile} flex flex-col gap-4`}>
      <div>
        <p className="text-body font-medium leading-5 text-ink">Pricing page refresh</p>
        <p className="text-label leading-5 text-ink-muted">
          Status: <TextMorph text={step === "draft" ? "Draft" : step === "busy" ? "Going live" : "Live"} className="font-medium text-ink" />
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" leadingIcon={step === "done" ? <Check /> : <Send />} disabled={step === "busy"} onClick={() => setStep(step === "done" ? "draft" : "busy")}>
          <TextMorph text={step === "done" ? "Unpublish" : PUBLISH_LABELS[step]} />
        </Button>
      </div>
    </div>
  );
}
