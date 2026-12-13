// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/previews/micro-interactions/mute-toggle.preview.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { useState } from "react";
import { MuteToggle } from "../../motion/mute-toggle";
import { useAutoplay } from "./autoplay";

export function MuteTogglePreview() {
  const [muted, setMuted] = useState(false);
  const stage = useAutoplay(() => setMuted((value) => !value), 1600);

  return (
    <div {...stage}>
      <MuteToggle sound muted={muted} onMutedChange={setMuted} />
    </div>
  );
}
