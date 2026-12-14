# Brush chart

Liquid Glass theme · Charts · component · ported from Arc (MIT)

A detail line chart over an overview of the whole series, with a window you drag or resize to zoom.

```tsx
import { BrushChart } from "@kiln/ui/glass";
```

Search words: range selector, zoom chart, time series, brush, focus and context, overview and detail, range slider.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { BrushChart } from "@kiln/ui/glass";

// Brush chart: 180 days of sign-ups up to today (Thu, Dec 10 2026), made up but repeatable.
const BRUSH_START = Date.UTC(2026, 5, 14);

const BRUSH_DAYS = Array.from({ length: 180 }, (_, i) =>
  new Date(BRUSH_START + i * 86_400_000).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }),
);

const brushNoise = (i: number) => {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

const BRUSH_SIGNUPS = BRUSH_DAYS.map((_, i) => {
  const weekday = i % 7; // 0 is a Sunday: Jun 14, 2026 was one
  const weekend = weekday === 0 || weekday === 6 ? 0.72 : 1;
  const launch = i >= 93 && i < 100 ? 1.9 - (i - 93) * 0.12 : 1; // the v3 launch, Sep 15
  return Math.round((310 + i * 1.6) * weekend * launch * (0.86 + brushNoise(i) * 0.28));
});

const BRUSH_ACTIVATED = BRUSH_SIGNUPS.map((v, i) => Math.round(v * (0.48 + brushNoise(i + 500) * 0.14)));

export default function BrushChartExample() {
  return (
    <BrushChart
      title="Daily sign-ups"
      description="Drag the window or its edges to zoom"
      categories={BRUSH_DAYS}
      series={[
        { name: "Sign-ups", values: BRUSH_SIGNUPS },
        { name: "Activated", values: BRUSH_ACTIVATED },
      ]}
      defaultRange={[119, 179]}
      minSpan={14}
      categoryLabel={(day) => `${day}, 2026`}
    />
  );
}
```

## API

### BrushChart

A detail chart over a small overview of the whole series, with a window you drag, resize or move by keyboard to zoom.

`BrushChart(props: BrushChartProps)`. Defaults: `minSpan = 7`, `categoryLabel = (c) => c`, `height = 200`, `overviewHeight = 48`, `ticks = 4`, `locale = "en-US"`, `emptyLabel = "No data yet"`, `className = ""`.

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
  /** Locale for the default number formats, e.g. "de-DE" (default "en-US"). */
  locale?: string;
  /** Shown in place of the chart with fewer than two points (default "No data yet"). */
  emptyLabel?: string;
}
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
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/brush-chart.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/charts/brush-chart` in the playground.
