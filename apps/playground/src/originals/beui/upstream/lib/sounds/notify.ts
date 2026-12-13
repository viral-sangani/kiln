// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), lib/sounds/notify.ts @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
import { defineSound } from "./engine";

/** A small struck bell with a slow shimmer, for a new message or toast. */
export const notifySound = defineSound({
  name: "Notify",
  duration: 0.55,
  room: 0.3,
  build: (v) => {
    v.click({ freq: 5000, q: 1.5, decay: 0.003, gain: 0.16 });
    v.strike({ freq: 1568, material: "bell", bend: 1.004, decay: 0.48, gain: 0.42 });
    // A twin 5 Hz sharp beats against it: the shimmer of a real bell.
    v.tone({ freq: 1573, decay: 0.45, gain: 0.2 });
  },
});
