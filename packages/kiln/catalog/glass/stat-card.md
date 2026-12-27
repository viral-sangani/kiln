# Stat card

Liquid Glass theme · Data display · component · ported from UI Stacks (MIT)

One headline number with its change and a small trend line you can scrub point by point.

```tsx
import { StatCard } from "@kilnui/react/glass";
```

Search words: KPI card, metric, stat, sparkline, trend, dashboard tile.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button, StatCard } from "@kilnui/react/glass";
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
```

## API

### StatCard

`StatCard(props: StatCardProps)`. Defaults: `locale = "en-US"`, `goodDirection = "up"`, `data = []`, `className = ""`.

```ts
export interface StatCardProps extends Omit<ComponentProps<"div">, "children"> {
  /** What the number counts, e.g. "Packets lent". */
  label: string;
  /** The headline number. It counts up once, on its first appearance in the viewport. */
  value: number;
  /** Formats the value and the scrubber readout, e.g. as currency (default whole numbers in `locale`). */
  format?: (value: number) => string;
  /** BCP 47 locale for the default format and the delta, e.g. "de-DE" (default "en-US"). */
  locale?: string;
  /** Change against the previous period, e.g. 12.4 or -0.4. Its sign picks the arrow. */
  delta?: number;
  /** Replaces the default delta text ("12.4%"), e.g. "0.4 pts". */
  deltaLabel?: string;
  /** Which way is good news: "up" for revenue, "down" for churn. Sets green or red. */
  goodDirection?: StatCardDirection;
  /** Muted text after the delta, e.g. "vs October". */
  comparison?: string;
  /** This period, one value per point (the solid line). */
  data?: number[];
  /** The previous period at the same spacing (the lighter grey line). Leave it out to hide the comparison. */
  previous?: number[];
  /** One label per point for the scrubber readout, e.g. "Nov 3". */
  pointLabels?: string[];
  /** Replace any built-in string, e.g. for another language. */
  labels?: Partial<StatCardLabels>;
}
```

### Also exported

```ts
/** Every string the card writes or announces. `{label}`, `{from}` and the rest are filled in. */
const statCardLabels = {
  point: "Point {n}",
  previous: "previous period {value}",
  trend: "{label} trend: {from} to {to}",
  previousTrend: "; previous period {from} to {to}",
  scrub: "{label}, point by point",
  hint: "Use the arrow keys to read each point.",
  up: "Up",
  down: "Down",
  same: "No change,",
}
```

### Types

```ts
export type StatCardDirection = "up" | "down";

export type StatCardLabels = typeof statCardLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/data-display/stat-card. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/stat-card.tsx`.
