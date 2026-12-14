# Ring stats

Liquid Glass theme · Charts · component · ported from UI Stacks (MIT)

Progress towards two or three goals as nested rings, with a check once a goal is met.

```tsx
import { RingStats } from "@kiln/ui/glass";
```

Search words: activity rings, radial progress, goals, concentric rings, progress rings.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { RingStats } from "@kiln/ui/glass";

export default function RingStatsExample() {
  return (
    <RingStats
      title="Weekly goals"
      description="Dec 7 – 13 · Sales team"
      rings={[
        { label: "Calls", value: 142, goal: 180 },
        { label: "Demos booked", value: 19, goal: 15 },
        { label: "Revenue closed", value: 36400, goal: 50000, format: (v) => `$${Math.round(v / 100) / 10}K` },
      ]}
    />
  );
}
```

## API

### RingStats

`RingStats(props: RingStatsProps)`. Defaults: `size = 148`, `thickness = 12`, `gap = 4`, `locale = "en-US"`, `className = ""`.

```ts
export interface RingStatsProps {
  /** Two or three rings, outermost first. */
  rings: RingStat[];
  /** Card title, e.g. "Weekly goals". */
  title?: string;
  /** Under the title, e.g. "Nov 9 – 15 · Sales team". */
  description?: string;
  /** The middle of the rings; by default the first ring's share of its goal. */
  center?: ReactNode;
  /** Ring box in px (default 148). */
  size?: number;
  /** Ring width in px (default 12) and the space between rings (default 4). */
  thickness?: number;
  gap?: number;
  /** BCP 47 locale for rings without their own `format`, e.g. "id-ID" for 1.250. Default "en-US". */
  locale?: string;
  className?: string;
}
```

### Types

```ts
export interface RingStat {
  /** Legend name, e.g. "Calls". */
  label: string;
  value: number;
  /** The full ring. At or past the goal the ring closes and the row gets a check. */
  goal: number;
  /** Formats the value and the goal, e.g. (v) => `$${v}`. */
  format?: (value: number) => string;
  /** Any CSS colour or var(); by default the first ring takes the accent and the rest step down in mono. */
  color?: string;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/ring-stats.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/charts/ring-stats` in the playground.
