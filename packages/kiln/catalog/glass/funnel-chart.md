# Funnel chart

Liquid Glass theme · Charts · component · ported from beUI (MIT)

Conversion stages narrowing from first visit to purchase, with each stage's count and the rate between stages.

```tsx
import { FunnelChart } from "@kiln/ui/glass";
```

Search words: conversion funnel, sales funnel, pipeline chart, drop-off, checkout funnel, stage conversion.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { FunnelChart } from "@kiln/ui/glass";

// Funnel chart: the online store's checkout, November 2026.
const FUNNEL_STAGES = [
  { label: "Visited the store", value: 48210 },
  { label: "Viewed a product", value: 21940 },
  { label: "Added to cart", value: 6830 },
  { label: "Started checkout", value: 3410 },
  { label: "Paid", value: 1920 },
];

export default function FunnelChartExample() {
  return <FunnelChart title="Checkout funnel" description="Online store · November 2026" stages={FUNNEL_STAGES} unit="visitors" />;
}
```

## API

### FunnelChart

Conversion stages with their counts, the rate from each stage to the next, and the overall rate.

`FunnelChart(props: FunnelChartProps)`. Defaults: `orientation = "vertical"`, `unit = "people"`, `summary = true`, `locale = "en-US"`, `emptyLabel = "No data yet"`, `className = ""`.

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
  /** Locale for the default number and percent formats, e.g. "de-DE" (default "en-US"). */
  locale?: string;
  /** Shown in place of the funnel when there are no stages (default "No data yet"). */
  emptyLabel?: string;
}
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
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/funnel-chart.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/charts/funnel-chart` in the playground.
