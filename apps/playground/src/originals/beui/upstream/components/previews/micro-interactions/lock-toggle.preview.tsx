// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/previews/micro-interactions/lock-toggle.preview.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { useState } from "react";
import { LockToggle } from "../../motion/lock-toggle";
import { useAutoplay } from "./autoplay";

export function LockTogglePreview() {
  const [locked, setLocked] = useState(true);
  const stage = useAutoplay(() => setLocked((value) => !value), 1600);

  return (
    <div {...stage}>
      <LockToggle sound locked={locked} onLockedChange={setLocked} />
    </div>
  );
}
