# Pixel chart

Liquid Glass theme · Charts · component · ported from Panelo UI (MIT)

Stacked columns drawn as a grid of small square pixels, with a crosshair, a tooltip per group and a total.

```tsx
import { PixelChart } from "@kilnui/react/glass";
```

Search words: dot matrix chart, pixel bar chart, led bar chart, stacked column chart, sales trend, waffle columns.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { PixelChart, type PixelChartSeries } from "@kilnui/react/glass";

/* Pixel chart: trains along the sea wall at Dawlish each day of one week. On Saturday waves came over the wall and the
   line closed after the morning, so only a handful ran. */
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const TRAINS: PixelChartSeries[] = [
  { name: "Passenger", values: [96, 98, 97, 99, 104, 18, 64] },
  { name: "Freight", values: [12, 14, 11, 13, 10, 0, 4] },
];

export default function SeaWallTrains() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <PixelChart
        title="Trains past Dawlish"
        description="Each day, December 7 to 13 · the line shut on Saturday"
        categories={WEEKDAYS}
        series={TRAINS}
        format={(v) => `${v} trains`}
        labels={{ category: "Day" }}
      />
    </div>
  );
}
```

## API

### PixelChart

`PixelChart(props: PixelChartProps)`. Defaults: `ticks = 3`, `rows = 24`, `categoryLabel = (c) => c`, `height = 240`, `defaultActive = null`, `locale = "en-US"`, `className = ""`.

```ts
export interface PixelChartProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** The groups along the x axis, e.g. months. */
  categories: string[];
  /** One or more series, stacked from the bottom in this order. */
  series: PixelChartSeries[];
  /** Top of the value axis. Defaults to a round number above the tallest stack. */
  max?: number;
  /** Gridline intervals on the value axis (default 3). */
  ticks?: number;
  /** Squares in a full column (default 24). Rounded to fit the axis's intervals. */
  rows?: number;
  /** Columns per category, e.g. 5. Defaults to as many as keep each square near 10 px wide (an odd number). */
  columns?: number;
  /** Tooltip values and the spoken labels, e.g. "$18,000". */
  format?: (value: number) => string;
  /** Value-axis labels, e.g. "$20k". */
  formatAxis?: (value: number) => string;
  /** The tooltip heading for a category, e.g. "June 2026". Defaults to the category. */
  categoryLabel?: (category: string, index: number) => string;
  /** Plot height in px (default 240). The width follows the container. */
  height?: number;
  /** Names the chart for screen readers, e.g. "Revenue by month, 2026". Defaults to the title. */
  label?: string;
  /** Heading above the chart, e.g. "Revenue". */
  title?: string;
  /** Under the title, e.g. "New and returning customers". */
  description?: string;
  /** The series key above the plot. Default: shown when there is more than one series. */
  legend?: boolean;
  /** Replaces any of the words the chart writes, e.g. `{ empty: "No trains logged", category: "Month" }`. */
  labels?: Partial<PixelChartLabels>;
  /** The highlighted category (index), or null. Hover and the arrow keys move it; it stays where the pointer left it. */
  active?: number | null;
  /** The category highlighted at first when uncontrolled, e.g. 5. */
  defaultActive?: number | null;
  /** Called as the guide moves, and with null after Escape; use it to drive a headline readout. */
  onActiveChange?: (index: number | null) => void;
  /** Locale for numbers, e.g. "de-DE" (default "en-US"). On a right-to-left page the heading, legend and tooltip follow the page; the plot keeps time running left to right. */
  locale?: string;
}
```

### Also exported

```ts
/** Every word Pixel chart shows or reads out. `{name}`, `{from}` and the rest are filled in. */
const pixelChartLabels // 11 keys
```

### Types

```ts
export interface PixelChartSeries {
  /** Legend and tooltip name, e.g. "New customers". */
  name: string;
  /** One value per category, in the same order as `categories`; `null` counts as nothing. Series stack bottom up. */
  values: (number | null)[];
  /** Any CSS color. Defaults to Kiln's data colours, viz-1 to viz-5, in order. */
  color?: string;
}

export type PixelChartLabels = typeof pixelChartLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/charts/pixel-chart. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/pixel-chart.tsx`.
