"use client";

import { CompareBars } from "@kilnui/react/porcelain";

// Compare bars: is this week wetter than last at Cardiff? Thursday's front has already brought more than all of last
// week's rain by the same day. Today is Thu, Dec 10 2026, so the rest of the week is still to come.
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function WeeklyRain() {
  return (
    <CompareBars
      title="Rain in Cardiff"
      categories={WEEKDAYS}
      compare
      format={(v) => `${v.toFixed(1)} mm`}
      describe={({ count, length, complete }) => (complete ? `fell · ${length} days` : `fallen so far · ${count} of ${length} days`)}
      labels={{ biggest: "Wettest day" }}
      periods={[
        {
          id: "this-week",
          label: "This week",
          range: "Dec 7 – 13",
          values: [2.4, 0.6, 5.8, 18.2, null, null, null],
          days: ["Mon, Dec 7", "Tue, Dec 8", "Wed, Dec 9", "Thu, Dec 10", "Fri, Dec 11", "Sat, Dec 12", "Sun, Dec 13"],
        },
        {
          id: "last-week",
          label: "Last week",
          range: "Nov 30 – Dec 6",
          values: [0.2, 4.1, 3.6, 1.8, 9.4, 12.7, 0.8],
          days: ["Mon, Nov 30", "Tue, Dec 1", "Wed, Dec 2", "Thu, Dec 3", "Fri, Dec 4", "Sat, Dec 5", "Sun, Dec 6"],
        },
      ]}
    />
  );
}
