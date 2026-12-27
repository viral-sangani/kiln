"use client";

import { ReactionPicker } from "@kiln/ui/porcelain";
import { useState } from "react";

// ─── Reaction picker ────────────────────────────────────────────────────────────────────────────
export default function ReactionPickerDemo() {
  const [reaction, setReaction] = useState<string | null>(null);
  return (
    <article className="flex w-full max-w-sm flex-col gap-3 rounded-panel bg-panel p-4 shadow-resting">
      <p className="text-body leading-5 text-ink">Our studio moves to the riverside building on Monday. Coffee is on us all week.</p>
      <div className="flex items-center justify-between gap-3">
        {/* `count` is everyone else's reactions; the viewer's own is added on top. */}
        <ReactionPicker value={reaction} onValueChange={setReaction} count={86} describeCount={(n) => `${n} reactions`} />
        <span className="text-caption leading-4 text-ink-muted">14 comments</span>
      </div>
    </article>
  );
}
