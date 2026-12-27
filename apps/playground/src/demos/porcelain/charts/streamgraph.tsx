"use client";

import { Streamgraph } from "@kiln/ui/porcelain";

// Streamgraph: weekly support tickets by topic, Aug 23 to Dec 6, 2026.
const STREAM_WEEKS = ["Aug 23", "Aug 30", "Sep 6", "Sep 13", "Sep 20", "Sep 27", "Oct 4", "Oct 11", "Oct 18", "Oct 25", "Nov 1", "Nov 8", "Nov 15", "Nov 22", "Nov 29", "Dec 6"];

const STREAM_TOPICS = [
  { name: "Billing", values: [142, 151, 168, 160, 174, 190, 186, 172, 165, 170, 182, 205, 231, 262, 248, 236] },
  { name: "Shipping", values: [96, 102, 99, 110, 118, 112, 104, 98, 101, 115, 140, 176, 214, 268, 290, 255] },
  { name: "Returns", values: [58, 54, 61, 66, 63, 59, 55, 60, 64, 71, 78, 84, 96, 121, 152, 176] },
  { name: "Account access", values: [74, 70, 66, 82, 120, 134, 98, 80, 72, 69, 66, 64, 70, 73, 68, 71] },
  { name: "Product questions", values: [40, 44, 47, 52, 49, 55, 61, 66, 72, 78, 74, 80, 92, 104, 98, 90] },
];

export default function StreamgraphExample() {
  return (
    <Streamgraph
      title="Support tickets by topic"
      description="Weekly · Aug 23 – Dec 6, 2026"
      categories={STREAM_WEEKS}
      series={STREAM_TOPICS}
      categoryLabel={(week) => `Week of ${week}`}
    />
  );
}
