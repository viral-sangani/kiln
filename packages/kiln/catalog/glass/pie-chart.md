# Pie chart

Liquid Glass theme · Charts · component · ported from Panelo UI (MIT)

A filled pie with rounded slices in shades of one colour, labels inside the slices and a legend that pins one.

```tsx
import { PieChart } from "@kiln/ui/glass";
```

Search words: pie graph, rounded pie, share of total, proportion chart, traffic sources, recharts pie.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { PieChart, type PieChartSlice } from "@kiln/ui/glass";

/* Pie chart: where last month's visitors came from. */
const CHANNELS: PieChartSlice[] = [
  { label: "Search", value: 4820 },
  { label: "Direct", value: 3110 },
  { label: "Referrals", value: 1640 },
  { label: "Social", value: 1290 },
  { label: "Email", value: 860 },
  { label: "Ads", value: 540 },
];

export default function PieChartExample() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <PieChart title="Visitors by channel" description="November 2026" slices={CHANNELS} format={(v) => `${v.toLocaleString("en-US")} visitors`} />
    </div>
  );
}
```

## API

### PieChart

`PieChart(props: PieChartProps)`. Defaults: `labels = true`, `defaultActive = null`, `size = 240`, `emptyLabel = "No data yet"`, `locale = "en-US"`, `className = ""`.

```ts
export interface PieChartProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** Two to six slices, in the order they run clockwise from twelve o'clock. */
  slices: PieChartSlice[];
  /** Heading above the chart, e.g. "Traffic sources". */
  title?: string;
  /** Under the title, e.g. "Sessions, last 30 days". */
  description?: string;
  /** Names the chart for screen readers, e.g. "Traffic sources, last 30 days". Defaults to the title. */
  label?: string;
  /** Formats the values in the legend, e.g. (v) => `${v.toLocaleString()} sessions`. Default 1,284. */
  format?: (value: number) => string;
  /** Prints each slice's share on it (default true). Slices too thin for the text leave theirs to the legend. */
  labels?: boolean;
  /** The lifted slice (index), or null. Hovering or focusing a slice or its legend row sets it; a click pins it. */
  active?: number | null;
  /** The lifted slice at first when uncontrolled, e.g. 0. */
  defaultActive?: number | null;
  /** Called with the lifted slice's index, or null when none is. */
  onActiveChange?: (index: number | null) => void;
  /** The pie's width in px (default 240); it shrinks to fit a narrow box. */
  size?: number;
  /** Shown in place of the pie when no slice has a value (default "No data yet"). */
  emptyLabel?: string;
  /** Locale for the default number format, e.g. "de-DE" (default "en-US"). */
  locale?: string;
}
```

### Types

```ts
export interface PieChartSlice {
  /** Legend and tooltip name, e.g. "Organic search". */
  label: string;
  /** Its amount; slices share the whole by value, e.g. 24.4. */
  value: number;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/pie-chart.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/charts/pie-chart` in the playground.
