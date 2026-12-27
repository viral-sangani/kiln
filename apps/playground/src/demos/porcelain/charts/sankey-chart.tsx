"use client";

import { SankeyChart, type SankeyChartLink, type SankeyChartNode } from "@kilnui/react/porcelain";

/* Sankey chart: where a year's rain and snow on the Wye catchment ends up, in millimetres over the whole catchment.
   Nearly half goes back into the air before it reaches a river. */
const WATER_NODES: SankeyChartNode[] = [
  { id: "rain", label: "Rain" },
  { id: "snow", label: "Snow", description: "Mostly on the Plynlimon plateau" },
  { id: "runoff", label: "Runs off the surface" },
  { id: "soil", label: "Soaks into the soil" },
  { id: "air", label: "Back into the air", description: "Evaporation, and water plants breathe out" },
  { id: "ground", label: "Groundwater" },
  { id: "river", label: "The Wye" },
  { id: "sea", label: "Out to the Severn estuary" },
  { id: "taps", label: "Taken for taps" },
];
const WATER_LINKS: SankeyChartLink[] = [
  { source: "rain", target: "runoff", value: 310 },
  { source: "rain", target: "soil", value: 620 },
  { source: "rain", target: "air", value: 90 },
  { source: "snow", target: "runoff", value: 24 },
  { source: "snow", target: "soil", value: 16 },
  { source: "runoff", target: "river", value: 334 },
  { source: "soil", target: "air", value: 380 },
  { source: "soil", target: "ground", value: 256 },
  { source: "ground", target: "river", value: 256 },
  { source: "river", target: "sea", value: 562 },
  { source: "river", target: "taps", value: 28 },
];

export default function WaterYear() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <SankeyChart
        title="A year of water on the Wye"
        description="Rain and snow, through the ground and the river · millimetres across the catchment"
        nodes={WATER_NODES}
        links={WATER_LINKS}
        format={(v) => `${v.toLocaleString("en-US")} mm`}
      />
    </div>
  );
}
