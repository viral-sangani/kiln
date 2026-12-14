# Refresh button

Liquid Glass theme · Actions · component · ported from beUI (MIT)

A refresh button whose arrows wind up, spin while the reload runs and coast to a stop on Updated.

```tsx
import { RefreshButton } from "@kiln/ui/glass";
```

Search words: reload button, sync button, refetch, spinner button, update data, retry.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { RefreshButton } from "@kiln/ui/glass";
import { useState } from "react";

// Stands in for a network call in these examples.
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// ─── Refresh button ─────────────────────────────────────────────────────────────────────────────
export default function RefreshButtonDemo() {
  const [updated, setUpdated] = useState("Updated 12 minutes ago");
  return (
    <div className="flex w-full max-w-xs items-center justify-between gap-3 rounded-panel bg-panel px-4 py-3 shadow-resting">
      <div>
        <p className="text-body font-medium leading-5 text-ink">Open invoices</p>
        <p className="text-caption text-ink-muted">{updated}</p>
      </div>
      <RefreshButton
        variant="ghost"
        size="sm"
        onRefresh={async () => {
          await wait(1200);
          setUpdated("Updated just now");
        }}
      />
    </div>
  );
}
```

## API

### RefreshButton

A refresh that finishes cleanly. Pressing winds the arrows back, then they spin up from rest; while it works the
arrowhead tucks away and the arc breathes like a spinner. On finish the spin coasts to land upright and the arrowhead
clicks back in, then a check takes over as the label rolls to Updated. With reduced motion only the words change.

`RefreshButton(props: RefreshButtonProps)`. Defaults: `label = "Refresh"`, `refreshingLabel = "Refreshing"`, `updatedLabel = "Updated"`, `variant = "outline"`, `size = "md"`, `type = "button"`, `className = ""`.

```ts
export interface RefreshButtonProps extends NativeButton {
  /** Refreshes. Return a promise to keep spinning until it settles, e.g. `() => refetch()`. If it rejects, the button is ready again at once. */
  onRefresh?: () => unknown;
  /** The word before refreshing, e.g. "Sync". */
  label?: string;
  /** The word while it works, e.g. "Syncing". */
  refreshingLabel?: string;
  /** The word once done, also announced, e.g. "Up to date". */
  updatedLabel?: string;
  /** Outline for a button on its own, ghost for a toolbar. */
  variant?: RefreshButtonVariant;
  /** 32, 36 or 40 px tall. */
  size?: RefreshButtonSize;
}
```

### Types

```ts
export type RefreshButtonSize = "sm" | "md" | "lg";

export type RefreshButtonVariant = "outline" | "ghost";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/refresh-button.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/actions/refresh-button` in the playground.
