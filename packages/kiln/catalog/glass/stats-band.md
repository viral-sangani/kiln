# Stats band

Liquid Glass theme · Marketing · component · ported from UI Stacks (MIT)

A wide band of big numbers beside a heading, counting up in turn as a hairline draws across, each with an optional small chart.

```tsx
import { StatsBand } from "@kiln/ui/glass";
```

Search words: stats section, numbers band, social proof, metrics, landing page, about section, sparkline, uptime bars, world map.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { StatsBand } from "@kiln/ui/glass";

// ─── Stats band ─────────────────────────────────────────────────────────────────────────────────
/** Where the teams are, as [longitude, latitude]. */
const BAND_CITIES: [number, number][] = [
  [-123.1, 49.3], [-122.7, 45.5], [-104.9, 39.7], [-93.3, 44.9], [-71.1, 42.4], [-73.6, 45.5], [-90.1, 29.9], [-58.4, -34.6],
  [-43.2, -22.9], [-9.1, 38.7], [-2.2, 53.5], [10.8, 59.9], [13.4, 52.5], [14.4, 50.1], [24.9, 60.2], [30.5, 50.4],
  [31.2, 30], [18.4, -33.9], [77.6, 13], [100.5, 13.8], [121.5, 25], [135.5, 34.7], [144.9, -37.8], [174.8, -41.3],
];

/** 90 days of uptime, oldest first, with two short incidents. */
const BAND_UPTIME = Array.from({ length: 90 }, (_, day) => (day === 58 ? 99.2 : day === 66 ? 99.9 : 100));

export default function StatsBandExample() {
  return (
    <StatsBand
      eyebrow="Kiln in production"
      title="Built for teams that ship every week"
      description="Figures from the last 90 days across every workspace."
      stats={[
        { value: 3200, suffix: "+", label: "Teams", detail: "In 41 countries, from two-person studios up", visual: { kind: "map", points: BAND_CITIES } },
        {
          value: 1.8,
          decimals: 1,
          suffix: "M",
          label: "Weekly installs",
          detail: "Up from 1.1M in June",
          visual: { kind: "trend", values: [1.1, 1.15, 1.12, 1.24, 1.31, 1.29, 1.42, 1.5, 1.58, 1.63, 1.71, 1.8] },
        },
        { value: 99.98, decimals: 2, suffix: "%", label: "Docs uptime", detail: "Two short incidents, both in October", visual: { kind: "uptime", days: BAND_UPTIME } },
        {
          value: 3.1,
          decimals: 1,
          suffix: " KB",
          label: "Median component size",
          detail: "Gzipped, with its styles",
          visual: { kind: "distribution", bins: [3, 9, 14, 11, 8, 6, 4, 3, 2, 2, 1, 1], max: 12, marker: 3.1 },
        },
      ]}
    />
  );
}
```

## API

### StatsBand

A wide band of big numbers for a landing page: an optional heading on the left, three or four stats on the right.
The first time it scrolls into view each number counts up in turn while a hairline above it draws across, so the
eye follows the row. Numbers use tabular figures, so nothing jitters while they count. A stat can carry a small
chart (a trend, an uptime strip, a histogram or a dotted world) that draws in once its number is counting and takes
the data colour while the stat is hovered.

`StatsBand(props: StatsBandProps)`. Defaults: `duration = 1600`, `paused = false`, `className = ""`.

```ts
export interface StatsBandProps {
  /** Three or four stats read best; they sit in one row on wide screens, two by two or stacked on narrow ones. */
  stats: BandStat[];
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
  className?: string;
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
  /** A small chart under the stat, e.g. { kind: "trend", values: [141, 148, 162, 171, 184, 203] }. It is decorative, so
   *  say what it shows in `detail` if it matters. */
  visual?: StatsBandVisual;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/marketing/stats-band.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/marketing/stats-band` in the playground.
