# Metric strip

Liquid Glass theme · Marketing · component · ported from UI Stacks (MIT)

A row of big numbers that count up once in view, each with a label and a change line.

```tsx
import { MetricStrip } from "@kiln/ui/glass";
```

Search words: stats, numbers, social proof, metrics row, count up, landing page.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { MetricStrip } from "@kiln/ui/glass";

export default function MetricStripExample() {
  return (
    <MetricStrip
      aria-label="Kiln in numbers"
      metrics={[
        { value: 74, label: "Components", delta: { text: "+12 since v2.0", trend: "up" } },
        { value: 1.8, decimals: 1, suffix: "M", label: "Weekly installs", delta: { text: "+9.4% vs last month", trend: "up" } },
        { value: 3200, suffix: "+", label: "Teams shipping with Kiln", delta: { text: "+140 this month", trend: "up" } },
        { value: 38, suffix: " KB", label: "CSS, gzipped", delta: { text: "Same as v2.3", trend: "neutral" } },
      ]}
    />
  );
}
```

## API

### MetricStrip

A row of big stats with a label and an optional change line each. The numbers count up the first time the strip
scrolls into view, in tabular figures so nothing jitters; hairlines divide the stats in every layout.

`MetricStrip(props: MetricStripProps)`. Defaults: `duration = 1400`, `paused = false`, `locale = "en-US"`, `className = ""`.

```ts
export interface MetricStripProps {
  /** 3 or 4 stats work best; 4 wrap to a 2 × 2 grid on narrow widths, 3 stack. */
  metrics: Metric[];
  /** Count-up length in ms. Default 1400. */
  duration?: number;
  /** Shows the final numbers without counting (also under reduced motion). */
  paused?: boolean;
  /** BCP 47 locale for the numbers, e.g. "id-ID" for 1.250. Default "en-US". */
  locale?: string;
  /** An accessible name for the list, e.g. "The product in numbers". */
  "aria-label"?: string;
  className?: string;
}
```

### Types

```ts
export interface Metric {
  /** The number it counts up to. */
  value: number;
  label: ReactNode;
  /** Text before and after the number, e.g. "$" and "K". */
  prefix?: string;
  suffix?: string;
  /** Digits after the decimal point. Default 0. */
  decimals?: number;
  /** A small change line under the label, e.g. "+12.6% vs last month". `trend` picks the arrow and colour. */
  delta?: { text: string; trend?: "up" | "down" | "neutral" };
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/marketing/metric-strip.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/marketing/metric-strip` in the playground.
