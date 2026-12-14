# Activity heatmap

Liquid Glass theme · Charts · component · ported from Arc (MIT)

A year of daily counts as a calendar grid, with month and weekday labels, a tooltip and a legend.

```tsx
import { ActivityHeatmap } from "@kiln/ui/glass";
```

Search words: contribution graph, calendar heatmap, github contributions, streaks, daily activity, heat calendar.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { ActivityHeatmap } from "@kiln/ui/glass";

// Activity heatmap: a year of commits up to today, Thu Dec 10 2026, quieter at weekends, with a break in early August.
const COMMITS = Array.from({ length: 371 }, (_, i) => {
  const date = new Date(Date.UTC(2026, 11, 10 - 370 + i));
  const weekend = date.getUTCDay() === 0 || date.getUTCDay() === 6;
  const busy = Math.round((weekend ? 1 : 5) + 3 * Math.sin(i / 11) + 2 * Math.cos(i / 29) + ((i * 7919) % 9) - 4);
  const away = date.getUTCMonth() === 7 && date.getUTCDate() <= 14;
  return { date: date.toISOString().slice(0, 10), count: away ? 0 : Math.max(0, busy) };
});

export default function ActivityHeatmapExample() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <ActivityHeatmap title="Commits" description="kiln · all branches" label="Commits per day, December 2025 to December 2026" days={COMMITS} weeks={53} end="2026-12-10" unit={{ one: "commit", other: "commits" }} period="in the last year" />
    </div>
  );
}
```

## API

### ActivityHeatmap

`ActivityHeatmap(props: ActivityHeatmapProps)`. Defaults: `weekStartsOn = 0`, `unit = { one: "contribution", other: "contributions" }`, `emptyLabel = "No activity yet"`, `locale = "en-US"`, `className = ""`.

```ts
export interface ActivityHeatmapProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** One entry per day; days missing inside the range count as zero, and repeated days add up. */
  days: ActivityHeatmapDay[];
  /** Show this many whole weeks, ending with the week of `end`, e.g. 53 for a year. Default: the data's own range. */
  weeks?: number;
  /** The last day shown, as YYYY-MM-DD. Defaults to the latest day in `days`. */
  end?: string;
  /** The first row of each week: 0 for Sunday (default) or 1 for Monday. */
  weekStartsOn?: 0 | 1;
  /** Nouns for the count (default contribution, contributions). */
  unit?: { one: string; other: string };
  /** Upper bounds of levels one to three; anything above is level four. Defaults to quarters of the busiest day. */
  thresholds?: [number, number, number];
  /** Names the grid for screen readers, e.g. "Commits in 2026". Defaults to the title. */
  label?: string;
  /** Heading above the grid, e.g. "Commits". */
  title?: string;
  /** Under the title, e.g. "kiln · main branch". */
  description?: string;
  /** Finishes the total under the grid, e.g. "in 2026" makes "1,284 contributions in 2026". */
  period?: string;
  /** Shown instead of the grid when there are no days (default "No activity yet"). */
  emptyLabel?: string;
  /** Locale for month, weekday and number names, e.g. "de-DE" (default "en-US"). */
  locale?: string;
}
```

### Types

```ts
export interface ActivityHeatmapDay {
  /** The calendar day, as YYYY-MM-DD, e.g. "2026-12-08". */
  date: string;
  /** How much happened that day, e.g. 12. */
  count: number;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/activity-heatmap.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/charts/activity-heatmap` in the playground.
