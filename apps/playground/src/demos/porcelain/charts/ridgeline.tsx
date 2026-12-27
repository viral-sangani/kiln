"use client";

import { Ridgeline } from "@kilnui/react/porcelain";

// Ridgeline: how warm does each month get in Lisbon? Every day's high in 2026, made up but repeatable. Summer months
// spread wider: a heat spell from the interior can add ten degrees in a day.
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const noise = (i: number) => {
  let t = (i * 2654435761 + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const DAILY_HIGHS = MONTHS.map((month, m) => {
  const mean = 21.5 - 6.5 * Math.cos((2 * Math.PI * (m - 0.5)) / 12);
  const spread = m >= 5 && m <= 7 ? 2.8 : 2.2;
  const values = Array.from({ length: 30 }, (_, d) => {
    const k = m * 31 + d;
    const bell = (noise(k) + noise(k + 400) + noise(k + 800) - 1.5) * 2;
    return Math.round((mean + bell * spread) * 10) / 10;
  });
  return { name: month, values };
});

export default function LisbonHighs() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <Ridgeline
        title="Daily highs by month"
        description="Lisbon · every day of 2026"
        series={DAILY_HIGHS}
        format={(v) => `${v.toFixed(1).replace("-", "\u2212")}°C`}
        formatAxis={(v) => `${v}°`}
      />
    </div>
  );
}
