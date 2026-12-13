/*!
 * Kiln · Porcelain · Mute toggle
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/mute-toggle.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens instead of shadcn colours; Kiln's sizes, an outline or ghost look and the family's press;
 * the name is a prop; no sounds.
 */
"use client";

import { useId, type ComponentProps } from "react";
import { motion } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings } from "../../../../core/motion.js";
import { microActionsEaseIn, microActionsSpring, microActionsTap, useMicroActionsToggle } from "../../../../core/micro-actions.js";

export type MuteToggleSize = "sm" | "md" | "lg";
export type MuteToggleVariant = "outline" | "ghost";

type NativeButton = Omit<ComponentProps<"button">, "children" | "onChange" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface MuteToggleProps extends NativeButton {
  /** Whether sound is off, for controlled use, e.g. `muted={player.muted}`. */
  muted?: boolean;
  /** Whether it starts muted when uncontrolled. */
  defaultMuted?: boolean;
  /** Called with the new state on every press, e.g. `(muted) => (video.muted = muted)`. */
  onMutedChange?: (muted: boolean) => void;
  /** Outline for a toggle on its own, ghost for a player's control bar. */
  variant?: MuteToggleVariant;
  /** 32, 36 or 40 px. */
  size?: MuteToggleSize;
  /** The button's name; it stays put while aria-pressed says whether sound is off, e.g. "Mute notifications". */
  "aria-label"?: string;
}

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

const SIZES: Record<MuteToggleSize, string> = { sm: "size-8 [&_svg]:size-4", md: "size-9 [&_svg]:size-[18px]", lg: "size-10 [&_svg]:size-5" };

// Hover tints a ::before layer under the glyph, so each fill keeps its own colour.
const LOOKS: Record<MuteToggleVariant, string> = {
  outline: "bg-panel shadow-[0_0_0_1px_var(--kiln-line-soft)] hover:before:opacity-[0.04] dark:bg-transparent dark:shadow-[0_0_0_1px_var(--kiln-line)]",
  ghost: "hover:before:opacity-[0.06]",
};

const SPEAKER = "M11 5L6 9H3v6h3l5 4V5z";
const INNER = "M15.5 8.5a5 5 0 0 1 0 7";
const OUTER = "M18.5 5.5a9.5 9.5 0 0 1 0 13";
const SLASH = "M3 3l18 18";

// Waves fold back into the speaker quickly and spring back out.
const FOLD = { duration: 0.16, ease: microActionsEaseIn } as const;
const CUT = { duration: 0.22, ease: easings.out } as const;
const FADE = { duration: 0.16, ease: easings.out } as const;
// One wave waits for the next, so sound drains into the speaker (outer first) or spreads out of it (inner first).
const STAGGER = 0.07;
// The slash cuts once the waves have gone, and lifts before they return.
const CUT_DELAY = 0.12;
const RIPPLE = { duration: 0.6, ease: easings.out, delay: 0.2 } as const;

/**
 * A mute toggle. Muting recoils the speaker, folds the waves back into it from the outside in, then cuts a slash
 * through it with a clean gap. Unmuting lifts the slash, the speaker pumps, the waves spring back out from the inside
 * and a pulse ripples past them. With reduced motion the glyph changes in place.
 */
export function MuteToggle({
  muted,
  defaultMuted = false,
  onMutedChange,
  variant = "outline",
  size = "md",
  "aria-label": ariaLabel = "Mute",
  type = "button",
  disabled,
  onClick,
  className = "",
  ...rest
}: MuteToggleProps) {
  const reduce = useReduceMotion();
  const { on, toggle, turnedOff } = useMicroActionsToggle(muted, defaultMuted, onMutedChange);
  const mask = `mute-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const instant = { duration: 0 };

  // Waves shrink toward the speaker, so they read as going back into it.
  const wave = (step: number) => ({
    initial: false as const,
    style: { originX: 0, originY: 0.5 },
    animate: { scale: on && !reduce ? 0.3 : 1, opacity: on ? 0 : 1 },
    transition: on
      ? { scale: reduce ? instant : { ...FOLD, delay: step * STAGGER }, opacity: reduce ? instant : { ...FOLD, delay: step * STAGGER } }
      : { scale: reduce ? instant : { ...microActionsSpring, delay: CUT_DELAY + step * STAGGER }, opacity: reduce ? instant : { ...FADE, delay: CUT_DELAY + step * STAGGER } },
  });
  const slash = { initial: false as const, animate: { pathLength: on ? 1 : 0 }, transition: reduce ? instant : on ? { ...CUT, delay: CUT_DELAY } : FOLD };

  return (
    <motion.button
      {...rest}
      type={type}
      disabled={disabled}
      aria-label={ariaLabel}
      aria-pressed={on}
      data-state={on ? "on" : "off"}
      whileTap={microActionsTap(reduce, disabled, true)}
      transition={microActionsSpring}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) toggle();
      }}
      className={`relative isolate inline-grid shrink-0 select-none place-items-center rounded-full transition-[background-color,box-shadow,color,opacity] duration-200 before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:bg-ink before:opacity-0 before:transition-opacity before:duration-150 disabled:pointer-events-none disabled:opacity-[0.45] ${focusRing} ${
        SIZES[size]
      } ${LOOKS[variant]} ${on ? "text-ink-muted hover:text-ink" : "text-ink"} ${className}`}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="overflow-visible">
        <defs>
          {/* The slash cuts a gap through the speaker as it draws. */}
          <mask id={mask} maskUnits="userSpaceOnUse" x="-4" y="-4" width="32" height="32">
            <rect x="-4" y="-4" width="32" height="32" fill="white" stroke="none" />
            <motion.path d={SLASH} stroke="black" strokeWidth={5} {...slash} />
          </mask>
        </defs>
        <g mask={`url(#${mask})`}>
          {/* Recoils when the sound is cut; pumps when it comes back. */}
          <motion.path
            d={SPEAKER}
            style={{ originX: 1, originY: 0.5 }}
            initial={false}
            animate={reduce ? { x: 0, scale: 1 } : on ? { x: [0, -1.5, 0], scale: 1 } : { x: 0, scale: [1, 1.14, 1] }}
            transition={reduce ? instant : on ? { duration: 0.3, ease: easings.out } : { duration: 0.34, ease: easings.out, delay: CUT_DELAY }}
          />
          <motion.path d={INNER} {...wave(on ? 1 : 0)} />
          <motion.path d={OUTER} {...wave(on ? 0 : 1)} />
          {/* One pulse travels past the outer wave and fades. */}
          {turnedOff > 0 && !on && !reduce && (
            <motion.path key={turnedOff} d={OUTER} style={{ originX: 0, originY: 0.5 }} initial={{ x: 0, scale: 1, opacity: 0 }} animate={{ x: 4, scale: 1.18, opacity: [0, 0.5, 0] }} transition={RIPPLE} />
          )}
        </g>
        <motion.path d={SLASH} {...slash} />
      </svg>
    </motion.button>
  );
}
