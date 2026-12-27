# Usage meter

Liquid Glass theme · Data display · component · ported from Arc (MIT)

Shows how much of a fixed allowance, such as storage, seats or bench space, each category takes, what is left and how far over the limit it has gone.

```tsx
import { UsageMeter } from "@kilnui/react/glass";
```

Search words: quota, storage bar, plan usage, stacked progress, capacity, limit, billing usage.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { SegmentedControl, UsageMeter, type UsageMeterSegment } from "@kilnui/react/glass";
import { useState } from "react";

/* Usage meter: bench space in the propagation house as spring fills it. */
const BENCHES: Record<string, UsageMeterSegment[]> = {
  march: [
    { id: "seed-trays", label: "Seed trays", value: 46 },
    { id: "cuttings", label: "Cuttings", value: 28 },
    { id: "plugs", label: "Plugs", value: 17 },
    { id: "overwintering", label: "Overwinter", value: 34 },
  ],
  april: [
    { id: "seed-trays", label: "Seed trays", value: 71 },
    { id: "cuttings", label: "Cuttings", value: 39 },
    { id: "plugs", label: "Plugs", value: 44 },
    { id: "overwintering", label: "Overwinter", value: 12 },
  ],
  may: [
    { id: "seed-trays", label: "Seed trays", value: 58 },
    { id: "cuttings", label: "Cuttings", value: 47 },
    { id: "plugs", label: "Plugs", value: 83 },
    { id: "overwintering", label: "Overwinter", value: 4 },
  ],
};

const MONTHS = [
  { value: "march", label: "March" },
  { value: "april", label: "April" },
  { value: "may", label: "May" },
];

export default function UsageMeterDemo() {
  const [month, setMonth] = useState("march");
  return (
    <div className="grid w-full gap-5">
      <SegmentedControl aria-label="Month" size="sm" options={MONTHS} value={month} onValueChange={setMonth} />
      <UsageMeter label="Propagation house benches" segments={BENCHES[month]!} limit={180} unit="m²" decimals={0} />
    </div>
  );
}
```

## API

### UsageMeter

A meter for a fixed allowance, such as storage or seats: what takes the space, how much is left, and how close it is
to the limit. Past the limit the bar is struck through. Pointing at a part of the bar or the legend previews that
category in the headline; a press pins it.

`UsageMeter(props: UsageMeterProps)`. Defaults: `unit = ""`, `decimals = 1`, `freeLabel = "Free"`, `overLabel = "Over limit"`, `warnAt = 0.9`, `locale = "en-US"`, `className = ""`.

```ts
export interface UsageMeterProps extends Omit<ComponentProps<"div">, "children" | "role"> {
  /** What is measured, e.g. "Workspace storage". */
  label: string;
  /** What uses the allowance, in display order. Up to five read clearly, e.g. [{ id: "docs", label: "Documents", value: 12.4 }]. */
  segments: UsageMeterSegment[];
  /** The plan limit, in the same unit, e.g. 100. */
  limit: number;
  /** The unit after each number, e.g. "GB" or "seats". */
  unit?: string;
  /** Digits after the decimal point, e.g. 1 for 42.6 GB or 0 for seats. */
  decimals?: number;
  /** The legend's name for the space left, e.g. "Free". */
  freeLabel?: string;
  /** The legend's name for the overage, e.g. "Over limit". */
  overLabel?: string;
  /** The share of the limit at which it warns that it is almost full, e.g. 0.9. */
  warnAt?: number;
  /** Formats the numbers, e.g. "de-DE" for 42,6 GB. */
  locale?: string;
  /** The meter's other words; `{amount}`, `{limit}`, `{unit}`, `{name}` and `{share}` are filled in. */
  labels?: Partial<UsageMeterLabels>;
}
```

### Also exported

```ts
/** The status of `total` against `limit`. */
function usageMeterStatus(total: number, limit: number, warnAt = 0.9): UsageMeterStatus

/** The meter's own words, in English. */
const usageMeterLabels: UsageMeterLabels // 16 keys
```

### Types

```ts
export interface UsageMeterSegment {
  /** Stable identity. Keep it while the value changes, so the segment re-flows instead of being replaced, e.g. "media". */
  id: string;
  /** The category, e.g. "Photos and video". */
  label: string;
  /** How much it uses, in the meter's unit, e.g. 42.6. */
  value: number;
}

/** ok: comfortably under; near: at or past `warnAt` of the limit; over: past the limit. */
export type UsageMeterStatus = "ok" | "near" | "over";

/** Every word UsageMeter writes itself. `{unit}` comes with a trailing space when there is one. */
export interface UsageMeterLabels {
  /** "{unit}of {limit} used": the caption beside the headline. */
  used: string;
  /** "{unit}free": the caption while a category or the free share is pointed at. */
  free: string;
  /** "{unit}over the limit" */
  overLimit: string;
  /** "{unit}in {name} · {share}% of plan": the caption for a category. */
  inCategory: string;
  /** "{amount} over": the badge past the limit. */
  badgeOver: string;
  /** "Almost full": the badge near the limit. */
  badgeNear: string;
  /** "{amount} free": the badge under the limit. */
  badgeFree: string;
  /** "{name}: {amount} of {limit} used.": the bar's name, before one of the next three. */
  summary: string;
  /** "Over the limit by {amount}." */
  summaryOver: string;
  /** "{amount} free." */
  summaryFree: string;
  /** "{amount} free, almost full." */
  summaryNear: string;
  /** "Over the plan limit by {amount}.": announced when the status changes. */
  announceOver: string;
  /** "Almost full. {amount} free.": announced. */
  announceNear: string;
  /** "Under the limit. {amount} free.": announced. */
  announceOk: string;
  /** "{amount} of {limit} used": the headline as screen readers hear it. */
  usedOf: string;
  /** "{name} by category": the legend's name. */
  byCategory: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/data-display/usage-meter. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/usage-meter.tsx`.
