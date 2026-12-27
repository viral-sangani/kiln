# KPI row

Liquid Glass theme · Blocks · block · original Kiln work

A row of headline numbers, each with a trend line and its change against the last period. Four, two or one across by the row's width.

```tsx
import { KpiRow } from "@kilnui/react/glass/blocks";
```

Search words: KPIs, metrics, stat cards, dashboard header, sales numbers, trends, revenue.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
import { KpiRow, type KpiRowMetric } from "@kilnui/react/glass/blocks";

// Two weeks of a ceramics shop's sales, and the two weeks before. Each figure is worked out from its days, so a card's
// number, its change and its line always agree.
const DAYS = ["Nov 27", "Nov 28", "Nov 29", "Nov 30", "Dec 1", "Dec 2", "Dec 3", "Dec 4", "Dec 5", "Dec 6", "Dec 7", "Dec 8", "Dec 9", "Dec 10"];
const REVENUE = [4120, 4580, 6210, 5930, 3870, 3640, 3910, 4260, 4480, 6640, 6020, 3990, 3720, 4150];
const REVENUE_BEFORE = [3980, 4210, 5740, 5520, 3810, 3700, 3650, 3990, 4320, 5910, 5630, 3760, 3590, 3880];
const ORDERS = [51, 57, 79, 74, 47, 45, 48, 53, 55, 84, 75, 49, 46, 51];
const ORDERS_BEFORE = [50, 53, 71, 69, 48, 46, 45, 50, 54, 74, 70, 47, 45, 49];
const VISITS = [1820, 1960, 2710, 2580, 1690, 1610, 1700, 1850, 1930, 2890, 2640, 1720, 1650, 1790];
const VISITS_BEFORE = [1610, 1720, 2290, 2210, 1580, 1540, 1500, 1660, 1790, 2460, 2300, 1560, 1510, 1600];

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const change = (now: number, before: number) => Math.round(((now - before) / before) * 1000) / 10;
const usd = (v: number) => v.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const rate = (orders: number[], visits: number[]) => orders.map((o, i) => (o / visits[i]) * 100);
const average = (revenue: number[], orders: number[]) => revenue.map((r, i) => r / orders[i]);

const conversion = (sum(ORDERS) / sum(VISITS)) * 100;
const conversionBefore = (sum(ORDERS_BEFORE) / sum(VISITS_BEFORE)) * 100;
const order = sum(REVENUE) / sum(ORDERS);
const orderBefore = sum(REVENUE_BEFORE) / sum(ORDERS_BEFORE);

const KPIS: KpiRowMetric[] = [
  { id: "revenue", label: "Revenue", value: sum(REVENUE), format: usd, delta: change(sum(REVENUE), sum(REVENUE_BEFORE)), comparison: "vs prior 2 weeks", data: REVENUE, previous: REVENUE_BEFORE, pointLabels: DAYS },
  { id: "orders", label: "Orders", value: sum(ORDERS), delta: change(sum(ORDERS), sum(ORDERS_BEFORE)), comparison: "vs prior 2 weeks", data: ORDERS, previous: ORDERS_BEFORE, pointLabels: DAYS },
  {
    id: "conversion",
    label: "Conversion rate",
    value: conversion,
    format: (v) => `${v.toFixed(1)}%`,
    delta: Math.round((conversion - conversionBefore) * 10) / 10,
    deltaLabel: `${Math.abs(conversion - conversionBefore).toFixed(1)} pts`,
    comparison: "vs prior 2 weeks",
    data: rate(ORDERS, VISITS),
    previous: rate(ORDERS_BEFORE, VISITS_BEFORE),
    pointLabels: DAYS,
  },
  {
    id: "average",
    label: "Average order",
    value: order,
    format: (v) => v.toLocaleString("en-US", { style: "currency", currency: "USD" }),
    delta: change(order, orderBefore),
    comparison: "vs prior 2 weeks",
    data: average(REVENUE, ORDERS),
    previous: average(REVENUE_BEFORE, ORDERS_BEFORE),
    pointLabels: DAYS,
  },
];

export default function KpiRowExample() {
  return <KpiRow title="Sales" description="Nov 27 – Dec 10" headingLevel={3} metrics={KPIS} />;
}
```

## API

### KpiRow

A row of headline numbers, each a StatCard with its trend and change.

`KpiRow(props: KpiRowProps)`. Defaults: `headingLevel = 2`, `className = ""`.

```ts
export interface KpiRowProps extends Omit<ComponentProps<"section">, "title" | "children"> {
  /** Usually four. Each one is a StatCard. */
  metrics: KpiRowMetric[];
  /** A heading over the row. Without one, pass `aria-label` to name the row. */
  title?: ReactNode;
  /** Muted text next to the title, e.g. "Last 30 days". */
  description?: ReactNode;
  /** On the right of the heading row, e.g. a period picker. */
  action?: ReactNode;
  /** Heading level for the title (default 2). */
  headingLevel?: HeadingLevel;
}
```

### Types

```ts
/** One headline number: a StatCard's props, with an id. */
export interface KpiRowMetric extends Omit<StatCardProps, "className"> {
  /** Stable key, e.g. "revenue". */
  id: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/kpi-row. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/kpi-row.tsx`.
