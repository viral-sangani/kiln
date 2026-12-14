# Contribution chart

Liquid Glass theme · Charts · component · ported from Panelo UI (MIT)

A year of daily counts as a calendar grid that turns into 3D towers, with totals, the busiest day and streaks.

```tsx
import { ContributionChart } from "@kiln/ui/glass";
```

Search words: github contributions, commit calendar, calendar heatmap, isometric heatmap, 3d contribution graph, streak tracker, activity graph.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { ContributionChart, type ContributionChartDay } from "@kiln/ui/glass";

/* Contribution chart: a year of commits to one repository, ending Saturday, December 12, 2026. */
const COMMITS: ContributionChartDay[] = Array.from({ length: 371 }, (_, i) => {
  const day = new Date(Date.UTC(2025, 11, 7 + i));
  const weekend = day.getUTCDay() === 0 || day.getUTCDay() === 6;
  const wave = Math.sin(i / 9) + Math.sin(i / 31);
  const count = Math.max(0, Math.round((weekend ? 0.6 : 3) + wave * 2.2 + ((i * 7919) % 7) - 3));
  return { date: day.toISOString().slice(0, 10), count };
});

export default function ContributionChartExample() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <ContributionChart days={COMMITS} end="2026-12-12" unit={{ one: "commit", other: "commits" }} />
    </div>
  );
}
```

## API

### ContributionChart

`ContributionChart(props: ContributionChartProps)`. Defaults: `weekStartsOn = 0`, `unit = { one: "contribution", other: "contributions" }`, `defaultView = "calendar"`, `period = "in the last year"`, `stats = true`, `emptyLabel = "No activity yet"`, `locale = "en-US"`, `className = ""`.

```ts
export interface ContributionChartProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** One entry per day; days missing inside the range count as zero, and repeated days add up. */
  days: ContributionChartDay[];
  /** Show this many whole weeks, ending with the week of `end`, e.g. 53 for a year. Default: the data's own range. */
  weeks?: number;
  /** The last day shown, as YYYY-MM-DD. Defaults to the latest day in `days`. */
  end?: string;
  /** The first row of each week: 0 for Sunday (default) or 1 for Monday. */
  weekStartsOn?: 0 | 1;
  /** Nouns for the count (default contribution, contributions). */
  unit?: { one: string; other: string };
  /** Upper bounds of levels one to three; anything above is level four. Defaults to the quartiles of the busy days. */
  thresholds?: [number, number, number];
  /** The calendar or the 3D view, when you control it. */
  view?: ContributionChartView;
  /** The view at first when uncontrolled (default "calendar"). */
  defaultView?: ContributionChartView;
  /** Called with the new view when someone switches. */
  onViewChange?: (view: ContributionChartView) => void;
  /** Heading above the board. Defaults to the total and `period`, e.g. "1,284 contributions in the last year". */
  title?: string;
  /** Finishes the default title, e.g. "in 2026" (default "in the last year"). */
  period?: string;
  /** Names the board for screen readers, e.g. "Commits to kiln, 2026". Defaults to the title. */
  label?: string;
  /** Shows the total, busiest day and streaks above the board (default true). */
  stats?: boolean;
  /** Shown instead of the board when there are no days (default "No activity yet"). */
  emptyLabel?: string;
  /** Locale for month, weekday and number names, e.g. "de-DE" (default "en-US"). */
  locale?: string;
}
```

### Types

```ts
export interface ContributionChartDay {
  /** The calendar day, as YYYY-MM-DD, e.g. "2026-12-08". */
  date: string;
  /** How much happened that day, e.g. 12. */
  count: number;
}

/** Flat week-by-weekday calendar, or the same days risen into isometric bars. */
export type ContributionChartView = "calendar" | "3d";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/contribution-chart.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/charts/contribution-chart` in the playground.
