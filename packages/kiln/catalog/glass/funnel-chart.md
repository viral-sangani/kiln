# Funnel chart

Liquid Glass theme · Charts · component · ported from beUI (MIT)

Stages that narrow from the first to the last, with each stage's count and the share that carries on to the next.

```tsx
import { FunnelChart } from "@kilnui/react/glass";
```

Search words: conversion funnel, sales funnel, pipeline chart, drop-off, checkout funnel, stage conversion.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
import { FunnelChart } from "@kilnui/react/glass";

// Funnel chart: when the Ouse flooded York in February, how many homes in the flood zone heard the warning in time to act?
// Most of the loss is at the first step: people who never signed up for warnings.
const WARNING_STAGES = [
  { label: "Homes in the flood zone", value: 4820 },
  { label: "Signed up for warnings", value: 2910 },
  { label: "Warning reached them", value: 2640 },
  { label: "Moved things upstairs", value: 1710 },
];

export default function FloodWarningReach() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <FunnelChart title="Who heard the flood warning" description="River Ouse, York · February 2026" stages={WARNING_STAGES} unit="homes" labels={{ overall: "Acted on it" }} />
    </div>
  );
}
```

## API

### FunnelChart

Conversion stages with their counts, the rate from each stage to the next, and the overall rate.

`FunnelChart(props: FunnelChartProps)`. Defaults: `orientation = "vertical"`, `unit = "people"`, `summary = true`, `locale = "en-US"`, `className = ""`.

```ts
export interface FunnelChartProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** The stages in order, from the widest (everyone who started) to the narrowest. */
  stages: FunnelChartStage[];
  /** "vertical" narrows from top to bottom with labels beside each band; "horizontal" narrows from left to right. */
  orientation?: "vertical" | "horizontal";
  /** Formats the counts, e.g. (v) => v.toLocaleString("en-US"). */
  format?: (value: number) => string;
  /** The noun after a count in the tooltip, table and spoken labels, e.g. "visitors" (default "people"). */
  unit?: string;
  /** The line under the funnel with the first and last counts and the overall conversion (default true). */
  summary?: boolean;
  /** Height in px of a stage's row (vertical, default 56) or of the funnel band (horizontal, default 128). */
  height?: number;
  /** Names the chart for screen readers, e.g. "Checkout funnel, November". Defaults to the title. */
  label?: string;
  /** Heading above the chart, e.g. "Checkout funnel". */
  title?: string;
  /** Line under the title, e.g. "Last 30 days · All channels". */
  description?: string;
  /** Locale for the default number and percent formats, e.g. "de-DE" (default "en-US"). On a right-to-left page the text follows the page; a horizontal funnel still narrows left to right. */
  locale?: string;
  /** Replaces any of the words the chart writes, e.g. `{ overall: "Reached the coast" }`. */
  labels?: Partial<FunnelChartLabels>;
}
```

### Also exported

```ts
/** Every word Funnel chart writes or reads out. `{percent}`, `{count}` and the rest are filled in. */
const funnelChartLabels // 11 keys
```

### Types

```ts
export interface FunnelChartStage {
  /** Stage name beside its band, in the tooltip and the table, e.g. "Started checkout". */
  label: string;
  /** The count that reached this stage, e.g. 1840. Negative and non-finite counts are left out. */
  value: number;
  /** Any CSS color, e.g. "var(--kiln-viz-2)". Defaults to the accent, lighter at each stage. */
  color?: string;
}

export type FunnelChartLabels = typeof funnelChartLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/charts/funnel-chart. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/funnel-chart.tsx`.
