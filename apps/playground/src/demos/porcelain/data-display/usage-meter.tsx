"use client";

import { SegmentedControl, UsageMeter, type UsageMeterSegment } from "@kiln/ui/porcelain";
import { useState } from "react";

/* Usage meter: workspace storage under, near and over its limit. */
const STORAGE: Record<string, UsageMeterSegment[]> = {
  under: [
    { id: "media", label: "Photos and video", value: 31.4 },
    { id: "docs", label: "Documents", value: 12.2 },
    { id: "backups", label: "Backups", value: 9.8 },
    { id: "other", label: "Other", value: 3.1 },
  ],
  near: [
    { id: "media", label: "Photos and video", value: 52.6 },
    { id: "docs", label: "Documents", value: 15.4 },
    { id: "backups", label: "Backups", value: 18.9 },
    { id: "other", label: "Other", value: 5.3 },
  ],
  over: [
    { id: "media", label: "Photos and video", value: 61.2 },
    { id: "docs", label: "Documents", value: 17.8 },
    { id: "backups", label: "Backups", value: 24.5 },
    { id: "other", label: "Other", value: 6.4 },
  ],
};

const SCENARIOS = [
  { value: "under", label: "Under" },
  { value: "near", label: "Near" },
  { value: "over", label: "Over" },
];

export default function UsageMeterDemo() {
  const [scenario, setScenario] = useState("under");
  return (
    <div className="grid w-full gap-5">
      <SegmentedControl aria-label="Usage" size="sm" options={SCENARIOS} value={scenario} onValueChange={setScenario} />
      <UsageMeter label="Workspace storage" segments={STORAGE[scenario]!} limit={100} unit="GB" />
    </div>
  );
}
