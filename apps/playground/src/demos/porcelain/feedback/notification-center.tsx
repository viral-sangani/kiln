"use client";

import { NotificationCenter, type NotificationCenterItem } from "@kilnui/react/porcelain";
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
