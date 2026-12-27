"use client";

import { ReactionPicker } from "@kilnui/react/porcelain";
import { useState } from "react";

export default function ReactionPickerDemo() {
  const [reaction, setReaction] = useState<string | null>(null);
  return (
    <article className="flex w-full max-w-sm flex-col gap-3 rounded-panel bg-panel p-4 shadow-resting">
      <p className="text-body leading-5 text-ink">The oven is fixed. Saturday orders are open again, and the first tray of cinnamon knots is on us.</p>
      <div className="flex items-center justify-between gap-3">
        {/* `count` is everyone else's reactions; the viewer's own is added on top. */}
        <ReactionPicker value={reaction} onValueChange={setReaction} count={47} />
        <span className="text-caption leading-4 text-ink-muted">9 comments</span>
      </div>
    </article>
  );
}
