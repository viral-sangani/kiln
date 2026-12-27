"use client";

import { Streamgraph } from "@kilnui/react/porcelain";

// Streamgraph: weekly journeys on Cornwall's railways, April to October 2026. The branch lines to the beaches swell
// through the school holidays, while the main line barely moves.
const WEEKS = ["Apr 5", "Apr 19", "May 3", "May 17", "May 31", "Jun 14", "Jun 28", "Jul 12", "Jul 26", "Aug 9", "Aug 23", "Sep 6", "Sep 20", "Oct 4", "Oct 18"];

const LINES = [
  { name: "Main line", values: [61, 62, 64, 63, 66, 67, 68, 71, 73, 74, 72, 66, 64, 63, 62] },
  { name: "St Ives Bay", values: [8, 11, 12, 13, 16, 19, 24, 33, 41, 44, 38, 21, 14, 11, 9] },
  { name: "Atlantic Coast", values: [6, 8, 8, 9, 11, 13, 16, 22, 27, 29, 25, 14, 9, 7, 6] },
  { name: "Looe Valley", values: [4, 5, 5, 6, 7, 8, 10, 13, 16, 17, 15, 8, 6, 5, 4] },
  { name: "Tamar Valley", values: [5, 5, 6, 6, 6, 7, 7, 8, 8, 9, 8, 7, 6, 6, 5] },
];

export default function SummerLines() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <Streamgraph
        title="Journeys by line"
        description="Cornwall · thousands a week, Apr–Oct 2026"
        categories={WEEKS}
        series={LINES}
        format={(v) => `${v}k journeys`}
        categoryLabel={(week) => `Week of ${week}`}
      />
    </div>
  );
}
