/*!
 * Kiln · Porcelain · Follow button
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/follow-button.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens instead of shadcn colours (Follow is the primary fill, Unfollow the critical wash); Kiln's
 * sizes, the family's press and springs; the label rolls with Kiln's own label roll; label props instead of a messages
 * object; the beats play when the caller sets `following` too, and reduced motion goes straight to Following; no
 * sounds.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useEffect, useState, type ComponentProps } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings } from "../../../../core/motion.js";
import { MicroActionsRoll, microActionsSpring, microActionsTap, useMicroActionsCanHover, useMicroActionsToggle } from "../../../../core/micro-actions.js";

export type FollowButtonSize = "sm" | "md" | "lg";

type NativeButton = Omit<ComponentProps<"button">, "children" | "onChange" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface FollowButtonProps extends NativeButton {
  /** Whether the viewer follows, for controlled use, e.g. `following={author.followedByMe}`. */
  following?: boolean;
  /** Whether it starts following when uncontrolled. */
  defaultFollowing?: boolean;
  /** Called with the new state on every press, e.g. `(following) => follow(author.id, following)`. */
  onFollowingChange?: (following: boolean) => void;
  /** The word before following, and the button's name unless `aria-label` says more, e.g. "Subscribe". */
  label?: string;
  /** The word while following, e.g. "Subscribed". */
  followingLabel?: string;
  /** The word shown while a pointer rests on it when following, e.g. "Unsubscribe". */
  unfollowLabel?: string;
  /** 32, 36 or 40 px tall; while it confirms, the pill closes into a circle of that size. */
  size?: FollowButtonSize;
  /** The button's name, steady while aria-pressed says whether you follow, e.g. "Follow Dana Ito". */
  "aria-label"?: string;
}

type Beat = "loading" | "confirm";
type Face = Beat | "follow" | "following" | "unfollow";

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

// A constant inline padding: with the label folded away, the pill is a circle around the 16 px glyph.
const SIZES: Record<FollowButtonSize, string> = {
  sm: "h-8 px-2 text-label leading-[18px]",
  md: "h-9 px-2.5 text-body leading-5",
  lg: "h-10 px-3 text-body-lg leading-5",
};

// Hover tints a ::before layer under the content, so each fill keeps its own colour.
const FACES: Record<"primary" | "following" | "unfollow", string> = {
  primary: "bg-[image:var(--kiln-button-primary-fill)] text-on-contrast shadow-button-primary before:bg-on-contrast hover:before:opacity-[0.08]",
  following: "bg-panel text-ink shadow-[0_0_0_1px_var(--kiln-line-soft)] before:bg-ink hover:before:opacity-[0.04] dark:bg-transparent dark:shadow-[0_0_0_1px_var(--kiln-line)]",
  unfollow: "bg-critical-wash text-critical-ink shadow-[0_0_0_1px_color-mix(in_srgb,var(--kiln-critical)_35%,transparent)] before:bg-critical-ink hover:before:opacity-[0.04]",
};

// The circle spins for a beat, as if the follow is being sent, then holds its check long enough to read.
const LOADING_MS = 700;
const CONFIRM_MS = 480;

const EXIT = { duration: 0.12, ease: easings.out } as const;
const DRAW = { duration: 0.26, ease: easings.out, delay: 0.04 } as const;
// A spinner turns evenly.
const SPIN = { duration: 0.8, ease: "linear", repeat: Infinity } as const;

// Every glyph is two strokes with the same commands, so any one morphs into any other.
const GLYPHS = {
  plus: ["M12 5L12 19", "M5 12L19 12"],
  check: ["M5 12.5L9.5 17", "M9.5 17L19 7"],
  cross: ["M7 7L17 17", "M17 7L7 17"],
} as const;

/**
 * A follow toggle told in three beats: the label folds away and the pill closes into a circle with a spinner, the
 * spinner gives way to a check that draws itself, then the circle opens into an outlined Following pill. Where the
 * pointer can hover, resting on Following turns it into Unfollow.
 */
export function FollowButton({
  following,
  defaultFollowing = false,
  onFollowingChange,
  label = "Follow",
  followingLabel = "Following",
  unfollowLabel = "Unfollow",
  size = "md",
  "aria-label": ariaLabel,
  type = "button",
  disabled,
  onClick,
  onPointerEnter,
  onPointerLeave,
  className = "",
  ...rest
}: FollowButtonProps) {
  const reduce = useReduceMotion();
  const canHover = useMicroActionsCanHover();
  const { on, toggle, turnedOn } = useMicroActionsToggle(following, defaultFollowing, onFollowingChange);
  const [hovered, setHovered] = useState(false);
  // A fresh follow reads Following until the pointer leaves, so the press that followed never shows Unfollow under it.
  const [armed, setArmed] = useState(true);
  const [beat, setBeat] = useState<Beat | null>(null);
  const [run, setRun] = useState(0);
  if (run !== turnedOn) {
    setRun(turnedOn);
    setBeat(reduce ? null : "loading");
  }
  useEffect(() => {
    if (run === 0) return;
    const ids = [
      setTimeout(() => setBeat((b) => (b === "loading" ? "confirm" : b)), LOADING_MS),
      setTimeout(() => setBeat(null), LOADING_MS + CONFIRM_MS),
    ];
    return () => ids.forEach(clearTimeout);
  }, [run]);

  const active = on && !reduce ? beat : null;
  const face: Face = active ?? (on ? (canHover && hovered && armed ? "unfollow" : "following") : "follow");
  const buttonSkin = useSkin("button", face === "unfollow" ? "plain" : face === "following" ? "outline" : "primary", disabled);
  const glyph = face === "follow" ? GLYPHS.plus : face === "unfollow" ? GLYPHS.cross : GLYPHS.check;
  const word = face === "follow" ? label : face === "following" ? followingLabel : face === "unfollow" ? unfollowLabel : "";

  return (
    <motion.button
      {...buttonSkin?.host}
      {...rest}
      type={type}
      disabled={disabled}
      aria-label={ariaLabel ?? label}
      aria-pressed={on}
      aria-busy={face === "loading" || undefined}
      data-state={face}
      whileTap={microActionsTap(reduce, disabled)}
      transition={microActionsSpring}
      onPointerEnter={(event) => {
        setHovered(true);
        onPointerEnter?.(event);
      }}
      onPointerLeave={(event) => {
        setHovered(false);
        setArmed(true);
        onPointerLeave?.(event);
      }}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        if (!on) setArmed(false);
        toggle();
      }}
      className={`relative isolate inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-full font-medium transition-[box-shadow,color,opacity] duration-200 before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:opacity-0 before:transition-opacity before:duration-150 disabled:pointer-events-none disabled:opacity-[0.45] ${focusRing} ${SIZES[size]} ${
        FACES[face === "following" ? "following" : face === "unfollow" ? "unfollow" : "primary"]
      } ${className}`}
    >
      {buttonSkin?.layer}
      <span aria-hidden className="relative inline-flex size-4 shrink-0">
        <AnimatePresence initial={false}>
          {face === "loading" ? (
            <motion.span
              key="spinner"
              className="absolute inset-0 inline-flex"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6, transition: EXIT }}
              transition={microActionsSpring}
            >
              <motion.svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" className="size-4" animate={{ rotate: 360 }} transition={SPIN}>
                <circle cx="12" cy="12" r="8" opacity={0.3} />
                <path d="M12 4a8 8 0 0 1 8 8" />
              </motion.svg>
            </motion.span>
          ) : (
            <motion.span
              key="mark"
              className="absolute inset-0 inline-flex"
              initial={{ opacity: 0, scale: reduce ? 1 : 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: reduce ? 1 : 0.6, transition: reduce ? { duration: 0 } : EXIT }}
              transition={microActionsSpring}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.25} strokeLinecap="round" strokeLinejoin="round" className="size-4">
                {/* Out of the spinner the check draws itself; otherwise the strokes morph between glyphs. */}
                {glyph.map((d, index) => (
                  <motion.path
                    key={index}
                    initial={face === "confirm" && !reduce ? { d, pathLength: 0 } : false}
                    animate={{ d, pathLength: 1 }}
                    transition={{ d: reduce ? { duration: 0 } : microActionsSpring, pathLength: { ...DRAW, delay: DRAW.delay + index * 0.08 } }}
                  />
                ))}
              </svg>
            </motion.span>
          )}
        </AnimatePresence>
      </span>
      {/* Padded with spaces rather than CSS padding, so the gap rolls with the letters and an empty label folds the
          pill into a true circle. */}
      <MicroActionsRoll text={word ? ` ${word} ` : ""} reduce={reduce} />
    </motion.button>
  );
}
