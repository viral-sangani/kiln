# Stats band

Liquid Glass theme · Marketing · component · based on UI Stacks (MIT)

Big numbers that count up once in view, as a wide band beside a heading or a compact strip, each with an optional change line and small chart.

```tsx
import { StatsBand } from "@kilnui/react/glass";
```

Search words: stats section, numbers band, metric strip, metrics row, KPI row, count up, delta, landing page, about section, sparkline, uptime bars, world map.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { StatsBand } from "@kilnui/react/glass";

// ─── Stats band ─────────────────────────────────────────────────────────────────────────────────
/** Where the starter kits went, as [longitude, latitude]. */
const STARTER_KITS: [number, number][] = [
  [-2.6, 51.5], [-6.3, 53.3], [2.35, 48.9], [4.9, 52.4], [8.7, 50.1], [10.2, 56.2], [12.6, 55.7], [16.4, 48.2],
  [-3.7, 40.4], [12.5, 41.9], [18.1, 59.3], [-79.4, 43.7], [-74, 40.7], [174.8, -36.8],
];

/** Loaves baked in an average week, month by month since the shop opened. */
const LOAVES_BY_MONTH = [610, 640, 700, 720, 760, 810, 790, 880, 940, 1010, 1080, 1140];

/** Every pickup morning of the last quarter: 100 is on time, less means some orders waited. */
const PICKUP_MORNINGS = Array.from({ length: 78 }, (_, day) => (day === 21 ? 97.5 : day === 22 ? 98.4 : 100));

/** Minutes from walking in to walking out, in 2-minute bins. */
const COUNTER_WAITS = [14, 38, 31, 17, 9, 5, 3, 2];

export default function StatsBandExample() {
  return (
    <div className="flex w-full flex-col gap-6">
      <StatsBand
        eyebrow="Our first year online"
        title="Still one oven, now a few more doors"
        description="Since the shop opened last January. Counted from our own order book."
        stats={[
          { value: 1140, label: "Loaves a week", detail: "Up from 610 in the first month", visual: { kind: "trend", values: LOAVES_BY_MONTH } },
          { value: 99.9, decimals: 1, suffix: "%", label: "Orders ready on time", detail: "Two slow mornings in March, when the oven was serviced", visual: { kind: "uptime", days: PICKUP_MORNINGS } },
          { value: 4, suffix: " min", label: "Typical wait at the counter", detail: "Pre-orders skip the queue", visual: { kind: "distribution", bins: COUNTER_WAITS, max: 16, marker: 4 } },
          { value: 14, label: "Countries", detail: "Where our sourdough starter kits have been posted", visual: { kind: "map", points: STARTER_KITS } },
        ]}
      />
      <StatsBand
        variant="strip"
        aria-label="This week at the bakery"
        stats={[
          { value: 1140, label: "Loaves baked", delta: 6, comparison: "vs last week" },
          { value: 318, label: "Pre-orders for Saturday", delta: -4, comparison: "vs last Saturday" },
          { value: 4, suffix: " min", label: "Wait at the counter", delta: -20, deltaLabel: "−1 min", goodDirection: "down", comparison: "since pre-orders" },
          { value: 12, label: "Rye loaves left today" },
        ]}
      />
    </div>
  );
}
```

## API

### StatsBand

Big numbers for a landing page. The band puts an optional heading on the left and three or four stats on the right;
the first time it scrolls into view each number counts up in turn while a hairline above it draws across, so the eye
follows the row. The strip is the compact form: a row of cells divided by hairlines, for under a hero or inside a
page. Numbers use tabular figures, so nothing jitters while they count. A stat can carry a change line (a percent
delta, green or red by which way is good) and a small chart (a trend, an uptime strip, a histogram or a dotted world)
that draws in once its number is counting and takes the data colour while the stat is hovered.

`StatsBand(props: StatsBandProps)`. Defaults: `variant = "band"`, `duration = 1600`, `paused = false`, `locale = "en-US"`, `className = ""`.

```ts
export interface StatsBandProps extends Omit<ComponentProps<"section">, "title" | "children"> {
  /** Three or four stats read best; they sit in one row on wide screens, two by two or stacked on narrow ones. */
  stats: BandStat[];
  /** The band with a heading beside it, or the compact strip. */
  variant?: StatsBandVariant;
  /** A small line above the heading. */
  eyebrow?: ReactNode;
  /** The heading on the left (on top when narrow). Leave it out for numbers only. */
  title?: ReactNode;
  /** One line under the heading. */
  description?: ReactNode;
  /** Count-up length in ms. Default 1600. */
  duration?: number;
  /** Shows the final numbers without counting (also under reduced motion). */
  paused?: boolean;
  /** Formats the numbers and deltas, e.g. "de-DE" for 1.250 (default "en-US"). */
  locale?: string;
}
```

### Types

```ts
/**
 * A small chart under a stat that backs up its number. It draws in after the number has started counting.
 * - `trend`: a sparkline of a series, oldest first, e.g. twelve monthly totals.
 * - `uptime`: one bar per day as a percentage; a day with downtime is shorter and darker.
 * - `distribution`: a histogram of equal bins across 0 to `max`, darker below `marker` (e.g. the median).
 * - `map`: a dotted world with a dot lit for each [longitude, latitude] point.
 */
export type StatsBandVisual =
  | { kind: "trend"; values: number[] }
  | { kind: "uptime"; days: number[] }
  | { kind: "distribution"; bins: number[]; max: number; marker: number }
  | { kind: "map"; points: [number, number][] };

export interface BandStat {
  /** The number it counts up to. */
  value: number;
  /** The short label under the number. */
  label: ReactNode;
  /** One quieter line under the label, e.g. where the number comes from. */
  detail?: ReactNode;
  /** Text before and after the number, e.g. "$" and "M". */
  prefix?: string;
  suffix?: string;
  /** Digits after the decimal point. Default 0. */
  decimals?: number;
  /** Change against the previous period in percent, e.g. 12.4 or -3. Its sign picks the arrow. */
  delta?: number;
  /** Replaces the delta's own text ("+12.4%"), e.g. "+0.4 pts". */
  deltaLabel?: string;
  /** Which way is good news: "up" (default) for orders, "down" for waiting times. Sets green or red. */
  goodDirection?: "up" | "down";
  /** Muted text after the delta, e.g. "since spring". */
  comparison?: ReactNode;
  /** A small chart under the stat, e.g. { kind: "trend", values: [141, 148, 162, 171, 184, 203] }. It is decorative, so
   *  say what it shows in `detail` if it matters. */
  visual?: StatsBandVisual;
}

/** band: big numbers beside a heading, a hairline drawing above each; strip: a compact row of cells divided by hairlines. */
export type StatsBandVariant = "band" | "strip";
```

Live demo: https://kiln.sidemaxx.ing/glass/marketing/stats-band. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/marketing/stats-band.tsx`.
