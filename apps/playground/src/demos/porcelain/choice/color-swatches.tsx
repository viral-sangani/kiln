"use client";

import { useState } from "react";
import { ColorSwatches, type ColorSwatchesSwatch } from "@kilnui/react/porcelain";

/* Color swatches: a lamp's finishes, one sold out, and a smaller square palette for a calendar's colour. */
const FINISHES: ColorSwatchesSwatch[] = [
  { value: "chalk", label: "Chalk", color: "#EEE9DF" },
  { value: "sage", label: "Sage", color: "#8BA888" },
  { value: "clay", label: "Clay", color: "#C46F4E" },
  { value: "ochre", label: "Ochre", color: "#C99A3A", disabled: true },
  { value: "harbour", label: "Harbour blue", color: "#2E4A6B" },
  { value: "charcoal", label: "Charcoal", color: "#383838" },
];

const CALENDAR_COLORS: ColorSwatchesSwatch[] = [
  { value: "blue", label: "Blue", color: "#2F6BFF" },
  { value: "teal", label: "Teal", color: "#12A594" },
  { value: "amber", label: "Amber", color: "#F59E0B" },
  { value: "red", label: "Red", color: "#E5484D" },
  { value: "violet", label: "Violet", color: "#7C3AED" },
  { value: "slate", label: "Slate", color: "#64748B" },
];

export default function ColorSwatchesDemo() {
  const [finish, setFinish] = useState("sage");
  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <ColorSwatches label="Finish" swatches={FINISHES} value={finish} onValueChange={setFinish} size="lg" name="finish" />
      <ColorSwatches label="Calendar colour" swatches={CALENDAR_COLORS} defaultValue="teal" size="sm" shape="square" />
    </div>
  );
}
