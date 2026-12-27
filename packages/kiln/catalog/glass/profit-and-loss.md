# Profit and loss

Liquid Glass theme · Blocks · block · original Kiln work

Net sales, costs, profit and margin with trends, over month-by-month net sales against costs.

```tsx
import { ProfitAndLoss } from "@kilnui/react/glass/blocks";
```

Search words: P&L, finance dashboard, revenue and costs, margin, profit, monthly chart.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
import { ProfitAndLoss } from "@kilnui/react/glass/blocks";

export default function ProfitAndLossExample() {
  return (
    <ProfitAndLoss
      headingLevel={3}
      months={["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]}
      revenue={[142_000, 151_500, 148_200, 163_900, 171_400, 184_300]}
      costs={[104_300, 108_900, 110_200, 114_600, 117_800, 121_500]}
    />
  );
}
```

## API

### ProfitAndLoss

`ProfitAndLoss(props: ProfitAndLossProps)`. Defaults: `currency = "USD"`, `locale = "en-US"`, `title = "Profit and loss"`, `headingLevel = 2`, `className = ""`.

```ts
export interface ProfitAndLossProps extends Omit<ComponentProps<"section">, "action" | "title">, PanelStateProps {
  /** Month labels, oldest first, e.g. "Jul". The last one is the month the figures describe. */
  months: string[];
  /** Net sales per month, in `currency`. */
  revenue: number[];
  /** Total costs per month, in `currency`. */
  costs: number[];
  currency?: string;
  locale?: string;
  title?: ReactNode;
  /** Muted line under the title. Defaults to "<last month> vs <the month before>". */
  description?: ReactNode;
  action?: ReactNode;
  headingLevel?: HeadingLevel;
  /** Replaces the words the card writes itself, e.g. `{ costs: "Kosten" }`. */
  labels?: Partial<ProfitAndLossLabels>;
  /** Replaces the bar chart's own words, e.g. `{ empty: "Noch keine Daten" }`. */
  chartLabels?: Partial<BarChartLabels>;
}
```

### Types

```ts
/** Every word the card writes itself, for translation. */
export interface ProfitAndLossLabels {
  /** The first figure and the chart's first series: "Net sales". */
  netSales: string;
  /** The second figure and the chart's second series: "Costs". */
  costs: string;
  /** The third figure: "Profit". */
  profit: string;
  /** The fourth figure: "Margin". */
  margin: string;
  /** The unit after the margin's change: " pts". */
  points: string;
  /** The description by default: "{month} vs {previous}". */
  versus: string;
  /** Names the chart: "Net sales and costs by month, {from} to {to}". */
  chartSummary: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/profit-and-loss. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/profit-and-loss.tsx`.
