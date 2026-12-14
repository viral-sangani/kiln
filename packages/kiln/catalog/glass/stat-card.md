# Stat card

Liquid Glass theme · Data display · component · ported from UI Stacks (MIT)

One headline number with its change and a small trend line you can scrub point by point.

```tsx
import { StatCard } from "@kiln/ui/glass";
```

Search words: KPI card, metric, stat, sparkline, trend, dashboard tile.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button, StatCard } from "@kiln/ui/glass";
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
```

## API

### StatCard

`StatCard(props: StatCardProps)`. Defaults: `format = (v) => Math.round(v).toLocaleString("en-US")`, `goodDirection = "up"`, `data = []`, `className = ""`.

```ts
export interface StatCardProps {
  label: string;
  /** The headline number. It counts up once, on its first appearance in the viewport. */
  value: number;
  /** Formats the value and the scrubber readout, e.g. as currency. */
  format?: (value: number) => string;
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
  labels?: string[];
  className?: string;
}
```

### Types

```ts
export type StatCardDirection = "up" | "down";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/stat-card.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/data-display/stat-card` in the playground.
