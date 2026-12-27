import { NotificationStack, type NotificationStackItem } from "@kiln/ui/porcelain";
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
