"use client";

import { AspectRatio, SegmentedControl, type SegmentedControlOption } from "@kilnui/react/porcelain";
import { useState } from "react";

/* Aspect ratio: one frame that glides between common ratios. */
const RATIOS: SegmentedControlOption[] = [
  { value: "1", label: "1:1" },
  { value: "1.333", label: "4:3" },
  { value: "1.778", label: "16:9" },
  { value: "2.333", label: "21:9" },
];

export default function AspectRatioDemo() {
  const [ratio, setRatio] = useState("1.778");
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-3">
      <SegmentedControl aria-label="Frame ratio" size="sm" options={RATIOS} value={ratio} onValueChange={setRatio} />
      <AspectRatio ratio={Number(ratio)} shape="panel" className="w-full">
        <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Hills under a low sun" className="size-full">
          <rect width="320" height="180" className="fill-signal-wash" />
          <circle cx="230" cy="70" r="26" className="fill-viz-4" />
          <path d="M0 130 C60 95 110 100 170 125 S270 110 320 120 V180 H0 Z" className="fill-viz-3" opacity="0.55" />
          <path d="M0 150 C80 125 150 135 220 150 S300 140 320 145 V180 H0 Z" className="fill-signal" opacity="0.7" />
        </svg>
      </AspectRatio>
    </div>
  );
}
