// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/previews/micro-interactions/resend-button.preview.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { useRef } from "react";
import { ResendButton } from "../../motion/resend-button";
import { useAutoplay } from "./autoplay";

export function ResendButtonPreview() {
  const button = useRef<HTMLButtonElement>(null);
  // Presses the button each loop; it only resends once the short cooldown ends.
  const stage = useAutoplay(() => button.current?.click(), 2000);

  return (
    <div {...stage}>
      <ResendButton
        ref={button}
        sound
        seconds={5}
        onResend={() => new Promise((resolve) => setTimeout(resolve, 700))}
      />
    </div>
  );
}
