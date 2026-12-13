/* The same scene as Kiln's step-slider demo, built from the UI Stacks original. */
import { StepSlider, type StepSliderLevel } from "../components/choice/step-slider";
import { useState } from "react";

/* Step slider: how long AI meeting summaries run, with a preview of the chosen level. */
const SUMMARY_LEVELS: StepSliderLevel[] = [
  { value: "headlines", label: "Headlines" },
  { value: "brief", label: "Brief" },
  { value: "standard", label: "Standard" },
  { value: "detailed", label: "Detailed" },
  { value: "full", label: "Full notes" },
];

const SUMMARY_PREVIEW: Record<string, string> = {
  headlines: "Three bullet points: the decisions and who owns them.",
  brief: "About 80 words: decisions, owners and due dates.",
  standard: "About 200 words: decisions, open questions and next steps.",
  detailed: "About 400 words, with the reasoning behind each decision.",
  full: "Notes on every agenda item, with quotes and timestamps.",
};

export default function StepSliderDemo() {
  const [length, setLength] = useState("standard");
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <StepSlider
        label="Summary length"
        help="Applies to meetings recorded from now on. Earlier summaries keep their length."
        levels={SUMMARY_LEVELS}
        value={length}
        onValueChange={setLength}
        recommended="standard"
        startLabel="Shorter"
        endLabel="Longer"
      />
      <p className="rounded-[14px] bg-subtle px-3 py-2.5 text-[13px] text-fg-muted">{SUMMARY_PREVIEW[length]}</p>
    </div>
  );
}
