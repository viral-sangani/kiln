# Pie chart

Liquid Glass theme · Charts · component · ported from Panelo UI (MIT)

Shares of a whole as a pie, or a donut with the total in the middle, with a legend that lifts and pins a slice.

```tsx
import { PieChart } from "@kiln/ui/glass";
```

Search words: donut chart, doughnut chart, ring chart, share of total, proportion chart, recharts pie.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { PieChart, type PieChartSlice } from "@kiln/ui/glass";

// Pie chart: what made trains late on the Hope Valley line in November? Leaf fall puts the rails' grip first.
// The donut answers another question on the same line: how people reach a village station in the Peak District.
const DELAY_CAUSES: PieChartSlice[] = [
  { label: "Leaves on the line", value: 1840 },
  { label: "Signal faults", value: 960 },
  { label: "Flooding", value: 610 },
  { label: "Train faults", value: 520 },
  { label: "Crew shortages", value: 290 },
  { label: "Trespass", value: 140 },
];
const TO_THE_STATION: PieChartSlice[] = [
  { label: "Walked", value: 540 },
  { label: "Drove and parked", value: 310 },
  { label: "Bus", value: 190 },
  { label: "Dropped off", value: 120 },
  { label: "Cycled", value: 40 },
];

export default function DelayCauses() {
  return (
    <div className="flex w-full flex-wrap items-start justify-center gap-x-10 gap-y-8 rounded-panel bg-panel p-5 shadow-resting">
      <PieChart title="Why trains ran late" description="Hope Valley line · November 2026" slices={DELAY_CAUSES} format={(v) => `${v.toLocaleString("en-US")} min`} />
      <PieChart
        variant="donut"
        title="Getting to Hathersage station"
        description="Passenger survey · 1,200 replies"
        slices={TO_THE_STATION}
        labels={{ total: "Replies" }}
      />
    </div>
  );
}
```

## API

### PieChart

`PieChart(props: PieChartProps)`. Defaults: `variant = "pie"`, `values = true`, `defaultActive = null`, `locale = "en-US"`, `className = ""`.

```ts
export interface PieChartProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** Two to six slices, in the order they run clockwise from twelve o'clock. */
  slices: PieChartSlice[];
  /** A full pie with each share printed on its slice (default), or a ring with the total in the middle. */
  variant?: "pie" | "donut";
  /** Heading above the chart, e.g. "Where the rain fell". */
  title?: string;
  /** Under the title, e.g. "Severn catchment, November 2026". */
  description?: string;
  /** Names the chart for screen readers, e.g. "Rainfall by sub-catchment, November 2026". Defaults to the title. */
  label?: string;
  /** Formats the values in the legend and the middle, e.g. (v) => `${v} mm`. Default: the locale's number. */
  format?: (value: number) => string;
  /** Prints each slice's share on it (default true; pie only). Slices too thin for the text leave theirs to the legend. */
  values?: boolean;
  /** The lifted slice (index), or null. Hovering or focusing a slice or its legend row sets it; a click pins it. */
  active?: number | null;
  /** The lifted slice at first when uncontrolled, e.g. 0. */
  defaultActive?: number | null;
  /** Called with the lifted slice's index, or null when none is. */
  onActiveChange?: (index: number | null) => void;
  /** The chart's width in px (default 240 for a pie, 184 for a donut); it shrinks to fit a narrow box. */
  size?: number;
  /** The donut's ring width in px (default an eighth of `size`). */
  thickness?: number;
  /** Replaces any of the words the chart writes, e.g. `{ total: "All rain" }`. */
  labels?: Partial<PieChartLabels>;
  /** Locale for the default number format, e.g. "de-DE" (default "en-US"). */
  locale?: string;
}
```

### Also exported

```ts
/** Every word Pie chart shows or reads out. `{name}`, `{total}` and the rest are filled in. */
const pieChartLabels = {
  /** Under the total in the donut's middle while no slice is picked. */
  total: "Total",
  /** Shown in place of the chart when no slice has a value. */
  empty: "No data yet",
  /** Names the legend list. */
  slices: "{name}: slices",
  /** Read after a legend row's name. */
  hint: "Press to keep this slice lifted. Arrow keys move between slices.",
  /** The chart's name when it has no `title` or `label`. */
  chart: "Pie chart",
}
```

### Types

```ts
export interface PieChartSlice {
  /** Legend and tooltip name, e.g. "Rain". */
  label: string;
  /** Its amount; slices share the whole by value, e.g. 24.4. */
  value: number;
}

export type PieChartLabels = typeof pieChartLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/charts/pie-chart. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/pie-chart.tsx`.
