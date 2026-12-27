"use client";

import { PieChart, type PieChartSlice } from "@kiln/ui/porcelain";

// Pie chart: what made trains late on the Hope Valley line in November? Leaf fall puts the rails' grip first.
// The donut answers another question on the same line: how people reach a village station in the Peak District.
const DELAY_CAUSES: PieChartSlice[] = [
  { label: "Leaves on the line", value: 1840 },
  { label: "Signal faults", value: 960 },
  { label: "Flooding", value: 610 },
  { label: "Train faults", value: 520 },
  { label: "Crew shortages", value: 290 },
  { label: "Trespass", value: 140 },
];
const TO_THE_STATION: PieChartSlice[] = [
  { label: "Walked", value: 540 },
  { label: "Drove and parked", value: 310 },
  { label: "Bus", value: 190 },
  { label: "Dropped off", value: 120 },
  { label: "Cycled", value: 40 },
];

export default function DelayCauses() {
  return (
    <div className="flex w-full flex-wrap items-start justify-center gap-x-10 gap-y-8 rounded-panel bg-panel p-5 shadow-resting">
      <PieChart title="Why trains ran late" description="Hope Valley line · November 2026" slices={DELAY_CAUSES} format={(v) => `${v.toLocaleString("en-US")} min`} />
      <PieChart
        variant="donut"
        title="Getting to Hathersage station"
        description="Passenger survey · 1,200 replies"
        slices={TO_THE_STATION}
        labels={{ total: "Replies" }}
      />
    </div>
  );
}
