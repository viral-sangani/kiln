"use client";

import { LineChart } from "@kilnui/react/porcelain";
import { useState } from "react";

// Line chart: did the Severn at Worcester go over its flood alert level this January? The gauge was offline on the 17th.
const JANUARY = Array.from({ length: 28 }, (_, i) => `Jan ${i + 1}`);

const LEVEL_2026 = [
  2.12, 2.08, 2.15, 2.31, 2.64, 2.98, 3.41, 3.96, 4.52, 4.97, 5.18, 5.06, 4.71, 4.28, 3.86, 3.52, null, 3.04, 2.88, 2.79, 2.86, 3.18,
  3.72, 4.16, 4.31, 4.12, 3.77, 3.41,
];

const LEVEL_2025 = [
  2.41, 2.38, 2.33, 2.29, 2.36, 2.52, 2.61, 2.58, 2.47, 2.39, 2.32, 2.28, 2.35, 2.71, 3.06, 3.21, 3.12, 2.94, 2.77, 2.63, 2.55, 2.49,
  2.44, 2.40, 2.37, 2.36, 2.42, 2.51,
];

const metres = (v: number) => `${v.toFixed(2)} m`;

export default function RiverLevel() {
  const [day, setDay] = useState<number | null>(null);
  const at = day ?? LEVEL_2026.length - 1;
  const level = LEVEL_2026[at];
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <p className="text-label leading-5 text-ink-muted">Severn at Worcester</p>
      <p className="mt-1 text-display-sm font-medium leading-9 tracking-[-0.02em] text-ink tabular-nums">{level === null ? "No reading" : metres(level)}</p>
      <p className="mb-4 text-label leading-5 text-ink-muted">{day === null ? "Jan 28, 2026 · latest" : `${JANUARY[day]}, 2026`}</p>
      <LineChart
        label="River level at Worcester each day, January 2026, against January 2025, with the flood alert level"
        categories={JANUARY}
        series={[
          { name: "January 2026", values: LEVEL_2026, area: true },
          { name: "January 2025", values: LEVEL_2025, dashed: true },
        ]}
        references={[{ value: 4, label: "Flood alert" }]}
        min={0}
        format={metres}
        formatAxis={(v) => `${v} m`}
        labels={{ category: "Day" }}
        active={day}
        onActiveChange={setDay}
        height={200}
      />
    </div>
  );
}
