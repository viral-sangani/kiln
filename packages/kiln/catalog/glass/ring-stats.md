# Ring stats

Liquid Glass theme · Charts · recipe · ported from UI Stacks (MIT)

Progress towards two or three goals as nested rings, with a check once a goal is met.

```tsx
import { RingStats } from "@kilnui/react/glass";
```

Search words: activity rings, radial progress, goals, concentric rings, progress rings.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
import { RingStats } from "@kilnui/react/glass";

// Ring stats: is the Tyne and Wear Metro meeting this period's targets? Engineering work is already done.
export default function PeriodTargets() {
  return (
    <RingStats
      className="max-w-md"
      size={172}
      title="Tyne and Wear Metro"
      description="Period 9 targets · Nov 8 – Dec 5"
      rings={[
        { label: "Trains run", value: 9804, goal: 9900 },
        { label: "On time", value: 88.6, goal: 92, format: (v) => `${v.toFixed(1)}%` },
        { label: "Track jobs done", value: 14, goal: 12 },
      ]}
    />
  );
}
```

## API

### RingStats

`RingStats(props: RingStatsProps)`. Defaults: `size = 148`, `thickness = 12`, `gap = 4`, `locale = "en-US"`, `className = ""`.

```ts
export interface RingStatsProps extends Omit<ComponentProps<"div">, "children" | "title"> {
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
  /** Replaces any of the words the card writes, e.g. `{ met: "Reached" }`. */
  labels?: Partial<RingStatsLabels>;
  /** BCP 47 locale for the percentage and for rings without their own `format`, e.g. "id-ID" for 1.250. Default "en-US". */
  locale?: string;
}
```

### Also exported

```ts
/** Every word Ring stats writes or reads out. `{value}` and `{goal}` are filled in. */
const ringStatsLabels = {
  /** Read beside a ring that reached its goal. */
  met: "Goal met",
  /** One ring in the summary read by screen readers. */
  progress: "{value} of {goal}",
  /** In the middle, and read by screen readers, when there are no rings. */
  empty: "No data yet",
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

export type RingStatsLabels = typeof ringStatsLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/charts/ring-stats. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/ring-stats.tsx`.
