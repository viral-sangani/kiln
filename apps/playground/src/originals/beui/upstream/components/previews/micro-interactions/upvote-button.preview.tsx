// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/previews/micro-interactions/upvote-button.preview.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { useState } from "react";
import { UpvoteButton } from "../../motion/upvote-button";
import { useAutoplay } from "./autoplay";

export function UpvoteButtonPreview() {
  const [voted, setVoted] = useState(false);
  const stage = useAutoplay(() => setVoted((value) => !value), 2200);

  return (
    <div {...stage}>
      <UpvoteButton sound count={482} voted={voted} onVotedChange={setVoted} />
    </div>
  );
}
