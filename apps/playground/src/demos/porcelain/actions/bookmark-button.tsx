"use client";

import { BookmarkButton } from "@kiln/ui/porcelain";
import { useState } from "react";

// ─── Bookmark button ────────────────────────────────────────────────────────────────────────────
const READS = [
  { id: "r1", title: "Pricing pages that convert", meta: "8 min read" },
  { id: "r2", title: "Writing release notes people read", meta: "5 min read" },
];

export default function BookmarkButtonDemo() {
  const [saved, setSaved] = useState<Record<string, boolean>>({ r2: true });
  return (
    <div className="flex w-full max-w-xs flex-col gap-4">
      <BookmarkButton className="self-center" />
      <ul className="flex flex-col divide-y divide-line-soft rounded-panel bg-panel shadow-resting">
        {READS.map((read) => (
          <li key={read.id} className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-body font-medium leading-5 text-ink">{read.title}</p>
              <p className="text-caption text-ink-muted">{read.meta}</p>
            </div>
            <BookmarkButton
              showLabel={false}
              variant="ghost"
              size="sm"
              aria-label={`Save ${read.title}`}
              saved={saved[read.id] ?? false}
              onSavedChange={(next) => setSaved((current) => ({ ...current, [read.id]: next }))}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
