# Slope chart

Liquid Glass theme · Charts · component · ported from Arc (MIT)

Before and after values for several items joined by lines, showing who rose, who fell and how ranks changed.

```tsx
import { SlopeChart } from "@kiln/ui/glass";
```

Search words: slopegraph, before and after, change between two periods, rank change, dumbbell alternative, comparison chart.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { SlopeChart } from "@kiln/ui/glass";

// Slope chart: checkout conversion by channel, Q2 to Q3 2026 (percent).
const SLOPE_CHANNELS: { name: string; values: [number, number] }[] = [
  { name: "Paid search", values: [3.1, 4.4] },
  { name: "Email", values: [5.8, 5.2] },
  { name: "Organic search", values: [2.4, 2.9] },
  { name: "Social", values: [1.2, 1.9] },
  { name: "Referral", values: [3.6, 3.3] },
  { name: "Direct", values: [4.5, 4.7] },
];

export default function SlopeChartExample() {
  return (
    <SlopeChart
      title="Checkout conversion by channel"
      description="Q2 to Q3 2026"
      categories={["Q2", "Q3"]}
      series={SLOPE_CHANNELS}
      highlight="Paid search"
      format={(v) => `${v.toFixed(1)}%`}
      formatChange={(d) => `${d >= 0 ? "+" : "\u2212"}${Math.abs(d).toFixed(1)} pts`}
    />
  );
}
```

## API

### SlopeChart

Before-and-after values for several items, joined by lines, to show how each changed and how their order changed.

`SlopeChart(props: SlopeChartProps)`. Defaults: `highlight = null`, `defaultActive = null`, `ranks = true`, `locale = "en-US"`, `emptyLabel = "No data yet"`, `className = ""`.

```ts
export interface SlopeChartProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** The two moments compared, e.g. ["Q1", "Q2"] or ["2025", "2026"]. */
  categories: [string, string];
  /** One line per item, from its first value to its second. */
  series: SlopeChartSeries[];
  /** Tooltip, label, table and spoken values, e.g. (v) => `${v.toFixed(1)}%`. */
  format?: (value: number) => string;
  /** Formats the change in the tooltip, e.g. (d) => `${d > 0 ? "+" : "−"}${Math.abs(d).toFixed(1)} pts`. */
  formatChange?: (change: number, series: SlopeChartSeries) => string;
  /** The item the story is about, by name, drawn in the accent, e.g. "Paid search". */
  highlight?: string | null;
  /** The item in focus, by name (controlled). The others fade while one is in focus. */
  active?: string | null;
  /** The item in focus at first, by name (uncontrolled). */
  defaultActive?: string | null;
  /** Called with the item in focus, or null when none is. */
  onActiveChange?: (name: string | null) => void;
  /** Rank movement beside each second value (default true). */
  ranks?: boolean;
  /** Plot height in px, e.g. 280 (default 44 per item, at least 200). */
  height?: number;
  /** Names the chart for screen readers, e.g. "Conversion rate by channel, Q1 to Q2". Defaults to the title. */
  label?: string;
  /** Heading above the chart, e.g. "Conversion rate by channel". */
  title?: string;
  /** Line under the title, e.g. "Q1 to Q2 2026". */
  description?: string;
  /** Locale for the default number format, e.g. "de-DE" (default "en-US"). */
  locale?: string;
  /** Shown in place of the chart when there are no items (default "No data yet"). */
  emptyLabel?: string;
}
```

### Types

```ts
export interface SlopeChartSeries {
  /** The item's name, beside its first value, in the tooltip and the table, e.g. "Paid search". */
  name: string;
  /** Its value at the two moments, in the order of `categories`, e.g. [3.1, 4.2]. */
  values: [number, number];
  /** Any CSS color, e.g. "var(--kiln-viz-2)". Defaults to a neutral line; `highlight` takes the accent. */
  color?: string;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/slope-chart.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/charts/slope-chart` in the playground.
