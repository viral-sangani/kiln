/*!
 * Kiln · core · Button and IconButton effects
 * Ripple ported from beUI (https://github.com/starc007/ui-components), components/motion/button/base.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License. The full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: the ripple follows the pointer and is skipped under reduced motion.
 */
"use client";

import { useCallback, useLayoutEffect, useRef, useState, type ComponentProps, type FocusEvent, type KeyboardEvent, type PointerEvent } from "react";
import { durations, easings } from "./motion.js";

// Browsers apply :active to a pointer press and Space, but Enter can click without it. Give Enter the same feedback
// and leave activation to the native control. An Enter click can start loading before the key comes up.
export function useEnterPress(enabled: boolean, { onKeyDown, onKeyUp, onBlur }: ComponentProps<"button">) {
  const [down, setDown] = useState(false);
  if (!enabled) {
    if (down) setDown(false);
    return;
  }
  return {
    "data-kiln-enter": down || undefined,
    onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
      onKeyDown?.(event);
      if (event.key === "Enter" && !event.repeat && !event.defaultPrevented) setDown(true);
    },
    onKeyUp(event: KeyboardEvent<HTMLButtonElement>) {
      if (event.key === "Enter") setDown(false);
      onKeyUp?.(event);
    },
    onBlur(event: FocusEvent<HTMLButtonElement>) {
      setDown(false);
      onBlur?.(event);
    },
  };
}

/**
 * Keep the loading spinner or unread dot mounted through its exit. A mark that's already visible on first paint
 * stays put. Without Web Animations, or under reduced motion, both changes are immediate.
 */
export function useButtonMark(show: boolean, reduced: boolean, kind: "spinner" | "indicator") {
  const [shown, setShown] = useState(show);
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (show === shown) return;
    const node = ref.current;
    if (reduced || !node?.animate) return setShown(show);
    const dot = kind === "indicator";
    const hidden = { transform: dot ? "scale(0)" : "scale(0.5)", opacity: 0 };
    const full = { transform: "scale(1)", opacity: 1 };
    const animation = node.animate(show ? [hidden, full] : [full, hidden], {
      duration: durations.base * 1000,
      easing: dot && show ? "cubic-bezier(0.2, 0.9, 0.35, 1.4)" : `cubic-bezier(${easings.out})`,
      fill: "both",
    });
    animation.onfinish = () => setShown(show);
    return () => animation.cancel();
  }, [kind, reduced, show, shown]);
  return show || shown ? ref : null;
}

/* Ripple --------------------------------------------------------------------------------------------------------- */

export interface Ripple {
  id: number;
  /** Centre, in px from the button's top left corner. */
  x: number;
  y: number;
  /** Diameter in px: twice the button's longer side, so it covers every corner. */
  size: number;
}

/** Ripples spawned from where a pointer pressed: spawn on pointerdown, and drop each one when its animation ends. */
export function useRipples(enabled: boolean): readonly [Ripple[], (event: PointerEvent<HTMLElement>) => void, (id: number) => void] {
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const next = useRef(0);
  // A parent can switch to reduced motion while a ripple is still spreading.
  useLayoutEffect(() => {
    if (!enabled && ripples.length) setRipples([]);
  }, [enabled, ripples.length]);
  const spawn = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      if (!enabled || event.button !== 0) return;
      const rect = event.currentTarget.getBoundingClientRect();
      const id = next.current++;
      const ripple = { id, x: event.clientX - rect.left, y: event.clientY - rect.top, size: Math.max(rect.width, rect.height) * 2 };
      setRipples((list) => [...list, ripple]);
    },
    [enabled],
  );
  const done = useCallback((id: number) => setRipples((list) => list.filter((r) => r.id !== id)), []);
  return [ripples, spawn, done] as const;
}
