# Streamgraph

Liquid Glass theme · Charts · component · ported from Arc (MIT)

Stacked areas flowing around a centre line, showing how the mix of several parts changes over time.

```tsx
import { Streamgraph } from "@kilnui/react/glass";
```

Search words: stream graph, stacked area chart, theme river, flow chart over time, composition over time, wiggle.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Streamgraph } from "@kilnui/react/glass";

// Streamgraph: weekly journeys on Cornwall's railways, April to October 2026. The branch lines to the beaches swell
// through the school holidays, while the main line barely moves.
const WEEKS = ["Apr 5", "Apr 19", "May 3", "May 17", "May 31", "Jun 14", "Jun 28", "Jul 12", "Jul 26", "Aug 9", "Aug 23", "Sep 6", "Sep 20", "Oct 4", "Oct 18"];

const LINES = [
  { name: "Main line", values: [61, 62, 64, 63, 66, 67, 68, 71, 73, 74, 72, 66, 64, 63, 62] },
  { name: "St Ives Bay", values: [8, 11, 12, 13, 16, 19, 24, 33, 41, 44, 38, 21, 14, 11, 9] },
  { name: "Atlantic Coast", values: [6, 8, 8, 9, 11, 13, 16, 22, 27, 29, 25, 14, 9, 7, 6] },
  { name: "Looe Valley", values: [4, 5, 5, 6, 7, 8, 10, 13, 16, 17, 15, 8, 6, 5, 4] },
  { name: "Tamar Valley", values: [5, 5, 6, 6, 6, 7, 7, 8, 8, 9, 8, 7, 6, 6, 5] },
];

export default function SummerLines() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <Streamgraph
        title="Journeys by line"
        description="Cornwall · thousands a week, Apr–Oct 2026"
        categories={WEEKS}
        series={LINES}
        format={(v) => `${v}k journeys`}
        categoryLabel={(week) => `Week of ${week}`}
      />
    </div>
  );
}
```

## API

### Streamgraph

`Streamgraph(props: StreamgraphProps)`. Defaults: `offset = "wiggle"`, `categoryLabel = (c) => c`, `height = 220`, `directLabels = true`, `locale = "en-US"`, `className = ""`.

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
  /** Locale for the default number format, e.g. "de-DE" (default "en-US"). On a right-to-left page the heading and legend follow the page; the plot keeps time running left to right. */
  locale?: string;
  /** Names of the hidden layers, e.g. ["Returns"] (controlled). A hidden layer thins away and the rest close over it. */
  hiddenSeries?: string[];
  /** Names of the layers hidden at first, e.g. ["Returns"] (uncontrolled). */
  defaultHiddenSeries?: string[];
  /** Called with the new hidden names when a legend toggle is pressed. */
  onHiddenSeriesChange?: (hidden: string[]) => void;
  /** Replaces any of the words the chart writes, e.g. `{ empty: "No gauges reporting" }`. */
  labels?: Partial<StreamgraphLabels>;
}
```

### Also exported

```ts
/** Every word Streamgraph writes or reads out. `{name}`, `{from}` and the rest are filled in. */
const streamgraphLabels // 9 keys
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

export type StreamgraphLabels = typeof streamgraphLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/charts/streamgraph. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/streamgraph.tsx`.
