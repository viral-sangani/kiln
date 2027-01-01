# Dot tally

Liquid Glass theme · Charts · primitive · original Kiln work

A count out of a total as one dot per thing, with the newest in the accent, to sit beside a big number.

```tsx
import { DotTally } from "@kilnui/react/glass";
```

Search words: dot grid, progress dots, count, unit chart, tally, habit tracker, dot matrix, tasks done.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button, DotTally } from "@kilnui/react/glass";
import { Plus } from "lucide-react";
import { useState } from "react";

/* Jobs done today out of 28 planned, one dot each. Add one to see it land in the accent. */
const PLANNED = 28;

export default function DotTallyDemo() {
  const [done, setDone] = useState(17);
  return (
    <div className="w-full max-w-xs rounded-panel bg-panel p-5 text-ink shadow-resting">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-label text-ink-muted">Done today</p>
          <p className="text-[3.5rem] font-semibold leading-none tracking-[-0.05em] tabular-nums">{done}</p>
        </div>
        <DotTally className="pt-1" value={done} total={PLANNED} label="Jobs done today" size="lg" />
      </div>
      <div className="mt-5 flex items-center justify-between">
        <p className="text-label text-ink-muted">{PLANNED - done} to go</p>
        <Button size="sm" variant="secondary" leadingIcon={<Plus />} disabled={done === PLANNED} onClick={() => setDone(done + 1)}>
          Finish one
        </Button>
      </div>
    </div>
  );
}
```

## API

### DotTally

A small grid with a dot for each thing in a set: done ones in ink, the newest in the accent, the rest as empty track.
Use it beside a count, where a bar would hide that there are only a few. New dots fill one after another.

`DotTally(props: DotTallyProps)`. Defaults: `locale = "en-US"`, `columns = 7`, `size = "md"`, `markLatest = true`, `className = ""`.

```ts
export interface DotTallyProps extends Omit<ComponentProps<"div">, "children" | "role"> {
  /** How many are done, e.g. 17. */
  value: number;
  /** How many there are in all, one dot each, e.g. 28. Up to about 60 stay countable. */
  total: number;
  /** What is counted, for screen readers, e.g. "Jobs done today". */
  label: string;
  /** BCP 47 locale for the summary (default "en-US"). */
  locale?: string;
  /** Dots per row (default 7). */
  columns?: number;
  /** 6, 8 and 12 px dots (default md). */
  size?: DotTallySize;
  /** Paints the newest done dot in the accent, as the current item (default true). */
  markLatest?: boolean;
  /** Replaces the words it reads out, e.g. `{ summary: "{label}: {value} von {total}" }`. */
  labels?: Partial<DotTallyLabels>;
}
```

### Also exported

```ts
/** Every word Dot tally reads out. `{label}`, `{value}` and `{total}` are filled in. */
const dotTallyLabels = {
  /** The chart's name for screen readers. */
  summary: "{label}: {value} of {total}",
}
```

### Types

```ts
export type DotTallySize = "sm" | "md" | "lg";

export type DotTallyLabels = typeof dotTallyLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/charts/dot-tally. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/dot-tally.tsx`.
