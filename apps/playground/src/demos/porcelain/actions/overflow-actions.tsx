"use client";

import { useState } from "react";
import { OverflowActions, type OverflowActionsItem } from "@kiln/ui/porcelain";
import { Copy, FileDown, FolderInput, MessageSquare, Share2 } from "lucide-react";

/* Overflow actions: two actions always show; the rest slide out of the More button. */
const DOC_PRIMARY: OverflowActionsItem[] = [
  { id: "share", label: "Share", icon: <Share2 /> },
  { id: "comment", label: "Comment", icon: <MessageSquare /> },
];

const DOC_MORE: OverflowActionsItem[] = [
  { id: "duplicate", label: "Duplicate", icon: <Copy /> },
  { id: "move", label: "Move", icon: <FolderInput /> },
  { id: "export", label: "Export", icon: <FileDown /> },
];

export default function OverflowActionsDemo() {
  const [last, setLast] = useState<string | null>(null);
  return (
    <div className="flex w-full min-w-0 flex-col items-center gap-4">
      <OverflowActions aria-label="Document actions" primaryActions={DOC_PRIMARY} overflowActions={DOC_MORE} onAction={(item) => setLast(item.label)} />
      <p className="h-5 text-label text-ink-muted" aria-live="polite">
        {last ? `${last} chosen` : "Nothing chosen yet"}
      </p>
    </div>
  );
}
