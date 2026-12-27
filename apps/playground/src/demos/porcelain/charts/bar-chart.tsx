"use client";

import { BarChart } from "@kiln/ui/porcelain";

const usdShort = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 });

// Bar chart: revenue by month, stacked, with refunds below zero.
const usdWhole = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export default function BarChartExample() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <BarChart
        title="Net revenue"
        description="By month, July to December 2026 · refunds below zero"
        label="Net revenue by month, July to December 2026, stacked by source, refunds below zero"
        categories={["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]}
        series={[
          { name: "Subscriptions", values: [42100, 44800, 47200, 49900, 53400, 58100] },
          { name: "Services", values: [8200, 6900, 9400, 7100, 10200, 12600] },
          { name: "Refunds", values: [-3100, -2400, -5800, -2900, -3600, -4400], color: "var(--kiln-critical)" },
        ]}
        stacked
        ticks={4}
        references={[{ value: 60000, label: "Target" }]}
        format={(v) => usdWhole.format(v)}
        formatAxis={(v) => usdShort.format(v)}
        categoryLabel={(month) => `${month} 2026`}
      />
    </div>
  );
}
