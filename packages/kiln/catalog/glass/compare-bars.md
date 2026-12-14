# Compare bars

Liquid Glass theme · Charts · component · ported from UI Stacks (MIT)

Daily bars for one period at a time, with last week's figures drawn as dashed outlines to beat.

```tsx
import { CompareBars } from "@kiln/ui/glass";
```

Search words: bar chart, period comparison, week over week, daily bars, target outline, column chart.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { CompareBars } from "@kiln/ui/glass";

// Today is Thu, Dec 10 2026: this week has four days in, last week is complete.
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function CompareBarsExample() {
  return (
    <CompareBars
      title="Card spending"
      labels={WEEKDAYS}
      compare
      describe={({ count, length, complete }) => (complete ? `spent · ${length} days` : `spent so far · ${count} of ${length} days`)}
      periods={[
        {
          id: "this-week",
          label: "This week",
          range: "Dec 7 – 13",
          values: [84.2, 126.75, 48.1, 212.4, null, null, null],
          days: ["Mon, Dec 7", "Tue, Dec 8", "Wed, Dec 9", "Thu, Dec 10", "Fri, Dec 11", "Sat, Dec 12", "Sun, Dec 13"],
        },
        {
          id: "last-week",
          label: "Last week",
          range: "Nov 30 – Dec 6",
          values: [92.35, 64.8, 151.2, 73.95, 188.6, 240.15, 57.3],
          days: ["Mon, Nov 30", "Tue, Dec 1", "Wed, Dec 2", "Thu, Dec 3", "Fri, Dec 4", "Sat, Dec 5", "Sun, Dec 6"],
        },
      ]}
    />
  );
}
```

## API

### CompareBars

`CompareBars(props: CompareBarsProps)`. Defaults: `format = (v) => v.toLocaleString("en-US", { style: "currency", currency: "USD" })`, `` describe = ({ count, length, complete }) => (complete ? `in total · ${length} days` : `so far · ${count} of ${length} days`) ``, `stats = true`, `statLabels = ["Biggest day", "Daily average"]`, `compare = false`, `height = 120`, `className = ""`.

```ts
export interface CompareBarsProps {
  /** Card title, e.g. "Spending". */
  title: string;
  /** Short axis names, one per slot, e.g. Mon … Sun. */
  labels: string[];
  /** Two (or more) periods to flip between. */
  periods: CompareBarsPeriod[];
  /** The period shown (controlled). */
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  format?: (value: number) => string;
  /** The line under the total, e.g. "spent so far · 4 of 7 days". Gets the counts and whether the period is complete. */
  describe?: (info: { count: number; length: number; complete: boolean }) => string;
  /** Biggest day and Daily average tiles next to the card (default true). */
  stats?: boolean;
  /** Tile titles (default "Biggest day", "Daily average"). */
  statLabels?: [string, string];
  /** Compare with the next (earlier) period in `periods`: a change line by the total over the same days, dashed outlines
   *  over every day (to-come days too), and the other period's figure at the foot of each tile. Default false. */
  compare?: boolean;
  /** Bar area height in px (default 120); 16 px of tooltip room is added above it (the tooltip may float over the header). */
  height?: number;
  className?: string;
}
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
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/compare-bars.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/charts/compare-bars` in the playground.
