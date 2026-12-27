"use client";

import { Gauge } from "@kiln/ui/porcelain";

export default function GaugeExample() {
  return (
    <div className="flex w-full flex-wrap items-start justify-center gap-x-10 gap-y-6 rounded-panel bg-panel p-5 shadow-resting">
      <Gauge
        label="CPU usage"
        description="api-eu-1 · last 5 minutes"
        value={72}
        target={80}
        labels={{ target: "Alert at" }}
        thresholds={[
          { from: 0, tone: "success", label: "Healthy" },
          { from: 60, tone: "warning", label: "Busy" },
          { from: 85, tone: "danger", label: "Overloaded" },
        ]}
        size={184}
      />
      <Gauge
        label="Storage"
        description="Team plan · 2 TB"
        variant="three-quarter"
        value={1.42}
        max={2}
        format={(v) => `${v.toFixed(2)} TB`}
        size={164}
      />
    </div>
  );
}
