"use client";

import { BarChart } from "@kilnui/react/porcelain";

// Bar chart: which months were wetter than usual at Kew Gardens? This year's rain beside the 1991–2020 average, in mm.
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default function WetterThanUsual() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <BarChart
        title="Rain at Kew Gardens"
        description="2026 beside the 1991–2020 average · millimetres"
        label="Monthly rainfall at Kew Gardens in 2026 beside the 1991 to 2020 average"
        categories={MONTHS}
        series={[
          { name: "2026", values: [88.4, 61.2, 31.5, 22.8, 49.6, 12.1, 18.7, 71.3, 64.0, 102.6, 94.2, 58.9] },
          { name: "Average", values: [53.1, 40.9, 37.8, 43.2, 46.4, 45.0, 44.2, 51.3, 50.6, 68.5, 64.7, 56.0], color: "var(--kiln-viz-3)" },
        ]}
        ticks={4}
        format={(v) => `${v.toFixed(1)} mm`}
        formatAxis={(v) => `${v}`}
        categoryLabel={(month) => `${month} 2026`}
      />
    </div>
  );
}
