# Bump chart

Liquid Glass theme · Charts · component · ported from beUI (MIT)

How items rank against each other over time, one line per item, with rank changes and a pinnable highlight.

```tsx
import { BumpChart } from "@kilnui/react/glass";
```

Search words: rank chart, ranking over time, league table chart, position chart, leaderboard history, nivo bump.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { BumpChart, type BumpChartSeries } from "@kilnui/react/glass";

/* Bump chart: London's busiest stations by entries and exits each year. Stratford rose while people stayed local in
   2020; once the Elizabeth line opened in 2022, Liverpool Street and Paddington climbed past Waterloo. */
const YEARS = ["2019", "2020", "2021", "2022", "2023", "2024"];
const STATIONS: BumpChartSeries[] = [
  { name: "Waterloo", ranks: [1, 1, 1, 1, 2, 3] },
  { name: "Victoria", ranks: [2, 3, 3, 4, 5, 5] },
  { name: "Liverpool Street", ranks: [3, 4, 5, 2, 1, 1] },
  { name: "London Bridge", ranks: [4, 5, 4, 6, 6, 6] },
  { name: "Stratford", ranks: [5, 2, 2, 3, 4, 4] },
  { name: "Paddington", ranks: [6, 6, 6, 5, 3, 2] },
];

export default function BusiestStations() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <BumpChart
        title="Busiest stations in London"
        description="Rank by entries and exits each year, 2019 to 2024"
        categories={YEARS}
        series={STATIONS}
        categoryLabel={(year) => `In ${year}`}
      />
    </div>
  );
}
```

## API

### BumpChart

`BumpChart(props: BumpChartProps)`. Defaults: `defaultActive = null`, `legend = true`, `rowHeight = 40`, `categoryLabel = (p) => p`, `locale = "en-US"`, `className = ""`.

```ts
export interface BumpChartProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** The periods in order, e.g. ["Week 1", "Week 2", "Week 3"]. */
  categories: string[];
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
  categoryLabel?: (category: string, index: number) => string;
  /** Names the chart for screen readers, e.g. "App store rank by week". Defaults to the title. */
  label?: string;
  /** Heading above the chart, e.g. "Top grossing apps". */
  title?: string;
  /** Line under the title, e.g. "Weekly rank · Finance category". */
  description?: string;
  /** Replaces any of the words the chart writes, e.g. `{ empty: "No league table yet" }`. */
  labels?: Partial<BumpChartLabels>;
  /** Locale for how many places a series moved, e.g. "de-DE" (default "en-US"). Periods keep running left to right on a right-to-left page. */
  locale?: string;
}
```

### Also exported

```ts
/** Every word Bump chart shows or reads out. `{name}`, `{rank}` and the rest are filled in. */
const bumpChartLabels // 19 keys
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

export type BumpChartLabels = typeof bumpChartLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/charts/bump-chart. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/bump-chart.tsx`.
