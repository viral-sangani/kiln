// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/previews/micro-interactions/refresh-button.preview.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { RefreshButton } from "../../motion/refresh-button";
import { useAutoplay } from "./autoplay";

export function RefreshButtonPreview() {
  const stage = useAutoplay(() => stage.ref.current?.querySelector("button")?.click(), 1500);

  return (
    <div {...stage}>
      <RefreshButton sound />
    </div>
  );
}
