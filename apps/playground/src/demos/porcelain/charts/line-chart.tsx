"use client";

import { LineChart } from "@kiln/ui/porcelain";
import { useState } from "react";

// Line chart: twelve weeks of signups against the twelve before, with a goal. Tracking was down the week of Oct 26.
const SIGNUP_WEEKS = ["Sep 21", "Sep 28", "Oct 5", "Oct 12", "Oct 19", "Oct 26", "Nov 2", "Nov 9", "Nov 16", "Nov 23", "Nov 30", "Dec 7"];

const SIGNUPS = [812, 864, 931, 905, 1012, null, 1104, 1186, 1152, 1238, 1311, 1402];

const SIGNUPS_BEFORE = [702, 688, 745, 760, 731, 802, 815, 790, 846, 871, 830, 894];

export default function SignupTrend() {
  const [week, setWeek] = useState<number | null>(null);
  const at = week ?? SIGNUPS.length - 1;
  const value = SIGNUPS[at];
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <p className="text-label leading-5 text-ink-muted">Weekly signups</p>
      <p className="mt-1 text-display-sm font-medium leading-9 tracking-[-0.02em] text-ink tabular-nums">{value === null ? "No data" : value.toLocaleString("en-US")}</p>
      <p className="mb-4 text-label leading-5 text-ink-muted">{week === null ? "Week of Dec 7 · latest" : `Week of ${SIGNUP_WEEKS[week]}`}</p>
      <LineChart
        label="Weekly signups, Sep 21 to Dec 7, 2026, against the 12 weeks before"
        categories={SIGNUP_WEEKS}
        series={[
          { name: "Signups", values: SIGNUPS, area: true },
          { name: "Previous 12 weeks", values: SIGNUPS_BEFORE, dashed: true },
        ]}
        references={[{ value: 1250, label: "Goal" }]}
        categoryLabel={(w) => `Week of ${w}`}
        labels={{ category: "Week" }}
        active={week}
        onActiveChange={setWeek}
        height={200}
      />
    </div>
  );
}
