"use client";

import { useState } from "react";
import { RulerSlider } from "@kilnui/react/porcelain";

/* Ruler slider: logging today's weight on a tape measure, against last week's. */
const LAST_WEEK_KG = 73.4;

export default function RulerSliderDemo() {
  const [weight, setWeight] = useState(72.5);
  const change = Math.round((weight - LAST_WEEK_KG) * 10) / 10;
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <RulerSlider label="Today's weight" unit="kg" min={30} max={180} step={0.5} majorEvery={10} spacing={12} value={weight} onValueChange={setWeight} name="weight" />
      <p className="text-center text-caption leading-4 text-ink-muted">
        {change === 0 ? "Same as" : `${Math.abs(change).toFixed(1)} kg ${change < 0 ? "down on" : "up on"}`} last week ({LAST_WEEK_KG} kg)
      </p>
    </div>
  );
}
