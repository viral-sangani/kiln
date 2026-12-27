# Trends card

Liquid Glass theme · Blocks · block · ported from Panelo UI (MIT)

Several metrics' percentage changes on one band around zero, with each value read out above at the crosshair.

```tsx
import { TrendsCard } from "@kilnui/react/glass/blocks";
```

Search words: percent change chart, metrics trends, year over year, growth lines, kpi trends, comparison lines.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { TrendsCard, type TrendsCardSeries } from "@kilnui/react/glass/blocks";

/* Trends card: three store metrics, each as a change against the same day a year earlier. */
const TREND_DAYS = Array.from({ length: 96 }, (_, i) => new Date(Date.UTC(2026, 8, 8 + i)).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }));

const round1 = (v: number) => Math.round(v * 10) / 10;

const TRENDS: TrendsCardSeries[] = [
  { name: "Conversion rate", values: TREND_DAYS.map((_, i) => round1(3 * Math.sin(i / 8) + i * 0.05 - 1 + ((i * 13) % 5) * 0.3)) },
  { name: "Average order", values: TREND_DAYS.map((_, i) => round1(4 * Math.cos(i / 11) - 0.5 + ((i * 7) % 3) * 0.4)) },
  { name: "Refunds", values: TREND_DAYS.map((_, i) => round1(-2.5 * Math.sin(i / 6 + 1) - i * 0.03 + ((i * 11) % 4) * 0.3)) },
];

export default function TrendsCardExample() {
  return <TrendsCard headingLevel={3} description="Change vs a year earlier" categories={TREND_DAYS} series={TRENDS} dateLabel={(day) => `${day}, 2026`} />;
}
```

## API

### TrendsCard

`TrendsCard(props: TrendsCardProps)`. Defaults: `dateLabel = (c) => c`, `title = "Trends"`, `description = "Change vs prior period"`, `headingLevel = 2`, `locale = "en-US"`, `className = ""`.

```ts
export interface TrendsCardProps extends Omit<ComponentProps<"section">, "action" | "title">, PanelStateProps {
  /** The days along the axis, oldest first, e.g. `["May 2", …, "Aug 5"]`. */
  categories: string[];
  /** Two to five series of percentage changes. */
  series: TrendsCardSeries[];
  /** The picker's ranges. Default: the last month, two months and everything. */
  ranges?: TrendsCardRange[];
  /** The picked range's value, when you control it. */
  range?: string;
  /** The range at first when uncontrolled. Defaults to the last one. */
  defaultRange?: string;
  /** Called with the new range's value. */
  onRangeChange?: (value: string) => void;
  /** The readout's date for a day, e.g. (day) => `${day}, 2026`. Defaults to the category. */
  dateLabel?: (category: string, index: number) => string;
  /** The band either side of zero, e.g. 10 for −10% to 10%. Defaults to a round number above the largest change. */
  limit?: number;
  /** Formats a change (default "+4.8%" with a true minus). */
  format?: (value: number) => string;
  /** Card title (default "Trends"). */
  title?: ReactNode;
  /** Before the readout's date (default "Change vs prior period"). */
  description?: string;
  /** One action at the top right, after the range picker. */
  action?: ReactNode;
  /** Heading level for the title (default 2). */
  headingLevel?: HeadingLevel;
  /** Locale for the numbers (default "en-US"). */
  locale?: string;
  /** Replaces the words the card writes itself, e.g. `{ range: "Zeitraum" }`. */
  labels?: Partial<TrendsCardLabels>;
  /** Replaces the line chart's own words, e.g. `{ hint: "Pfeiltasten lesen jeden Punkt." }`. */
  chartLabels?: Partial<LineChartLabels>;
}
```

### Types

```ts
export interface TrendsCardSeries {
  /** Legend name, e.g. "Conversions". */
  name: string;
  /** One change per day, in percent, e.g. 4.8 for +4.8%; `null` breaks the line. */
  values: (number | null)[];
  /** Any CSS color. Defaults to Kiln's data colours, viz-1 to viz-5, in order. */
  color?: string;
}

export interface TrendsCardRange {
  /** What the picker holds, e.g. "1M". */
  value: string;
  /** What people read, e.g. "Last month". */
  label: string;
  /** How many of the latest days it shows, e.g. 31. */
  days: number;
}

/** Every word the card writes itself, for translation. */
export interface TrendsCardLabels {
  /** The default ranges: "Last month", "Last 2 months" and "All days". */
  lastMonth: string;
  lastTwoMonths: string;
  allDays: string;
  /** Names the range picker: "Range". */
  range: string;
  /** Names the readings: "Readings for {date}". */
  readingsFor: string;
  /** Names the readings when there is no day: "Readings". */
  readings: string;
  /** Names the card in the chart when `title` is not a string: "Trends". */
  name: string;
  /** Names the chart: "Trends, change vs prior period, May 2 to Aug 5". */
  chartSummary: (name: string, description: string, from: string, to: string) => string;
  /** Heads the days in the chart's hidden table: "Day". */
  day: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/trends-card. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/trends-card.tsx`.
