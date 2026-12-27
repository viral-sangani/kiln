"use client";

import { useState } from "react";
import { OverflowActions, type OverflowActionsItem } from "@kilnui/react/porcelain";
import { CalendarPlus, Copy, FolderInput, Pencil, Printer } from "lucide-react";

/* Two actions always show; the rest slide out of the More button. */
const PRIMARY: OverflowActionsItem[] = [
  { id: "edit", label: "Edit", icon: <Pencil /> },
  { id: "plan", label: "Add to week", icon: <CalendarPlus /> },
];

const MORE: OverflowActionsItem[] = [
  { id: "duplicate", label: "Duplicate", icon: <Copy /> },
  { id: "move", label: "Move to collection", icon: <FolderInput /> },
  { id: "print", label: "Print", icon: <Printer /> },
];

const DONE: Record<string, string> = {
  edit: "Editing Cardamom buns",
  plan: "Added to Saturday",
  duplicate: "Cardamom buns (copy) created",
  move: "Choose a collection",
  print: "Printing 2 pages",
};

export default function OverflowActionsDemo() {
  const [last, setLast] = useState<string | null>(null);
  return (
    <div className="flex w-full max-w-md min-w-0 flex-col gap-3 rounded-panel bg-panel p-4 shadow-resting">
      <div>
        <p className="text-body font-medium text-ink">Cardamom buns</p>
        <p className="text-caption text-ink-muted">Makes 12 · 3 h, mostly rising</p>
      </div>
      <OverflowActions className="self-start" aria-label="Recipe actions" primaryActions={PRIMARY} overflowActions={MORE} onAction={(item) => setLast(DONE[item.id])} />
      <p className="h-5 text-label text-ink-muted" aria-live="polite">
        {last ?? ""}
      </p>
    </div>
  );
}
