# Revenue card

Liquid Glass theme · Blocks · block · ported from Panelo UI (MIT)

A period's revenue total and change over a daily line drawn against the period before, with a 7, 14 or 28 day switch.

```tsx
import { RevenueCard } from "@kilnui/react/glass/blocks";
```

Search words: revenue chart, sales over time, compare periods, this month vs last month, income card, dashboard revenue.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { RevenueCard } from "@kilnui/react/glass/blocks";

/* Revenue card: an online shop's last 28 days against the 28 before. */
const SALES_START = Date.UTC(2026, 10, 15);

const salesDay = (i: number, options: Intl.DateTimeFormatOptions) => new Date(SALES_START + i * 86_400_000).toLocaleDateString("en-US", { ...options, timeZone: "UTC" });

const SALES_DAYS = Array.from({ length: 28 }, (_, i) => salesDay(i, { month: "short", day: "numeric" }));

const SALES_NOW = SALES_DAYS.map((_, i) => Math.round(4200 + i * 38 + Math.sin(i / 1.6) * 640 + ((i * 53) % 7) * 90));

const SALES_BEFORE = SALES_DAYS.map((_, i) => Math.round(3900 + i * 22 + Math.cos(i / 1.9) * 520 + ((i * 31) % 5) * 80));

export default function RevenueCardExample() {
  return (
    <RevenueCard
      headingLevel={3}
      description="Online store, daily"
      categories={SALES_DAYS}
      current={SALES_NOW}
      previous={SALES_BEFORE}
      currentLabel="Last 28 days"
      previousLabel="28 days before"
      dayLabel={(_, i) => salesDay(i, { weekday: "short", month: "short", day: "numeric" })}
      ranges={[7, 14, 28]}
    />
  );
}
```

## API

### RevenueCard

`RevenueCard(props: RevenueCardProps)`. Defaults: `currentLabel = "This period"`, `previousLabel = "Last period"`, `dayLabel = (c) => c`, `currency = "USD"`, `locale = "en-US"`, `title = "Revenue"`, `headingLevel = 2`, `className = ""`.

```ts
export interface RevenueCardProps extends Omit<ComponentProps<"section">, "action" | "title">, PanelStateProps {
  /** The days along the axis, oldest first, e.g. `["Nov 19", …, "Dec 16"]`. */
  categories: string[];
  /** Revenue for each day of this period, in the same order. */
  current: number[];
  /** Revenue for the same days a period earlier; leave it out to drop the comparison. */
  previous?: number[];
  /** Legend name of this period (default "This period"). */
  currentLabel?: string;
  /** Legend name of the period before (default "Last period"). */
  previousLabel?: string;
  /** The tooltip and readout heading for a day, e.g. (day) => `Tue, ${day}`. Defaults to the category. */
  dayLabel?: (category: string, index: number) => string;
  /** Lengths to switch between, newest days kept, e.g. [7, 14, 28]. Leave out for no switch. */
  ranges?: number[];
  /** How many of the latest days show, when you control it, e.g. 14. Defaults to every day. */
  range?: number;
  /** The days shown at first when uncontrolled, e.g. 28. */
  defaultRange?: number;
  /** Called with the new length when someone switches. */
  onRangeChange?: (days: number) => void;
  /** ISO currency code (default "USD"). */
  currency?: string;
  /** Locale for money and numbers (default "en-US"). */
  locale?: string;
  /** Card title (default "Revenue"). */
  title?: ReactNode;
  /** Under the title, e.g. "Online store · daily". */
  description?: ReactNode;
  /** One action at the top right, e.g. an export button. */
  action?: ReactNode;
  /** Heading level for the title (default 2). */
  headingLevel?: HeadingLevel;
  /** Replaces the words the card writes itself, e.g. `{ daysShown: "Angezeigte Tage" }`. */
  labels?: Partial<RevenueCardLabels>;
  /** Replaces the line chart's own words, e.g. `{ hint: "Pfeiltasten lesen jeden Punkt." }`. */
  chartLabels?: Partial<LineChartLabels>;
}
```

### Types

```ts
/** Every word the card writes itself, for translation. */
export interface RevenueCardLabels {
  /** Names the range switch: "Days shown". */
  daysShown: string;
  /** A range in the switch: "{days}D". */
  rangeOption: string;
  /** After the total's change: "vs last period", from `previousLabel`. */
  versus: (previousLabel: string) => string;
  /** The readout's day at rest: "{day} (latest)". */
  latest: string;
  /** Names the card in the chart when `title` is not a string: "Revenue". */
  name: string;
  /** Names the chart: "{name} per day, {from} to {to}". */
  chartSummary: string;
  /** Heads the days in the chart's hidden table: "Day". */
  day: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/revenue-card. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/revenue-card.tsx`.
