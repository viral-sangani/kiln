# Announcement bar

Liquid Glass theme · Marketing · component · ported from Arc (MIT)

A slim band across the top of a page that rotates short announcements, with a call to action, an optional countdown and a dismissal it can remember.

```tsx
import { AnnouncementBar, announcementBarClearDismissal, announcementBarLabels } from "@kiln/ui/glass";
```

Search words: top banner, promo bar, site-wide notice, hello bar, sale banner, notification bar, ticker.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { AnnouncementBar, Button, SegmentedControl, type AnnouncementBarMessage } from "@kiln/ui/glass";
import { useEffect, useState } from "react";

/* Announcement bar: two notices from the bakery, one counting down to when Easter orders close. */
const messages = (easterCloses: number): AnnouncementBarMessage[] => [
  { id: "weekly", message: "Weekly orders are here: choose your loaf once.", action: { label: "Set it up", onClick: () => {} } },
  { id: "easter", message: "Hot cross buns for Easter.", countdown: { to: easterCloses, label: "Orders close in" }, action: { label: "Order buns", onClick: () => {} } },
];

const BAR_VARIANTS = [
  { value: "subtle", label: "Subtle" },
  { value: "contrast", label: "Contrast" },
  { value: "accent", label: "Accent" },
];

export default function AnnouncementBarDemo() {
  const [variant, setVariant] = useState("subtle");
  const [open, setOpen] = useState(true);
  // Set in the browser, so the server's page and the first render agree.
  const [closes, setCloses] = useState<number>(NaN);
  useEffect(() => setCloses(Date.now() + (2 * 24 * 60 + 5 * 60 + 42) * 60_000), []);
  return (
    <div className="grid w-full gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <SegmentedControl aria-label="Band colour" size="sm" options={BAR_VARIANTS} value={variant} onValueChange={setVariant} />
        <Button size="sm" variant="ghost" disabled={open} onClick={() => setOpen(true)}>
          Show again
        </Button>
      </div>
      <div className="w-full overflow-hidden rounded-panel bg-panel shadow-resting dark:bg-float">
        <AnnouncementBar messages={messages(closes)} variant={variant as "subtle" | "contrast" | "accent"} controls open={open} onOpenChange={setOpen} />
        <div className="grid gap-2 p-5" aria-hidden>
          <div className="h-3 w-1/3 rounded-mini bg-rail-strong" />
          <div className="h-2.5 w-3/4 rounded-mini bg-rail" />
        </div>
      </div>
    </div>
  );
}
```

## API

### AnnouncementBar

A slim bar for the very top of a page: a launch, a sale with a countdown, a maintenance window. Several messages
rotate, each rising in while the bar springs to its height; rotation pauses on hover, focus or a hidden tab, and
`controls` adds previous, next and a pause ring. Dismissing collapses it so the page eases up, and with
`storageKey` the dismissal is remembered.

`AnnouncementBar(props: AnnouncementBarProps)`. Defaults: `defaultOpen = true`, `defaultIndex = 0`, `interval = 6000`, `autoPlay = true`, `controls = false`, `dismissible = true`, `variant = "subtle"`, `locale = "en-US"`, `className = ""`.

```ts
export interface AnnouncementBarProps extends NativeSection {
  /** The messages, shown one at a time, e.g. [{ id: "launch", message: "The online shop is open", action: { label: "Order now", href: "/shop" } }]. */
  messages: AnnouncementBarMessage[];
  /** Remembers a dismissal in localStorage under this key, e.g. "easter-buns-2026". A new key shows a new campaign to everyone again. */
  storageKey?: string;
  /** Controlled: whether the bar shows. */
  open?: boolean;
  /** Uncontrolled: whether it starts shown. A dismissal remembered under `storageKey` hides it anyway. */
  defaultOpen?: boolean;
  /** Called with false when it is dismissed. */
  onOpenChange?: (open: boolean) => void;
  /** Controlled: the message on show, by position. */
  index?: number;
  /** Uncontrolled: the first message on show. */
  defaultIndex?: number;
  /** Called with the new position whenever the message changes. */
  onIndexChange?: (index: number) => void;
  /** Milliseconds each message stays before the next, e.g. 6000. */
  interval?: number;
  /** Rotate on its own. It pauses on hover, on focus and in a hidden tab, and never runs under reduced motion. */
  autoPlay?: boolean;
  /** Previous, next and a pause ring when there are several messages. Off: only the close button shows. */
  controls?: boolean;
  /** A close button that collapses the bar, so the page below eases up. */
  dismissible?: boolean;
  /** The band's colour. */
  variant?: AnnouncementBarVariant;
  /** Called when a message's action is used, e.g. for analytics. */
  onAction?: (message: AnnouncementBarMessage) => void;
  /** Called when a message's countdown reaches zero, e.g. to swap the line for "Orders for Easter are closed". */
  onCountdownEnd?: (message: AnnouncementBarMessage) => void;
  /** The region's accessible name. Default `labels.region`. */
  label?: string;
  /** Replace any built-in word, e.g. for another language. */
  labels?: Partial<AnnouncementBarLabels>;
  /** BCP 47 locale for countdowns' digits and words. Default "en-US". */
  locale?: string;
}
```

### Also exported

```ts
/** Forgets a dismissal remembered under `storageKey`, so the bar shows again. */
function announcementBarClearDismissal(storageKey: string): void

/** Every word the bar writes itself. `{position}` and `{total}` are filled in. */
const announcementBarLabels = {
  /** The region's name, unless `label` says. */
  region: "Announcements",
  slide: "{position} of {total}",
  previous: "Previous announcement",
  next: "Next announcement",
  pause: "Pause announcements",
  resume: "Resume announcements",
  dismiss: "Dismiss",
  /** A countdown's name when it has no label. */
  timeLeft: "Time left",
  /** What a countdown says once it reaches zero. */
  ended: "Ended",
}
```

### Types

```ts
export interface AnnouncementBarAction {
  /** The link's words, e.g. "See what's new". */
  label: string;
  /** Where it goes, e.g. "/changelog". Without it the action is a button. */
  href?: string;
  /** Runs on click, link or button. */
  onClick?: () => void;
}

export interface AnnouncementBarMessage {
  /** Stable id, reported to the callbacks, e.g. "easter-buns". */
  id: string;
  /** The line itself, e.g. "Hot cross buns are back until Easter." */
  message: ReactNode;
  /** A call to action after the line. */
  action?: AnnouncementBarAction;
  /** Counts down to a moment after the line, e.g. { to: "2026-04-01T00:00:00Z", label: "Ends in" }. */
  countdown?: { to: Date | string | number; label?: string; timeZone?: string };
}

/** subtle: a quiet band on the page colour; contrast: the inverted band; accent: a wash of the accent. */
export type AnnouncementBarVariant = "subtle" | "contrast" | "accent";

export type AnnouncementBarLabels = typeof announcementBarLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/marketing/announcement-bar. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/marketing/announcement-bar.tsx`.
