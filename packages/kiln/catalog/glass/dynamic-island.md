# Dynamic island

Liquid Glass theme · Feedback · component · ported from beUI (MIT)

A dark pill that springs open into the live activity that is running, such as a call, a timer or a download.

```tsx
import { DynamicIsland, DynamicIslandView } from "@kiln/ui/glass";
```

Search words: live activity, morphing pill, status pill, notch, now playing, activity indicator.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { useState } from "react";
import { Avatar, Button } from "@kiln/ui/glass";
import { DynamicIsland, DynamicIslandView } from "@kiln/ui/glass";
import { Download, Mic, Phone, Timer } from "lucide-react";

/* Dynamic island: a pill at the top of a screen that grows into whichever live activity is running. */
const ACTIVITIES = [
  { id: null, label: "Compact" },
  { id: "call", label: "Call" },
  { id: "timer", label: "Timer" },
  { id: "upload", label: "Upload" },
] as const;

export default function DynamicIslandDemo() {
  const [view, setView] = useState<string | null>(null);
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-6">
      <div className="flex h-36 w-full items-start justify-center">
        <DynamicIsland
          view={view}
          compact={
            <span className="flex items-center gap-2 px-4 py-2 text-label">
              <Mic aria-hidden className="size-3.5" /> Recording · 0:42
            </span>
          }
        >
          <DynamicIslandView id="call">
            <div className="flex w-60 items-center gap-3">
              <Avatar name="Rosa Lindqvist" size="md" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-body font-medium">Rosa Lindqvist</p>
                <p className="text-label opacity-70">Mobile · 03:18</p>
              </div>
              <span aria-hidden className="grid size-9 place-items-center rounded-full bg-on-contrast/15">
                <Phone className="size-4" />
              </span>
            </div>
          </DynamicIslandView>
          <DynamicIslandView id="timer">
            <div className="flex w-56 items-center justify-between gap-4">
              <span className="flex items-center gap-2 text-label opacity-70">
                <Timer aria-hidden className="size-4" /> Pasta
              </span>
              <span className="text-title font-semibold tabular-nums">07:45</span>
            </div>
          </DynamicIslandView>
          <DynamicIslandView id="upload">
            <div className="flex w-60 flex-col gap-2">
              <div className="flex items-center justify-between text-label">
                <span className="flex items-center gap-2">
                  <Download aria-hidden className="size-4" /> Trip-photos.zip
                </span>
                <span className="tabular-nums opacity-70">64%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-on-contrast/20">
                <div className="h-full w-[64%] rounded-full bg-on-contrast" />
              </div>
            </div>
          </DynamicIslandView>
        </DynamicIsland>
      </div>
      <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Live activity">
        {ACTIVITIES.map((activity) => (
          <Button key={activity.label} size="sm" variant={view === activity.id ? "primary" : "secondary"} aria-pressed={view === activity.id} onClick={() => setView(activity.id)}>
            {activity.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
```

## API

### DynamicIsland

A black pill that springs open into a larger card for live activity (a call, a timer, a download) and folds back
when it ends, like the island at the top of a phone. Top-align it in its parent so it unfurls downward.

`DynamicIsland(props: DynamicIslandProps)`. Defaults: `view = null`, `live = true`, `className = ""`.

```ts
export interface DynamicIslandProps extends NativeDiv {
  /** The view that shows, by its `id`, e.g. "call". Null or left out shows the compact pill. */
  view?: string | null;
  /** The compact pill's content while no view shows, e.g. `<><Mic /> 0:42</>`. */
  compact?: ReactNode;
  /** The views: `<DynamicIslandView id="call">…</DynamicIslandView>` elements. */
  children?: ReactNode;
  /** Announces what the island shows to screen readers as it changes. On by default; turn it off for a view that holds a form. */
  live?: boolean;
}
```

### DynamicIslandView

One view of a Dynamic island, shown while the island's `view` matches its `id`.

`DynamicIslandView(props: DynamicIslandViewProps)`. Defaults: `className = "px-5 py-4"`.

```ts
export interface DynamicIslandViewProps {
  /** Shows while the island's `view` matches it, e.g. "timer". */
  id: string;
  /** The view's content: a call, a timer, a download. Give it a fixed width that fits the screen, e.g. `w-60`. */
  children: ReactNode;
  /** Classes for the view's wrapper. Default padding is px-5 py-4. */
  className?: string;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/feedback/dynamic-island.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/feedback/dynamic-island` in the playground.
