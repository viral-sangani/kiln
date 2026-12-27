"use client";

import { StatsBand } from "@kilnui/react/porcelain";

// ─── Stats band ─────────────────────────────────────────────────────────────────────────────────
/** Where the starter kits went, as [longitude, latitude]. */
const STARTER_KITS: [number, number][] = [
  [-2.6, 51.5], [-6.3, 53.3], [2.35, 48.9], [4.9, 52.4], [8.7, 50.1], [10.2, 56.2], [12.6, 55.7], [16.4, 48.2],
  [-3.7, 40.4], [12.5, 41.9], [18.1, 59.3], [-79.4, 43.7], [-74, 40.7], [174.8, -36.8],
];

/** Loaves baked in an average week, month by month since the shop opened. */
const LOAVES_BY_MONTH = [610, 640, 700, 720, 760, 810, 790, 880, 940, 1010, 1080, 1140];

/** Every pickup morning of the last quarter: 100 is on time, less means some orders waited. */
const PICKUP_MORNINGS = Array.from({ length: 78 }, (_, day) => (day === 21 ? 97.5 : day === 22 ? 98.4 : 100));

/** Minutes from walking in to walking out, in 2-minute bins. */
const COUNTER_WAITS = [14, 38, 31, 17, 9, 5, 3, 2];

export default function StatsBandExample() {
  return (
    <div className="flex w-full flex-col gap-6">
      <StatsBand
        eyebrow="Our first year online"
        title="Still one oven, now a few more doors"
        description="Since the shop opened last January. Counted from our own order book."
        stats={[
          { value: 1140, label: "Loaves a week", detail: "Up from 610 in the first month", visual: { kind: "trend", values: LOAVES_BY_MONTH } },
          { value: 99.9, decimals: 1, suffix: "%", label: "Orders ready on time", detail: "Two slow mornings in March, when the oven was serviced", visual: { kind: "uptime", days: PICKUP_MORNINGS } },
          { value: 4, suffix: " min", label: "Typical wait at the counter", detail: "Pre-orders skip the queue", visual: { kind: "distribution", bins: COUNTER_WAITS, max: 16, marker: 4 } },
          { value: 14, label: "Countries", detail: "Where our sourdough starter kits have been posted", visual: { kind: "map", points: STARTER_KITS } },
        ]}
      />
      <StatsBand
        variant="strip"
        aria-label="This week at the bakery"
        stats={[
          { value: 1140, label: "Loaves baked", delta: 6, comparison: "vs last week" },
          { value: 318, label: "Pre-orders for Saturday", delta: -4, comparison: "vs last Saturday" },
          { value: 4, suffix: " min", label: "Wait at the counter", delta: -20, deltaLabel: "−1 min", goodDirection: "down", comparison: "since pre-orders" },
          { value: 12, label: "Rye loaves left today" },
        ]}
      />
    </div>
  );
}
