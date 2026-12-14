# Usage meter

Liquid Glass theme · Data display · component · ported from Arc (MIT)

A meter for a plan allowance such as storage or seats, split by category, with the space left, a limit marker and a struck-through overage.

```tsx
import { UsageMeter, usageMeterStatus } from "@kiln/ui/glass";
```

Search words: quota, storage bar, plan usage, stacked progress, capacity, limit, billing usage.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { SegmentedControl, UsageMeter, type UsageMeterSegment } from "@kiln/ui/glass";
import { useState } from "react";

/* Usage meter: workspace storage under, near and over its limit. */
const STORAGE: Record<string, UsageMeterSegment[]> = {
  under: [
    { id: "media", label: "Photos and video", value: 31.4 },
    { id: "docs", label: "Documents", value: 12.2 },
    { id: "backups", label: "Backups", value: 9.8 },
    { id: "other", label: "Other", value: 3.1 },
  ],
  near: [
    { id: "media", label: "Photos and video", value: 52.6 },
    { id: "docs", label: "Documents", value: 15.4 },
    { id: "backups", label: "Backups", value: 18.9 },
    { id: "other", label: "Other", value: 5.3 },
  ],
  over: [
    { id: "media", label: "Photos and video", value: 61.2 },
    { id: "docs", label: "Documents", value: 17.8 },
    { id: "backups", label: "Backups", value: 24.5 },
    { id: "other", label: "Other", value: 6.4 },
  ],
};

const SCENARIOS = [
  { value: "under", label: "Under" },
  { value: "near", label: "Near" },
  { value: "over", label: "Over" },
];

export default function UsageMeterDemo() {
  const [scenario, setScenario] = useState("under");
  return (
    <div className="grid w-full gap-5">
      <SegmentedControl aria-label="Usage" size="sm" options={SCENARIOS} value={scenario} onValueChange={setScenario} />
      <UsageMeter label="Workspace storage" segments={STORAGE[scenario]!} limit={100} unit="GB" />
    </div>
  );
}
```

## API

### UsageMeter

A meter for a fixed allowance, such as storage or seats: what takes the space, how much is left, and how close it is
to the limit. Past the limit the bar is struck through. Pointing at a part of the bar or the legend previews that
category in the headline; a press pins it.

`UsageMeter(props: UsageMeterProps)`. Defaults: `unit = ""`, `decimals = 1`, `freeLabel = "Free"`, `overLabel = "Over limit"`, `warnAt = 0.9`, `className = ""`.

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
}
```

### Also exported

```ts
/** The status of `total` against `limit`. */
function usageMeterStatus(total: number, limit: number, warnAt = 0.9): UsageMeterStatus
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
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/usage-meter.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/data-display/usage-meter` in the playground.
