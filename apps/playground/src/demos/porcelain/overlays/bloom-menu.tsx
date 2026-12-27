"use client";

import { useState } from "react";
import { BloomMenu, type BloomMenuItem } from "@kiln/ui/porcelain";
import { CalendarPlus, CheckSquare, Receipt, StickyNote, UserPlus, Vote } from "lucide-react";

/* Bloom menu: a Create button that blooms into a grid of things to make. Arrow keys move through the grid. */
const CREATE_ITEMS: BloomMenuItem[] = [
  { id: "note", label: "Note", icon: <StickyNote /> },
  { id: "task", label: "Task", icon: <CheckSquare /> },
  { id: "event", label: "Event", icon: <CalendarPlus /> },
  { id: "contact", label: "Contact", icon: <UserPlus /> },
  { id: "expense", label: "Expense", icon: <Receipt /> },
  { id: "poll", label: "Poll", icon: <Vote /> },
];

export default function BloomMenuDemo() {
  const [made, setMade] = useState<string | null>(null);
  return (
    <div className="flex min-h-80 w-full flex-col items-center justify-center gap-6">
      <BloomMenu items={CREATE_ITEMS} onSelect={(item) => setMade(item.label)} />
      <p className="h-5 text-label text-ink-muted" aria-live="polite">
        {made ? `New ${made.toLowerCase()} created` : ""}
      </p>
    </div>
  );
}
