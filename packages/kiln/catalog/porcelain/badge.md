# Badge

Porcelain theme · Feedback · component · ported from UI Stacks (MIT)

A small label for a status, count or plan, with a live mode that announces when its text changes.

```tsx
import { Badge } from "@kiln/ui/porcelain";
```

Search words: badge, tag, label, status pill, chip, count.

## Example

```tsx
"use client";

import { Badge, Button, type BadgeTone } from "@kiln/ui/porcelain";
import { useEffect, useState } from "react";

/** The card most of these demos sit on, the way they would in an app. */
const card = "w-full rounded-panel bg-panel shadow-resting";

const panel = `${card} p-4`;

// ─── Badge ──────────────────────────────────────────────────────────────────────────────────────
const INVOICES: { client: string; number: string; amount: string; status: string; tone: BadgeTone }[] = [
  { client: "Halden Studio", number: "INV-2041", amount: "$1,250.00", status: "Paid", tone: "success" },
  { client: "Fernhill Bakery", number: "INV-2042", amount: "$480.00", status: "Due in 3 days", tone: "warning" },
  { client: "Quill & Ink Co.", number: "INV-2038", amount: "$2,175.50", status: "Overdue", tone: "danger" },
  { client: "Brightwater Clinic", number: "INV-2043", amount: "$960.00", status: "Draft", tone: "neutral" },
];

type SyncState = "idle" | "syncing" | "synced";

const SYNC: Record<SyncState, { tone: BadgeTone; label: string }> = {
  idle: { tone: "neutral", label: "Synced 2 h ago" },
  syncing: { tone: "accent", label: "Syncing" },
  synced: { tone: "success", label: "Synced just now" },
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
        <p className="text-body font-medium leading-5 text-ink">Invoices</p>
        <Badge tone="accent" variant="solid" size="sm">
          2 unpaid
        </Badge>
      </div>
      <ul className="mt-2 divide-y divide-line">
        {INVOICES.map((inv) => (
          <li key={inv.number} className="flex items-center gap-3 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-body leading-5 text-ink">{inv.client}</p>
              <p className="text-caption leading-4 tabular-nums text-ink-muted">{inv.number}</p>
            </div>
            <span className="text-body leading-5 tabular-nums text-ink">{inv.amount}</span>
            {/* A draft is not a payment state yet, so it gets the quieter outline. */}
            <Badge tone={inv.tone} variant={inv.tone === "neutral" ? "outline" : "soft"} dot={inv.tone !== "neutral"}>
              {inv.status}
            </Badge>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="text-label leading-5 text-ink-muted">Bank feed</span>
          <Badge tone="pro" size="sm">
            Pro
          </Badge>
          <Badge live dot tone={SYNC[sync].tone}>
            {SYNC[sync].label}
          </Badge>
        </div>
        <Button size="xs" variant="secondary" loading={sync === "syncing"} onClick={() => setSync("syncing")}>
          Sync now
        </Button>
      </div>
    </div>
  );
}
```

## API

### Badge

`Badge(props: BadgeProps)`. Defaults: `tone = "neutral"`, `variant = "soft"`, `size = "md"`, `dot = false`, `live = false`, `className = ""`.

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
}
```

### Types

```ts
export type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger" | "pro";

export type BadgeVariant = "soft" | "outline" | "solid";

export type BadgeSize = "sm" | "md" | "lg";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/feedback/badge.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=porcelain#/feedback/badge` in the playground.
