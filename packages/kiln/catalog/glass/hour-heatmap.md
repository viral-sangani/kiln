# Hour heatmap

Liquid Glass theme · Charts · component · ported from Panelo UI (MIT)

Counts per hour of each day as a grid, by day, week, month or year, with a forecast for hours still to come and a table view.

```tsx
import { HourHeatmap } from "@kilnui/react/glass";
```

Search words: punch card, hour by day heatmap, time of day heatmap, traffic heatmap, busiest hours, weekly heatmap, matrix heatmap.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
import { HourHeatmap, type HourHeatmapPoint } from "@kilnui/react/glass";

/* Hour heatmap: passengers through the ticket gates at Leeds station each hour. Weekdays peak before nine and after
   five; Saturdays fill up at midday. The hours after 3:40 pm on December 12, 2026 are the station's forecast. */
const GATES_NOW = "2026-12-12T15:40";
const GATES: HourHeatmapPoint[] = Array.from({ length: 36 * 24 }, (_, i) => {
  const at = new Date(Date.UTC(2026, 10, 7) + i * 3_600_000);
  const hour = at.getUTCHours();
  const weekend = at.getUTCDay() === 0 || at.getUTCDay() === 6;
  const peak = (h: number, width: number) => Math.exp(-((hour - h) ** 2) / width);
  const flow = weekend ? 2600 * peak(13, 10) : 4800 * peak(8, 1.4) + 4100 * peak(17.5, 1.8) + 1400 * peak(12.5, 6);
  const night = hour < 5 ? 0.05 : 1;
  return { time: at.toISOString().slice(0, 16), value: Math.round((flow + 180 + ((i * 37) % 11) * 20) * night) };
});

export default function StationGates() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <HourHeatmap
        title="Through the gates"
        description="Leeds station · each hour"
        points={GATES}
        now={GATES_NOW}
        hours={[5, 23]}
        unit={{ one: "passenger", other: "passengers" }}
      />
    </div>
  );
}
```

## API

### HourHeatmap

`HourHeatmap(props: HourHeatmapProps)`. Defaults: `defaultPeriod = "week"`, `weekDays = 14`, `weekStartsOn = 1`, `slotMinutes = 10`, `defaultTable = false`, `unit = { one: "visit", other: "visits" }`, `locale = "en-US"`, `className = ""`.

```ts
export interface HourHeatmapProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** Hourly (or finer) values. Finer points unlock the day view, split into ten-minute slots. */
  points: HourHeatmapPoint[];
  /** Cells after the one holding this time read as forecast, in grey, e.g. "2026-12-11T15:00". */
  now?: string;
  /** First and last hour of the day shown, e.g. [8, 19] for 8 am to 7 pm. Defaults to the hours the data covers. */
  hours?: [number, number];
  /** The periods offered, in order (default day, week, month and year; day only with finer than hourly points). */
  periods?: HourHeatmapPeriod[];
  /** The period shown, when you control it. */
  period?: HourHeatmapPeriod;
  /** The period at first when uncontrolled (default "week"). */
  defaultPeriod?: HourHeatmapPeriod;
  /** Called with the new period when someone switches. */
  onPeriodChange?: (period: HourHeatmapPeriod) => void;
  /** Days across the week view: 7, or 14 (default) for two weeks. */
  weekDays?: 7 | 14;
  /** The first day of a week: 0 for Sunday or 1 for Monday (default). */
  weekStartsOn?: 0 | 1;
  /** Minutes in a day view slot (default 10). */
  slotMinutes?: number;
  /** Shows the numbers as a table instead of the grid, when you control it. */
  table?: boolean;
  /** The table at first when uncontrolled (default false). */
  defaultTable?: boolean;
  /** Called when someone switches between the grid and the table. */
  onTableChange?: (table: boolean) => void;
  /** Nouns for the value (default visit, visits). */
  unit?: { one: string; other: string };
  /** Formats a value in tooltips, the table and the spoken labels (default 1,284). */
  format?: (value: number) => string;
  /** Heading above the grid, e.g. "Visits by hour". */
  title?: string;
  /** Under the title, e.g. "All pages, local time". */
  description?: string;
  /** Names the grid for screen readers, e.g. "Visits by hour". Defaults to the title. */
  label?: string;
  /** Replaces any of the words the grid writes, e.g. `{ empty: "No trains yet" }`. */
  labels?: Partial<HourHeatmapLabels>;
  /** Locale for dates, hours and numbers, e.g. "en-GB" (default "en-US"). Hours keep running left to right on a right-to-left page. */
  locale?: string;
}
```

### Also exported

```ts
/** Every word Hour heatmap writes or reads out. `{units}` is `unit.other`; `{name}` and the rest are filled in. */
const hourHeatmapLabels // 22 keys
```

### Types

```ts
export interface HourHeatmapPoint {
  /** When, as wall-clock time in the zone you want to show, e.g. "2026-12-08T14:00" (or with a zone, read as UTC). */
  time: string;
  /** How much happened then, e.g. 312 visits. Points in the same hour (or slot) add up. */
  value: number;
}

export type HourHeatmapLabels = typeof hourHeatmapLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/charts/hour-heatmap. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/hour-heatmap.tsx`.
