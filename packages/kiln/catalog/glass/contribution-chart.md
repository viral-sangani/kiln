# Contribution chart

Liquid Glass theme · Charts · component · ported from Panelo UI (MIT)

A year of daily counts as a calendar grid, or 3D towers, with active days, the busiest day and streaks.

```tsx
import { ContributionChart } from "@kilnui/react/glass";
```

Search words: activity heatmap, calendar heatmap, github contributions, year in pixels, isometric heatmap, streak tracker, habit tracker.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
import { ContributionChart, type ContributionChartDay } from "@kilnui/react/glass";

/* Contribution chart: rain each day at Seathwaite, England's wettest village, in the year to December 12, 2026 (mm).
   Wet Atlantic weeks come in runs; July had a three-week dry spell. */
const RAIN: ContributionChartDay[] = Array.from({ length: 365 }, (_, i) => {
  const day = new Date(Date.UTC(2025, 11, 13 + i));
  const winter = 1 + Math.cos(((day.getUTCMonth() + 0.5) / 12) * 2 * Math.PI); // 0 in high summer, 2 in midwinter
  const front = Math.sin(i / 4.3) + Math.sin(i / 11.7) + 0.6 * Math.sin(i * 1.618); // fronts arrive every few days
  const dry = i >= 200 && i <= 220; // July 1 to 21
  const mm = dry ? 0 : Math.max(0, Math.round((front + 0.4) * (6 + winter * 9)));
  return { date: day.toISOString().slice(0, 10), count: mm };
});

export default function RainDays() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <ContributionChart
        days={RAIN}
        end="2026-12-12"
        unit={{ one: "mm of rain", other: "mm of rain" }}
        description="Seathwaite, Borrowdale · rain gauge, daily"
        labels={{ active: "Days with rain", busiest: "Wettest day", longest: "Longest wet spell", current: "Current wet spell" }}
      />
    </div>
  );
}
```

## API

### ContributionChart

`ContributionChart(props: ContributionChartProps)`. Defaults: `weekStartsOn = 0`, `unit = { one: "contribution", other: "contributions" }`, `defaultView = "calendar"`, `views = ["calendar", "3d"]`, `period = "in the last year"`, `stats = true`, `locale = "en-US"`, `className = ""`.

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
  /** The views offered (default both). With one, e.g. `["calendar"]`, there is no switch. */
  views?: ContributionChartView[];
  /** Heading above the board. Defaults to the total and `period`, e.g. "1,284 contributions in the last year". */
  title?: string;
  /** Under the heading, e.g. "Severn at Gloucester · readings per day". */
  description?: string;
  /** Finishes the default title, e.g. "in 2026" (default "in the last year"). */
  period?: string;
  /** Names the board for screen readers, e.g. "Commits to kiln, 2026". Defaults to the title. */
  label?: string;
  /** Shows the active days, busiest day and streaks above the board (default true). */
  stats?: boolean;
  /** Replaces any of the words the chart writes, e.g. `{ active: "Days with rain" }`. */
  labels?: Partial<ContributionChartLabels>;
  /** Locale for month, weekday and number names, e.g. "de-DE" (default "en-US"). Weeks keep running left to right on a right-to-left page. */
  locale?: string;
}
```

### Also exported

```ts
/** Every word Contribution chart writes or reads out. `{units}` is `unit.other`; `{count}` and the rest are filled in. */
const contributionChartLabels // 22 keys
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

export type ContributionChartLabels = typeof contributionChartLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/charts/contribution-chart. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/contribution-chart.tsx`.
