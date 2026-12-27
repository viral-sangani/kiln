"use client";

import { useState } from "react";
import { ScrubInput } from "@kilnui/react/porcelain";
import { Blend, RotateCw } from "lucide-react";

const SIZE_UNITS = ["px", "%"] as const;

export default function ScrubInputDemo() {
  const [width, setWidth] = useState(320);
  const [unit, setUnit] = useState("px");
  const [radius, setRadius] = useState(12);
  const [rotation, setRotation] = useState(0);
  const [opacity, setOpacity] = useState(85);
  return (
    <div className="flex w-full max-w-xs flex-col gap-3">
      <div className="grid grid-cols-2 gap-2">
        <ScrubInput label="W" aria-label="Width" value={width} onValueChange={setWidth} unit={unit} units={SIZE_UNITS} onUnitChange={setUnit} min={0} max={unit === "%" ? 100 : 1200} resetValue={320} />
        <ScrubInput label="R" aria-label="Corner radius" value={radius} onValueChange={setRadius} unit="px" min={0} max={48} resetValue={12} />
        <ScrubInput label={<RotateCw />} aria-label="Rotation" value={rotation} onValueChange={setRotation} unit="°" min={0} max={360} wrap resetValue={0} />
        <ScrubInput label={<Blend />} aria-label="Opacity" value={opacity} onValueChange={setOpacity} unit="%" min={0} max={100} resetValue={100} />
      </div>
      <p className="text-label text-ink-muted">Drag a label, or type a sum such as 240 + 16. Shift steps by ten, Alt by a tenth.</p>
    </div>
  );
}
