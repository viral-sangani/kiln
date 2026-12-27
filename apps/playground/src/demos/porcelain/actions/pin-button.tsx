"use client";

import { PinButton } from "@kiln/ui/porcelain";
import { useState } from "react";

// ─── Pin button ─────────────────────────────────────────────────────────────────────────────────
const NOTES = [
  { id: "n1", title: "Launch checklist" },
  { id: "n2", title: "Interview questions" },
];

export default function PinButtonDemo() {
  const [pinned, setPinned] = useState<Record<string, boolean>>({ n1: true });
  return (
    <div className="flex w-full max-w-xs flex-col gap-4">
      <PinButton className="self-center" label="Pin to top" pinnedLabel="Pinned to top" />
      <ul className="flex flex-col divide-y divide-line-soft rounded-panel bg-panel shadow-resting">
        {NOTES.map((note) => (
          <li key={note.id} className="flex items-center justify-between gap-3 py-2 pr-2 pl-4">
            <span className="text-body leading-5 text-ink">{note.title}</span>
            <PinButton
              showLabel={false}
              variant="ghost"
              size="sm"
              aria-label={`Pin ${note.title}`}
              pinned={pinned[note.id] ?? false}
              onPinnedChange={(next) => setPinned((current) => ({ ...current, [note.id]: next }))}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
