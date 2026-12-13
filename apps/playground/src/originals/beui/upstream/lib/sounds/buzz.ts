// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), lib/sounds/buzz.ts @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
import { defineSound } from "./engine";

/** A short low haptic buzz, for rejected input, validation errors or boundary collisions. */
export const buzzSound = defineSound({
  name: "Buzz",
  duration: 0.09,
  room: 0.05,
  build: (v) => {
    v.tone({ type: "sawtooth", freq: 125, attack: 0.004, decay: 0.075, gain: 0.35 });
    v.strike({ freq: 95, material: "wood", decay: 0.07, gain: 0.4 });
  },
});
