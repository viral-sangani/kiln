# Line chart

Liquid Glass theme · Charts · primitive · ported from Arc (MIT)

One or more series over time, with a crosshair and tooltip, gaps for missing values and reference lines.

```tsx
import { LineChart } from "@kilnui/react/glass";
```

Search words: line graph, time series, trend chart, area chart, multi-line chart, recharts LineChart, crosshair.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { LineChart } from "@kilnui/react/glass";
import { useState } from "react";

// Line chart: did the Severn at Worcester go over its flood alert level this January? The gauge was offline on the 17th.
const JANUARY = Array.from({ length: 28 }, (_, i) => `Jan ${i + 1}`);

const LEVEL_2026 = [
  2.12, 2.08, 2.15, 2.31, 2.64, 2.98, 3.41, 3.96, 4.52, 4.97, 5.18, 5.06, 4.71, 4.28, 3.86, 3.52, null, 3.04, 2.88, 2.79, 2.86, 3.18,
  3.72, 4.16, 4.31, 4.12, 3.77, 3.41,
];

const LEVEL_2025 = [
  2.41, 2.38, 2.33, 2.29, 2.36, 2.52, 2.61, 2.58, 2.47, 2.39, 2.32, 2.28, 2.35, 2.71, 3.06, 3.21, 3.12, 2.94, 2.77, 2.63, 2.55, 2.49,
  2.44, 2.40, 2.37, 2.36, 2.42, 2.51,
];

const metres = (v: number) => `${v.toFixed(2)} m`;

export default function RiverLevel() {
  const [day, setDay] = useState<number | null>(null);
  const at = day ?? LEVEL_2026.length - 1;
  const level = LEVEL_2026[at];
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <p className="text-label leading-5 text-ink-muted">Severn at Worcester</p>
      <p className="mt-1 text-display-sm font-medium leading-9 tracking-[-0.02em] text-ink tabular-nums">{level === null ? "No reading" : metres(level)}</p>
      <p className="mb-4 text-label leading-5 text-ink-muted">{day === null ? "Jan 28, 2026 · latest" : `${JANUARY[day]}, 2026`}</p>
      <LineChart
        label="River level at Worcester each day, January 2026, against January 2025, with the flood alert level"
        categories={JANUARY}
        series={[
          { name: "January 2026", values: LEVEL_2026, area: true },
          { name: "January 2025", values: LEVEL_2025, dashed: true },
        ]}
        references={[{ value: 4, label: "Flood alert" }]}
        min={0}
        format={metres}
        formatAxis={(v) => `${v} m`}
        labels={{ category: "Day" }}
        active={day}
        onActiveChange={setDay}
        height={200}
      />
    </div>
  );
}
```

## API

### LineChart

`LineChart(props: LineChartProps)`. Defaults: `curve = "smooth"`, `area = false`, `references = []`, `ticks = 4`, `categoryLabel = (c) => c`, `height = 220`, `defaultActive = null`, `locale = "en-US"`, `className = ""`.

```ts
export interface LineChartProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** The points along the x axis, e.g. days or months. */
  categories: string[];
  /** One or more lines. */
  series: LineChartSeries[];
  /** Smooth curves that never overshoot the data (default), straight segments, or steps. */
  curve?: "smooth" | "linear" | "step";
  /** Fills the area under every line (default false); a series can override it. */
  area?: boolean;
  /** Dashed horizontal lines for targets, limits or averages, e.g. `[{ value: 40000, label: "Target" }]`. */
  references?: LineChartReference[];
  /** Bottom of the value axis. Defaults to zero, or a round number below the lowest value when it is negative. */
  min?: number;
  /** Top of the value axis. Defaults to a round number above the largest value. */
  max?: number;
  /** Gridline intervals on the value axis (default 4). */
  ticks?: number;
  /** Tooltip values and the spoken labels, e.g. "$18,000". */
  format?: (value: number) => string;
  /** Value-axis labels, e.g. "$20k". */
  formatAxis?: (value: number) => string;
  /** The tooltip heading for a category, e.g. "Tue, Dec 8". Defaults to the category. */
  categoryLabel?: (category: string, index: number) => string;
  /** Plot height in px (default 220). The width follows the container. */
  height?: number;
  /** Names the chart for screen readers, e.g. "Signups per day, November 2026". Defaults to the title. */
  label?: string;
  /** Heading above the chart, e.g. "Signups". */
  title?: string;
  /** Under the title, e.g. "Last 30 days". */
  description?: string;
  /** The key above the plot, naming the series and the reference lines. Default: shown when there is more than one series or any reference. */
  legend?: boolean;
  /** Replaces any of the words the chart writes, e.g. `{ empty: "No readings yet", category: "Day" }`. */
  labels?: Partial<LineChartLabels>;
  /** The point under the crosshair (index), or null. Hover and the arrow keys set it. */
  active?: number | null;
  defaultActive?: number | null;
  /** Called as the crosshair moves, and with null when it leaves; use it to drive a headline readout. */
  onActiveChange?: (index: number | null) => void;
  /** Locale for numbers, e.g. "de-DE" (default "en-US"). On a right-to-left page the heading, legend and tooltip follow the page; the plot keeps time running left to right. */
  locale?: string;
}
```

### Also exported

```ts
/** Every word Line chart shows or reads out. `{name}`, `{from}` and the rest are filled in. */
const lineChartLabels // 8 keys
```

### Types

```ts
export interface LineChartSeries {
  /** Legend and tooltip name, e.g. "Signups". */
  name: string;
  /** One value per category, in the same order as `categories`. `null` marks a missing value: the line breaks there. */
  values: (number | null)[];
  /** Any CSS color. Defaults to Kiln's data colours, viz-1 to viz-5, in order. */
  color?: string;
  /** A dashed line, e.g. for last year or a forecast. */
  dashed?: boolean;
  /** Fills the area under this line. Defaults to the chart's `area`. */
  area?: boolean;
}

export interface LineChartReference {
  /** Where the line sits on the value axis, e.g. 40000. */
  value: number;
  /** Shown at the line's right end and read out in the summary, e.g. "Target". */
  label: string;
}

export type LineChartLabels = typeof lineChartLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/charts/line-chart. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/line-chart.tsx`.
