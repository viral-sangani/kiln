# Slope chart

Liquid Glass theme · Charts · component · ported from Arc (MIT)

Before and after values for several items joined by lines, showing who rose, who fell and how ranks changed.

```tsx
import { SlopeChart } from "@kilnui/react/glass";
```

Search words: slopegraph, before and after, change between two periods, rank change, dumbbell alternative, comparison chart.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { SlopeChart } from "@kilnui/react/glass";

// Slope chart: which Scottish lines got more punctual this year? Trains within a minute of the timetable, 2025 to 2026.
// The Far North line rose most after its passing loops opened.
const LINES: { name: string; values: [number, number] }[] = [
  { name: "Far North", values: [71.2, 80.4] },
  { name: "Oban", values: [78.5, 79.1] },
  { name: "Inverness", values: [74.8, 72.6] },
  { name: "Borders", values: [82.3, 85.0] },
  { name: "Ayrshire", values: [86.1, 84.2] },
  { name: "Fife Circle", values: [80.6, 83.7] },
];

export default function OnTimeByLine() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <SlopeChart
        title="Trains on time, by line"
        description="Within a minute of the timetable · 2025 to 2026"
        categories={["2025", "2026"]}
        series={LINES}
        highlight="Far North"
        format={(v) => `${v.toFixed(1)}%`}
        formatChange={(d) => `${d >= 0 ? "+" : "\u2212"}${Math.abs(d).toFixed(1)} pts`}
        ranks
      />
    </div>
  );
}
```

## API

### SlopeChart

`SlopeChart(props: SlopeChartProps)`. Defaults: `highlight = null`, `defaultActive = null`, `ranks = true`, `locale = "en-US"`, `className = ""`.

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
  /** Locale for the default number format, e.g. "de-DE" (default "en-US"). The start stays on the left on a right-to-left page. */
  locale?: string;
  /** Replaces any of the words the chart writes, e.g. `{ empty: "No stations reported" }`. */
  labels?: Partial<SlopeChartLabels>;
}
```

### Also exported

```ts
/** Every word Slope chart writes or reads out. `{name}`, `{count}` and the rest are filled in. */
const slopeChartLabels // 12 keys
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

export type SlopeChartLabels = typeof slopeChartLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/charts/slope-chart. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/slope-chart.tsx`.
