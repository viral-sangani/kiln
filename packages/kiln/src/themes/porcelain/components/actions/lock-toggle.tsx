/*!
 * Kiln · Porcelain · Lock toggle
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/lock-toggle.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens instead of shadcn colours; Kiln's sizes, an outline or ghost look and the family's press;
 * the label rolls with Kiln's own label roll; an icon-only toggle gets a tooltip with its name; label props instead
 * of a messages object; no sounds.
 */
"use client";

import { useId, type ComponentProps } from "react";
import { motion, type Transition } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings } from "../../../../core/motion.js";
import { MicroActionsRoll, microActionsSpring, microActionsTap, useMicroActionsToggle } from "../../../../core/micro-actions.js";
import { Tooltip } from "../overlays/tooltip.js";

export type LockToggleSize = "sm" | "md" | "lg";
export type LockToggleVariant = "outline" | "ghost";

type NativeButton = Omit<ComponentProps<"button">, "children" | "onChange" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface LockToggleProps extends NativeButton {
  /** Whether it is locked, for controlled use, e.g. `locked={field.readOnly}`. */
  locked?: boolean;
  /** Whether it starts locked when uncontrolled. */
  defaultLocked?: boolean;
  /** Called with the new state on every press, e.g. `(locked) => setReadOnly(locked)`. */
  onLockedChange?: (locked: boolean) => void;
  /** The button's name unless `aria-label` says more; it stays put while aria-pressed says whether it is locked, e.g. "Lock layer". */
  label?: string;
  /** The word shown while locked, e.g. "Private". */
  lockedLabel?: string;
  /** The word shown while unlocked, e.g. "Public". */
  unlockedLabel?: string;
  /** Shows the word next to the padlock. Without it the toggle is a round icon with a tooltip. */
  showLabel?: boolean;
  /** Outline for a toggle on its own, ghost for a toolbar or a row. */
  variant?: LockToggleVariant;
  /** 32, 36 or 40 px tall. */
  size?: LockToggleSize;
  /** The button's name, e.g. "Lock aspect ratio". */
  "aria-label"?: string;
}

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

const SIZES: Record<LockToggleSize, { pill: string; round: string; icon: string }> = {
  sm: { pill: "h-8 gap-1.5 px-3 text-label leading-[18px]", round: "size-8", icon: "size-4" },
  md: { pill: "h-9 gap-1.5 px-3.5 text-body leading-5", round: "size-9", icon: "size-4" },
  lg: { pill: "h-10 gap-2 px-4 text-body-lg leading-5", round: "size-10", icon: "size-[18px]" },
};

// Hover tints a ::before layer under the content, so each fill keeps its own colour.
const LOOKS: Record<LockToggleVariant, { rest: string; on: string }> = {
  outline: {
    rest: "bg-panel text-ink-muted shadow-[0_0_0_1px_var(--kiln-line-soft)] hover:text-ink hover:before:opacity-[0.04] dark:bg-transparent dark:shadow-[0_0_0_1px_var(--kiln-line)]",
    on: "bg-signal-wash text-signal-ink shadow-[0_0_0_1px_color-mix(in_srgb,var(--kiln-signal)_30%,transparent)] hover:before:opacity-[0.04]",
  },
  ghost: { rest: "text-ink-muted hover:text-ink hover:before:opacity-[0.06]", on: "text-signal-ink hover:before:opacity-[0.06]" },
};

// How far the shackle lifts clear of the body, how far it swings open on its right leg, how far it overshoots home.
const LIFT = -3.5;
const SWING = -34;
const SEAT = 1;
// Locking: swing back over the body, drop in past home, settle.
const CLOSE: Transition = { duration: 0.5, ease: easings.out, times: [0, 0.42, 0.7, 1] };
// Unlocking: a short press down, pop up, then swing open.
const OPEN: Transition = { duration: 0.46, ease: easings.out, times: [0, 0.14, 0.42, 1] };
// The body knocks down as the shackle seats.
const KNOCK: Transition = { duration: 0.5, ease: easings.out, times: [0, 0.62, 0.78, 1] };
const TWIST = { duration: 0.34, ease: easings.inOut } as const;
const FILL = { duration: 0.2, ease: easings.out } as const;
// The body fills once the shackle has seated, and the key turns after.
const FILL_DELAY = 0.3;
const TWIST_DELAY = 0.34;
// The keyhole turns about its round head (it spans y 13.75 to 17.75; the head is at 15.25).
const KEYHOLE_ORIGIN = { transformBox: "fill-box", originX: 0.5, originY: 0.375 } as const;

function Keyhole() {
  return (
    <>
      <circle cx="12" cy="15.25" r="1.5" stroke="none" />
      <path d="M12 15.25v2.5" strokeWidth={1.6} />
    </>
  );
}

/**
 * A padlock toggle. Locking swings the shackle back over the body and drops it in with a knock, then the body fills
 * solid around a cut-out keyhole and the key turns. Unlocking turns the key back, drains the fill and pops the shackle
 * up and open, while the label rolls between Locked and Unlocked. With reduced motion the padlock changes in place.
 */
export function LockToggle({
  locked,
  defaultLocked = true,
  onLockedChange,
  label = "Lock",
  lockedLabel = "Locked",
  unlockedLabel = "Unlocked",
  showLabel = true,
  variant = "outline",
  size = "md",
  "aria-label": ariaLabel,
  type = "button",
  disabled,
  onClick,
  className = "",
  ...rest
}: LockToggleProps) {
  const reduce = useReduceMotion();
  const { on, toggle } = useMicroActionsToggle(locked, defaultLocked, onLockedChange);
  const mask = `lock-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const s = SIZES[size];
  const look = LOOKS[variant];
  const name = ariaLabel ?? label;
  const instant = { duration: 0 };

  const shackle = reduce
    ? { y: 0, rotate: on ? 0 : SWING }
    : on
      ? { y: [LIFT, LIFT, SEAT, 0], rotate: [SWING, 0, 0, 0] }
      : { y: [0, 0.75, LIFT, LIFT], rotate: [0, 0, 0, SWING] };
  const body = reduce || !on ? { y: 0 } : { y: [0, 0, 0.75, 0] };
  // The key turns a quarter and back: clockwise to lock, back to open.
  const twist = reduce ? { rotate: 0 } : { rotate: [0, on ? 90 : -90, 0] };
  const twistTransition = reduce ? instant : { ...TWIST, delay: on ? TWIST_DELAY : 0 };
  const fill = on ? 1 : 0;
  const fillTransition = { ...FILL, delay: on && !reduce ? FILL_DELAY : 0 };

  const button = (
    <motion.button
      {...rest}
      type={type}
      disabled={disabled}
      aria-label={name}
      aria-pressed={on}
      data-state={on ? "on" : "off"}
      whileTap={microActionsTap(reduce, disabled, !showLabel)}
      transition={microActionsSpring}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) toggle();
      }}
      className={`relative isolate inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-full font-medium transition-[background-color,box-shadow,color,opacity] duration-200 before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:bg-ink before:opacity-0 before:transition-opacity before:duration-150 disabled:pointer-events-none disabled:opacity-[0.45] ${focusRing} ${
        showLabel ? s.pill : s.round
      } ${on ? look.on : look.rest} ${className}`}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={`shrink-0 overflow-visible ${s.icon}`}>
        <defs>
          {/* The keyhole, cut out of the solid body, turning with the key. */}
          <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
            <rect width="24" height="24" fill="white" stroke="none" />
            <motion.g fill="black" stroke="black" style={KEYHOLE_ORIGIN} initial={false} animate={twist} transition={twistTransition}>
              <Keyhole />
            </motion.g>
          </mask>
        </defs>
        {/* Hinged on the right leg, where it meets the body. */}
        <motion.path
          d="M8 11V7a4 4 0 0 1 8 0v4"
          style={{ transformBox: "fill-box", originX: 1, originY: 1 }}
          initial={false}
          animate={shackle}
          transition={reduce ? instant : on ? CLOSE : OPEN}
        />
        <motion.g initial={false} animate={body} transition={reduce ? instant : KNOCK}>
          <motion.rect x="4.5" y="11" width="15" height="10" rx="2" fill="currentColor" stroke="none" mask={`url(#${mask})`} initial={false} animate={{ fillOpacity: fill }} transition={fillTransition} />
          <rect x="4.5" y="11" width="15" height="10" rx="2" />
          {/* The keyhole drawn in ink while the body is open. */}
          <motion.g fill="currentColor" stroke="currentColor" style={KEYHOLE_ORIGIN} initial={false} animate={{ ...twist, opacity: 1 - fill }} transition={{ rotate: twistTransition, opacity: fillTransition }}>
            <Keyhole />
          </motion.g>
        </motion.g>
      </svg>
      {showLabel && <MicroActionsRoll text={on ? lockedLabel : unlockedLabel} reduce={reduce} />}
    </motion.button>
  );

  return showLabel ? button : <Tooltip content={name}>{button}</Tooltip>;
}
