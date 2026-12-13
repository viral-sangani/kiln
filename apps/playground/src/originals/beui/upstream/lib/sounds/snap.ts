// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), lib/sounds/snap.ts @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
import { defineSound } from "./engine";

/** A sharp mechanical latch click, for magnets, grid snapping and docking into place. */
export const snapSound = defineSound({
  name: "Snap",
  duration: 0.05,
  vary: 0.02,
  room: 0.08,
  build: (v) => {
    v.click({ freq: 4200, q: 2, decay: 0.003, gain: 0.55 });
    v.strike({ freq: 1200, material: "plastic", decay: 0.025, gain: 0.4 });
    v.strike({ freq: 320, material: "wood", bend: 1.2, decay: 0.03, gain: 0.45 });
  },
});
