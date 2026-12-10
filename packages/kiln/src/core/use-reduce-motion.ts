"use client";

import { useSyncExternalStore } from "react";
import { useReducedMotion, useReducedMotionConfig } from "motion/react";

const noSubscribe = () => () => {};

/**
 * True when motion should be reduced: the reader's system setting, or a parent
 * `<MotionConfig reducedMotion="always">` (handy for frozen previews, screenshots and tests).
 *
 * It reads false on the server and during hydration, so the first client render matches the server
 * HTML, then picks up the real preference. Every animated Kiln component calls this and falls back
 * to a fade, or straight to the end state, when it is true.
 */
export function useReduceMotion(): boolean {
  const prefers = useReducedMotion();
  const forced = useReducedMotionConfig();
  const hydrated = useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );
  return hydrated && Boolean(prefers || forced);
}
