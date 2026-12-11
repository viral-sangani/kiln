# Stats band

Porcelain theme · Marketing · component · ported from UI Stacks (MIT)

A wide band of big numbers beside a heading, counting up in turn as a hairline draws across.

```tsx
import { StatsBand } from "@kiln/ui/porcelain";
```

Search words: stats section, numbers band, social proof, metrics, landing page, about section.

## Example

```tsx
import { StatsBand } from "@kiln/ui/porcelain";

export default function StatsBandExample() {
  return (
    <StatsBand
      eyebrow="Kiln in production"
      title="Built for teams that ship every week"
      description="Figures from the last 30 days across every workspace."
      stats={[
        { value: 3200, suffix: "+", label: "Teams", detail: "From two-person studios to 400-seat product groups" },
        { value: 1.8, decimals: 1, suffix: "M", label: "Weekly installs", detail: "Across npm, pnpm and Yarn" },
        { value: 74, label: "Components", detail: "Every one in Light and Dark" },
        { value: 4.9, decimals: 1, suffix: "/5", label: "Average rating", detail: "From 612 reviews" },
      ]}
    />
  );
}
```

## API

### StatsBand

A wide band of big numbers for a landing page: an optional heading on the left, three or four stats on the right.
The first time it scrolls into view each number counts up in turn while a hairline above it draws across, so the
eye follows the row. Numbers use tabular figures, so nothing jitters while they count.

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
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/marketing/stats-band.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=porcelain#/marketing/stats-band` in the playground.
