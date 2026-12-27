"use client";

import { SlopeChart } from "@kiln/ui/porcelain";

// Slope chart: checkout conversion by channel, Q2 to Q3 2026 (percent).
const SLOPE_CHANNELS: { name: string; values: [number, number] }[] = [
  { name: "Paid search", values: [3.1, 4.4] },
  { name: "Email", values: [5.8, 5.2] },
  { name: "Organic search", values: [2.4, 2.9] },
  { name: "Social", values: [1.2, 1.9] },
  { name: "Referral", values: [3.6, 3.3] },
  { name: "Direct", values: [4.5, 4.7] },
];

export default function SlopeChartExample() {
  return (
    <SlopeChart
      title="Checkout conversion by channel"
      description="Q2 to Q3 2026"
      categories={["Q2", "Q3"]}
      series={SLOPE_CHANNELS}
      highlight="Paid search"
      format={(v) => `${v.toFixed(1)}%`}
      formatChange={(d) => `${d >= 0 ? "+" : "\u2212"}${Math.abs(d).toFixed(1)} pts`}
    />
  );
}
