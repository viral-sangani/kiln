"use client";

import { Reactions, type ReactionsEntry } from "@kilnui/react/porcelain";
import { useState } from "react";

const START: ReactionsEntry[] = [
  { id: "party", count: 12, reacted: false },
  { id: "love", count: 5, reacted: true },
  { id: "fire", count: 3, reacted: false },
];

export default function ReactionsDemo() {
  const [reactions, setReactions] = useState(START);
  return (
    <article className="flex w-full max-w-sm flex-col gap-3 rounded-panel bg-panel p-4 shadow-resting">
      <div>
        <p className="text-body font-medium leading-5 text-ink">Hot cross buns are back</p>
        <p className="mt-1 text-body leading-5 text-ink-muted">From Wednesday until Easter Monday, with our own mixed peel. Order by Friday for Saturday.</p>
      </div>
      <Reactions value={reactions} onValueChange={setReactions} aria-label="Reactions to Hot cross buns are back" />
    </article>
  );
}
