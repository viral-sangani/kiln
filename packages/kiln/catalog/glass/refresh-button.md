# Refresh button

Liquid Glass theme · Actions · component · ported from beUI (MIT)

Reloads data on demand: the arrows spin while it loads and it says Updated.

```tsx
import { RefreshButton } from "@kilnui/react/glass";
```

Search words: reload button, sync button, refetch, spinner button, update data, retry.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { RefreshButton } from "@kilnui/react/glass";
import { useState } from "react";

// Stands in for a network call in these examples.
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const ROUNDS = [
  ["Blood oranges", "Purple sprouting broccoli", "Forced rhubarb"],
  ["Wild garlic", "Jersey Royals", "Forced rhubarb"],
];

export default function RefreshButtonDemo() {
  const [round, setRound] = useState(0);
  const [updated, setUpdated] = useState("Updated 12 minutes ago");
  return (
    <div className="w-full max-w-xs rounded-panel bg-panel px-4 py-3 shadow-resting">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-body font-medium leading-5 text-ink">In season at your market</p>
          <p className="text-caption text-ink-muted">{updated}</p>
        </div>
        <RefreshButton
          variant="ghost"
          size="sm"
          aria-label="Refresh what’s in season"
          onRefresh={async () => {
            await wait(1200);
            setRound((r) => (r + 1) % ROUNDS.length);
            setUpdated("Updated just now");
          }}
        />
      </div>
      <ul className="mt-2 flex flex-col gap-1">
        {ROUNDS[round].map((item) => (
          <li key={item} className="text-label text-ink">
            {item}
          </li>
        ))}
      </ul>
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
  /** The phase, when the parent controls it: "busy" while its own request runs, "done" when it worked, "idle" again
   *  when it failed. Without it the button runs its own round from `onRefresh`. */
  status?: RefreshButtonStatus;
  /** Called with each phase the button moves to. */
  onStatusChange?: (status: RefreshButtonStatus) => void;
  size?: RefreshButtonSize;
}
```

### Types

```ts
export type RefreshButtonSize = "sm" | "md" | "lg";

/** Ready, working, or showing that it worked. */
export type RefreshButtonStatus = MicroActionsTaskPhase;

export type RefreshButtonVariant = "outline" | "ghost";
```

Live demo: https://kiln.sidemaxx.ing/glass/actions/refresh-button. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/refresh-button.tsx`.
