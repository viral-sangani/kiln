// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/previews/motion/before-after-slider.preview.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { BeforeAfterSlider } from "../../motion/before-after-slider";

const PHOTO =
  "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1200&q=80";

export function BeforeAfterSliderPreview() {
  return (
    <div className="mx-auto w-full max-w-xl min-w-0 px-4 py-6">
      <BeforeAfterSlider
        before={
          <img
            src={PHOTO}
            alt="Lake house at dawn, unedited"
            draggable={false}
            className="h-full w-full object-cover brightness-90 contrast-75 grayscale"
          />
        }
        after={
          <img
            src={PHOTO}
            alt="Lake house at dawn, color graded"
            draggable={false}
            className="h-full w-full object-cover"
          />
        }
      />
    </div>
  );
}
