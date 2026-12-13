// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), lib/sounds/pop.ts @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
import { defineSound } from "./engine";

/** A rounded bubbly pop sweeping quickly upward, for chips, badges and notifications. */
export const popSound = defineSound({
  name: "Pop",
  duration: 0.06,
  vary: 0.04,
  room: 0.08,
  build: (v) => {
    v.click({ freq: 1800, q: 1, decay: 0.003, gain: 0.3 });
    v.tone({ freq: 220, to: 750, glide: 0.035, decay: 0.04, gain: 0.65 });
  },
});
