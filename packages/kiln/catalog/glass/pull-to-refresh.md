# Pull to refresh

Liquid Glass theme · Feedback · component · ported from beUI (MIT)

A scroll area that reloads its content when pulled down from the top, with a Refresh button for keyboards.

```tsx
import { PullToRefresh, pullToRefreshLabels } from "@kiln/ui/glass";
```

Search words: pull down refresh, reload feed, refresh control, overscroll, mobile refresh, spinner.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { useState } from "react";
import { Avatar } from "@kiln/ui/glass";
import { PullToRefresh } from "@kiln/ui/glass";

/* Pull to refresh: the bakery's order feed on a phone. Pull down from the top, or use the Refresh button. */
const FEED = [
  { id: "f1", who: "Ruth Abbott", what: "ordered two dark rye for Saturday", when: "2 min ago" },
  { id: "f2", who: "Owen Pritchard", what: "paused his weekly loaf", when: "18 min ago" },
  { id: "f3", who: "The Corner Café", what: "added twelve sourdough for Monday", when: "1 h ago" },
  { id: "f4", who: "Priya Sharma", what: "asked about the spelt loaf", when: "3 h ago" },
  { id: "f5", who: "Frank Elliott", what: "left a phone order: one white, well done", when: "Yesterday" },
];

const INCOMING = [
  { who: "Aisha Khan", what: "ordered a birthday cake for Friday" },
  { who: "Joe Marsh", what: "paid for six cinnamon knots" },
  { who: "Miriam Tate", what: "added a dark rye to her order" },
];

export default function PullToRefreshDemo() {
  const [items, setItems] = useState(FEED);
  const [fetched, setFetched] = useState(0);

  const refresh = async () => {
    await new Promise((resolve) => setTimeout(resolve, 1200));
    const next = INCOMING[fetched % INCOMING.length]!;
    setItems((list) => [{ id: `new-${fetched}`, ...next, when: "Just now" }, ...list]);
    setFetched((n) => n + 1);
  };

  return (
    <PullToRefresh onRefresh={refresh} aria-label="Latest orders" className="h-80 w-full max-w-sm rounded-panel shadow-resting">
      <ul className="divide-y divide-line-soft">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-3 px-4 py-3">
            <Avatar name={item.who} size="sm" />
            <p className="min-w-0 flex-1 text-body text-ink">
              <span className="font-medium">{item.who}</span> <span className="text-ink-muted">{item.what}</span>
            </p>
            <span className="shrink-0 text-caption text-ink-faint">{item.when}</span>
          </li>
        ))}
      </ul>
    </PullToRefresh>
  );
}
```

## API

### PullToRefresh

A scroll area that refreshes when pulled down from the top, as a mobile feed does. Works with touch, a mouse or a
pen, and a Refresh button appears on keyboard focus.

`PullToRefresh(props: PullToRefreshProps)`. Defaults: `refreshing = false`, `disabled = false`, `threshold = 72`, `maxPull = 128`, `holdDistance = 56`, `className = ""`.

```ts
export interface PullToRefreshProps extends NativeSection {
  /** Runs when someone pulls past the threshold and lets go, or presses Refresh. Return a promise to hold the spinner until it settles. */
  onRefresh: () => void | Promise<void>;
  /** The scrolling content, e.g. a feed or an inbox list. */
  children: ReactNode;
  /** Holds the refreshing state while a refresh you started elsewhere runs, e.g. a sync on app focus. */
  refreshing?: boolean;
  /** Turns the pull and the Refresh button off. */
  disabled?: boolean;
  /** How far, in px after resistance, a pull must travel to refresh on release. Default 72. */
  threshold?: number;
  /** The furthest the content can be pulled, in px after resistance. Default 128. */
  maxPull?: number;
  /** How far the content stays down while refreshing, in px. Default 56. */
  holdDistance?: number;
  /** Replace any built-in word, e.g. `{ pulling: "Zum Aktualisieren ziehen" }`. */
  labels?: Partial<PullToRefreshLabels>;
  /** Called as the gesture moves through idle, pulling, ready and refreshing, e.g. to vibrate on "ready". */
  onStatusChange?: (status: PullToRefreshStatus) => void;
}
```

### Also exported

```ts
/** Every word the area shows or reads out. */
const pullToRefreshLabels = {
  /** Under the ring while pulling short of the threshold. */
  pulling: "Pull to refresh",
  /** Once past the threshold. */
  release: "Release to refresh",
  /** While refreshing, also read out. */
  refreshing: "Refreshing",
  /** Read out when a refresh ends. */
  done: "Up to date",
  /** The keyboard button, shown when it has focus. */
  refresh: "Refresh",
  /** Names the scrolling region, unless `aria-label` does. */
  region: "Refreshable content",
}
```

### Types

```ts
export type PullToRefreshStatus = "idle" | "pulling" | "ready" | "refreshing";

export type PullToRefreshLabels = typeof pullToRefreshLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/feedback/pull-to-refresh. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/feedback/pull-to-refresh.tsx`.
