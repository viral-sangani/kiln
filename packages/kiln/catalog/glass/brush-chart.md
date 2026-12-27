# Brush chart

Liquid Glass theme · Charts · component · ported from Arc (MIT)

A detail line chart over an overview of the whole series, with a window you drag or resize to zoom.

```tsx
import { BrushChart } from "@kilnui/react/glass";
```

Search words: range selector, zoom chart, time series, brush, focus and context, overview and detail, range slider.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { BrushChart } from "@kilnui/react/glass";

// Brush chart: the day's highest tide at Avonmouth, January 1 to December 10, 2026, predicted and as it came in.
// Spring tides peak twice a month and highest around the equinoxes; a storm on October 24 pushed the sea 0.7 m above
// the prediction. Made up, but the rhythm is the real one.
const START = Date.UTC(2026, 0, 1);
const DAYS = Array.from({ length: 344 }, (_, i) => new Date(START + i * 86_400_000).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }));
const wobble = (i: number) => {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x) - 0.5;
};
const PREDICTED = DAYS.map((_, i) => {
  const equinox = 1 + 0.16 * Math.cos((4 * Math.PI * (i - 79)) / 365); // bigger springs in March and September
  return Math.round((11.6 + 1.9 * equinox * Math.cos((2 * Math.PI * (i - 6)) / 14.77)) * 100) / 100;
});
const SURGE: Record<number, number> = { 39: 0.42, 40: 0.86, 41: 0.31, 295: 0.38, 296: 0.71, 297: 0.22 };
const OBSERVED = PREDICTED.map((v, i) => Math.round((v + (SURGE[i] ?? wobble(i) * 0.24)) * 100) / 100);

export default function HighTides() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <BrushChart
        title="High water at Avonmouth"
        description="Predicted and observed tide heights"
        categories={DAYS}
        series={[
          { name: "As it came in", values: OBSERVED },
          { name: "Predicted", values: PREDICTED },
        ]}
        defaultRange={[274, 343]}
        minSpan={14}
        format={(v) => `${v.toFixed(2)} m`}
        formatAxis={(v) => `${v} m`}
        categoryLabel={(day) => `${day}, 2026`}
      />
    </div>
  );
}
```

## API

### BrushChart

A detail chart over a small overview of the whole series, with a window you drag, resize or move by keyboard to zoom.

`BrushChart(props: BrushChartProps)`. Defaults: `minSpan = 7`, `categoryLabel = (c) => c`, `height = 200`, `overviewHeight = 48`, `ticks = 4`, `locale = "en-US"`, `className = ""`.

```ts
export interface BrushChartProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** One label per point, oldest first, e.g. a day each: ["Jun 1", "Jun 2", …]. */
  categories: string[];
  /** The lines. The first one is also drawn in the overview under the chart. */
  series: BrushChartSeries[];
  /** The window shown in the detail chart, as first and last category index, e.g. [30, 59] (controlled). */
  range?: [number, number];
  /** The window at first, e.g. [30, 59] (uncontrolled). Defaults to every point. */
  defaultRange?: [number, number];
  /** Called with the new window while it is dragged, resized or moved by keyboard. */
  onRangeChange?: (range: [number, number]) => void;
  /** The fewest points the window may hold, e.g. 14 (default 7). */
  minSpan?: number;
  /** Tooltip, table and spoken values, e.g. (v) => `${v} sign-ups`. */
  format?: (value: number) => string;
  /** Value-axis labels, e.g. (v) => `${v / 1000}k`. */
  formatAxis?: (value: number) => string;
  /** The tooltip heading for a point, e.g. (day) => `${day}, 2026`. Defaults to the category. */
  categoryLabel?: (category: string, index: number) => string;
  /** Detail plot height in px, e.g. 220 (default 200). */
  height?: number;
  /** Overview strip height in px, e.g. 56 (default 48). */
  overviewHeight?: number;
  /** Names the chart for screen readers, e.g. "Daily sign-ups, 2026". Defaults to the title. */
  label?: string;
  /** Heading above the chart, e.g. "Daily sign-ups". */
  title?: string;
  /** Line under the title, e.g. "Drag the window below to zoom". */
  description?: string;
  /** Series key above the chart (default true when there are two or more lines). */
  legend?: boolean;
  /** Gridline intervals on the value axis, e.g. 3 (default 4). */
  ticks?: number;
  /** Locale for numbers, e.g. "de-DE" (default "en-US"). On a right-to-left page the heading, legend and tooltip follow the page; the plot and its window keep time running left to right. */
  locale?: string;
  /** Replaces any of the words the chart writes, e.g. `{ empty: "Not enough readings yet" }`. */
  labels?: Partial<BrushChartLabels>;
}
```

### Also exported

```ts
/** Every word Brush chart writes or reads out. `{name}`, `{from}` and the rest are filled in. */
const brushChartLabels // 9 keys
```

### Types

```ts
export interface BrushChartSeries {
  /** Legend, tooltip and table name, e.g. "Sign-ups". */
  name: string;
  /** One value per category, in the same order as `categories`. */
  values: number[];
  /** Any CSS color, e.g. "var(--kiln-viz-2)". Defaults to Kiln's data colours, viz-1 to viz-5, in order. */
  color?: string;
}

export type BrushChartLabels = typeof brushChartLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/charts/brush-chart. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/brush-chart.tsx`.
