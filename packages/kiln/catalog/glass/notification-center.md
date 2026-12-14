# Notification center

Liquid Glass theme · Feedback · component · ported from Arc (MIT)

A bell with an unread count that opens an inbox of updates with All and Unread views, mark read and dismiss.

```tsx
import { NotificationCenterPanel, NotificationCenter } from "@kiln/ui/glass";
```

Search words: inbox, notifications panel, bell menu, activity feed, unread, mark all read, alerts.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { NotificationCenter, type NotificationCenterItem } from "@kiln/ui/glass";
import { useState } from "react";

// ─── Notification center ────────────────────────────────────────────────────────────────────────
const INBOX: NotificationCenterItem[] = [
  { id: "i1", title: "Maya Chen mentioned you", description: "Can you check the empty state copy before Friday?", time: "4m", actor: { name: "Maya Chen" } },
  { id: "i2", title: "Export finished", description: "contacts-december.csv is ready to download.", time: "22m", tone: "success" },
  { id: "i3", title: "Card expires soon", description: "Update the card ending 4242 to keep your plan.", time: "1h", tone: "warning" },
  { id: "i4", title: "Jon Park shared a doc", description: "Q1 hiring plan, design team", time: "Yesterday", actor: { name: "Jon Park" }, read: true },
];

export default function NotificationCenterDemo() {
  const [items, setItems] = useState(INBOX);
  return (
    <div className="flex w-full items-center justify-between rounded-panel bg-panel px-4 py-3 shadow-resting">
      <span className="text-body font-medium leading-5 text-ink">Acme workspace</span>
      <NotificationCenter notifications={items} onNotificationsChange={setItems} />
    </div>
  );
}
```

## API

### NotificationCenterPanel

The inside of the notification center: a header with the unread count, All and Unread views, Mark all read, rows that
open to show the update with Mark read and Dismiss, and Clear read in the footer. Rows fold away as they leave, and
bulk actions sweep down the list. Use it in a drawer or a page; Notification center puts it under a bell.

`NotificationCenterPanel(props: NotificationCenterPanelProps)`. Defaults: `defaultNotifications = []`, `label = "Notifications"`, `headingLevel = 2`, `className = ""`.

```ts
export interface NotificationCenterPanelProps extends Omit<ComponentProps<"div">, "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd"> {
  /** The notifications, newest first, for controlled use. */
  notifications?: NotificationCenterItem[];
  /** The starting notifications when uncontrolled. */
  defaultNotifications?: NotificationCenterItem[];
  /** Called with the next list and what changed, e.g. `(next, change) => sync(change)`. */
  onNotificationsChange?: (next: NotificationCenterItem[], change: NotificationCenterChange) => void;
  /** The heading, which also names the panel, e.g. "Notifications". */
  label?: string;
  /** Shows a close button in the header that calls this, e.g. to close a drawer. */
  onClose?: () => void;
  /** The heading's level, to fit the page outline. */
  headingLevel?: 2 | 3 | 4;
}
```

### NotificationCenter

An inbox under a bell: the bell shows the unread count and rings when it rises, and opens a panel of recent updates
with All and Unread views, rows that open for detail, Mark read, Dismiss, Mark all read and Clear read.

`NotificationCenter(props: NotificationCenterProps)`. Defaults: `defaultNotifications = []`, `defaultOpen = false`, `size = "md"`, `panelWidth = 380`, `align = "end"`, `label = "Notifications"`.

```ts
export interface NotificationCenterProps extends NotificationCenterPanelProps {
  /** Controlled panel state. */
  open?: boolean;
  /** The panel starts open, uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the panel opens or closes, e.g. setOpen. */
  onOpenChange?: (open: boolean) => void;
  /** The bell: 32, 36 or 40 px. */
  size?: BellButtonSize;
  /** Panel width in px, never wider than the viewport minus 16. */
  panelWidth?: number;
  /** The panel edge that lines up with the bell. */
  align?: "start" | "end";
}
```

### Types

```ts
export type NotificationCenterTone = "info" | "success" | "warning";

export interface NotificationCenterItem {
  /** Unique key, e.g. "n-204". */
  id: string;
  /** What happened, e.g. "Maya commented on Q3 roadmap". */
  title: string;
  /** The detail shown when the row opens, and its preview line, e.g. "Can we move the launch to the 14th?". */
  description?: string;
  /** When, as people read it, e.g. "2m" or "Yesterday". */
  time: string;
  /** Already seen: no dot, and it leaves the Unread view. */
  read?: boolean;
  /** For system updates without a person: "info", "success" or "warning" picks the icon and its colour. */
  tone?: NotificationCenterTone;
  /** The person behind the update; their photo or initial replaces the tone icon, e.g. { name: "Maya Chen" }. */
  actor?: { name: string; avatar?: string };
}

/** What changed, for syncing to a server. */
export type NotificationCenterChange = { type: "read"; ids: string[]; read: boolean } | { type: "dismiss"; ids: string[] };
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/feedback/notification-center.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/feedback/notification-center` in the playground.
