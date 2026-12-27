"use client";

import { BrushChart } from "@kilnui/react/porcelain";

// Brush chart: the day's highest tide at Avonmouth, January 1 to December 10, 2026, predicted and as it came in.
// Spring tides peak twice a month and highest around the equinoxes; a storm on October 24 pushed the sea 0.7 m above
// the prediction. Made up, but the rhythm is the real one.
const START = Date.UTC(2026, 0, 1);
const DAYS = Array.from({ length: 344 }, (_, i) => new Date(START + i * 86_400_000).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }));
const wobble = (i: number) => {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x) - 0.5;
};
const PREDICTED = DAYS.map((_, i) => {
  const equinox = 1 + 0.16 * Math.cos((4 * Math.PI * (i - 79)) / 365); // bigger springs in March and September
  return Math.round((11.6 + 1.9 * equinox * Math.cos((2 * Math.PI * (i - 6)) / 14.77)) * 100) / 100;
});
const SURGE: Record<number, number> = { 39: 0.42, 40: 0.86, 41: 0.31, 295: 0.38, 296: 0.71, 297: 0.22 };
const OBSERVED = PREDICTED.map((v, i) => Math.round((v + (SURGE[i] ?? wobble(i) * 0.24)) * 100) / 100);

export default function HighTides() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <BrushChart
        title="High water at Avonmouth"
        description="Predicted and observed tide heights"
        categories={DAYS}
        series={[
          { name: "As it came in", values: OBSERVED },
          { name: "Predicted", values: PREDICTED },
        ]}
        defaultRange={[274, 343]}
        minSpan={14}
        format={(v) => `${v.toFixed(2)} m`}
        formatAxis={(v) => `${v} m`}
        categoryLabel={(day) => `${day}, 2026`}
      />
    </div>
  );
}
