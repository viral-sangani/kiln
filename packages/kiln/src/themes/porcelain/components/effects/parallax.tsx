/*!
 * Kiln · Porcelain · Parallax
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/parallax.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: Kiln's API (native div props, `ref`, `smooth` for beUI's `spring`); the drift is in px of travel,
 * so a speed reads the same at any size; the shared reduced-motion hook (it stays in place).
 */
"use client";

import { useRef, type ComponentProps, type ReactNode, type Ref, type RefObject } from "react";
import { motion, useScroll, useSpring, useTransform, type MotionStyle } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";

type NativeDiv = Omit<ComponentProps<"div">, "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface ParallaxProps extends NativeDiv {
  /** What drifts, e.g. a hero image. Leave it out for a shape styled through `className`, e.g. a soft blob behind a heading. */
  children?: ReactNode;
  /** How far it drifts as it crosses the view, as a share of 100 px each way, e.g. 0.5. Positive runs ahead of the page
   *  (it seems nearer); negative lags behind it (it seems farther away). 0.1 to 0.5 reads best. */
  speed?: number;
  /** Drift up and down (default) or sideways as the page scrolls. */
  axis?: "x" | "y";
  /** A scrolling box to follow instead of the page, e.g. a panel's ref. */
  container?: RefObject<HTMLElement | null>;
  /** Trail the scroll on a soft spring (default), or follow it exactly. */
  smooth?: boolean;
  ref?: Ref<HTMLDivElement>;
}

/** A soft follow, looser than the UI springs on purpose, so the drift trails the scroll. */
const FOLLOW = { stiffness: 120, damping: 30, mass: 0.6 };

/**
 * Content that drifts at its own pace as it scrolls past, for depth in a hero or between sections. It only decorates:
 * layout, focus and clicks are untouched, and with reduced motion it stays in place.
 */
export function Parallax({ children, speed = 0.3, axis = "y", container, smooth = true, style, ref, ...rest }: ParallaxProps) {
  const reduce = useReduceMotion();
  const own = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({ target: own, container, offset: ["start end", "end start"] });
  const travel = speed * 100;
  const drift = useTransform(scrollYProgress, [0, 1], [travel, -travel]);
  const soft = useSpring(drift, FOLLOW);
  const value = smooth ? soft : drift;
  const motionStyle: MotionStyle = reduce ? {} : axis === "x" ? { x: value } : { y: value };
  return (
    <motion.div
      {...rest}
      ref={(node: HTMLDivElement | null) => {
        own.current = node;
        if (typeof ref === "function") return ref(node);
        if (ref) ref.current = node;
      }}
      style={{ ...style, ...motionStyle }}
    >
      {children}
    </motion.div>
  );
}
