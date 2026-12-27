# Compare bars

Liquid Glass theme · Charts · component · ported from UI Stacks (MIT)

Daily bars for one period at a time, with the period before drawn as dashed outlines to compare against.

```tsx
import { CompareBars } from "@kilnui/react/glass";
```

Search words: bar chart, period comparison, week over week, daily bars, target outline, column chart.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { CompareBars } from "@kilnui/react/glass";

// Compare bars: is this week wetter than last at Cardiff? Thursday's front has already brought more than all of last
// week's rain by the same day. Today is Thu, Dec 10 2026, so the rest of the week is still to come.
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function WeeklyRain() {
  return (
    <CompareBars
      title="Rain in Cardiff"
      categories={WEEKDAYS}
      compare
      format={(v) => `${v.toFixed(1)} mm`}
      describe={({ count, length, complete }) => (complete ? `fell · ${length} days` : `fallen so far · ${count} of ${length} days`)}
      labels={{ biggest: "Wettest day" }}
      periods={[
        {
          id: "this-week",
          label: "This week",
          range: "Dec 7 – 13",
          values: [2.4, 0.6, 5.8, 18.2, null, null, null],
          days: ["Mon, Dec 7", "Tue, Dec 8", "Wed, Dec 9", "Thu, Dec 10", "Fri, Dec 11", "Sat, Dec 12", "Sun, Dec 13"],
        },
        {
          id: "last-week",
          label: "Last week",
          range: "Nov 30 – Dec 6",
          values: [0.2, 4.1, 3.6, 1.8, 9.4, 12.7, 0.8],
          days: ["Mon, Nov 30", "Tue, Dec 1", "Wed, Dec 2", "Thu, Dec 3", "Fri, Dec 4", "Sat, Dec 5", "Sun, Dec 6"],
        },
      ]}
    />
  );
}
```

## API

### CompareBars

`CompareBars(props: CompareBarsProps)`. Defaults: `stats = true`, `compare = false`, `height = 120`, `locale = "en-US"`, `className = ""`.

```ts
export interface CompareBarsProps extends Omit<ComponentProps<"div">, "children" | "title" | "defaultValue"> {
  /** Card title, e.g. "Spending". */
  title: string;
  /** Short axis names, one per slot, e.g. Mon … Sun. */
  categories: string[];
  /** Two (or more) periods to flip between. */
  periods: CompareBarsPeriod[];
  /** The period shown (controlled). */
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Formats the total, the bars' values and the tiles, e.g. (v) => `${v} mm`. Default: the locale's number. */
  format?: (value: number) => string;
  /** The line under the total, e.g. "spent so far · 4 of 7 days". Gets the counts and whether the period is complete. */
  describe?: (info: { count: number; length: number; complete: boolean }) => string;
  /** Biggest day and Daily average tiles next to the card (default true). */
  stats?: boolean;
  /** Compare with the next (earlier) period in `periods`: a change line by the total over the same days, dashed outlines
   *  over every day (to-come days too), and the other period's figure at the foot of each tile. Default false. */
  compare?: boolean;
  /** Bar area height in px (default 120); 16 px of tooltip room is added above it (the tooltip may float over the header). */
  height?: number;
  /** Replaces any of the words the card writes, e.g. `{ biggest: "Wettest day" }`. */
  labels?: Partial<CompareBarsLabels>;
  /** Locale for the default number format, e.g. "de-DE" (default "en-US"). The days keep running left to right on a right-to-left page. */
  locale?: string;
}
```

### Also exported

```ts
/** Every word Compare bars writes or reads out. `{title}`, `{count}` and the rest are filled in. */
const compareBarsLabels // 13 keys
```

### Types

```ts
export interface CompareBarsPeriod {
  /** Unique id, e.g. "this-week". */
  id: string;
  /** Segmented control text, e.g. "This week". */
  label: string;
  /** Under the title, e.g. "Nov 2 – 8". */
  range?: string;
  /** One value per slot; null marks a day still to come, drawn as a stub. */
  values: (number | null)[];
  /** Long names per slot for the tooltip and the Biggest day tile, e.g. "Tue, Nov 3". */
  days?: string[];
}

export type CompareBarsLabels = typeof compareBarsLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/charts/compare-bars. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/compare-bars.tsx`.
