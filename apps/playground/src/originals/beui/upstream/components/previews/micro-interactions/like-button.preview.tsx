// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/previews/micro-interactions/like-button.preview.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { useState } from "react";
import { LikeButton } from "../../motion/like-button";
import { useAutoplay } from "./autoplay";

export function LikeButtonPreview() {
  const [liked, setLiked] = useState(false);
  const stage = useAutoplay(() => setLiked((value) => !value), 2000);

  return (
    <div {...stage}>
      <LikeButton sound count={128} liked={liked} onLikedChange={setLiked} />
    </div>
  );
}
