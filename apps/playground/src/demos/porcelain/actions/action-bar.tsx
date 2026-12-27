"use client";

import { useState } from "react";
import { ActionBar, type ActionBarItem } from "@kiln/ui/porcelain";
import { Archive, Clock3, Forward, Reply, Trash2 } from "lucide-react";

/* Action bar: a floating toolbar for a selected email. It shows icons at rest and its labels on hover or focus. */
const MAIL_ACTIONS: ActionBarItem[] = [
  { id: "reply", label: "Reply", icon: <Reply />, shortcut: ["R"] },
  { id: "forward", label: "Forward", icon: <Forward />, shortcut: ["F"] },
  { id: "snooze", label: "Snooze", icon: <Clock3 />, badge: 2 },
  { id: "archive", label: "Archive", icon: <Archive />, shortcut: ["E"] },
  { id: "delete", label: "Delete", icon: <Trash2 /> },
];

export default function ActionBarDemo() {
  const [last, setLast] = useState<string | null>(null);
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <ActionBar aria-label="Email actions" items={MAIL_ACTIONS} onAction={(item) => setLast(item.label)} />
      <p className="h-5 text-label text-ink-muted" aria-live="polite">
        {last ? `${last} chosen` : "Hover or tab into the bar"}
      </p>
    </div>
  );
}
