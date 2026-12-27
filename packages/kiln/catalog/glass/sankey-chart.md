# Sankey chart

Liquid Glass theme · Charts · component · ported from beUI (MIT)

Weighted flows from sources through stages to outcomes, such as rain through soil and river to the sea, with each node's in and out.

```tsx
import { SankeyChart } from "@kilnui/react/glass";
```

Search words: sankey diagram, flow diagram, alluvial chart, user journey, budget flow, conversion paths, nivo sankey.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { SankeyChart, type SankeyChartLink, type SankeyChartNode } from "@kilnui/react/glass";

/* Sankey chart: where a year's rain and snow on the Wye catchment ends up, in millimetres over the whole catchment.
   Nearly half goes back into the air before it reaches a river. */
const WATER_NODES: SankeyChartNode[] = [
  { id: "rain", label: "Rain" },
  { id: "snow", label: "Snow", description: "Mostly on the Plynlimon plateau" },
  { id: "runoff", label: "Runs off the surface" },
  { id: "soil", label: "Soaks into the soil" },
  { id: "air", label: "Back into the air", description: "Evaporation, and water plants breathe out" },
  { id: "ground", label: "Groundwater" },
  { id: "river", label: "The Wye" },
  { id: "sea", label: "Out to the Severn estuary" },
  { id: "taps", label: "Taken for taps" },
];
const WATER_LINKS: SankeyChartLink[] = [
  { source: "rain", target: "runoff", value: 310 },
  { source: "rain", target: "soil", value: 620 },
  { source: "rain", target: "air", value: 90 },
  { source: "snow", target: "runoff", value: 24 },
  { source: "snow", target: "soil", value: 16 },
  { source: "runoff", target: "river", value: 334 },
  { source: "soil", target: "air", value: 380 },
  { source: "soil", target: "ground", value: 256 },
  { source: "ground", target: "river", value: 256 },
  { source: "river", target: "sea", value: 562 },
  { source: "river", target: "taps", value: 28 },
];

export default function WaterYear() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <SankeyChart
        title="A year of water on the Wye"
        description="Rain and snow, through the ground and the river · millimetres across the catchment"
        nodes={WATER_NODES}
        links={WATER_LINKS}
        format={(v) => `${v.toLocaleString("en-US")} mm`}
      />
    </div>
  );
}
```

## API

### SankeyChart

Weighted flows between nodes, laid out in columns from sources on the left to outcomes on the right.

`SankeyChart(props: SankeyChartProps)`. Defaults: `defaultActive = null`, `height = 320`, `nodeWidth = 12`, `nodePadding = 16`, `values = true`, `locale = "en-US"`, `className = ""`.

```ts
export interface SankeyChartProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** The nodes. Their columns come from the links: sources on the left, outcomes on the right. */
  nodes: SankeyChartNode[];
  /** Weighted flows between node ids. A link that would close a loop is left out. */
  links: SankeyChartLink[];
  /** Formats values in labels, the tooltip and the table, e.g. (v) => `$${v.toLocaleString("en-US")}`. */
  format?: (value: number) => string;
  /** The node or link lit up, by id (controlled). Link ids default to `source:target`. */
  active?: string | null;
  /** The node or link lit up at first, by id (uncontrolled). */
  defaultActive?: string | null;
  /** Called with the node or link id under the pointer or in focus, or null when none is. */
  onActiveChange?: (id: string | null) => void;
  /** Plot height in px (default 320). The layout follows the measured width. */
  height?: number;
  /** Width of a node's bar in px (default 12). */
  nodeWidth?: number;
  /** Space between the nodes in a column in px (default 16). */
  nodePadding?: number;
  /** Each node's value under its label, where there is room (default true). */
  values?: boolean;
  /** Names the chart for screen readers, e.g. "Where November's sign-ups came from". Defaults to the title. */
  label?: string;
  /** Heading above the chart, e.g. "Sign-up flow". */
  title?: string;
  /** Line under the title, e.g. "November 2026 · All regions". */
  description?: string;
  /** Locale for the default number and percent formats, e.g. "de-DE" (default "en-US"). Flows keep running left to right on a right-to-left page. */
  locale?: string;
  /** Replaces any of the words the chart writes, e.g. `{ empty: "No water moved" }`. */
  labels?: Partial<SankeyChartLabels>;
}
```

### Also exported

```ts
/** Every word Sankey chart writes or reads out. `{name}`, `{count}` and the rest are filled in. */
const sankeyChartLabels // 13 keys
```

### Types

```ts
export interface SankeyChartNode {
  /** Unique key that links point to, e.g. "paid-search". Repeated ids keep the first node. */
  id: string;
  /** Name beside the node, in the tooltip and the table, e.g. "Paid search". */
  label: string;
  /** Any CSS color, e.g. "var(--kiln-viz-3)". Defaults to the chart colours, in node order. */
  color?: string;
  /** An extra line in the node's tooltip and spoken name, e.g. "Google and Bing ads". */
  description?: string;
}

export interface SankeyChartLink {
  /** Unique key, e.g. "search-trial". Defaults to `source:target`; unnamed links between the same pair add up. */
  id?: string;
  /** The `id` of the node the flow leaves, e.g. "paid-search". */
  source: string;
  /** The `id` of the node the flow enters, e.g. "trial". */
  target: string;
  /** How much flows, e.g. 1840. Zero, negative and non-finite values are left out. */
  value: number;
}

export type SankeyChartLabels = typeof sankeyChartLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/charts/sankey-chart. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/sankey-chart.tsx`.
