/* The same scene as Kiln's stat-card demo, built from the UI Stacks original. */
import { Button } from "../components/actions/button";
import { StatCard } from "../components/data-display/stat-card";
import { Plus } from "lucide-react";
import { useState } from "react";

const usd0 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

// ─── Stat card ──────────────────────────────────────────────────────────────────────────────────
const DAYS = ["Nov 27", "Nov 28", "Nov 29", "Nov 30", "Dec 1", "Dec 2", "Dec 3", "Dec 4", "Dec 5", "Dec 6", "Dec 7", "Dec 8", "Dec 9", "Dec 10"];

const LAST_14_DAYS = [3120, 2860, 3440, 3980, 3610, 2250, 1980, 3720, 4150, 3890, 4420, 4730, 2610, 2380];

const PREVIOUS_14_DAYS = [2940, 2710, 3050, 3300, 3180, 2010, 1890, 3260, 3410, 3350, 3620, 3700, 2280, 2190];

const SALE = 1240;

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

export default function StatCardDemo() {
  const [days, setDays] = useState(LAST_14_DAYS);
  // The headline is the sum of the line, and the delta compares it with the same 14 days before.
  const revenue = sum(days);
  const before = sum(PREVIOUS_14_DAYS);
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <div className="grid w-full gap-4 sm:grid-cols-2">
        <StatCard
          label="Revenue, last 14 days"
          value={revenue}
          format={(v) => usd0.format(v)}
          delta={((revenue - before) / before) * 100}
          comparison="vs previous 14 days"
          data={days}
          previous={PREVIOUS_14_DAYS}
          labels={DAYS}
        />
        <StatCard
          label="Logo churn"
          value={2.1}
          format={(v) => `${v.toFixed(1)}%`}
          delta={-0.4}
          deltaLabel="0.4 pts"
          goodDirection="down"
          comparison="vs November"
          data={[3.4, 3.1, 3.2, 2.8, 2.7, 2.5, 2.1]}
          labels={["Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]}
        />
      </div>
      <Button size="sm" variant="secondary" leadingIcon={<Plus />} onClick={() => setDays((d) => [...d.slice(0, -1), d[d.length - 1] + SALE])}>
        Record a {usd0.format(SALE)} sale today
      </Button>
    </div>
  );
}
