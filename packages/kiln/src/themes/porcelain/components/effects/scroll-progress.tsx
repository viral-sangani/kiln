/*!
 * Kiln · Porcelain · Scroll progress
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/scroll-progress.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: native scroll through Motion's useScroll in place of beUI's Lenis provider, for the page, a scroll
 * box or one article; the accent on the rail colour; one props type for both shapes; the shared reduced-motion hook
 * (it follows the scroll exactly, without the spring); the bar fills from the right in a right-to-left page.
 */
"use client";

import type { ComponentProps, Ref, RefObject } from "react";
import { motion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";

export type ScrollProgressVariant = "bar" | "circle";

type NativeDiv = Omit<ComponentProps<"div">, "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface ScrollProgressProps extends NativeDiv {
  /** A thin bar along an edge (default), or a ring, e.g. beside an article's title. */
  variant?: ScrollProgressVariant;
  /** A scrolling box to follow instead of the page, e.g. a reader panel's ref. */
  container?: RefObject<HTMLElement | null>;
  /** Follow the reader's way through one element, e.g. the article's ref: empty at its top, full at its end. */
  target?: RefObject<HTMLElement | null>;
  /** Trail the scroll on a soft spring (default), or follow it exactly. */
  smooth?: boolean;
  /** The bar's edge, e.g. "bottom". */
  position?: "top" | "bottom";
  /** Pin the bar to the window (default), or to its positioned parent with false, e.g. inside a scrolling panel. */
  fixed?: boolean;
  /** The bar's height or the ring's stroke, in px, e.g. 3. */
  thickness?: number;
  /** The ring's size, in px, e.g. 32. */
  size?: number;
  ref?: Ref<HTMLDivElement>;
}

/** A soft follow, looser than the UI springs on purpose, so the bar trails the scroll instead of snapping. */
const FOLLOW = { stiffness: 120, damping: 30, mass: 0.6 };

/**
 * How far the reader is through the page, a scroll box or one article: a thin accent bar along the top, or a ring. It
 * is decoration, hidden from screen readers, and with reduced motion it follows the scroll exactly.
 */
export function ScrollProgress({ variant = "bar", container, target, smooth = true, position = "top", fixed = true, thickness, size = 28, className = "", style, ...rest }: ScrollProgressProps) {
  const reduce = useReduceMotion();
  const { scrollYProgress } = useScroll({ container, target, offset: target ? ["start start", "end end"] : undefined });
  const soft = useSpring(scrollYProgress, FOLLOW);
  const value = smooth && !reduce ? soft : scrollYProgress;

  if (variant === "circle") return <Ring {...rest} value={value} size={size} thickness={thickness ?? 3} className={className} style={style} />;
  return (
    <motion.div
      {...rest}
      aria-hidden="true"
      style={{ ...style, height: thickness ?? 3, scaleX: value }}
      className={`${fixed ? "fixed" : "absolute"} ${position === "top" ? "top-0" : "bottom-0"} inset-x-0 z-50 origin-left bg-signal rtl:origin-right ${className}`}
    />
  );
}

function Ring({ value, size, thickness, className, ...rest }: NativeDiv & { value: MotionValue<number>; size: number; thickness: number }) {
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = useTransform(value, (v) => circumference * (1 - v));
  const centre = size / 2;
  return (
    <div {...rest} aria-hidden="true" className={`inline-flex shrink-0 ${className}`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill="none" focusable="false">
        <circle cx={centre} cy={centre} r={radius} strokeWidth={thickness} className="stroke-rail" />
        <motion.circle
          cx={centre}
          cy={centre}
          r={radius}
          strokeWidth={thickness}
          strokeLinecap="round"
          className="stroke-signal"
          strokeDasharray={circumference}
          style={{ strokeDashoffset: offset }}
          transform={`rotate(-90 ${centre} ${centre})`}
        />
      </svg>
    </div>
  );
}
