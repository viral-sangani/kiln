"use client";

import { ConnectionStack, type ConnectionStackItem } from "@kilnui/react/porcelain";
import { CalendarDays, Inbox, Receipt, Sprout } from "lucide-react";
import { useState } from "react";

/* The apps a plant shop's assistant can use, each in its own colour. Press Connect on Till, or turn one off. */
const APPS: ConnectionStackItem[] = [
  { id: "inbox", name: "Inbox", description: "Draft replies", icon: <Inbox />, color: "oklch(0.8 0.09 300)" },
  { id: "diary", name: "Diary", description: "Schedule visits", icon: <CalendarDays />, color: "oklch(0.86 0.15 92)" },
  { id: "stock", name: "Stock", description: "Count and reorder", icon: <Sprout />, color: "oklch(0.34 0.06 155)", ink: "light" },
  { id: "till", name: "Till", description: "Pay suppliers", icon: <Receipt />, color: "oklch(0.72 0.18 42)" },
];

export default function ConnectionStackDemo() {
  const [connected, setConnected] = useState(["inbox", "diary", "stock"]);
  return (
    <div className="w-full max-w-sm">
      <div className="mb-3 flex items-baseline justify-between px-1">
        <h3 className="text-title font-semibold tracking-[-0.02em] text-ink">Apps</h3>
        <p className="text-label text-ink-muted">
          {connected.length} of {APPS.length} connected
        </p>
      </div>
      <ConnectionStack items={APPS} value={connected} onValueChange={setConnected} />
    </div>
  );
}
