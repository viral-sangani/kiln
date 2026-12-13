// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/previews/micro-interactions/delete-button.preview.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { DeleteButton } from "../../motion/delete-button";
import { useAutoplay } from "./autoplay";

export function DeleteButtonPreview() {
  // Press the bin, then the tick, then let the spinner and check play out.
  // While those show there is no button to press, so the loop just waits.
  const stage = useAutoplay(() => {
    const pill = stage.ref.current;
    const button =
      pill?.querySelector<HTMLButtonElement>('button[aria-label="Confirm delete"]') ??
      pill?.querySelector<HTMLButtonElement>('button[aria-label="Delete"]');
    button?.click();
  }, 1500);

  return (
    <div {...stage}>
      <DeleteButton sound />
    </div>
  );
}
