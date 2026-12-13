// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/previews/agents/voice-orb.preview.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import {
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import { VoiceOrb } from "../../agents/voice-orb";

export function VoiceOrbPreview() {
  const activity = useMotionValue(0);
  const reducedMotion = useReducedMotion();
  useAnimationFrame((time) => {
    if (reducedMotion) {
      activity.set(0);
      return;
    }
    // Simulated syllables and pauses demonstrate activity without opening audio.
    const t = time / 1000;
    const phrase = Math.max(0, Math.sin(t * 0.85));
    const syllable = Math.max(0, Math.sin(t * 9.3 + Math.sin(t * 2.1)));
    activity.set(phrase * (0.12 + syllable ** 2 * 0.72));
  });
  return (
    <VoiceOrb
      activity={activity}
      aria-label="Voice visualization"
      className="w-64 sm:w-72"
    />
  );
}
