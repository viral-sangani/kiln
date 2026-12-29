# Notification center

Liquid Glass theme · Feedback · recipe · ported from Arc (MIT)

A bell with an unread count that opens an inbox of updates with All and Unread views, mark read and dismiss.

```tsx
import { NotificationCenterPanel, NotificationCenter } from "@kilnui/react/glass";
```

Search words: inbox, notifications panel, bell menu, activity feed, unread, mark all read, alerts.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { NotificationCenter, type NotificationCenterItem } from "@kilnui/react/glass";
import { useState } from "react";

// The bakery's own inbox for the online shop.
const INBOX: NotificationCenterItem[] = [
  { id: "m-91", title: "Miriam asked about allergens", description: "Is the dark rye baked anywhere near sesame?", time: "4m", actor: { name: "Miriam Tate" } },
  { id: "o-220", title: "Saturday orders closed", description: "41 orders, 63 loaves. The baking list is ready to print.", time: "22m", tone: "success" },
  { id: "p-7", title: "A card payment failed", description: "Joe's weekly order didn't go through. We emailed him a link.", time: "1h", tone: "warning" },
  { id: "m-90", title: "Hannah shared the café's order", description: "Twelve white sourdough for Monday, as usual", time: "Yesterday", actor: { name: "Hannah Price" }, read: true },
];

export default function NotificationCenterDemo() {
  const [items, setItems] = useState(INBOX);
  return (
    <div className="flex w-full max-w-md items-center justify-between rounded-panel bg-panel py-2 pl-4 pr-2 shadow-resting">
      <span className="text-body font-medium leading-5 text-ink">Mill Lane Bakery</span>
      <NotificationCenter panelWidth={300} notifications={items} onNotificationsChange={setItems} />
    </div>
  );
}
```

## API

### NotificationCenterPanel

The inside of the notification center: a header with the unread count, All and Unread views, Mark all read, rows that
open to show the update with Mark read and Dismiss, and Clear read in the footer. Rows fold away as they leave, and
bulk actions sweep down the list. Use it in a drawer or a page; Notification center puts it under a bell.

`NotificationCenterPanel(props: NotificationCenterPanelProps)`. Defaults: `defaultNotifications = []`, `locale = "en-US"`, `headingLevel = 2`, `className = ""`.

```ts
export interface NotificationCenterPanelProps extends Omit<ComponentProps<"div">, "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd"> {
  /** The notifications, newest first, for controlled use. */
  notifications?: NotificationCenterItem[];
  /** The starting notifications when uncontrolled. */
  defaultNotifications?: NotificationCenterItem[];
  /** Called with the next list and what changed, e.g. `(next, change) => sync(change)`. */
  onNotificationsChange?: (next: NotificationCenterItem[], change: NotificationCenterChange) => void;
  /** The heading, which also names the panel. Default `labels.title`. */
  label?: string;
  /** Replace any built-in word, e.g. for another language. */
  labels?: Partial<NotificationCenterLabels>;
  /** BCP 47 locale for the counts. Default "en-US". */
  locale?: string;
  /** Shows a close button in the header that calls this, e.g. to close a drawer. */
  onClose?: () => void;
  /** The heading's level, to fit the page outline. */
  headingLevel?: 2 | 3 | 4;
}
```

### NotificationCenter

An inbox under a bell: the bell shows the unread count and rings when it rises, and opens a panel of recent updates
with All and Unread views, rows that open for detail, Mark read, Dismiss, Mark all read and Clear read.

`NotificationCenter(props: NotificationCenterProps)`. Defaults: `defaultNotifications = []`, `defaultOpen = false`, `size = "md"`, `panelWidth = 380`, `align = "end"`.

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

### Also exported

```ts
/** Every word the panel writes itself. `{count}`, `{name}` and `{title}` are filled in. */
const notificationCenterLabels // 26 keys
```

### Types

```ts
export type NotificationCenterTone = "info" | "success" | "warning";

export interface NotificationCenterItem {
  /** Unique key, e.g. "n-204". */
  id: string;
  /** What happened, e.g. "Order 118 is ready to collect". */
  title: string;
  /** The detail shown when the row opens, and its preview line, e.g. "Two seeded loaves and a dozen buns, paid online.". */
  description?: string;
  /** When, as people read it, e.g. "2m" or "Yesterday". */
  time: string;
  /** Already seen: no dot, and it leaves the Unread view. */
  read?: boolean;
  /** For system updates without a person: "info", "success" or "warning" picks the icon and its colour. */
  tone?: NotificationCenterTone;
  /** The person behind the update; their photo or initial replaces the tone icon, e.g. { name: "Ines Duarte" }. */
  actor?: { name: string; avatar?: string };
}

/** What changed, for syncing to a server. */
export type NotificationCenterChange = { type: "read"; ids: string[]; read: boolean } | { type: "dismiss"; ids: string[] };

export type NotificationCenterLabels = typeof notificationCenterLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/feedback/notification-center. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/feedback/notification-center.tsx`.
