# Ridgeline

Liquid Glass theme · Charts · component · ported from Arc (MIT)

Overlapping distribution curves, one per category, to compare the shape of many groups at a glance.

```tsx
import { Ridgeline } from "@kiln/ui/glass";
```

Search words: joy plot, joyplot, distribution chart, density plot, kde, histogram by group.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Ridgeline } from "@kiln/ui/glass";

// Ridgeline: daily highs at a coastal weather station, 2026, made up but repeatable.
const RIDGE_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const ridgeNoise = (i: number) => {
  const x = Math.sin(i * 78.233 + 1.7) * 24634.6345;
  return x - Math.floor(x);
};

const RIDGE_HIGHS = RIDGE_MONTHS.map((month, m) => {
  const mean = 21.5 - 6.5 * Math.cos((2 * Math.PI * (m - 0.5)) / 12);
  const spread = m >= 5 && m <= 7 ? 2.8 : 2.2;
  const values = Array.from({ length: 30 }, (_, d) => {
    const k = m * 31 + d;
    const bell = (ridgeNoise(k) + ridgeNoise(k + 400) + ridgeNoise(k + 800) - 1.5) * 2;
    return Math.round((mean + bell * spread) * 10) / 10;
  });
  return { name: month, values };
});

export default function RidgelineExample() {
  return (
    <Ridgeline
      title="Daily highs by month"
      description="Harbour weather station · 2026"
      series={RIDGE_HIGHS}
      format={(v) => `${v.toFixed(1).replace("-", "\u2212")}°C`}
      formatAxis={(v) => `${v}°`}
    />
  );
}
```

## API

### Ridgeline

Overlapping distributions, one ridge per category (a joy plot), to compare the shape of many groups at once.

`Ridgeline(props: RidgelineProps)`. Defaults: `overlap = 2`, `rowHeight = 28`, `tint = true`, `defaultActive = null`, `locale = "en-US"`, `emptyLabel = "No data yet"`, `className = ""`.

```ts
export interface RidgelineProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** One ridge per series, drawn top to bottom. */
  series: RidgelineSeries[];
  /** Tooltip, table and spoken values, e.g. (v) => `${v.toFixed(1)}°C`. */
  format?: (value: number) => string;
  /** Axis labels, e.g. (v) => `${v}°`. Defaults to `format`. */
  formatAxis?: (value: number) => string;
  /** The value range along the axis, e.g. [-10, 35]. Defaults to the data with a little room on each side. */
  domain?: [number, number];
  /** How far the tallest ridge rises into the rows above, in row heights, e.g. 2.4 (default 2). */
  overlap?: number;
  /** Height of one row in px, e.g. 32 (default 28). */
  rowHeight?: number;
  /** Smoothing in value units, e.g. 1.5. Defaults to Silverman's rule for each series. */
  bandwidth?: number;
  /** Shades each ridge by its median, from a light tint to the full accent, with the scale under the axis (default true). */
  tint?: boolean;
  /** At most this many axis labels, e.g. 5 (default: as many as fit, one per 72 px). */
  ticks?: number;
  /** The lifted ridge, by name, e.g. "July" (controlled). Hovering or focusing a ridge sets it too. */
  active?: string | null;
  /** The ridge lifted at first, by name (uncontrolled). */
  defaultActive?: string | null;
  /** Called with the lifted ridge's name, or null when none is. */
  onActiveChange?: (name: string | null) => void;
  /** Names the chart for screen readers, e.g. "Daily highs by month, 2026". Defaults to the title. */
  label?: string;
  /** Heading above the chart, e.g. "Daily highs by month". */
  title?: string;
  /** Line under the title, e.g. "Lisbon · 2026". */
  description?: string;
  /** Locale for the default number format, e.g. "pt-PT" (default "en-US"). */
  locale?: string;
  /** Shown in place of the chart when there are no values (default "No data yet"). */
  emptyLabel?: string;
}
```

### Types

```ts
export interface RidgelineSeries {
  /** Row label, tooltip and table name, e.g. "January". */
  name: string;
  /** The raw observations; the ridge is their smoothed distribution, e.g. every daily high in the month. */
  values: number[];
  /** Any CSS color, e.g. "var(--kiln-viz-2)". Overrides the tint for this ridge. */
  color?: string;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/ridgeline.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/charts/ridgeline` in the playground.
