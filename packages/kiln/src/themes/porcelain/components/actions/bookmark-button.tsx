/*!
 * Kiln · Porcelain · Bookmark button
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/bookmark-button.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens instead of shadcn colours; Kiln's sizes, an outline or ghost look and the family's press;
 * the check is cut out of the ribbon with a mask, so it shows the surface behind on any fill; the label rolls with
 * Kiln's own label roll; an icon-only button gets a tooltip with its name; label props instead of a messages object;
 * no sounds.
 */
"use client";

import { useId, type ComponentProps } from "react";
import { motion } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings } from "../../../../core/motion.js";
import { MicroActionsRoll, microActionsEaseIn, microActionsSpring, microActionsTap, useMicroActionsToggle } from "../../../../core/micro-actions.js";
import { Tooltip } from "../overlays/tooltip.js";

export type BookmarkButtonSize = "sm" | "md" | "lg";
export type BookmarkButtonVariant = "outline" | "ghost";

type NativeButton = Omit<ComponentProps<"button">, "children" | "onChange" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface BookmarkButtonProps extends NativeButton {
  /** Whether the item is saved, for controlled use, e.g. `saved={article.saved}`. */
  saved?: boolean;
  /** Whether it starts saved when uncontrolled. */
  defaultSaved?: boolean;
  /** Called with the new state on every press, e.g. `(saved) => saveForLater(article.id, saved)`. */
  onSavedChange?: (saved: boolean) => void;
  /** The word before saving, and the button's name unless `aria-label` says more, e.g. "Bookmark". */
  label?: string;
  /** The word once saved, e.g. "Bookmarked". */
  savedLabel?: string;
  /** Shows the word next to the ribbon. Without it the button is a round icon with a tooltip. */
  showLabel?: boolean;
  /** Outline for a button on its own, ghost for a row of post actions. */
  variant?: BookmarkButtonVariant;
  /** 32, 36 or 40 px tall. */
  size?: BookmarkButtonSize;
  /** The button's name, steady while aria-pressed says whether it is saved, e.g. "Save Pricing for teams". */
  "aria-label"?: string;
}

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

const SIZES: Record<BookmarkButtonSize, { pill: string; round: string; icon: string }> = {
  sm: { pill: "h-8 gap-1.5 px-3 text-label leading-[18px]", round: "size-8", icon: "size-4" },
  md: { pill: "h-9 gap-1.5 px-3.5 text-body leading-5", round: "size-9", icon: "size-4" },
  lg: { pill: "h-10 gap-2 px-4 text-body-lg leading-5", round: "size-10", icon: "size-[18px]" },
};

// Hover tints a ::before layer under the content, so each fill keeps its own colour.
const LOOKS: Record<BookmarkButtonVariant, { rest: string; on: string }> = {
  outline: {
    rest: "bg-panel text-ink-muted shadow-[0_0_0_1px_var(--kiln-line-soft)] hover:text-ink hover:before:opacity-[0.04] dark:bg-transparent dark:shadow-[0_0_0_1px_var(--kiln-line)]",
    on: "bg-signal-wash text-signal-ink shadow-[0_0_0_1px_color-mix(in_srgb,var(--kiln-signal)_30%,transparent)] hover:before:opacity-[0.04]",
  },
  ghost: { rest: "text-ink-muted hover:text-ink hover:before:opacity-[0.06]", on: "text-signal-ink hover:before:opacity-[0.06]" },
};

const RIBBON = "M7 3.5h10a1.5 1.5 0 0 1 1.5 1.5v15.5L12 16.5l-6.5 4V5A1.5 1.5 0 0 1 7 3.5z";
const CHECK = "M9 9.75l2.1 2.1L15 8";

// The ribbon falls into the outline and lands on a spring; it lifts back out on an accelerating curve.
const LIFT = { duration: 0.2, ease: microActionsEaseIn } as const;
const DRAW = { duration: 0.22, ease: easings.out, delay: 0.16 } as const;
const UNDRAW = { duration: 0.1, ease: easings.out } as const;

/**
 * A save toggle. Saving drops a filled ribbon into the bookmark from above; it lands with a little spring and a check
 * cuts into it while the label rolls to Saved. Unsaving lifts the ribbon back out of the top. With reduced motion the
 * ribbon fades in and out.
 */
export function BookmarkButton({
  saved,
  defaultSaved = false,
  onSavedChange,
  label = "Save",
  savedLabel = "Saved",
  showLabel = true,
  variant = "outline",
  size = "md",
  "aria-label": ariaLabel,
  type = "button",
  disabled,
  onClick,
  className = "",
  ...rest
}: BookmarkButtonProps) {
  const reduce = useReduceMotion();
  const { on, toggle } = useMicroActionsToggle(saved, defaultSaved, onSavedChange);
  const mask = `bookmark-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const s = SIZES[size];
  const look = LOOKS[variant];
  const name = ariaLabel ?? label;
  const instant = { duration: 0 };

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
      {/* The svg clips to its box, so the ribbon waits above it until it falls in. */}
      <svg viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={`shrink-0 overflow-hidden ${s.icon}`}>
        <defs>
          <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
            <rect width="24" height="24" fill="white" />
            <motion.path
              d={CHECK}
              stroke="black"
              strokeWidth={2}
              initial={false}
              animate={{ pathLength: on ? 1 : 0 }}
              transition={reduce ? instant : on ? DRAW : UNDRAW}
            />
          </mask>
        </defs>
        <path d={RIBBON} stroke="currentColor" strokeWidth={1.75} />
        <motion.g
          initial={false}
          animate={reduce ? { opacity: on ? 1 : 0, y: 0 } : { opacity: 1, y: on ? 0 : -24 }}
          transition={reduce ? { duration: 0.15 } : on ? microActionsSpring : LIFT}
        >
          <path d={RIBBON} fill="currentColor" stroke="currentColor" strokeWidth={1.75} mask={`url(#${mask})`} />
        </motion.g>
      </svg>
      {showLabel && <MicroActionsRoll text={on ? savedLabel : label} reduce={reduce} />}
    </motion.button>
  );

  return showLabel ? button : <Tooltip content={name}>{button}</Tooltip>;
}
