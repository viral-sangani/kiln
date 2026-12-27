"use client";

import { Button, StatCard } from "@kilnui/react/porcelain";
import { Plus } from "lucide-react";
import { useState } from "react";

const gbp0 = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 });

// ─── Stat card: the nursery's spring takings and the seed library's germination tests ──────────
const DAYS = ["Apr 1", "Apr 2", "Apr 3", "Apr 4", "Apr 5", "Apr 6", "Apr 7", "Apr 8", "Apr 9", "Apr 10", "Apr 11", "Apr 12", "Apr 13", "Apr 14"];

/** Takings per day; the weekends are the busy days. */
const LAST_14_DAYS = [880, 940, 1210, 2840, 3360, 760, 690, 910, 1020, 1390, 3120, 3870, 820, 740];

const PREVIOUS_14_DAYS = [610, 700, 830, 2290, 2710, 540, 520, 680, 750, 960, 2480, 2950, 590, 610];

const TRAY = 48;

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

export default function StatCardDemo() {
  const [days, setDays] = useState(LAST_14_DAYS);
  // The headline is the sum of the line, and the delta compares it with the same 14 days before.
  const takings = sum(days);
  const before = sum(PREVIOUS_14_DAYS);
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <div className="grid w-full gap-4 sm:grid-cols-2">
        <StatCard
          label="Plant sales, first two weeks of April"
          value={takings}
          format={(v) => gbp0.format(v)}
          locale="en-GB"
          delta={((takings - before) / before) * 100}
          comparison="vs the same days last year"
          data={days}
          previous={PREVIOUS_14_DAYS}
          pointLabels={DAYS}
        />
        <StatCard
          label="Library seed that sprouted"
          value={88}
          format={(v) => `${v}%`}
          delta={-3}
          deltaLabel="3 pts"
          comparison="vs last winter’s tests"
          data={[93, 91, 92, 90, 89, 91, 88]}
          pointLabels={["2020", "2021", "2022", "2023", "2024", "2025", "2026"]}
        />
      </div>
      <Button size="sm" variant="secondary" leadingIcon={<Plus />} onClick={() => setDays((d) => [...d.slice(0, -1), d[d.length - 1] + TRAY])}>
        Ring up a {gbp0.format(TRAY)} tray of plugs
      </Button>
    </div>
  );
}
