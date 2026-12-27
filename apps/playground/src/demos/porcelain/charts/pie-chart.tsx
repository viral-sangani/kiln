"use client";

import { PieChart, type PieChartSlice } from "@kiln/ui/porcelain";

/* Pie chart: where last month's visitors came from. */
const CHANNELS: PieChartSlice[] = [
  { label: "Search", value: 4820 },
  { label: "Direct", value: 3110 },
  { label: "Referrals", value: 1640 },
  { label: "Social", value: 1290 },
  { label: "Email", value: 860 },
  { label: "Ads", value: 540 },
];

export default function PieChartExample() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <PieChart title="Visitors by channel" description="November 2026" slices={CHANNELS} format={(v) => `${v.toLocaleString("en-US")} visitors`} />
    </div>
  );
}
