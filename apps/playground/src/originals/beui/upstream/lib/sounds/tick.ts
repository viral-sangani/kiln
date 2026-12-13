// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), lib/sounds/tick.ts @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
import { defineSound } from "./engine";

/** A tiny dry metal tick, for counters, sliders, pickers and loading steps. */
export const tickSound = defineSound({
  name: "Tick",
  duration: 0.02,
  vary: 0.02,
  // Dry, so fast repeats on a slider stay separate.
  room: 0,
  build: (v) => {
    v.click({ freq: 5000, q: 3, decay: 0.0025, gain: 0.4 });
    v.strike({ freq: 3400, material: "metal", decay: 0.01, gain: 0.32 });
  },
});
