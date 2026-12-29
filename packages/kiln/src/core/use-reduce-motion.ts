"use client";

import { useContext, useSyncExternalStore } from "react";
import { MotionConfigContext } from "motion/react";

// Motion samples the OS preference on mount. Listen for changes too, so an
// open preview can stop its effects and resume them without a page reload.
let preference: MediaQueryList | undefined;
function motionQuery() {
  if (typeof window === "undefined" || !window.matchMedia) return;
  return (preference ??= window.matchMedia("(prefers-reduced-motion: reduce)"));
}
function subscribe(change: () => void) {
  const query = motionQuery();
  query?.addEventListener?.("change", change);
  return () => query?.removeEventListener?.("change", change);
}

/**
 * True when motion should be reduced: the reader's system setting, or a parent
 * `<MotionConfig reducedMotion="always">` (handy for frozen previews, screenshots and tests).
 *
 * It reads false on the server and during hydration, so the first client render matches the server
 * HTML, then picks up the real preference. Every animated Kiln component calls this and falls back
 * to a fade, or straight to the end state, when it is true.
 */
export function useReduceMotion(): boolean {
  const { reducedMotion } = useContext(MotionConfigContext);
  return useSyncExternalStore(
    subscribe,
    () => reducedMotion === "always" || !!motionQuery()?.matches,
    () => false,
  );
}
