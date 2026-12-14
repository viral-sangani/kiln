# Donut chart

Liquid Glass theme · Charts · component · ported from UI Stacks (MIT)

Shares of a whole as a ring; point at or pin a slice to read it in the centre.

```tsx
import { DonutChart } from "@kiln/ui/glass";
```

Search words: pie chart, donut, ring chart, share of total, breakdown, proportions.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { DonutChart } from "@kiln/ui/glass";

const usd = (v: number) => `$${Math.round(v).toLocaleString("en-US")}`;

export default function DonutChartExample() {
  return (
    <DonutChart
      title="Revenue by channel"
      description="Fernhill Goods · November 2026"
      format={usd}
      slices={[
        { label: "Online store", value: 57780 },
        { label: "Retail", value: 35952 },
        { label: "Wholesale", value: 21828 },
        { label: "Marketplaces", value: 12840 },
      ]}
    />
  );
}
```

## API

### DonutChart

`DonutChart(props: DonutChartProps)`. Defaults: `totalLabel = "Total"`, `format = (v) => Math.round(v).toLocaleString("en-US")`, `defaultActive = null`, `size = 168`, `thickness = 20`, `className = ""`.

```ts
export interface DonutChartProps {
  /** Three to six slices, in the order they run clockwise from the top. */
  slices: DonutSlice[];
  /** Card title, e.g. "Revenue by channel". */
  title?: string;
  /** Under the title, e.g. "Online store · October". */
  description?: string;
  /** Under the total in the centre while nothing is picked (default "Total"). */
  totalLabel?: string;
  /** Formats the values (default 1,284). */
  format?: (value: number) => string;
  /** The slice shown with the accent and in the centre (index). Hovering a slice or its legend row sets it too; clicking pins it until it is clicked again or Esc. */
  active?: number | null;
  defaultActive?: number | null;
  onActiveChange?: (index: number | null) => void;
  /** Ring box in px (default 168) and ring width (default 20). */
  size?: number;
  thickness?: number;
  className?: string;
}
```

### Types

```ts
export interface DonutSlice {
  /** Legend and centre name, e.g. "Online store". */
  label: string;
  value: number;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/donut-chart.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/charts/donut-chart` in the playground.
