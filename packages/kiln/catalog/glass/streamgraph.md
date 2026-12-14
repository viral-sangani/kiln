# Streamgraph

Liquid Glass theme · Charts · component · ported from Arc (MIT)

Stacked areas flowing around a centre line, showing how the mix of several parts changes over time.

```tsx
import { Streamgraph } from "@kiln/ui/glass";
```

Search words: stream graph, stacked area chart, theme river, flow chart over time, composition over time, wiggle.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Streamgraph } from "@kiln/ui/glass";

// Streamgraph: weekly support tickets by topic, Aug 23 to Dec 6, 2026.
const STREAM_WEEKS = ["Aug 23", "Aug 30", "Sep 6", "Sep 13", "Sep 20", "Sep 27", "Oct 4", "Oct 11", "Oct 18", "Oct 25", "Nov 1", "Nov 8", "Nov 15", "Nov 22", "Nov 29", "Dec 6"];

const STREAM_TOPICS = [
  { name: "Billing", values: [142, 151, 168, 160, 174, 190, 186, 172, 165, 170, 182, 205, 231, 262, 248, 236] },
  { name: "Shipping", values: [96, 102, 99, 110, 118, 112, 104, 98, 101, 115, 140, 176, 214, 268, 290, 255] },
  { name: "Returns", values: [58, 54, 61, 66, 63, 59, 55, 60, 64, 71, 78, 84, 96, 121, 152, 176] },
  { name: "Account access", values: [74, 70, 66, 82, 120, 134, 98, 80, 72, 69, 66, 64, 70, 73, 68, 71] },
  { name: "Product questions", values: [40, 44, 47, 52, 49, 55, 61, 66, 72, 78, 74, 80, 92, 104, 98, 90] },
];

export default function StreamgraphExample() {
  return (
    <Streamgraph
      title="Support tickets by topic"
      description="Weekly · Aug 23 – Dec 6, 2026"
      categories={STREAM_WEEKS}
      series={STREAM_TOPICS}
      categoryLabel={(week) => `Week of ${week}`}
    />
  );
}
```

## API

### Streamgraph

Stacked areas around a centre line that show how the mix of several parts changes over time.

`Streamgraph(props: StreamgraphProps)`. Defaults: `offset = "wiggle"`, `categoryLabel = (c) => c`, `height = 220`, `directLabels = true`, `locale = "en-US"`, `emptyLabel = "No data yet"`, `className = ""`.

```ts
export interface StreamgraphProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** The time points along the axis, oldest first, e.g. ["Sep 7", "Sep 14", "Sep 21"]. */
  categories: string[];
  /** The layers, from the centre out: the first runs through the middle, the rest alternate above and below it. */
  series: StreamgraphSeries[];
  /** "wiggle" keeps the layers' slopes small (a flowing stream), "silhouette" centres the stack, "zero" stacks on a flat baseline. */
  offset?: StreamgraphOffset;
  /** Tooltip, table and spoken values, e.g. (v) => `${v} tickets`. */
  format?: (value: number) => string;
  /** The tooltip heading for a time point, e.g. (week) => `Week of ${week}`. Defaults to the category. */
  categoryLabel?: (category: string, index: number) => string;
  /** Plot height in px, e.g. 240 (default 220). */
  height?: number;
  /** Names the chart for screen readers, e.g. "Support tickets by topic, September to November". Defaults to the title. */
  label?: string;
  /** Heading above the chart, e.g. "Support tickets by topic". */
  title?: string;
  /** Line under the title, e.g. "Weekly · Sep 7 – Nov 23". */
  description?: string;
  /** Layer toggles above the plot (default true when there are two or more layers). */
  legend?: boolean;
  /** Names each layer inside its widest stretch, when it is thick enough to hold the text (default true). */
  directLabels?: boolean;
  /** At most this many time labels under the plot, e.g. 6 (default: as many as fit, one per 72 px). */
  ticks?: number;
  /** Locale for the default number format, e.g. "de-DE" (default "en-US"). */
  locale?: string;
  /** Names of the hidden layers, e.g. ["Returns"] (controlled). A hidden layer thins away and the rest close over it. */
  hiddenSeries?: string[];
  /** Names of the layers hidden at first, e.g. ["Returns"] (uncontrolled). */
  defaultHiddenSeries?: string[];
  /** Called with the new hidden names when a legend toggle is pressed. */
  onHiddenSeriesChange?: (hidden: string[]) => void;
  /** Shown in place of the plot when there is nothing to draw (default "No data yet"). */
  emptyLabel?: string;
}
```

### Types

```ts
export interface StreamgraphSeries {
  /** Legend, tooltip and table name, e.g. "Billing". */
  name: string;
  /** One value per category, in the same order as `categories`. Missing or negative values count as zero. */
  values: number[];
  /** Any CSS color, e.g. "var(--kiln-viz-2)". Defaults to Kiln's data colours, viz-1 to viz-5, in order. */
  color?: string;
}

export type StreamgraphOffset = "wiggle" | "silhouette" | "zero";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/streamgraph.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/charts/streamgraph` in the playground.
