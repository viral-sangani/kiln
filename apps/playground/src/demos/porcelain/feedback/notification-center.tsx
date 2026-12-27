"use client";

import { NotificationCenter, type NotificationCenterItem } from "@kiln/ui/porcelain";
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
