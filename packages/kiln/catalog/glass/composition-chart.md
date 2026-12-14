# Composition chart

Liquid Glass theme · Charts · component · ported from beUI (MIT)

Each part's share of a whole over time, as 100% stacked bars or areas, with a crosshair and a share legend.

```tsx
import { CompositionChart } from "@kiln/ui/glass";
```

Search words: 100% stacked bar chart, percent stacked area, share over time, market share chart, mix chart, proportion chart.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { CompositionChart, type CompositionChartSeries } from "@kiln/ui/glass";
import { SegmentedControl } from "@kiln/ui/glass";
import { useState } from "react";

/* Composition chart: each sales channel's share of monthly orders. */
const ORDER_MONTHS = ["May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const ORDER_CHANNELS: CompositionChartSeries[] = [
  { name: "Online store", values: [4120, 4380, 4510, 4760, 5020, 5390, 7210, 6480] },
  { name: "Marketplaces", values: [2210, 2340, 2490, 2620, 2580, 2710, 3940, 3610] },
  { name: "Retail partners", values: [1680, 1610, 1590, 1720, 1810, 1930, 2460, 2150] },
  { name: "Wholesale", values: [940, 1020, 880, 910, 1060, 990, 1120, 860] },
];

export default function ChannelMix() {
  const [variant, setVariant] = useState("bars");
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-body-lg font-medium leading-5 tracking-[-0.01em] text-ink">Orders by channel</p>
          <p className="mt-0.5 text-label leading-5 text-ink-muted">Share of monthly orders, May to December 2026</p>
        </div>
        <SegmentedControl
          aria-label="Chart style"
          size="sm"
          options={[
            { value: "bars", label: "Bars" },
            { value: "area", label: "Area" },
          ]}
          value={variant}
          onValueChange={setVariant}
        />
      </div>
      <CompositionChart
        label="Share of monthly orders by channel, May to December 2026"
        categories={ORDER_MONTHS}
        series={ORDER_CHANNELS}
        variant={variant as "bars" | "area"}
        format={(v) => `${v.toLocaleString("en-US")} orders`}
        categoryLabel={(month) => `${month} 2026`}
      />
    </div>
  );
}
```

## API

### CompositionChart

Shares of a whole over time: each period's parts stacked to 100%, as columns or as bands.

`CompositionChart(props: CompositionChartProps)`. Defaults: `variant = "bars"`, `defaultActive = null`, `defaultHighlight = null`, `categoryLabel = (c) => c`, `legend = true`, `height = 240`, `locale = "en-US"`, `emptyLabel = "No data yet"`, `className = ""`.

```ts
export interface CompositionChartProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** The periods in order, e.g. ["Jul", "Aug", "Sep"]. */
  categories: string[];
  /** The parts that make up each period's 100%, stacked from the bottom in this order. */
  series: CompositionChartSeries[];
  /** "bars" stacks a column per period; "area" joins them into bands (default "bars"). */
  variant?: "bars" | "area";
  /** The inspected period, by index (controlled). Null shows the latest in the legend. */
  active?: number | null;
  /** The inspected period at first, by index (uncontrolled). */
  defaultActive?: number | null;
  /** Called with the period under the crosshair, or null when it leaves. */
  onActiveChange?: (index: number | null) => void;
  /** The part pinned from the legend, by name (controlled). The others fade while one is pinned. */
  highlight?: string | null;
  /** The part pinned at first, by name (uncontrolled). */
  defaultHighlight?: string | null;
  /** Called with the part pinned from the legend, or null when it is let go. */
  onHighlightChange?: (name: string | null) => void;
  /** Formats raw values in the tooltip and the table, e.g. (v) => `${v.toLocaleString("en-US")} users`. */
  format?: (value: number) => string;
  /** A period as the tooltip and screen readers say it, e.g. (c) => `${c} 2026`. */
  categoryLabel?: (category: string, index: number) => string;
  /** The legend under the chart, with each part's share of the inspected period (default true). */
  legend?: boolean;
  /** Plot height in px (default 240). */
  height?: number;
  /** Names the chart for screen readers, e.g. "Traffic by device, share of visits". Defaults to the title. */
  label?: string;
  /** Heading above the chart, e.g. "Traffic by device". */
  title?: string;
  /** Line under the title, e.g. "Share of visits · Last 12 months". */
  description?: string;
  /** Locale for the default number and percent formats, e.g. "de-DE" (default "en-US"). */
  locale?: string;
  /** Shown in place of the chart when there is nothing to stack (default "No data yet"). */
  emptyLabel?: string;
}
```

### Types

```ts
export interface CompositionChartSeries {
  /** The part's name, in the legend, the tooltip and the table, e.g. "Mobile". */
  name: string;
  /** Its value in each period, in the order of `categories`, e.g. [4200, 4610, 5020]. Null marks a period with no data. */
  values: (number | null)[];
  /** Any CSS color, e.g. "var(--kiln-viz-3)". Defaults to the chart colours in order, then a neutral grey. */
  color?: string;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/composition-chart.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/charts/composition-chart` in the playground.
