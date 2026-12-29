/*!
 * Kiln · Porcelain · Back to top
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/back-to-top.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens instead of shadcn colours (a floating disc, the ring on the rail colour, its progress and the
 * finished arrow in the accent); Kiln's sizes, Tooltip and the family's press; a label prop instead of a messages
 * object; useIsPresent in place of beUI's PresenceGate; className places a wrapper, so it works with the tooltip;
 * no sounds.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useEffect, useState, type ComponentProps, type RefObject } from "react";
import { AnimatePresence, motion, useAnimate, useIsPresent, useMotionValueEvent, useScroll, type MotionValue, type Transition } from "motion/react";
import { ArrowUp } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings } from "../../../../core/motion.js";
import { microActionsEaseIn, microActionsSpring, microActionsTap } from "../../../../core/micro-actions.js";
import { Tooltip, type TooltipSide } from "../overlays/tooltip.js";

export type BackToTopSize = "sm" | "md" | "lg";

type NativeButton = Omit<ComponentProps<"button">, "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface BackToTopProps extends NativeButton {
  /** The scroll box to watch and scroll back, e.g. a chat log's ref. Leave it out for the page itself. */
  target?: RefObject<HTMLElement | null>;
  /** How far down, in px, the reader must be before the button shows, e.g. 600. */
  threshold?: number;
  /** The button's name and its tooltip, e.g. "Back to the latest messages". */
  label?: string;
  /** Where the tooltip opens, or false for none, e.g. "top" for a button in a page's footer. */
  tooltip?: TooltipSide | false;
  /** 32, 36 or 40 px across. */
  size?: BackToTopSize;
  /** Places it: the classes go on the wrapper around the button and its tooltip, e.g. "fixed end-6 bottom-6". */
  className?: string;
}

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

const SIZES: Record<BackToTopSize, string> = { sm: "size-8", md: "size-9", lg: "size-10" };

// It springs up into place as it shows and sinks back as it leaves: looser than the family's spring, so the overshoot
// reads on a short rise. The exit mirrors it, faster and without the bounce.
const RISE = 14;
const POP: Transition = { type: "spring", stiffness: 420, damping: 15, mass: 0.7 };
const FADE: Transition = { duration: durations.fast, ease: easings.out };
const EXIT: Transition = { duration: 0.15, ease: easings.out };
// Pressing launches the arrow up out of the disc, and a fresh one springs up from below.
const LAUNCH: Transition = { duration: 0.16, ease: microActionsEaseIn };
const LAUNCH_HEIGHT = -22;
const REFILL_FROM = 14;
const REFILL: Transition = { type: "spring", stiffness: 520, damping: 14, mass: 0.6 };
// Once the ring is full, at the very end, the arrow hops once.
const HOP: Transition = { duration: 0.36, ease: easings.out, times: [0, 0.4, 1] };
const DONE_AT = 0.995;
// The ring in a 40 by 40 view box, its stroke on the disc's edge.
const RADIUS = 19;

/**
 * A round back-to-top button whose ring fills as the page, or a scroll box, is read. It rises in once the reader is
 * `threshold` px down and sinks away above that. Pressing it launches the arrow up and scrolls smoothly to the top; at
 * the very end the ring closes and the arrow turns to the accent and hops. It is not fixed: place it with `className`,
 * which goes on a wrapper around the button, e.g. `fixed end-6 bottom-6`.
 */
export function BackToTop({ target, threshold = 300, className = "", ...rest }: BackToTopProps) {
  const { scrollY, scrollYProgress } = useScroll(target ? { container: target } : undefined);
  const [visible, setVisible] = useState(false);

  useMotionValueEvent(scrollY, "change", (y) => setVisible(y > threshold));
  // Picks up where the page already was on mount, e.g. after a reload halfway down.
  useEffect(() => {
    const y = target ? (target.current?.scrollTop ?? 0) : window.scrollY;
    setVisible(y > threshold);
  }, [target, threshold]);

  // The wrapper takes the caller's placement: the tooltip's own wrapper is relative, so the button cannot be placed itself.
  return (
    <span className={`inline-flex ${className}`}>
      <AnimatePresence initial={false}>{visible && <BackToTopButton key="back-to-top" target={target} progress={scrollYProgress} {...rest} />}</AnimatePresence>
    </span>
  );
}

interface BackToTopButtonProps extends Omit<BackToTopProps, "threshold" | "className"> {
  progress: MotionValue<number>;
}

function BackToTopButton({ target, progress, label = "Back to top", tooltip = "left", size = "md", type = "button", disabled, onClick, style, ...rest }: BackToTopButtonProps) {
  const buttonSkin = useSkin("button", "secondary", disabled);
  const reduce = useReduceMotion();
  // Once leaving, it can no longer be pressed or focused.
  const present = useIsPresent();
  const [arrow, animate] = useAnimate<HTMLSpanElement>();

  const [done, setDone] = useState(() => progress.get() >= DONE_AT);
  useMotionValueEvent(progress, "change", (value) => setDone(value >= DONE_AT));
  useEffect(() => {
    if (!done || reduce || !arrow.current) return;
    animate(arrow.current, { y: [0, -4, 0] }, HOP);
  }, [done, reduce, animate, arrow]);

  const launch = async () => {
    const el = arrow.current;
    if (!el) return;
    await animate(el, { y: LAUNCH_HEIGHT, opacity: 0 }, LAUNCH);
    await animate(el, { y: REFILL_FROM }, { duration: 0 });
    animate(el, { opacity: 1 }, FADE);
    await animate(el, { y: 0 }, REFILL);
  };

  const button = (
    <motion.button
      {...buttonSkin?.host}
      {...rest}
      type={type}
      disabled={disabled}
      aria-label={label}
      inert={!present}
      style={{ ...style, pointerEvents: present ? undefined : "none" }}
      initial={{ opacity: 0, y: reduce ? 0 : RISE }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: reduce ? 0 : RISE, transition: reduce ? { duration: 0 } : EXIT }}
      whileTap={microActionsTap(reduce, disabled, true)}
      transition={{ y: POP, opacity: FADE, scale: microActionsSpring }}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        if (!reduce) void launch();
        const behavior: ScrollBehavior = reduce ? "auto" : "smooth";
        if (target) target.current?.scrollTo({ top: 0, behavior });
        else window.scrollTo({ top: 0, behavior });
      }}
      className={`relative inline-flex shrink-0 select-none items-center justify-center rounded-full bg-float text-ink-muted shadow-floating transition-colors duration-200 hover:text-ink disabled:pointer-events-none disabled:opacity-[0.45] ${focusRing} ${SIZES[size]}`}
    >
      {buttonSkin?.layer}
      <svg viewBox="0 0 40 40" fill="none" aria-hidden className="absolute inset-0 size-full -rotate-90">
        <circle cx="20" cy="20" r={RADIUS} strokeWidth={2} className="stroke-rail" />
        <motion.circle cx="20" cy="20" r={RADIUS} strokeWidth={2} strokeLinecap="round" className="stroke-signal" style={{ pathLength: progress }} />
      </svg>
      {/* Clipped inside the ring, so the launched arrow leaves through the top of the disc, not over the page. */}
      <span aria-hidden className="absolute inset-[3px] flex items-center justify-center overflow-hidden rounded-full">
        <span ref={arrow} className={`relative inline-flex transition-colors duration-200 ${done ? "text-signal-ink" : ""}`}>
          <ArrowUp className={size === "lg" ? "size-[18px]" : "size-4"} strokeWidth={2.25} />
        </span>
      </span>
    </motion.button>
  );

  return tooltip ? (
    <Tooltip content={label} side={tooltip}>
      {button}
    </Tooltip>
  ) : (
    button
  );
}
