# Line chart

Liquid Glass theme · Charts · component · ported from Arc (MIT)

One or more series over time, with a crosshair and tooltip, gaps for missing values and reference lines.

```tsx
import { LineChart } from "@kiln/ui/glass";
```

Search words: line graph, time series, trend chart, area chart, multi-line chart, recharts LineChart, crosshair.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { LineChart } from "@kiln/ui/glass";
import { useState } from "react";

// Line chart: twelve weeks of signups against the twelve before, with a goal. Tracking was down the week of Oct 26.
const SIGNUP_WEEKS = ["Sep 21", "Sep 28", "Oct 5", "Oct 12", "Oct 19", "Oct 26", "Nov 2", "Nov 9", "Nov 16", "Nov 23", "Nov 30", "Dec 7"];

const SIGNUPS = [812, 864, 931, 905, 1012, null, 1104, 1186, 1152, 1238, 1311, 1402];

const SIGNUPS_BEFORE = [702, 688, 745, 760, 731, 802, 815, 790, 846, 871, 830, 894];

export default function SignupTrend() {
  const [week, setWeek] = useState<number | null>(null);
  const at = week ?? SIGNUPS.length - 1;
  const value = SIGNUPS[at];
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <p className="text-label leading-5 text-ink-muted">Weekly signups</p>
      <p className="mt-1 text-display-sm font-medium leading-9 tracking-[-0.02em] text-ink tabular-nums">{value === null ? "No data" : value.toLocaleString("en-US")}</p>
      <p className="mb-4 text-label leading-5 text-ink-muted">{week === null ? "Week of Dec 7 · latest" : `Week of ${SIGNUP_WEEKS[week]}`}</p>
      <LineChart
        label="Weekly signups, Sep 21 to Dec 7, 2026, against the 12 weeks before"
        categories={SIGNUP_WEEKS}
        series={[
          { name: "Signups", values: SIGNUPS, area: true },
          { name: "Previous 12 weeks", values: SIGNUPS_BEFORE, dashed: true },
        ]}
        references={[{ value: 1250, label: "Goal" }]}
        groupLabel={(w) => `Week of ${w}`}
        categoryName="Week"
        active={week}
        onActiveChange={setWeek}
        height={200}
      />
    </div>
  );
}
```

## API

### LineChart

`LineChart(props: LineChartProps)`. Defaults: `curve = "smooth"`, `area = false`, `references = []`, `ticks = 4`, `groupLabel = (c) => c`, `height = 220`, `categoryName = "Category"`, `emptyLabel = "No data yet"`, `defaultActive = null`, `locale = "en-US"`, `className = ""`.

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
  groupLabel?: (category: string, index: number) => string;
  /** Plot height in px (default 220). The width follows the container. */
  height?: number;
  /** Names the chart for screen readers, e.g. "Signups per day, November 2026". Defaults to the title. */
  label?: string;
  /** Heading above the chart, e.g. "Signups". */
  title?: string;
  /** Under the title, e.g. "Last 30 days". */
  description?: string;
  /** The series key above the plot. Default: shown when there is more than one series. */
  legend?: boolean;
  /** Names the categories in the data table read by screen readers, e.g. "Day" (default "Category"). */
  categoryName?: string;
  /** Shown in the plot when there is nothing to draw (default "No data yet"). */
  emptyLabel?: string;
  /** The point under the crosshair (index), or null. Hover and the arrow keys set it. */
  active?: number | null;
  defaultActive?: number | null;
  /** Called as the crosshair moves, and with null when it leaves; use it to drive a headline readout. */
  onActiveChange?: (index: number | null) => void;
  /** Locale for the default number formats, e.g. "de-DE" (default "en-US"). */
  locale?: string;
}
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
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/line-chart.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/charts/line-chart` in the playground.
