# Grouped bar

Liquid Glass theme · Charts · component · ported from UI Stacks (MIT)

Side-by-side bars for a few series across categories, with a tooltip per group.

```tsx
import { GroupedBar } from "@kiln/ui/glass";
```

Search words: grouped bar chart, clustered bars, multi-series, comparison chart, column chart, categories.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { GroupedBar } from "@kiln/ui/glass";

const usd = (v: number) => `$${Math.round(v).toLocaleString("en-US")}`;

const usdShort = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 });

export default function GroupedBarExample() {
  return (
    <GroupedBar
      label="Revenue by channel, June to November 2026"
      categories={["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"]}
      series={[
        { name: "Online", values: [18400, 21250, 19800, 24600, 27300, 31900] },
        { name: "In store", values: [12900, 13400, 15100, 14250, 16800, 21400] },
        { name: "Wholesale", values: [8200, 7600, 9400, 10100, 9850, 11300] },
      ]}
      max={40000}
      ticks={4}
      format={usd}
      formatAxis={(v) => usdShort.format(v)}
      groupLabel={(month) => `${month} 2026`}
    />
  );
}
```

## API

### GroupedBar

`GroupedBar(props: GroupedBarProps)`. Defaults: `orientation = "vertical"`, `ticks = 3`, `format = (v) => v.toLocaleString("en-US")`, `formatAxis = (v) => compact.format(v)`, `groupLabel = (c) => c`, `label = "Grouped bar chart"`, `legend = true`, `className = ""`.

```ts
export interface GroupedBarProps {
  /** The groups along the axis, e.g. months or quarters. */
  categories: string[];
  series: GroupedBarSeries[];
  /** Vertical bars grow up; horizontal bars grow right (better for long category names). */
  orientation?: "vertical" | "horizontal";
  /** Top of the value axis. Defaults to a round number above the largest value. */
  max?: number;
  /** Gridline intervals on the value axis (default 3). */
  ticks?: number;
  /** Tooltip values and the spoken labels, e.g. "$18,000". */
  format?: (value: number) => string;
  /** Value-axis labels, e.g. "$20k". */
  formatAxis?: (value: number) => string;
  /** The tooltip heading for a group, e.g. "Aug 2026". Defaults to the category. */
  groupLabel?: (category: string, index: number) => string;
  /** Plot height in px (default 200 vertical, 67 per group horizontal). */
  height?: number;
  /** Names the chart for screen readers, e.g. "Revenue by channel, May to Oct". */
  label?: string;
  legend?: boolean;
  className?: string;
}
```

### Types

```ts
export interface GroupedBarSeries {
  /** Legend and tooltip name, e.g. "Online". */
  name: string;
  /** One value per category, in the same order as `categories`. */
  values: number[];
  /** Any CSS color. Defaults to Kiln's data colours, viz-1 to viz-5, in order. */
  color?: string;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/grouped-bar.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/charts/grouped-bar` in the playground.
