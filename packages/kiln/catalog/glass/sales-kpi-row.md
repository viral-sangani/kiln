# Sales KPI row

Liquid Glass theme · Blocks · block · original Kiln work

Four headline numbers, each with a trend line and its change against the last period. Four, two or one across by the row's width.

```tsx
import { SalesKpiRow } from "@kiln/ui/glass/blocks";
```

Search words: KPIs, metrics, stat cards, dashboard header, sales numbers, trends, revenue.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { SalesKpiRow, type SalesKpi } from "@kiln/ui/glass/blocks";

// Sample data is invented for the playground. Blocks take everything through props.
const usd = (v: number) => v.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

const days14 = ["Nov 27", "Nov 28", "Nov 29", "Nov 30", "Dec 1", "Dec 2", "Dec 3", "Dec 4", "Dec 5", "Dec 6", "Dec 7", "Dec 8", "Dec 9", "Dec 10"];

const KPIS: SalesKpi[] = [
  {
    id: "revenue",
    label: "Revenue",
    value: 184_320,
    format: usd,
    delta: 12.4,
    comparison: "vs last 14 days",
    data: [11.2, 12.1, 11.8, 12.9, 13.4, 12.6, 13.1, 13.8, 14.2, 13.6, 14.9, 15.3, 14.7, 15.8].map((v) => v * 1000),
    previous: [10.8, 11.1, 10.9, 11.4, 11.9, 11.2, 11.8, 12.1, 12.4, 11.9, 12.7, 12.6, 12.3, 12.9].map((v) => v * 1000),
    labels: days14,
  },
  {
    id: "orders",
    label: "Orders",
    value: 2_418,
    delta: 6.1,
    comparison: "vs last 14 days",
    data: [158, 166, 161, 172, 175, 168, 171, 177, 181, 174, 186, 190, 183, 196],
    previous: [151, 156, 152, 160, 164, 158, 163, 166, 169, 162, 171, 170, 168, 174],
    labels: days14,
  },
  {
    id: "conversion",
    label: "Conversion rate",
    value: 3.2,
    format: (v) => `${v.toFixed(1)}%`,
    delta: -0.4,
    deltaLabel: "0.4 pts",
    comparison: "vs last 14 days",
    data: [3.5, 3.4, 3.4, 3.3, 3.3, 3.2, 3.3, 3.2, 3.1, 3.2, 3.1, 3.2, 3.1, 3.2],
    previous: [3.6, 3.6, 3.5, 3.6, 3.7, 3.6, 3.6, 3.5, 3.6, 3.6, 3.7, 3.6, 3.6, 3.6],
    labels: days14,
  },
  {
    id: "aov",
    label: "Average order",
    value: 76.23,
    format: (v) => v.toLocaleString("en-US", { style: "currency", currency: "USD" }),
    delta: 5.9,
    comparison: "vs last 14 days",
    data: [70.9, 72.9, 73.3, 75, 76.6, 75, 76.6, 78, 78.5, 78.2, 80.1, 80.5, 80.3, 80.6],
    previous: [71.5, 71.2, 71.7, 71.3, 72.6, 70.9, 72.4, 72.9, 73.4, 73.5, 74.3, 74.1, 73.2, 74.1],
    labels: days14,
  },
];

export default function SalesKpiRowExample() {
  return <SalesKpiRow title="Sales" description="Last 14 days" headingLevel={3} metrics={KPIS} />;
}
```

## API

### SalesKpiRow

`SalesKpiRow(props: SalesKpiRowProps)`. Defaults: `headingLevel = 2`, `className = ""`.

```ts
export interface SalesKpiRowProps {
  /** Usually four. Each one is a StatCard. */
  metrics: SalesKpi[];
  /** A heading over the row. Without one, pass `aria-label` to name the row. */
  title?: ReactNode;
  /** Muted text next to the title, e.g. "Last 30 days". */
  description?: ReactNode;
  /** On the right of the heading row, e.g. a period picker. */
  action?: ReactNode;
  "aria-label"?: string;
  headingLevel?: HeadingLevel;
  className?: string;
}
```

### Types

```ts
export interface SalesKpi extends Omit<StatCardProps, "className"> {
  id: string;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/sales-kpi-row.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/blocks/sales-kpi-row` in the playground.
