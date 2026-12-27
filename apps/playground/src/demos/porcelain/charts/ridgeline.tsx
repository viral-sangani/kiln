"use client";

import { Ridgeline } from "@kiln/ui/porcelain";

// Ridgeline: daily highs at a coastal weather station, 2026, made up but repeatable.
const RIDGE_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const ridgeNoise = (i: number) => {
  const x = Math.sin(i * 78.233 + 1.7) * 24634.6345;
  return x - Math.floor(x);
};

const RIDGE_HIGHS = RIDGE_MONTHS.map((month, m) => {
  const mean = 21.5 - 6.5 * Math.cos((2 * Math.PI * (m - 0.5)) / 12);
  const spread = m >= 5 && m <= 7 ? 2.8 : 2.2;
  const values = Array.from({ length: 30 }, (_, d) => {
    const k = m * 31 + d;
    const bell = (ridgeNoise(k) + ridgeNoise(k + 400) + ridgeNoise(k + 800) - 1.5) * 2;
    return Math.round((mean + bell * spread) * 10) / 10;
  });
  return { name: month, values };
});

export default function RidgelineExample() {
  return (
    <Ridgeline
      title="Daily highs by month"
      description="Harbour weather station · 2026"
      series={RIDGE_HIGHS}
      format={(v) => `${v.toFixed(1).replace("-", "\u2212")}°C`}
      formatAxis={(v) => `${v}°`}
    />
  );
}
