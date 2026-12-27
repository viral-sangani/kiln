"use client";

import { CompositionChart, SegmentedControl, type CompositionChartSeries } from "@kilnui/react/porcelain";
import { useState } from "react";

/* Composition chart: how the Southern's trains arrived each month of 2026. November's leaf fall and storms push the
   late share up; the summer heat in July shows as cancellations when rails buckle. */
const MONTHS = ["May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const ARRIVALS: CompositionChartSeries[] = [
  { name: "On time", values: [21840, 21420, 19310, 21960, 21580, 19840, 16920, 18870] },
  { name: "Up to 15 min late", values: [3120, 3380, 3940, 3010, 3260, 4410, 5960, 4880] },
  { name: "Over 15 min late", values: [610, 680, 1240, 590, 640, 1080, 1870, 1310] },
  { name: "Cancelled", values: [290, 330, 1060, 300, 310, 520, 930, 640] },
];

export default function HowTrainsArrived() {
  const [variant, setVariant] = useState("bars");
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-body-lg font-medium leading-5 tracking-[-0.01em] text-ink">How the trains arrived</p>
          <p className="mt-0.5 text-label leading-5 text-ink-muted">Southern · share of each month&apos;s trains, 2026</p>
        </div>
        <SegmentedControl
          aria-label="Chart style"
          size="sm"
          options={[
            { value: "bars", label: "Bars" },
            { value: "area", label: "Area" },
          ]}
          value={variant}
          onValueChange={setVariant}
        />
      </div>
      <CompositionChart
        label="Share of Southern trains on time, late and cancelled, May to December 2026"
        categories={MONTHS}
        series={ARRIVALS}
        variant={variant as "bars" | "area"}
        format={(v) => `${v.toLocaleString("en-US")} trains`}
        categoryLabel={(month) => `${month} 2026`}
      />
    </div>
  );
}
