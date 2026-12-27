# Notification stack

Liquid Glass theme · Feedback · component · ported from beUI (MIT)

Recent notifications stacked like cards that fan out into a list on hover or tap, with an optional View all link.

```tsx
import { NotificationStack, notificationStackLabels } from "@kiln/ui/glass";
```

Search words: stacked notifications, notification cards, ios notifications, activity stack, alerts, inbox preview.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { NotificationStack, type NotificationStackItem } from "@kiln/ui/glass";
import { MessageSquare, PackageCheck, ShoppingBag, Wheat } from "lucide-react";

// What the bakery's phone shows on a Friday afternoon.
const STACK_ITEMS: NotificationStackItem[] = [
  { id: "o-214", title: "New order for Saturday", description: "Two dark rye and six cinnamon knots, 9:00 collection", trailing: "2m", icon: <ShoppingBag /> },
  { id: "m-88", title: "Priya asked about the spelt loaf", description: "Does it have any wheat flour in it?", trailing: "16m", icon: <MessageSquare /> },
  { id: "o-209", title: "Weekly order paused", description: "Owen is away until the 28th", trailing: "1h", icon: <PackageCheck /> },
  { id: "s-12", title: "Flour delivery booked", description: "Six sacks of rye from the mill, Tuesday morning", trailing: "3h", icon: <Wheat /> },
];

export default function NotificationStackDemo() {
  return (
    // The stack fans upward from where it sits, so it rests at the bottom with room above for the open list.
    <div className="flex min-h-76 w-full max-w-sm items-end justify-center py-2">
      <NotificationStack items={STACK_ITEMS} labels={{ title: "Shop", empty: "No new orders" }} className="w-full" />
    </div>
  );
}
```

## API

### NotificationStack

Recent notifications as a compact stack of cards that fans out into a list when pointed at, tapped or opened from its
footer, then folds back. The footer shows the count and, once open, leads to the full inbox.

`NotificationStack(props: NotificationStackProps)`. Defaults: `defaultExpanded = false`, `maxVisible = 3`, `direction = "up"`, `className = ""`.

```ts
export interface NotificationStackProps extends Omit<ComponentProps<"section">, "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd"> {
  /** The notifications, newest first; the first sits on top. */
  items: NotificationStackItem[];
  /** Whether the cards are fanned out, for controlled use. */
  expanded?: boolean;
  /** Starts fanned out when uncontrolled. */
  defaultExpanded?: boolean;
  /** Called when the stack fans out or folds, e.g. setExpanded. */
  onExpandedChange?: (expanded: boolean) => void;
  /** Called by the footer once the stack is open, e.g. to go to the inbox. Without it the footer folds the stack. */
  onViewAll?: () => void;
  /** The most cards shown, at least 1. */
  maxVisible?: number;
  /** Which way the cards fan out. "up" keeps the footer in place, for the bottom of a screen or panel. */
  direction?: "up" | "down";
  /** Replace any built-in word, e.g. `{ title: "Orders", empty: "No new orders" }`. */
  labels?: Partial<NotificationStackLabels>;
}
```

### Also exported

```ts
/** Every word the stack shows or reads out. `{count}` is filled in. */
const notificationStackLabels = {
  /** The footer's word while folded, which also names the section. */
  title: "Notifications",
  /** The footer's word while open, when `onViewAll` is set. */
  viewAll: "View all",
  /** The footer's word while open, without `onViewAll`. */
  collapse: "Show less",
  /** Shown when there are no notifications. */
  empty: "All caught up",
  /** Read before the footer's word. */
  countOne: "1 notification.",
  countOther: "{count} notifications.",
}
```

### Types

```ts
export interface NotificationStackItem {
  /** Unique key, e.g. "order-118". */
  id: string;
  /** The card's heading, e.g. "Order 118 is ready to collect". */
  title: ReactNode;
  /** A line under the title, e.g. "Two seeded loaves, paid online." */
  description?: ReactNode;
  /** Small text at the card's top right, such as the time, e.g. "2m". */
  trailing?: ReactNode;
  /** A 32 px leading visual, e.g. <Avatar size="sm" name="Ines Duarte" />. */
  icon?: ReactNode;
}

export type NotificationStackLabels = typeof notificationStackLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/feedback/notification-stack. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/feedback/notification-stack.tsx`.
