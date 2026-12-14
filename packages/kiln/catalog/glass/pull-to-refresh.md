# Pull to refresh

Liquid Glass theme · Feedback · component · ported from beUI (MIT)

A scroll area that reloads its content when pulled down from the top, with a Refresh button for keyboards.

```tsx
import { PullToRefresh } from "@kiln/ui/glass";
```

Search words: pull down refresh, reload feed, refresh control, overscroll, mobile refresh, spinner.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { useState } from "react";
import { Avatar } from "@kiln/ui/glass";
import { PullToRefresh } from "@kiln/ui/glass";

/* Pull to refresh: a feed in a fixed-height scroller. Pull down from the top, or use the Refresh button. */
const FEED = [
  { id: "f1", who: "Maya Chen", what: "published Release notes 4.2", when: "2 min ago" },
  { id: "f2", who: "Tom Alvarez", what: "commented on Pricing page copy", when: "18 min ago" },
  { id: "f3", who: "Sara Kim", what: "closed 6 issues in Mobile", when: "1 h ago" },
  { id: "f4", who: "Dev Patel", what: "invited 2 people to Design", when: "3 h ago" },
  { id: "f5", who: "Noor Haddad", what: "uploaded Brand kit v3", when: "Yesterday" },
];

const INCOMING = [
  { who: "Ines Duarte", what: "merged Faster image uploads" },
  { who: "Leo Brandt", what: "started a poll in General" },
  { who: "Hana Sato", what: "shared Q1 roadmap" },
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
    <PullToRefresh onRefresh={refresh} aria-label="Team activity" className="h-80 w-full max-w-sm rounded-panel shadow-resting">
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

`PullToRefresh(props: PullToRefreshProps)`. Defaults: `refreshing = false`, `disabled = false`, `threshold = 72`, `maxPull = 128`, `holdDistance = 56`, `pullingLabel = "Pull to refresh"`, `releaseLabel = "Release to refresh"`, `refreshingLabel = "Refreshing"`, `doneLabel = "Up to date"`, `refreshLabel = "Refresh"`, `"aria-label" = "Refreshable content"`, `className = ""`.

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
  /** Text under the ring while pulling short of the threshold. Default "Pull to refresh". */
  pullingLabel?: string;
  /** Text once past the threshold. Default "Release to refresh". */
  releaseLabel?: string;
  /** Text while refreshing, also announced to screen readers. Default "Refreshing". */
  refreshingLabel?: string;
  /** Announced when a refresh ends. Default "Up to date". */
  doneLabel?: string;
  /** The keyboard button's text, shown when it has focus. Default "Refresh". */
  refreshLabel?: string;
  /** Names the scrolling region. Default "Refreshable content". */
  "aria-label"?: string;
  /** Called as the gesture moves through idle, pulling, ready and refreshing, e.g. to vibrate on "ready". */
  onStatusChange?: (status: PullToRefreshStatus) => void;
}
```

### Types

```ts
export type PullToRefreshStatus = "idle" | "pulling" | "ready" | "refreshing";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/feedback/pull-to-refresh.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/feedback/pull-to-refresh` in the playground.
