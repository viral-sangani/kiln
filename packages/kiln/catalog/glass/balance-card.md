# Balance card

Liquid Glass theme · Blocks · block · ported from Panelo UI (MIT)

A balance split into accounts, month by month as stacked bars or a table, with the latest month's figures on top.

```tsx
import { BalanceCard } from "@kilnui/react/glass/blocks";
```

Search words: account balance, stacked bar card, net worth, finance dashboard, monthly breakdown, wallet balance.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { BalanceCard, type BalanceCardCategory } from "@kilnui/react/glass/blocks";

/* Balance card: a household's money across three kinds of account, month by month through 2026. */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const ACCOUNTS: BalanceCardCategory[] = [
  { label: "Checking", values: [4200, 3800, 5100, 4600, 3900, 4400, 5200, 4800, 4100, 4700, 5300, 4900] },
  { label: "Savings", values: [12000, 12400, 12900, 13300, 13800, 14100, 14600, 15200, 15600, 16100, 16500, 17200] },
  { label: "Investments", values: [8400, 8900, 8600, 9300, 9800, 9500, 10400, 11000, 10700, 11500, 12100, 12800] },
];

export default function BalanceCardExample() {
  return <BalanceCard headingLevel={3} description="All accounts, 2026" months={MONTHS} categories={ACCOUNTS} monthLabel={(m) => `${m} 2026`} />;
}
```

## API

### BalanceCard

`BalanceCard(props: BalanceCardProps)`. Defaults: `monthLabel = (m) => m`, `defaultView = "chart"`, `currency = "USD"`, `locale = "en-US"`, `title = "Current balance"`, `headingLevel = 2`, `className = ""`.

```ts
export interface BalanceCardProps extends Omit<ComponentProps<"section">, "action" | "title">, PanelStateProps {
  /** Short month names along the axis, oldest first, e.g. `["Jan", …, "Dec"]`. */
  months: string[];
  /** The parts that stack into each month's balance, e.g. cash, savings and investments. */
  categories: BalanceCardCategory[];
  /** Full names for the tooltip and table, e.g. (m) => `${m} 2026`. Defaults to the short name. */
  monthLabel?: (month: string, index: number) => string;
  /** Which month the stats read, by index. Defaults to the latest. */
  statsMonth?: number;
  /** Chart or table, when you control it. */
  view?: BalanceCardView;
  /** The view at first when uncontrolled (default "chart"). */
  defaultView?: BalanceCardView;
  /** Called when someone switches the view. */
  onViewChange?: (view: BalanceCardView) => void;
  /** ISO currency code (default "USD"). */
  currency?: string;
  /** Locale for money (default "en-US"). */
  locale?: string;
  /** Card title (default "Current balance"). */
  title?: ReactNode;
  /** Under the title, e.g. "All accounts". */
  description?: ReactNode;
  /** One action at the top right, after the view switch. */
  action?: ReactNode;
  /** Heading level for the title (default 2). */
  headingLevel?: HeadingLevel;
  /** Replaces the words the card writes itself, e.g. `{ total: "Gesamt" }`. */
  labels?: Partial<BalanceCardLabels>;
  /** Replaces the bar chart's own words, e.g. `{ empty: "Noch keine Daten" }`. */
  chartLabels?: Partial<BarChartLabels>;
}
```

### Types

```ts
export interface BalanceCardCategory {
  /** Name in the stats, legend and table, e.g. "Savings". */
  label: string;
  /** One amount per month, in the same order as `months`. */
  values: number[];
  /** Any CSS color. Defaults to Kiln's data colours, viz-1 to viz-5, in order. */
  color?: string;
}

export type BalanceCardView = "chart" | "table";

/** Every word the card writes itself, for translation. */
export interface BalanceCardLabels {
  /** The first stat and the table's last column: "Total". */
  total: string;
  /** Names the card in the table and chart when `title` is not a string: "Balance". */
  name: string;
  /** Names the view switch: "View". */
  view: string;
  /** The view switch's chart option: "Chart". */
  chart: string;
  /** The view switch's table option: "Table". */
  table: string;
  /** Names the stats: "{month} balance". */
  stats: string;
  /** Read after a stat's change by screen readers: "from {month}". */
  from: string;
  /** Names the scrolling table: "{name}, table". */
  tableRegion: string;
  /** The table's caption: "{name} by month and category". */
  caption: string;
  /** The table's first column: "Month". */
  month: string;
  /** Names the chart: "Balance by month, Jan to Dec, stacked by cash, savings". */
  chartSummary: (name: string, from: string, to: string, categories: string[]) => string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/balance-card. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/balance-card.tsx`.
