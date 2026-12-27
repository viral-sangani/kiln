"use client";

import { SlopeChart } from "@kilnui/react/porcelain";

// Slope chart: which Scottish lines got more punctual this year? Trains within a minute of the timetable, 2025 to 2026.
// The Far North line rose most after its passing loops opened.
const LINES: { name: string; values: [number, number] }[] = [
  { name: "Far North", values: [71.2, 80.4] },
  { name: "Oban", values: [78.5, 79.1] },
  { name: "Inverness", values: [74.8, 72.6] },
  { name: "Borders", values: [82.3, 85.0] },
  { name: "Ayrshire", values: [86.1, 84.2] },
  { name: "Fife Circle", values: [80.6, 83.7] },
];

export default function OnTimeByLine() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <SlopeChart
        title="Trains on time, by line"
        description="Within a minute of the timetable · 2025 to 2026"
        categories={["2025", "2026"]}
        series={LINES}
        highlight="Far North"
        format={(v) => `${v.toFixed(1)}%`}
        formatChange={(d) => `${d >= 0 ? "+" : "\u2212"}${Math.abs(d).toFixed(1)} pts`}
        ranks
      />
    </div>
  );
}
