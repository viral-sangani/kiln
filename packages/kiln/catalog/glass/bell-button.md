# Bell button

Liquid Glass theme · Actions · recipe · ported from UI Stacks (MIT)

A notification bell that rings when the unread count goes up and opens a panel of recent activity.

```tsx
import { BellButton } from "@kilnui/react/glass";
```

Search words: notifications, bell, inbox, unread count, activity feed, notification center.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { BellButton, Button } from "@kilnui/react/glass";
import { useState } from "react";

interface Activity {
  id: number;
  who: string;
  what: string;
  when: string;
  unread: boolean;
}

const ACTIVITY: Activity[] = [
  { id: 1, who: "Ines Duarte", what: "replied to your note on Brown butter gnocchi", when: "2 min ago", unread: true },
  { id: 2, who: "Theo Lindqvist", what: "cooked your Cardamom buns and left 5 stars", when: "1 hr ago", unread: true },
  { id: 3, who: "Kemi Adeyemi", what: "started following you", when: "Yesterday", unread: false },
];

const ARRIVALS = [
  { who: "Hana Sato", what: "saved your Miso aubergine to Weeknights" },
  { who: "Rafael Costa", what: "asked whether the shakshuka freezes" },
  { who: "Amara Nwosu", what: "added a photo to Jollof rice" },
];

export default function BellButtonDemo() {
  const [items, setItems] = useState(ACTIVITY);
  const [arrived, setArrived] = useState(0);
  const unread = items.filter((i) => i.unread).length;

  const arrive = () => {
    const next = ARRIVALS[arrived % ARRIVALS.length];
    setArrived(arrived + 1);
    setItems((list) => [{ id: 100 + arrived, ...next, when: "Just now", unread: true }, ...list].slice(0, 4));
  };
  // No id marks every row as read.
  const markRead = (id?: number) => setItems((list) => list.map((i) => (id === undefined || i.id === id ? { ...i, unread: false } : i)));

  return (
    <div className="flex w-full max-w-[340px] flex-col items-center gap-3">
      <div className="relative z-10 flex w-full items-center justify-between rounded-control bg-panel py-1.5 ps-3 pe-1.5 shadow-resting">
        <span className="text-body font-medium text-ink">Your kitchen</span>
        <BellButton
          count={unread}
          panelWidth={300}
          sideOffset={14}
          alignOffset={6}
          panel={({ close }) => (
            <div className="flex flex-col py-2">
              <div className="flex items-center justify-between gap-3 pb-1 ps-4 pe-2">
                <p className="text-body font-medium text-ink">Notifications</p>
                <Button
                  variant="ghost"
                  size="xs"
                  disabled={unread === 0}
                  onClick={() => {
                    markRead();
                    close();
                  }}
                >
                  Mark all as read
                </Button>
              </div>
              <ul className="flex flex-col px-2">
                {items.map((i) => (
                  <li key={i.id}>
                    <button
                      type="button"
                      onClick={() => markRead(i.id)}
                      className="flex w-full items-start gap-2 rounded-[max(0px,calc(var(--kiln-radius-menu)-0.5rem))] px-2 py-2 text-start outline-none transition-colors hover:bg-tint focus-visible:ring-2 focus-visible:ring-signal"
                    >
                      <span aria-hidden className={`mt-1.5 size-2 shrink-0 rounded-full ${i.unread ? "bg-signal" : ""}`} />
                      <span className="flex min-w-0 flex-col">
                        <span className="text-label text-ink">
                          <span className="font-medium">{i.who}</span> {i.what}
                        </span>
                        <span className="text-caption text-ink-muted">
                          {i.when}
                          {i.unread && <span className="sr-only">, unread</span>}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        />
      </div>
      <Button variant="secondary" size="sm" onClick={arrive}>
        Show a new notification
      </Button>
    </div>
  );
}
```

## API

### BellButton

A quiet ghost bell that wakes up when something arrives. The badge's 2 px ring takes `--bell-ring`
(the surface colour by default): set it on a parent to match a grey top bar.

`BellButton(props: BellButtonProps)`. Defaults: `count = 0`, `badge = "count"`, `max = 99`, `label = "Notifications"`, `size = "md"`, `clearOnOpen = true`, `ringOnIncrease = true`, `panelWidth = 360`, `align = "end"`, `alignOffset = 0`, `sideOffset = 8`, `flip = true`, `defaultOpen = false`, `disabled = false`, `className = ""`.

```ts
/** Native button props (`ref`, `id`, `data-*`, handlers) go to the bell; `className` and `style` to its wrapper. */
export interface BellButtonProps extends NativeButton {
  /** Unread count. 0 hides the badge; when it goes up the bell rings and the badge pops in. */
  count?: number;
  /** "count" shows the number in a red pill, "dot" a red dot for news with no number to read. */
  badge?: BellButtonBadge;
  /** Counts above it show as "99+". */
  max?: number;
  /** The button's name. The badge is added for screen readers: "Notifications, 3 unread". */
  label?: string;
  /** The glyph, 20 px. A bell by default. */
  icon?: ReactNode;
  /** 32, 36 or 40 px. */
  size?: BellButtonSize;
  /** A click hides the badge until the count goes up again (the "seen" moment). */
  clearOnOpen?: boolean;
  /** Ring whenever the count goes up. */
  ringOnIncrease?: boolean;
  /** A click cleared the badge: mark the notifications as seen here. */
  onClear?: () => void;
  /** Runs first on a press; call `preventDefault()` to keep the bell from opening or clearing. */
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  /** What the bell opens: an anchored panel (a dialog) under it. Pass a function to get `close`. */
  panel?: ReactNode | ((api: BellButtonApi) => ReactNode);
  /** Panel width in px, never wider than the viewport minus 16. */
  panelWidth?: number;
  /** Panel edge that lines up with the bell; it also shifts to stay 8 px inside the viewport. */
  align?: "start" | "end";
  /** Moves the panel sideways in px (positive is to the right), e.g. to line it up with the edge of a top bar. */
  alignOffset?: number;
  /** Gap between the bell and the panel in px. Raise it to clear a top bar's padding, e.g. 16 in a bar padded 8. */
  sideOffset?: number;
  /** Opens over the bell when it does not fit below and there is more room above. Turn it off when the bell's container keeps room below for the panel (a demo stage, a scroll box). */
  flip?: boolean;
  /** Names the panel. Defaults to `label`. */
  panelLabel?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  /** Replaces the computed name (label plus the badge). */
  "aria-label"?: string;
  /** Drives the bell from code: `ring()`, `open()` and `close()`. */
  actionsRef?: Ref<BellButtonActions>;
  /** Words it adds to the name for screen readers, e.g. `{ unread: "{count} ungelesen" }`. */
  labels?: Partial<BellButtonLabels>;
  className?: string;
}
```

### Also exported

```ts
/** Words the bell adds to its name. `{count}` is filled in. */
const bellButtonLabels = {
  /** With `badge="dot"`. */
  dot: "new activity",
  /** With a count. */
  unread: "{count} unread",
}
```

### Types

```ts
export type BellButtonBadge = "count" | "dot";

export type BellButtonSize = "sm" | "md" | "lg";

/** Handed to a `panel` function, e.g. for a row that opens a page and should close the panel. */
export interface BellButtonApi {
  /** Closes the panel and hands focus back to the bell. */
  close: () => void;
}

/** Drive the bell from code (tours, demos). None of these move focus or clear the badge. */
export interface BellButtonActions {
  /** Plays the arrival: the bell tips, rings back and settles. */
  ring: () => void;
  open: () => void;
  close: () => void;
}

export type BellButtonLabels = typeof bellButtonLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/actions/bell-button. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/bell-button.tsx`.
