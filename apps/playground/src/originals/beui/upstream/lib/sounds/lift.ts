// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), lib/sounds/lift.ts @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
import { defineSound } from "./engine";

/** A soft lift click with rising resonance, for picking up or starting to drag an item. */
export const liftSound = defineSound({
  name: "Lift",
  duration: 0.1,
  vary: 0.03,
  room: 0.08,
  build: (v) => {
    v.click({ freq: 2400, q: 1.2, decay: 0.004, gain: 0.35 });
    v.strike({ freq: 160, material: "wood", bend: 1.25, decay: 0.05, gain: 0.5 });
    v.tone({ freq: 180, to: 340, attack: 0.005, decay: 0.06, gain: 0.25 });
  },
});
