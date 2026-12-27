"use client";

import { Button, Reasoning, type ReasoningStatus } from "@kilnui/react/porcelain";
import { Brain } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/* A research assistant's working, folded under "Thought for 12 s". Think again runs it for a few seconds: the label
   shimmers, then it times itself. */
const REASONING = [
  "The question is how much honey one hive makes in a year.",
  "Yields vary a lot with climate and forage: 10 to 30 kg is a common range for a managed hive in a temperate garden.",
  "The colony itself eats far more than that, so the harvest is only the surplus.",
  "The beekeeper is in their first year, and first-year colonies are building comb, so I should say to expect little or none.",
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
          {REASONING}
        </Reasoning>
        <p className="mt-3 text-body leading-6 text-ink">In a good year a hive gives 10 to 30 kg of surplus honey, but a first-year colony needs most of what it makes for itself.</p>
      </div>
      <Button size="sm" variant="secondary" leadingIcon={<Brain />} disabled={status === "thinking"} onClick={think}>
        Think again
      </Button>
    </div>
  );
}
