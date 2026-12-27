"use client";

import { LikeButton } from "@kilnui/react/porcelain";
import { useState } from "react";

export default function LikeButtonDemo() {
  const [liked, setLiked] = useState(false);
  return (
    <div className="flex w-full max-w-xs flex-col gap-3 rounded-panel bg-panel p-4 shadow-resting">
      <p className="text-label font-medium text-ink">Rafael Costa</p>
      <p className="text-body leading-5 text-ink">Doubled the garlic and used smoked paprika. My kids asked for it again the next night.</p>
      <div className="flex items-center justify-between">
        <span className="text-caption text-ink-muted">{liked ? "You and 41 others found this useful" : "41 people found this useful"}</span>
        {/* `count` is everyone else's likes; the viewer's own is added on top. */}
        <LikeButton liked={liked} onLikedChange={setLiked} count={41} describeCount={(n) => `${n} likes`} aria-label="Like Rafael’s review" />
      </div>
    </div>
  );
}
