import { NotificationStack, type NotificationStackItem } from "@kilnui/react/porcelain";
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
