"use client";

import { useState } from "react";
import { ColorPicker, type ColorPickerSwatch } from "@kilnui/react/porcelain";

const LABEL_COLORS: ColorPickerSwatch[] = [
  { value: "#2F6BFF", label: "Blue" },
  { value: "#7C3AED", label: "Violet" },
  { value: "#E5484D", label: "Red" },
  { value: "#F59E0B", label: "Amber" },
  { value: "#12A594", label: "Teal" },
  { value: "#64748B", label: "Slate" },
];

export default function ColorPickerDemo() {
  const [label, setLabel] = useState("#12A594");
  const [accent, setAccent] = useState("#2F6BFF");
  return (
    <div className="flex w-full flex-wrap items-start gap-6">
      <div className="flex flex-col gap-2">
        <ColorPicker label="Label color" value={label} onValueChange={setLabel} swatches={LABEL_COLORS} alpha={false} />
        <p className="text-label text-ink-muted">Opens a panel; Escape closes it.</p>
      </div>
      <ColorPicker inline label="Accent" value={accent} onValueChange={setAccent} swatches={LABEL_COLORS} />
    </div>
  );
}
