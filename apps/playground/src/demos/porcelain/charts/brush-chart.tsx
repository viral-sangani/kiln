"use client";

import { BrushChart } from "@kiln/ui/porcelain";

// Brush chart: 180 days of sign-ups up to today (Thu, Dec 10 2026), made up but repeatable.
const BRUSH_START = Date.UTC(2026, 5, 14);

const BRUSH_DAYS = Array.from({ length: 180 }, (_, i) =>
  new Date(BRUSH_START + i * 86_400_000).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }),
);

const brushNoise = (i: number) => {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

const BRUSH_SIGNUPS = BRUSH_DAYS.map((_, i) => {
  const weekday = i % 7; // 0 is a Sunday: Jun 14, 2026 was one
  const weekend = weekday === 0 || weekday === 6 ? 0.72 : 1;
  const launch = i >= 93 && i < 100 ? 1.9 - (i - 93) * 0.12 : 1; // the v3 launch, Sep 15
  return Math.round((310 + i * 1.6) * weekend * launch * (0.86 + brushNoise(i) * 0.28));
});

const BRUSH_ACTIVATED = BRUSH_SIGNUPS.map((v, i) => Math.round(v * (0.48 + brushNoise(i + 500) * 0.14)));

export default function BrushChartExample() {
  return (
    <BrushChart
      title="Daily sign-ups"
      description="Drag the window or its edges to zoom"
      categories={BRUSH_DAYS}
      series={[
        { name: "Sign-ups", values: BRUSH_SIGNUPS },
        { name: "Activated", values: BRUSH_ACTIVATED },
      ]}
      defaultRange={[119, 179]}
      minSpan={14}
      categoryLabel={(day) => `${day}, 2026`}
    />
  );
}
