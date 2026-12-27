"use client";

import { LikeButton } from "@kiln/ui/porcelain";
import { useState } from "react";

// ─── Like button ────────────────────────────────────────────────────────────────────────────────
export default function LikeButtonDemo() {
  const [liked, setLiked] = useState(false);
  return (
    <div className="flex w-full max-w-xs flex-col gap-3 rounded-panel bg-panel p-4 shadow-resting">
      <p className="text-body leading-5 text-ink">Shipped the new invoice editor today. Drafts now save as you type.</p>
      <div className="flex items-center justify-between">
        <span className="text-caption text-ink-muted">{liked ? "You and 41 others" : "41 people like this"}</span>
        <div className="flex items-center gap-1">
          {/* `count` is everyone else's likes; the viewer's own is added on top. */}
          <LikeButton liked={liked} onLikedChange={setLiked} count={41} describeCount={(n) => `${n} likes`} />
          <LikeButton variant="outline" size="sm" aria-label="Like comment" />
        </div>
      </div>
    </div>
  );
}
