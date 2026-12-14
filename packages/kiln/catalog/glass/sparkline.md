# Sparkline chart

Liquid Glass theme · Charts · component · ported from Arc (MIT)

A tiny inline trend as a line, an area or bars, with a dot on the latest point and a text alternative.

```tsx
import { SparklineChart } from "@kiln/ui/glass";
```

Search words: sparkline, mini chart, inline chart, trend line, micro chart, tiny chart, table sparkline.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { SparklineChart } from "@kiln/ui/glass";

// Bar chart: revenue by month, stacked, with refunds below zero.
const usdWhole = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

// Sparkline chart: three metrics as they would sit in a dashboard table, each over the last 14 days.
const LAST_14_DAYS = ["Nov 27", "Nov 28", "Nov 29", "Nov 30", "Dec 1", "Dec 2", "Dec 3", "Dec 4", "Dec 5", "Dec 6", "Dec 7", "Dec 8", "Dec 9", "Dec 10"];

const SPARK_ROWS = [
  { name: "Revenue", value: "$48.2k", change: "+12.4%", values: [2980, 3120, 2870, 3310, 3460, 3290, 3580, 3720, 3510, 3390, 3840, 3960, 3810, 4120], variant: "area", tone: "accent", format: (v: number) => usdWhole.format(v) },
  { name: "Orders", value: "1,284", change: "+3.1%", values: [84, 92, 78, 101, 96, 88, 94, 103, 99, 81, 90, 97, 105, 112], variant: "bars", tone: "neutral", format: (v: number) => `${v} orders` },
  { name: "Refund rate", value: "2.1%", change: "+0.6 pts", values: [1.4, 1.5, 1.3, 1.6, 1.5, 1.7, 1.6, 1.9, 1.8, 2.0, 1.9, 2.2, 2.0, 2.1], variant: "line", tone: "danger", format: (v: number) => `${v.toFixed(1)}%` },
] as const;

export default function SparklineExample() {
  return (
    <div className="w-full max-w-md rounded-panel bg-panel px-5 py-2 shadow-resting">
      <ul className="divide-y divide-line">
        {SPARK_ROWS.map((row) => (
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
              labels={LAST_14_DAYS}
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
  labels?: string[];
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
  /** Locale for the default number format, e.g. "de-DE" (default "en-US"). */
  locale?: string;
}
```

### Types

```ts
export type SparklineChartTone = "accent" | "neutral" | "success" | "warning" | "danger";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/sparkline.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/charts/sparkline` in the playground.
