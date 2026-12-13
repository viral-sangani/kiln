/*!
 * Kiln · Porcelain · Tilt card
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/tilt-card.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: Porcelain's card surface (or none, with `surface={false}`); the glare is the glint token laid over
 * the content with a soft-light blend, so it lights pictures without greying a white card; pointer events instead of
 * mouse events, and the card settles when the pointer leaves or the window loses focus; props extend the native div;
 * Kiln's reduced-motion hook and a shared fine-pointer check (no tilt on touch screens or with reduced motion).
 */
"use client";

import { useRef, type ComponentProps, type PointerEvent, type ReactNode, type Ref } from "react";
import { motion, useMotionTemplate, useMotionValue, useSpring } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { useFinePointer } from "../../../../core/containers.js";

type NativeDiv = Omit<ComponentProps<"div">, "ref" | "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface TiltCardProps extends NativeDiv {
  /** What tilts: a product shot, a pass, a pricing card. */
  children: ReactNode;
  /** The tilt range edge to edge, in degrees, e.g. 12, so each edge leans half of it. */
  max?: number;
  /** A soft highlight that follows the pointer. */
  glare?: boolean;
  /** Porcelain's card look (a panel with a soft shadow and a card's corners). Turn it off to tilt your own surface. */
  surface?: boolean;
  ref?: Ref<HTMLDivElement>;
}

/** Cursor-follow physics: light and quick, so the card tracks the pointer without lag but settles softly. */
const FOLLOW = { stiffness: 200, damping: 15, mass: 0.3 };

/** A card that leans toward the pointer in 3D, with a soft glare that follows it. Decorative: it never moves on touch screens or with reduced motion. */
export function TiltCard({ children, max = 12, glare = true, surface = true, className = "", style, onPointerMove, onPointerLeave, ref, ...rest }: TiltCardProps) {
  const own = useRef<HTMLDivElement | null>(null);
  const reduce = useReduceMotion();
  const fine = useFinePointer();
  const enabled = fine && !reduce;
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const gx = useMotionValue(50);
  const gy = useMotionValue(50);
  const glow = useMotionValue(0);
  const srx = useSpring(rx, FOLLOW);
  const sry = useSpring(ry, FOLLOW);
  const sglow = useSpring(glow, FOLLOW);

  const move = (e: PointerEvent<HTMLDivElement>) => {
    onPointerMove?.(e);
    const el = own.current;
    if (!el || !enabled || e.pointerType !== "mouse") return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    ry.set((px - 0.5) * max);
    rx.set((0.5 - py) * max);
    gx.set(px * 100);
    gy.set(py * 100);
    glow.set(1);
  };
  const settle = () => {
    rx.set(0);
    ry.set(0);
    glow.set(0);
  };
  const leave = (e: PointerEvent<HTMLDivElement>) => {
    onPointerLeave?.(e);
    settle();
  };

  const transform = useMotionTemplate`perspective(1000px) rotateX(${srx}deg) rotateY(${sry}deg)`;
  const glareMask = useMotionTemplate`radial-gradient(circle at ${gx}% ${gy}%, #000, transparent 55%)`;

  return (
    <motion.div
      {...rest}
      ref={(node: HTMLDivElement | null) => {
        own.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      }}
      onPointerMove={move}
      onPointerLeave={leave}
      onBlur={settle}
      data-slot="tilt-card"
      style={{ ...style, transform: enabled ? transform : undefined, transformStyle: "preserve-3d" }}
      className={`relative isolate overflow-hidden will-change-transform ${surface ? "rounded-panel bg-panel text-ink shadow-resting" : ""} ${className}`}
    >
      {children}
      {glare && enabled && (
        <motion.div
          aria-hidden
          style={{ maskImage: glareMask, WebkitMaskImage: glareMask, opacity: sglow }}
          className="pointer-events-none absolute inset-0 z-10 bg-glint/60 mix-blend-soft-light dark:bg-glint/25 dark:mix-blend-normal"
        />
      )}
    </motion.div>
  );
}
