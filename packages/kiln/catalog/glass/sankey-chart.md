# Sankey chart

Liquid Glass theme · Charts · component · ported from beUI (MIT)

Weighted flows between stages, such as signups from each source through trial to paid, with each node's in and out.

```tsx
import { SankeyChart } from "@kiln/ui/glass";
```

Search words: sankey diagram, flow diagram, alluvial chart, user journey, budget flow, conversion paths, nivo sankey.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { SankeyChart, type SankeyChartLink, type SankeyChartNode } from "@kiln/ui/glass";

/* Sankey chart: where November's trial signups came from and where they went. */
const FLOW_NODES: SankeyChartNode[] = [
  { id: "organic", label: "Organic search" },
  { id: "paid", label: "Paid search", description: "Search ads on two networks" },
  { id: "referral", label: "Referrals" },
  { id: "partners", label: "Partner directory" },
  { id: "trial", label: "Free trial" },
  { id: "demo", label: "Sales demo" },
  { id: "paying", label: "Paid plan" },
  { id: "trialing", label: "Still trialing" },
  { id: "lost", label: "Did not convert" },
];

const FLOW_LINKS: SankeyChartLink[] = [
  { source: "organic", target: "trial", value: 1840 },
  { source: "organic", target: "demo", value: 220 },
  { source: "paid", target: "trial", value: 1160 },
  { source: "paid", target: "demo", value: 340 },
  { source: "referral", target: "trial", value: 610 },
  { source: "referral", target: "demo", value: 90 },
  { source: "partners", target: "trial", value: 380 },
  { source: "partners", target: "demo", value: 260 },
  { source: "trial", target: "paying", value: 820 },
  { source: "trial", target: "trialing", value: 1310 },
  { source: "trial", target: "lost", value: 1860 },
  { source: "demo", target: "paying", value: 410 },
  { source: "demo", target: "trialing", value: 160 },
  { source: "demo", target: "lost", value: 340 },
];

export default function SankeyChartExample() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <SankeyChart
        title="Where November's trials went"
        description="Signups by source, through trial or demo, to the outcome"
        nodes={FLOW_NODES}
        links={FLOW_LINKS}
        format={(v) => `${v.toLocaleString("en-US")} signups`}
      />
    </div>
  );
}
```

## API

### SankeyChart

Weighted flows between nodes, laid out in columns from sources on the left to outcomes on the right.

`SankeyChart(props: SankeyChartProps)`. Defaults: `defaultActive = null`, `height = 320`, `nodeWidth = 12`, `nodePadding = 16`, `values = true`, `locale = "en-US"`, `emptyLabel = "No flows to show"`, `className = ""`.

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
  /** Locale for the default number format, e.g. "de-DE" (default "en-US"). */
  locale?: string;
  /** Shown in place of the chart when there are no flows (default "No flows to show"). */
  emptyLabel?: string;
}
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
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/sankey-chart.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/charts/sankey-chart` in the playground.
