# Bump chart

Liquid Glass theme · Charts · component · ported from beUI (MIT)

How items rank against each other over time, one line per item, with rank changes and a pinnable highlight.

```tsx
import { BumpChart } from "@kiln/ui/glass";
```

Search words: rank chart, ranking over time, league table chart, position chart, leaderboard history, nivo bump.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { BumpChart, type BumpChartSeries } from "@kiln/ui/glass";

/* Bump chart: which features people used most, ranked by weekly active users each month. */
const FEATURE_MONTHS = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const FEATURE_RANKS: BumpChartSeries[] = [
  { name: "Search", ranks: [1, 1, 2, 2, 3, 3] },
  { name: "Dashboards", ranks: [2, 3, 1, 1, 1, 2] },
  { name: "Comments", ranks: [3, 2, 3, 4, 4, 5] },
  { name: "Exports", ranks: [4, 5, 5, 6, 6, 6] },
  { name: "Automations", ranks: [6, 6, 4, 3, 2, 1] },
  { name: "Mobile app", ranks: [5, 4, 6, 5, 5, 4] },
];

export default function BumpChartExample() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <BumpChart
        title="Most-used features"
        description="Ranked by weekly active users each month, July to December 2026"
        periods={FEATURE_MONTHS}
        series={FEATURE_RANKS}
        periodLabel={(month) => `${month} 2026`}
      />
    </div>
  );
}
```

## API

### BumpChart

Ranks over time, one line per competitor, showing who climbed and who slipped from period to period.

`BumpChart(props: BumpChartProps)`. Defaults: `defaultActive = null`, `legend = true`, `rowHeight = 40`, `periodLabel = (p) => p`, `emptyLabel = "No rankings yet"`, `className = ""`.

```ts
export interface BumpChartProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** The periods in order, e.g. ["Week 1", "Week 2", "Week 3"]. */
  periods: string[];
  /** One line per competitor, team or product. Repeated names keep the first. */
  series: BumpChartSeries[];
  /** The pinned series, by name (controlled). The others fade while one is pinned. */
  active?: string | null;
  /** The pinned series at first, by name (uncontrolled). */
  defaultActive?: string | null;
  /** Called with the series pinned from a point or the legend, or null when it is let go. */
  onActiveChange?: (name: string | null) => void;
  /** The legend under the chart, with each series' latest rank and how far it moved (default true). */
  legend?: boolean;
  /** Height in px between two ranks (default 40). Long tables compress to fit 12 rows. */
  rowHeight?: number;
  /** A period as the tooltip and screen readers say it, e.g. (p) => `Week of ${p}`. */
  periodLabel?: (period: string, index: number) => string;
  /** Names the chart for screen readers, e.g. "App store rank by week". Defaults to the title. */
  label?: string;
  /** Heading above the chart, e.g. "Top grossing apps". */
  title?: string;
  /** Line under the title, e.g. "Weekly rank · Finance category". */
  description?: string;
  /** Shown in place of the chart when there are no ranks (default "No rankings yet"). */
  emptyLabel?: string;
}
```

### Types

```ts
export interface BumpChartSeries {
  /** The series' name: its identity, its end label and its legend entry, e.g. "Northwind". */
  name: string;
  /** One rank per period, 1 being the top, e.g. [3, 2, 2, 1]. Null (or a missing entry) leaves a gap in the line. */
  ranks: (number | null)[];
  /** Any CSS color, e.g. "var(--kiln-viz-2)". Defaults to the chart colours in order, then a neutral grey. */
  color?: string;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/bump-chart.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/charts/bump-chart` in the playground.
