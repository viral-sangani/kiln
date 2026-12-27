# Ridgeline

Liquid Glass theme · Charts · component · ported from Arc (MIT)

Overlapping distribution curves, one per category, to compare the shape of many groups at a glance.

```tsx
import { Ridgeline } from "@kilnui/react/glass";
```

Search words: joy plot, joyplot, distribution chart, density plot, kde, histogram by group.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Ridgeline } from "@kilnui/react/glass";

// Ridgeline: how warm does each month get in Lisbon? Every day's high in 2026, made up but repeatable. Summer months
// spread wider: a heat spell from the interior can add ten degrees in a day.
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const noise = (i: number) => {
  let t = (i * 2654435761 + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const DAILY_HIGHS = MONTHS.map((month, m) => {
  const mean = 21.5 - 6.5 * Math.cos((2 * Math.PI * (m - 0.5)) / 12);
  const spread = m >= 5 && m <= 7 ? 2.8 : 2.2;
  const values = Array.from({ length: 30 }, (_, d) => {
    const k = m * 31 + d;
    const bell = (noise(k) + noise(k + 400) + noise(k + 800) - 1.5) * 2;
    return Math.round((mean + bell * spread) * 10) / 10;
  });
  return { name: month, values };
});

export default function LisbonHighs() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <Ridgeline
        title="Daily highs by month"
        description="Lisbon · every day of 2026"
        series={DAILY_HIGHS}
        format={(v) => `${v.toFixed(1).replace("-", "\u2212")}°C`}
        formatAxis={(v) => `${v}°`}
      />
    </div>
  );
}
```

## API

### Ridgeline

Overlapping distributions, one ridge per category (a joy plot), to compare the shape of many groups at once.

`Ridgeline(props: RidgelineProps)`. Defaults: `overlap = 2`, `rowHeight = 28`, `tint = true`, `defaultActive = null`, `locale = "en-US"`, `className = ""`.

```ts
export interface RidgelineProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** One ridge per series, drawn top to bottom. */
  series: RidgelineSeries[];
  /** Tooltip, table and spoken values, e.g. (v) => `${v.toFixed(1)}°C`. */
  format?: (value: number) => string;
  /** Axis labels, e.g. (v) => `${v}°`. Defaults to `format`, or to short numbers such as "1.2M" when there is no `format`. */
  formatAxis?: (value: number) => string;
  /** Start of the value axis, e.g. -10. Defaults to the data with a little room, rounded down. */
  min?: number;
  /** End of the value axis, e.g. 35. Defaults to the data with a little room, rounded up. */
  max?: number;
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
  /** Locale for the default number and percent formats, e.g. "pt-PT" (default "en-US"). The value axis keeps low values on the left on a right-to-left page. */
  locale?: string;
  /** Replaces any of the words the chart writes, e.g. `{ median: "Typical" }`. */
  labels?: Partial<RidgelineLabels>;
}
```

### Also exported

```ts
/** Every word Ridgeline writes or reads out. `{name}`, `{median}` and the rest are filled in. */
const ridgelineLabels // 19 keys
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

export type RidgelineLabels = typeof ridgelineLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/charts/ridgeline. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/ridgeline.tsx`.
