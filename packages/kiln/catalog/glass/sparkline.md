# Sparkline chart

Liquid Glass theme · Charts · primitive · ported from Arc (MIT)

A tiny inline trend as a line, an area or bars, with a dot on the latest point and a text alternative.

```tsx
import { SparklineChart } from "@kilnui/react/glass";
```

Search words: sparkline, mini chart, inline chart, trend line, micro chart, tiny chart, table sparkline.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
import { SparklineChart } from "@kilnui/react/glass";

// Sparkline chart: three gauges on the upper Severn as they sit in a flood dashboard, each over the last 14 days.
// The Teme is still rising after the weekend's rain, so its line is drawn in the warning colour.
const LAST_14_DAYS = ["Nov 27", "Nov 28", "Nov 29", "Nov 30", "Dec 1", "Dec 2", "Dec 3", "Dec 4", "Dec 5", "Dec 6", "Dec 7", "Dec 8", "Dec 9", "Dec 10"];

const metres = (v: number) => `${v.toFixed(2)} m`;

const GAUGES = [
  { name: "Severn at Bewdley", value: "2.86 m", change: "falling", values: [1.92, 1.88, 1.95, 2.41, 3.12, 3.48, 3.39, 3.21, 3.05, 2.98, 3.02, 2.97, 2.91, 2.86], variant: "area", tone: "accent", format: metres },
  { name: "Rain at Shrewsbury", value: "41 mm", change: "this fortnight", values: [0, 1.2, 8.6, 14.1, 3.2, 0.4, 0, 0, 0.8, 2.6, 6.9, 2.4, 0.6, 0], variant: "bars", tone: "neutral", format: (v: number) => `${v.toFixed(1)} mm` },
  { name: "Teme at Tenbury", value: "2.34 m", change: "rising", values: [0.81, 0.79, 0.84, 1.12, 1.46, 1.38, 1.27, 1.19, 1.24, 1.48, 1.86, 2.07, 2.21, 2.34], variant: "line", tone: "danger", format: metres },
] as const;

export default function GaugeTable() {
  return (
    <div className="w-full max-w-md rounded-panel bg-panel px-5 py-2 shadow-resting">
      <ul className="divide-y divide-line">
        {GAUGES.map((row) => (
          <li key={row.name} className="grid grid-cols-[minmax(0,1fr)_96px] items-center gap-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-label leading-5 text-ink-muted">{row.name}</p>
              <p className="text-body-lg font-medium leading-6 text-ink tabular-nums">
                {row.value} <span className="text-caption font-normal text-ink-muted">{row.change}</span>
              </p>
            </div>
            <SparklineChart
              label={`${row.name}, last 14 days`}
              values={[...row.values]}
              categories={LAST_14_DAYS}
              variant={row.variant}
              tone={row.tone}
              format={row.format}
              width={96}
              height={36}
              extremes={row.variant === "line"}
              interactive
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
```

## API

### SparklineChart

`SparklineChart(props: SparklineChartProps)`. Defaults: `variant = "line"`, `tone = "accent"`, `curve = "smooth"`, `height = 32`, `dot = true`, `extremes = false`, `interactive = false`, `locale = "en-US"`, `className = ""`.

```ts
export interface SparklineChartProps extends Omit<ComponentProps<"div">, "children"> {
  /** The points, oldest first. `null` marks a missing value: the line breaks there. */
  values: (number | null)[];
  /** Names the trend for screen readers, e.g. "Revenue, last 30 days"; the high, low and latest values are added. */
  label: string;
  /** One name per point for the readout and the summary, e.g. "Dec 8". */
  categories?: string[];
  /** A line (default), a line over a soft fill, or bars (negative values hang below zero). */
  variant?: "line" | "area" | "bars";
  /** The colour: accent (default), neutral, or a status colour when the trend itself is good or bad news. */
  tone?: SparklineChartTone;
  /** Smooth curves that never overshoot the data (default), or straight segments. */
  curve?: "smooth" | "linear";
  /** Width in px, e.g. 96 inline in text. Leave it out to fill the container. */
  width?: number;
  /** Height in px (default 32). */
  height?: number;
  /** A dot on the latest point, or the latest bar at full strength (default true). */
  dot?: boolean;
  /** Small markers on the highest and lowest points (default false). */
  extremes?: boolean;
  /** Hover, drag or the arrow keys read single points; adds one tab stop (default false). */
  interactive?: boolean;
  /** Formats values in the readout and the summary, e.g. "$1.2k". */
  format?: (value: number) => string;
  /** Replaces any of the words the chart reads out, e.g. `{ missing: "No reading" }`. */
  labels?: Partial<SparklineChartLabels>;
  /** Locale for the default number format, e.g. "de-DE" (default "en-US"). The line keeps time running left to right on a right-to-left page. */
  locale?: string;
}
```

### Also exported

```ts
/** Every word Sparkline shows or reads out. `{label}`, `{first}` and the rest are filled in. */
const sparklineChartLabels = {
  /** In place of a value that is missing, and the summary when there are none. */
  missing: "No data",
  /** The summary read by screen readers. */
  summary: "{label}: {first} to {latest}, high {high} ({highAt}), low {low} ({lowAt})",
  /** A point with no name in `categories`. */
  point: "Point {index} of {count}",
  /** Names the readout, which screen readers announce as a slider. */
  points: "{label}, point by point",
}
```

### Types

```ts
export type SparklineChartTone = "accent" | "neutral" | "success" | "warning" | "danger";

export type SparklineChartLabels = typeof sparklineChartLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/charts/sparkline. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/sparkline.tsx`.
