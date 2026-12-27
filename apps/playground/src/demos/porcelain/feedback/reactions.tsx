"use client";

import { Reactions, type ReactionsEntry } from "@kiln/ui/porcelain";
import { useState } from "react";

// ─── Reactions ──────────────────────────────────────────────────────────────────────────────────
const LAUNCH_REACTIONS: ReactionsEntry[] = [
  { id: "party", count: 12, reacted: false },
  { id: "love", count: 5, reacted: true },
  { id: "fire", count: 3, reacted: false },
];

export default function ReactionsDemo() {
  const [reactions, setReactions] = useState(LAUNCH_REACTIONS);
  return (
    <article className="flex w-full max-w-sm flex-col gap-3 rounded-panel bg-panel p-4 shadow-resting">
      <div>
        <p className="text-body font-medium leading-5 text-ink">Release 4.2 is live</p>
        <p className="mt-1 text-body leading-5 text-ink-muted">Offline drafts, faster search and a new export dialog. Thanks to everyone who tested the beta.</p>
      </div>
      <Reactions value={reactions} onValueChange={setReactions} aria-label="Reactions to Release 4.2" />
    </article>
  );
}
