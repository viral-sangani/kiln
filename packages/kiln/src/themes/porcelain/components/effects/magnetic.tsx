/*!
 * Kiln · Porcelain · Magnetic
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/magnetic.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/button/magnetic.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: one wrapper for any control instead of a separate magnetic button; Kiln's API (native span props,
 * `disabled`); the pull is worked out from the resting position, so it no longer chases its own movement; mouse and
 * pen only (a finger has no hover); the shared reduced-motion hook and Kiln's glide spring.
 */
"use client";

import { useEffect, type ComponentProps, type PointerEvent, type ReactNode } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";

export interface MagneticProps extends Omit<ComponentProps<"span">, "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd"> {
  /** What follows the pointer, usually one button, e.g. <Button>Get started</Button>. */
  children: ReactNode;
  /** How far it follows: the share of the pointer's distance from its centre, e.g. 0.3 moves 3 px for every 10. */
  strength?: number;
  /** Stops the pull and lets it settle back, e.g. while a menu from the button is open. */
  disabled?: boolean;
}

const pull = { stiffness: springs.glide.stiffness, damping: springs.glide.damping };

/**
 * Draws its content a little toward the pointer while the pointer is over it, and lets it spring back when the
 * pointer leaves: a playful pull for a hero call to action. It only decorates: focus, clicks and touch are untouched,
 * and it stays still under reduced motion.
 */
export function Magnetic({ children, strength = 0.3, disabled = false, onPointerMove, onPointerLeave, className = "", style, ...rest }: MagneticProps) {
  const reduce = useReduceMotion();
  const off = reduce || disabled;
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, pull);
  const sy = useSpring(y, pull);

  useEffect(() => {
    if (!off) return;
    x.set(0);
    y.set(0);
  }, [off, x, y]);

  const move = (event: PointerEvent<HTMLSpanElement>) => {
    onPointerMove?.(event);
    // A finger has no hover: a pull on touch would only jump the button under it.
    if (off || event.pointerType === "touch") return;
    const rect = event.currentTarget.getBoundingClientRect();
    // From where it rests, not where the pull has put it, so it never chases its own movement.
    const cx = rect.left + rect.width / 2 - sx.get();
    const cy = rect.top + rect.height / 2 - sy.get();
    x.set((event.clientX - cx) * strength);
    y.set((event.clientY - cy) * strength);
  };

  const leave = (event: PointerEvent<HTMLSpanElement>) => {
    onPointerLeave?.(event);
    x.set(0);
    y.set(0);
  };

  return (
    <motion.span {...rest} onPointerMove={move} onPointerLeave={leave} style={{ ...style, x: sx, y: sy }} className={`inline-block ${className}`}>
      {children}
    </motion.span>
  );
}
