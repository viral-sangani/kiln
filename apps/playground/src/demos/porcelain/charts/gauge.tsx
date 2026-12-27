"use client";

import { Gauge } from "@kilnui/react/porcelain";

// Gauge: is the Wye about to flood? The river reading beside the bands the flood service uses, and the reservoir upstream.
export default function FloodWatch() {
  return (
    <div className="flex w-full flex-wrap items-start justify-center gap-x-10 gap-y-6 rounded-panel bg-panel p-5 shadow-resting">
      <Gauge
        label="Wye at Hereford"
        description="River level · 07:45"
        value={4.62}
        min={0}
        max={6}
        target={5.1}
        labels={{ target: "Flood warning at" }}
        thresholds={[
          { from: 0, tone: "success", label: "Normal" },
          { from: 3.8, tone: "warning", label: "Flood alert" },
          { from: 5.1, tone: "danger", label: "Flood warning" },
        ]}
        format={(v) => `${v.toFixed(2)} m`}
        size={184}
      />
      <Gauge label="Elan Valley reservoirs" description="Storage, share of capacity" variant="three-quarter" value={93} size={164} />
    </div>
  );
}
