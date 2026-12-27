"use client";

import { PixelChart, type PixelChartSeries } from "@kiln/ui/porcelain";

/* Pixel chart: a bakery's orders through one week, online and in the shop. */
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const ORDERS: PixelChartSeries[] = [
  { name: "Online", values: [142, 168, 155, 190, 231, 264, 198] },
  { name: "In the shop", values: [88, 94, 90, 104, 152, 210, 176] },
];

export default function PixelChartExample() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <PixelChart title="Orders this week" description="Online and in the shop, December 7 to 13" categories={WEEKDAYS} series={ORDERS} format={(v) => `${v} orders`} labels={{ category: "Day" }} />
    </div>
  );
}
