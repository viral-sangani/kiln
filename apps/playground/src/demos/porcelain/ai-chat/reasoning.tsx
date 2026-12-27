"use client";

import { Button } from "@kiln/ui/porcelain";
import { useState } from "react";
import { Reasoning, type ReasoningStatus } from "@kiln/ui/porcelain";
import { Brain } from "lucide-react";
import { useEffect, useRef } from "react";

/* Reasoning: the model's working, folded under "Thought for 12 s". Think again runs it for a few seconds: the label
   shimmers, then it times itself. */
const PLAN_REASONING = [
  "They need 12 seats and want the cheapest plan that covers them.",
  "Team is $8 a seat, so 12 seats come to $96 a month.",
  "Business starts at $180 with 25 seats, more than they need.",
  "Team fits, unless they need single sign-on, which only Business has.",
].join("\n");

export default function ReasoningDemo() {
  const [status, setStatus] = useState<ReasoningStatus>("done");
  const [duration, setDuration] = useState<number | undefined>(12);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const think = () => {
    setDuration(undefined);
    setStatus("thinking");
    timer.current = window.setTimeout(() => setStatus("done"), 2600);
  };
  return (
    <div className="flex w-full max-w-md flex-col items-center gap-4">
      <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
        <Reasoning status={status} duration={duration} defaultOpen>
          {PLAN_REASONING}
        </Reasoning>
        <p className="mt-3 text-body leading-6 text-ink">The Team plan fits best: 12 seats come to $96 a month.</p>
      </div>
      <Button size="sm" variant="secondary" leadingIcon={<Brain />} disabled={status === "thinking"} onClick={think}>
        Think again
      </Button>
    </div>
  );
}
