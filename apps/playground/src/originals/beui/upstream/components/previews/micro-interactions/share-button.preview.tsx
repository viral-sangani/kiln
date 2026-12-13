// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/previews/micro-interactions/share-button.preview.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { ShareButton } from "../../motion/share-button";
import { useAutoplay } from "./autoplay";

export function ShareButtonPreview() {
  // Fan out, choose Copy link (the button only reports it, nothing is
  // copied), let it fold back, repeat.
  const stage = useAutoplay(() => {
    const root = stage.ref.current;
    const copy = root?.querySelector<HTMLButtonElement>('button[aria-label="Copy link"]');
    if (copy) copy.click();
    else if (!root?.querySelector('button[aria-label="Copied"]')) {
      root?.querySelector<HTMLButtonElement>("button[aria-expanded]")?.click();
    }
  }, 1300);

  return (
    // Room above for the fan to open into.
    <div {...stage} className="pt-20">
      <ShareButton sound />
    </div>
  );
}
