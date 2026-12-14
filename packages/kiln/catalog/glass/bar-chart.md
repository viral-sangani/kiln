# Bar chart

Liquid Glass theme · Charts · component · ported from Arc (MIT)

Bars for one or more series, side by side or stacked, vertical or horizontal, with negative values below zero.

```tsx
import { BarChart } from "@kiln/ui/glass";
```

Search words: column chart, stacked bar chart, horizontal bar chart, histogram, negative values, recharts BarChart.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { BarChart } from "@kiln/ui/glass";

const usdShort = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 });

// Bar chart: revenue by month, stacked, with refunds below zero.
const usdWhole = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export default function BarChartExample() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <BarChart
        title="Net revenue"
        description="By month, July to December 2026 · refunds below zero"
        label="Net revenue by month, July to December 2026, stacked by source, refunds below zero"
        categories={["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]}
        series={[
          { name: "Subscriptions", values: [42100, 44800, 47200, 49900, 53400, 58100] },
          { name: "Services", values: [8200, 6900, 9400, 7100, 10200, 12600] },
          { name: "Refunds", values: [-3100, -2400, -5800, -2900, -3600, -4400], color: "var(--kiln-critical)" },
        ]}
        stacked
        ticks={4}
        references={[{ value: 60000, label: "Target" }]}
        format={(v) => usdWhole.format(v)}
        formatAxis={(v) => usdShort.format(v)}
        groupLabel={(month) => `${month} 2026`}
      />
    </div>
  );
}
```

## API

### BarChart

`BarChart(props: BarChartProps)`. Defaults: `stacked = false`, `orientation = "vertical"`, `ticks = 3`, `groupLabel = (c) => c`, `references = []`, `emptyLabel = "No data yet"`, `locale = "en-US"`, `className = ""`.

```ts
export interface BarChartProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** The groups along the axis, e.g. months or regions. */
  categories: string[];
  /** One series for a plain bar chart; several sit side by side, or on top of each other with `stacked`. */
  series: BarChartSeries[];
  /** Stack the series into one bar per category (positive values up, negative values down). */
  stacked?: boolean;
  /** Vertical bars grow up; horizontal bars grow right (better for long category names). */
  orientation?: "vertical" | "horizontal";
  /** Bottom of the value axis. Defaults to zero, or a round number below the lowest value when it is negative. */
  min?: number;
  /** Top of the value axis. Defaults to a round number above the largest value (or stack). */
  max?: number;
  /** Gridline intervals on the value axis (default 3). */
  ticks?: number;
  /** Tooltip values and the spoken labels, e.g. "$18,000". */
  format?: (value: number) => string;
  /** Value-axis labels, e.g. "$20k". */
  formatAxis?: (value: number) => string;
  /** The tooltip heading for a group, e.g. "Aug 2026". Defaults to the category. */
  groupLabel?: (category: string, index: number) => string;
  /** Plot height in px (default 200 vertical; horizontal grows with the categories). */
  height?: number;
  /** Dashed lines for targets, limits or averages, named in the legend, e.g. `[{ value: 25000, label: "Average" }]`. */
  references?: BarChartReference[];
  /** Names the chart for screen readers, e.g. "Revenue by channel, May to Oct". Defaults to the title. */
  label?: string;
  /** Heading above the chart, e.g. "Revenue". */
  title?: string;
  /** Under the title, e.g. "By channel · last 6 months". */
  description?: string;
  /** The series key above the plot. Default: shown when there is more than one series. */
  legend?: boolean;
  /** Shown in the plot when there is nothing to draw (default "No data yet"). */
  emptyLabel?: string;
  /** Locale for the default number formats, e.g. "de-DE" (default "en-US"). */
  locale?: string;
}
```

### Types

```ts
export interface BarChartSeries {
  /** Legend and tooltip name, e.g. "Online". */
  name: string;
  /** One value per category, in the same order as `categories`. Negative values grow down (or left) from zero; `null` draws nothing. */
  values: (number | null)[];
  /** Any CSS color. Defaults to Kiln's data colours, viz-1 to viz-5, in order. */
  color?: string;
}

export interface BarChartReference {
  /** Where the line sits on the value axis, e.g. 25000. */
  value: number;
  /** Shown at the line's end and read out in the summary, e.g. "Average". */
  label: string;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/bar-chart.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/charts/bar-chart` in the playground.
