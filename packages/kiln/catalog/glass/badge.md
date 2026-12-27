# Badge

Liquid Glass theme · Feedback · component · ported from UI Stacks (MIT)

A small label for a status, count or plan, with tone icons, a loading spinner, a live pulse and a mode that announces when its text changes.

```tsx
import { Badge } from "@kilnui/react/glass";
```

Search words: badge, tag, label, status pill, chip, count, status badge, loading badge, live indicator, pulse.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Badge, Button, type BadgeTone } from "@kilnui/react/glass";
import { useEffect, useState } from "react";

/** The card most of these demos sit on, the way they would in an app. */
const card = "w-full rounded-panel bg-panel shadow-resting";

const panel = `${card} p-4`;

// Saturday's orders at the bakery, each with where it stands.
const ORDERS: { name: string; number: string; total: string; status: string; tone: BadgeTone }[] = [
  { name: "Ruth Abbott", number: "Order 214", total: "£9.40", status: "Ready", tone: "success" },
  { name: "The Corner Café", number: "Order 209", total: "£42.00", status: "In the oven", tone: "warning" },
  { name: "Joe Marsh", number: "Order 203", total: "£6.80", status: "Not paid", tone: "danger" },
  { name: "Frank Elliott", number: "Phone order", total: "£3.20", status: "Draft", tone: "neutral" },
];

type SyncState = "idle" | "syncing" | "synced";

const SYNC: Record<SyncState, { tone: BadgeTone; label: string }> = {
  idle: { tone: "neutral", label: "Updated 2 h ago" },
  syncing: { tone: "accent", label: "Updating" },
  synced: { tone: "success", label: "Updated just now" },
};

export default function BadgeDemo() {
  const [sync, setSync] = useState<SyncState>("idle");
  useEffect(() => {
    if (sync !== "syncing") return;
    const id = setTimeout(() => setSync("synced"), 1400);
    return () => clearTimeout(id);
  }, [sync]);

  return (
    <div className={panel}>
      <div className="flex items-center gap-2">
        <p className="text-body font-medium leading-5 text-ink">Saturday</p>
        <Badge tone="accent" variant="solid" size="sm">
          1 unpaid
        </Badge>
      </div>
      <ul className="mt-2 divide-y divide-line">
        {ORDERS.map((order) => (
          <li key={order.name} className="flex items-center gap-3 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-body leading-5 text-ink">{order.name}</p>
              <p className="text-caption leading-4 tabular-nums text-ink-muted">{order.number}</p>
            </div>
            <span className="text-body leading-5 tabular-nums text-ink">{order.total}</span>
            {/* A draft is not an order yet, so it gets the quieter outline. */}
            {/* Not paid pulses: it is the one that needs someone now. */}
            <Badge tone={order.tone} variant={order.tone === "neutral" ? "outline" : "soft"} dot={order.tone !== "neutral"} pulse={order.status === "Not paid"}>
              {order.status}
            </Badge>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="text-label leading-5 text-ink-muted">Card reader</span>
          <Badge tone="pro" size="sm">
            New
          </Badge>
          {/* A dot at rest, a spinner while it works, and the tone's own check once it lands. */}
          <Badge live tone={SYNC[sync].tone} dot={sync === "idle"} loading={sync === "syncing"} statusIcon={sync === "synced"}>
            {SYNC[sync].label}
          </Badge>
        </div>
        <Button size="xs" variant="secondary" loading={sync === "syncing"} onClick={() => setSync("syncing")}>
          Update now
        </Button>
      </div>
    </div>
  );
}
```

## API

### Badge

`Badge(props: BadgeProps)`. Defaults: `tone = "neutral"`, `variant = "soft"`, `size = "md"`, `dot = false`, `live = false`, `statusIcon = false`, `loading = false`, `pulse = false`, `className = ""`.

```ts
export interface BadgeProps extends ComponentProps<"span"> {
  /** Pro is the plan marker: green, with a bolt. */
  tone?: BadgeTone;
  /** The Figma "Style" axis. Use Outline on a tinted row, where Soft would disappear. */
  variant?: BadgeVariant;
  /** 18, 20 and 24 px tall. */
  size?: BadgeSize;
  /** A dot before the label. */
  dot?: boolean;
  /** An icon before the label, in place of the dot. */
  icon?: ReactNode;
  /** Announce label changes to screen readers (for a status that updates, e.g. "Syncing" to "Synced"). */
  live?: boolean;
  /** The tone's own icon before the label: a circle, info, check, warning, cross or bolt. A new tone rolls it in. */
  statusIcon?: boolean;
  /** Work in progress: a spinning loader leads the label, e.g. "Deploying". */
  loading?: boolean;
  /** The dot or icon breathes a halo, for a status that is live right now, e.g. "Recording". */
  pulse?: boolean;
}
```

### Types

```ts
export type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger" | "pro";

export type BadgeVariant = "soft" | "outline" | "solid";

export type BadgeSize = "sm" | "md" | "lg";
```

Live demo: https://kiln.sidemaxx.ing/glass/feedback/badge. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/feedback/badge.tsx`.
