# Notification stack

Liquid Glass theme · Feedback · component · ported from beUI (MIT)

Recent notifications stacked like cards that fan out into a list on hover or tap, with an optional View all link.

```tsx
import { NotificationStack } from "@kiln/ui/glass";
```

Search words: stacked notifications, notification cards, ios notifications, activity stack, alerts, inbox preview.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { NotificationStack, type NotificationStackItem } from "@kiln/ui/glass";
import { CalendarClock, CreditCard, GitPullRequest, MessageSquare } from "lucide-react";

// ─── Notification stack ─────────────────────────────────────────────────────────────────────────
const STACK_ITEMS: NotificationStackItem[] = [
  { id: "n1", title: "Priya approved your pull request", description: "Checkout: keep the cart when signing in", trailing: "2m", icon: <GitPullRequest /> },
  { id: "n2", title: "Design review moved to 3:30", description: "Room 4B, with the onboarding team", trailing: "18m", icon: <CalendarClock /> },
  { id: "n3", title: "Tomás replied in #launch", description: "Copy for the pricing page is ready", trailing: "1h", icon: <MessageSquare /> },
  { id: "n4", title: "Invoice INV-2042 was paid", description: "Fernhill Bakery, $480.00", trailing: "3h", icon: <CreditCard /> },
];

export default function NotificationStackDemo() {
  return (
    // The stack fans upward from where it sits, so it rests at the bottom with room above for the open list.
    <div className="flex min-h-76 w-full max-w-sm items-end justify-center py-2">
      <NotificationStack items={STACK_ITEMS} className="w-full" />
    </div>
  );
}
```

## API

### NotificationStack

Recent notifications as a compact stack of cards that fans out into a list when pointed at, tapped or opened from its
footer, then folds back. The footer shows the count and, once open, leads to the full inbox.

`NotificationStack(props: NotificationStackProps)`. Defaults: `defaultExpanded = false`, `maxVisible = 3`, `direction = "up"`, `label = "Notifications"`, `viewAllLabel = "View all"`, `collapseLabel = "Show less"`, `emptyLabel = "All caught up"`, `className = ""`.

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
  /** The footer's word while folded, which also names the section, e.g. "Notifications". */
  label?: string;
  /** The footer's word while open, when `onViewAll` is set, e.g. "View all". */
  viewAllLabel?: string;
  /** The footer's word while open, without `onViewAll`, e.g. "Show less". */
  collapseLabel?: string;
  /** Shown when there are no notifications, e.g. "All caught up". */
  emptyLabel?: string;
}
```

### Types

```ts
export interface NotificationStackItem {
  /** Unique key, e.g. "inv-2041". */
  id: string;
  /** The card's heading, e.g. "Invoice #2041 was paid". */
  title: ReactNode;
  /** A line under the title, e.g. "Northwind paid $4,280.00 by card." */
  description?: ReactNode;
  /** Small text at the card's top right, such as the time, e.g. "2m". */
  trailing?: ReactNode;
  /** A 32 px leading visual, e.g. <Avatar size="sm" name="Maya Chen" />. */
  icon?: ReactNode;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/feedback/notification-stack.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/feedback/notification-stack` in the playground.
