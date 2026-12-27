"use client";

import { SegmentedControl, UsageMeter, type UsageMeterSegment } from "@kiln/ui/porcelain";
import { useState } from "react";

/* Usage meter: bench space in the propagation house as spring fills it. */
const BENCHES: Record<string, UsageMeterSegment[]> = {
  march: [
    { id: "seed-trays", label: "Seed trays", value: 46 },
    { id: "cuttings", label: "Cuttings", value: 28 },
    { id: "plugs", label: "Plugs for sale", value: 17 },
    { id: "overwintering", label: "Overwintering", value: 34 },
  ],
  april: [
    { id: "seed-trays", label: "Seed trays", value: 71 },
    { id: "cuttings", label: "Cuttings", value: 39 },
    { id: "plugs", label: "Plugs for sale", value: 44 },
    { id: "overwintering", label: "Overwintering", value: 12 },
  ],
  may: [
    { id: "seed-trays", label: "Seed trays", value: 58 },
    { id: "cuttings", label: "Cuttings", value: 47 },
    { id: "plugs", label: "Plugs for sale", value: 83 },
    { id: "overwintering", label: "Overwintering", value: 4 },
  ],
};

const MONTHS = [
  { value: "march", label: "March" },
  { value: "april", label: "April" },
  { value: "may", label: "May" },
];

export default function UsageMeterDemo() {
  const [month, setMonth] = useState("march");
  return (
    <div className="grid w-full gap-5">
      <SegmentedControl aria-label="Month" size="sm" options={MONTHS} value={month} onValueChange={setMonth} />
      <UsageMeter label="Propagation house benches" segments={BENCHES[month]!} limit={180} unit="m²" decimals={0} />
    </div>
  );
}
