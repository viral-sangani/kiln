// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/previews/micro-interactions/bookmark-button.preview.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { useState } from "react";
import { BookmarkButton } from "../../motion/bookmark-button";
import { useAutoplay } from "./autoplay";

export function BookmarkButtonPreview() {
  const [saved, setSaved] = useState(false);
  const stage = useAutoplay(() => setSaved((value) => !value), 2000);

  return (
    <div {...stage}>
      <BookmarkButton sound saved={saved} onSavedChange={setSaved} />
    </div>
  );
}
