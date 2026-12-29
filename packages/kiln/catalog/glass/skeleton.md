# Skeleton

Liquid Glass theme · Feedback · primitive · based on UI Stacks (MIT)

Placeholder shapes that hold the layout while content loads and tell screen readers it is on its way.

```tsx
import { Skeleton, SkeletonGroup, SkeletonLayout } from "@kilnui/react/glass";
```

Search words: skeleton, loading placeholder, shimmer, content loader, ghost.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Avatar, Badge, Checkbox, Skeleton, SkeletonLayout, type BadgeTone } from "@kilnui/react/glass";
import { useState } from "react";

/** The card most of these demos sit on, the way they would in an app. */
const card = "w-full rounded-panel bg-panel shadow-resting";

const panel = `${card} p-4`;

// The bakery's latest orders, once they load.
const ORDERS: { name: string; detail: string; status: string; tone: BadgeTone }[] = [
  { name: "Aisha Khan", detail: "Birthday cake, collect Friday · £28.00", status: "Paid", tone: "success" },
  { name: "Owen Pritchard", detail: "White sourdough, weekly · £4.60", status: "Paid", tone: "success" },
  { name: "Miriam Tate", detail: "Dark rye and six buns · £11.20", status: "Pending", tone: "warning" },
];

export default function SkeletonDemo() {
  const [loading, setLoading] = useState(true);
  return (
    <div className="flex w-full flex-col items-start gap-3">
      <div className={panel}>
        <div className="flex h-5 items-center justify-between gap-3">
          <p className="text-body font-medium leading-5 text-ink">Latest orders</p>
          {loading ? (
            <Skeleton width={112} height={10} />
          ) : (
            <span className="text-label leading-5 tabular-nums text-ink-muted">3 orders · £43.80</span>
          )}
        </div>
        <div className="mt-1">
          {loading ? (
            <SkeletonLayout layout="list" rows={3} label="Loading latest orders" />
          ) : (
            // Same row box as the list skeleton (40 px face, two lines, a 20 px pill), so the swap doesn't jump.
            <ul className="flex flex-col">
              {ORDERS.map((p, i) => (
                <li key={p.name} className={`flex items-center gap-3 py-3 ${i > 0 ? "border-t border-line/70" : ""}`}>
                  <Avatar name={p.name} size="md" />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-body leading-5 text-ink">{p.name}</span>
                    <span className="truncate text-caption leading-4 tabular-nums text-ink-muted">{p.detail}</span>
                  </div>
                  <Badge tone={p.tone}>{p.status}</Badge>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <Checkbox size="sm" label="Show loading state" checked={loading} onCheckedChange={setLoading} />
    </div>
  );
}
```

## API

### Skeleton

One placeholder shape. It is decorative (aria-hidden); wrap a group in SkeletonGroup for the loading label.

`Skeleton(props: SkeletonProps)`. Defaults: `shape = "line"`, `shimmer = true`, `delay = 0`, `className = ""`.

```ts
export interface SkeletonProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
  /** Line: a 12 px bar for text. Circle: an avatar. Block: an image, chart or button. */
  shape?: SkeletonShape;
  /** Number (px) or any CSS length. Lines and blocks fill their parent by default. */
  width?: number | string;
  /** Number (px) or any CSS length. Defaults: line 12, circle 40, block 96. */
  height?: number | string;
  /** The soft light sweep. Off, the shape stays still; reduced motion always stops it. */
  shimmer?: boolean;
  /** Seconds before the sweep starts, so rows can follow each other. */
  delay?: number;
  /** Corner radius (px or CSS length); a pill-shaped block for a button or badge is 999. */
  radius?: number | string;
}
```

### SkeletonGroup

A live region around placeholder shapes: screen readers hear the label once, not every shape.

`SkeletonGroup(props: SkeletonGroupProps)`. Defaults: `label = "Loading"`, `className = ""`.

```ts
export interface SkeletonGroupProps extends HTMLAttributes<HTMLDivElement> {
  /** Read by screen readers while the content loads. */
  label?: string;
  children: ReactNode;
}
```

### SkeletonLayout

Ready-made loading layouts built from Skeleton shapes, inside a status region.

`SkeletonLayout(props: SkeletonLayoutProps)`. Defaults: `rows = 3`, `columns = 4`, `shimmer = true`, `className = ""`.

```ts
export interface SkeletonLayoutProps {
  /** List rows (avatar, two lines, a meta pill), a media card, or a table with a header row. */
  layout: SkeletonLayoutKind;
  /** Rows for list and table. */
  rows?: number;
  /** Columns for table. */
  columns?: number;
  shimmer?: boolean;
  /** What screen readers hear while it shows, e.g. "Loading invoices". Default: the layout's `labels` entry. */
  label?: string;
  /** The words it writes itself, to translate them, e.g. `{ list: "Liste wird geladen" }`. `label` wins. */
  labels?: Partial<SkeletonLayoutLabels>;
  className?: string;
}
```

### Types

```ts
export type SkeletonShape = "line" | "circle" | "block";

export type SkeletonLayoutKind = "list" | "card" | "table";

/** Every word Skeleton layout writes itself. */
export interface SkeletonLayoutLabels {
  /** Read while the list layout shows: "Loading list". */
  list: string;
  /** Read while the card layout shows: "Loading card". */
  card: string;
  /** Read while the table layout shows: "Loading table". */
  table: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/feedback/skeleton. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/feedback/skeleton.tsx`.
