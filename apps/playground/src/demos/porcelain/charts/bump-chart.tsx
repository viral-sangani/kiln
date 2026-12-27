"use client";

import { BumpChart, type BumpChartSeries } from "@kiln/ui/porcelain";

/* Bump chart: which features people used most, ranked by weekly active users each month. */
const FEATURE_MONTHS = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const FEATURE_RANKS: BumpChartSeries[] = [
  { name: "Search", ranks: [1, 1, 2, 2, 3, 3] },
  { name: "Dashboards", ranks: [2, 3, 1, 1, 1, 2] },
  { name: "Comments", ranks: [3, 2, 3, 4, 4, 5] },
  { name: "Exports", ranks: [4, 5, 5, 6, 6, 6] },
  { name: "Automations", ranks: [6, 6, 4, 3, 2, 1] },
  { name: "Mobile app", ranks: [5, 4, 6, 5, 5, 4] },
];

export default function BumpChartExample() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <BumpChart
        title="Most-used features"
        description="Ranked by weekly active users each month, July to December 2026"
        categories={FEATURE_MONTHS}
        series={FEATURE_RANKS}
        categoryLabel={(month) => `${month} 2026`}
      />
    </div>
  );
}
