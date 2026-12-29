# Waffle chart

Liquid Glass theme · Charts · recipe · ported from Arc (MIT)

A 10 × 10 grid of cells where each part of a whole fills its share, one cell per percent.

```tsx
import { WaffleChart } from "@kilnui/react/glass";
```

Search words: unit chart, square pie, grid chart, share of total, parts of a whole, percentage grid.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { WaffleChart } from "@kilnui/react/glass";

// Waffle chart: of every 100 drops of rain that fall on the Severn's catchment in a year, where does each one go?
const DROPS = [
  { label: "Back into the air", value: 45 },
  { label: "Down the river to the sea", value: 38 },
  { label: "Into the groundwater", value: 14 },
  { label: "Taken for taps", value: 3 },
];

export default function WhereRainGoes() {
  return (
    <div className="w-full max-w-xl rounded-panel bg-panel p-5 shadow-resting">
      <WaffleChart title="Where the rain goes" description="Severn catchment · each cell is 1 drop in 100" slices={DROPS} format={(v) => `${v} in 100 drops`} />
    </div>
  );
}
```

## API

### WaffleChart

A unit chart: a grid of cells (10 × 10 by default) in which each slice fills its share, so parts of a whole read as countable squares.

`WaffleChart(props: WaffleChartProps)`. Defaults: `rows = 10`, `columns = 10`, `decimals = 0`, `defaultActive = null`, `legend = true`, `locale = "en-US"`, `className = ""`.

```ts
export interface WaffleChartProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** The parts of the whole, in fill order: the first fills from the bottom-left corner, column by column. */
  slices: WaffleChartSlice[];
  /** Grid rows, e.g. 10 (default 10). rows × columns cells make the whole, so 10 × 10 is one cell per percent. */
  rows?: number;
  /** Grid columns, e.g. 10 (default 10). */
  columns?: number;
  /** Formats the raw values in the tooltip and table, e.g. (v) => `${v} TWh`. */
  format?: (value: number) => string;
  /** Decimal places for the shares, e.g. 1 (default 0). */
  decimals?: number;
  /** The slice in focus (index): its cells stay bright and the rest dim. Hovering or focusing a legend row sets it too; clicking pins it. */
  active?: number | null;
  /** The slice in focus at first (uncontrolled). */
  defaultActive?: number | null;
  /** Called with the slice in focus, or null when none is. */
  onActiveChange?: (index: number | null) => void;
  /** Names the chart for screen readers, e.g. "Electricity by source, 2026". Defaults to the title. */
  label?: string;
  /** Heading above the chart, e.g. "Electricity by source". */
  title?: string;
  /** Line under the title, e.g. "Share of generation · 2026". */
  description?: string;
  /** The list of slices with their shares, beside or under the grid (default true). */
  legend?: boolean;
  /** Locale for the default number and percent formats, e.g. "de-DE" (default "en-US"). */
  locale?: string;
  /** Replaces any of the words the chart writes, e.g. `{ empty: "No rain this month" }`. */
  labels?: Partial<WaffleChartLabels>;
}
```

### Also exported

```ts
/** Every word Waffle chart writes or reads out. `{name}`, `{count}` and the rest are filled in. */
const waffleChartLabels // 9 keys
```

### Types

```ts
export interface WaffleChartSlice {
  /** Legend, tooltip and table name, e.g. "Wind and solar". */
  label: string;
  /** The raw amount; shares come from the total. Negative values count as zero. */
  value: number;
  /** Any CSS color, e.g. "var(--kiln-viz-2)". Defaults to Kiln's data colours, viz-1 to viz-5, in order. */
  color?: string;
}

export type WaffleChartLabels = typeof waffleChartLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/charts/waffle-chart. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/waffle-chart.tsx`.
