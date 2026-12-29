# Bar chart

Liquid Glass theme · Charts · primitive · ported from Arc (MIT)

Bars for one or more series, side by side or stacked, vertical or horizontal, for comparing amounts across categories.

```tsx
import { BarChart } from "@kilnui/react/glass";
```

Search words: column chart, grouped bar chart, clustered columns, stacked bar chart, horizontal bar chart, negative values, recharts BarChart.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { BarChart } from "@kilnui/react/glass";

// Bar chart: which months were wetter than usual at Kew Gardens? This year's rain beside the 1991–2020 average, in mm.
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default function WetterThanUsual() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <BarChart
        title="Rain at Kew Gardens"
        description="2026 beside the 1991–2020 average · millimetres"
        label="Monthly rainfall at Kew Gardens in 2026 beside the 1991 to 2020 average"
        categories={MONTHS}
        series={[
          { name: "2026", values: [88.4, 61.2, 31.5, 22.8, 49.6, 12.1, 18.7, 71.3, 64.0, 102.6, 94.2, 58.9] },
          { name: "Average", values: [53.1, 40.9, 37.8, 43.2, 46.4, 45.0, 44.2, 51.3, 50.6, 68.5, 64.7, 56.0], color: "var(--kiln-viz-3)" },
        ]}
        ticks={4}
        format={(v) => `${v.toFixed(1)} mm`}
        formatAxis={(v) => `${v}`}
        categoryLabel={(month) => `${month} 2026`}
      />
    </div>
  );
}
```

## API

### BarChart

`BarChart(props: BarChartProps)`. Defaults: `stacked = false`, `orientation = "vertical"`, `ticks = 3`, `categoryLabel = (c) => c`, `references = []`, `locale = "en-US"`, `className = ""`.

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
  categoryLabel?: (category: string, index: number) => string;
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
  /** The key above the plot, naming the series and the reference lines. Default: shown when there is more than one series or any reference. */
  legend?: boolean;
  /** Replaces any of the words the chart writes, e.g. `{ empty: "No trains ran" }`. */
  labels?: Partial<BarChartLabels>;
  /** Locale for numbers, e.g. "de-DE" (default "en-US"). On a right-to-left page the heading, legend and tooltip follow the page; the plot keeps its axes as drawn. */
  locale?: string;
}
```

### Also exported

```ts
/** Every word Bar chart shows or reads out. `{high}`, `{highAt}` and the rest are filled in. */
const barChartLabels = {
  /** The chart's name when it has no `title` or `label`. */
  chart: "Bar chart",
  /** Shown in the plot when there is nothing to draw. */
  empty: "No data yet",
  /** In place of a value that is missing. */
  missing: "No data",
  /** The stack's sum in the tooltip and in what screen readers hear. */
  total: "Total",
  /** Opens the summary of a stacked chart; `{series}` lists them, e.g. "Rain and Snow". */
  stacked: "{series} stacked.",
  /** The summary read by screen readers. */
  extremes: "Highest {highAt}, {high}. Lowest {lowAt}, {low}.",
  /** The summary of a stacked chart. */
  stackExtremes: "Highest total {highAt}, {high}. Lowest total {lowAt}, {low}.",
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

export type BarChartLabels = typeof barChartLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/charts/bar-chart. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/bar-chart.tsx`.
