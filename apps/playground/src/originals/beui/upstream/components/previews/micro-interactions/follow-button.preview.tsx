// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/previews/micro-interactions/follow-button.preview.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { useState } from "react";
import { FollowButton } from "../../motion/follow-button";
import { useAutoplay } from "./autoplay";

export function FollowButtonPreview() {
  const [following, setFollowing] = useState(false);
  // Long enough for the spinner, the check and the open to play out.
  const stage = useAutoplay(() => setFollowing((value) => !value), 2800);

  return (
    <div {...stage}>
      <FollowButton sound following={following} onFollowingChange={setFollowing} />
    </div>
  );
}
