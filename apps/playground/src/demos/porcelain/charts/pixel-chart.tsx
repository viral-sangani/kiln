"use client";

import { PixelChart, type PixelChartSeries } from "@kilnui/react/porcelain";

/* Pixel chart: trains along the sea wall at Dawlish each day of one week. On Saturday waves came over the wall and the
   line closed after the morning, so only a handful ran. */
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const TRAINS: PixelChartSeries[] = [
  { name: "Passenger", values: [96, 98, 97, 99, 104, 18, 64] },
  { name: "Freight", values: [12, 14, 11, 13, 10, 0, 4] },
];

export default function SeaWallTrains() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <PixelChart
        title="Trains past Dawlish"
        description="Each day, December 7 to 13 · the line shut on Saturday"
        categories={WEEKDAYS}
        series={TRAINS}
        format={(v) => `${v} trains`}
        labels={{ category: "Day" }}
      />
    </div>
  );
}
