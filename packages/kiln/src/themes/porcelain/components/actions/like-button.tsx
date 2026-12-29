/*!
 * Kiln · Porcelain · Like button
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/like-button.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens instead of rose and shadcn colours (a like is the accent, as selection is in Porcelain);
 * Kiln's sizes, a ghost or outline look and the family's press; the count rolls with Kiln's own label roll and is read
 * as the button's description, so the name stays steady while aria-pressed carries the state; the burst also plays
 * when the caller turns the like on; no sounds.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useId, type ComponentProps } from "react";
import { motion } from "motion/react";
import { Heart } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings } from "../../../../core/motion.js";
import { MicroActionsRoll, microActionsFormatCount, microActionsSpring, microActionsTap, useMicroActionsToggle } from "../../../../core/micro-actions.js";

export type LikeButtonSize = "sm" | "md" | "lg";
export type LikeButtonVariant = "ghost" | "outline";

type NativeButton = Omit<ComponentProps<"button">, "children" | "onChange" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface LikeButtonProps extends NativeButton {
  /** Whether the viewer likes it, for controlled use, e.g. `liked={post.likedByMe}`. */
  liked?: boolean;
  /** Whether it starts liked when uncontrolled. */
  defaultLiked?: boolean;
  /** Called with the new state on every press, e.g. `(liked) => saveLike(post.id, liked)`. */
  onLikedChange?: (liked: boolean) => void;
  /** Likes from everyone else, e.g. 41. The viewer's own like is added on top, so the number moves with the press. Leave it out for a heart alone. */
  count?: number;
  /** The locale numbers are written in, e.g. "de-DE". Default "en-US", so a page built on a server matches. */
  locale?: string;
  /** Turns the count into text, e.g. `(n) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n))`. Default: 1,284. */
  formatCount?: (count: number) => string;
  /** Reads the count to screen readers as the button's description, e.g. `(n) => `${n} likes``. */
  describeCount?: (count: number) => string;
  /** Ghost for a row of post actions, outline for a button on its own. */
  variant?: LikeButtonVariant;
  /** 32, 36 or 40 px tall. */
  size?: LikeButtonSize;
  /** The button's name. It stays put while aria-pressed says whether it is liked, e.g. "Like Ada’s post". */
  "aria-label"?: string;
}

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

const SIZES: Record<LikeButtonSize, { pill: string; round: string; icon: string }> = {
  sm: { pill: "h-8 gap-1.5 px-3 text-label leading-[18px]", round: "size-8", icon: "size-4" },
  md: { pill: "h-9 gap-1.5 px-3.5 text-body leading-5", round: "size-9", icon: "size-4" },
  lg: { pill: "h-10 gap-2 px-4 text-body-lg leading-5", round: "size-10", icon: "size-[18px]" },
};

// Hover tints a ::before layer under the content, so each fill keeps its own colour.
const LOOKS: Record<LikeButtonVariant, { rest: string; on: string }> = {
  ghost: { rest: "text-ink-muted hover:text-ink hover:before:opacity-[0.06]", on: "text-signal-ink hover:before:opacity-[0.06]" },
  outline: {
    rest: "bg-panel text-ink-muted shadow-[0_0_0_1px_var(--kiln-line-soft)] hover:text-ink hover:before:opacity-[0.04] dark:bg-transparent dark:shadow-[0_0_0_1px_var(--kiln-line)]",
    on: "bg-signal-wash text-signal-ink shadow-[0_0_0_1px_color-mix(in_srgb,var(--kiln-signal)_30%,transparent)] hover:before:opacity-[0.04]",
  },
};

// Eight sparks at even angles, alternating near and far, so the burst reads as a ring with depth.
const SPARKS = Array.from({ length: 8 }, (_, index) => {
  const angle = (index / 8) * Math.PI * 2 - Math.PI / 2;
  const far = index % 2 === 0;
  const distance = far ? 15 : 11;
  return { id: index, x: Math.cos(angle) * distance, y: Math.sin(angle) * distance, size: far ? "size-1" : "size-[3px]", delay: far ? 0.04 : 0.07 };
});

const BLOOM = { duration: 0.32, ease: easings.out } as const;
const DRAIN = { duration: 0.18, ease: easings.out } as const;
const SPARK = { duration: 0.42, ease: easings.out } as const;

/**
 * A heart toggle with an optional count. Liking dips the heart, blooms its fill out from the centre and throws a ring
 * of sparks while the count rolls up; unliking drains the fill back to the centre. With reduced motion the heart
 * simply fills.
 */
export function LikeButton({
  liked,
  defaultLiked = false,
  onLikedChange,
  count,
  locale = "en-US",
  formatCount = (n: number) => microActionsFormatCount(n, locale),
  describeCount = (n) => `${microActionsFormatCount(n, locale)} ${n === 1 ? "like" : "likes"}`,
  variant = "ghost",
  size = "md",
  "aria-label": ariaLabel = "Like",
  "aria-describedby": describedBy,
  type = "button",
  disabled,
  onClick,
  className = "",
  ...rest
}: LikeButtonProps) {
  const buttonSkin = useSkin("button", variant, disabled);
  const reduce = useReduceMotion();
  const { on, toggle, turnedOn } = useMicroActionsToggle(liked, defaultLiked, onLikedChange);
  const countId = useId();
  const s = SIZES[size];
  const look = LOOKS[variant];
  const total = count === undefined ? undefined : count + (on ? 1 : 0);

  return (
    <motion.button
      {...buttonSkin?.host}
      {...rest}
      type={type}
      disabled={disabled}
      aria-label={ariaLabel}
      aria-pressed={on}
      aria-describedby={[describedBy, total !== undefined ? countId : null].filter(Boolean).join(" ") || undefined}
      data-state={on ? "on" : "off"}
      whileTap={microActionsTap(reduce, disabled)}
      transition={microActionsSpring}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) toggle();
      }}
      className={`relative isolate inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-full font-medium tabular-nums transition-[background-color,box-shadow,color,opacity] duration-200 before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:bg-ink before:opacity-0 before:transition-opacity before:duration-150 disabled:pointer-events-none disabled:opacity-[0.45] ${focusRing} ${
        total === undefined ? s.round : s.pill
      } ${on ? look.on : look.rest} ${className}`}
    >
      {buttonSkin?.layer}
      <span aria-hidden className={`relative inline-flex shrink-0 items-center justify-center ${s.icon}`}>
        {turnedOn > 0 && !reduce && (
          <span key={turnedOn} className="pointer-events-none absolute inset-0">
            <motion.span
              className="absolute inset-0 rounded-full border-2 border-signal/70"
              initial={{ opacity: 1, scale: 0.3 }}
              animate={{ opacity: 0, scale: 1.9 }}
              transition={{ duration: 0.4, ease: easings.out }}
            />
            {SPARKS.map((spark) => (
              <motion.span
                key={spark.id}
                className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-signal ${spark.size}`}
                initial={{ opacity: 0, x: 0, y: 0 }}
                animate={{ opacity: [0, 1, 0], x: spark.x, y: spark.y }}
                transition={{ ...SPARK, delay: spark.delay }}
              />
            ))}
          </span>
        )}
        {/* A quick dip on like, sprung back, so the heart takes the press. The fill below keeps its own bloom. */}
        <motion.span className="relative inline-flex size-full" initial={false} animate={{ scale: on && !reduce ? [0.7, 1] : 1 }} transition={microActionsSpring}>
          <Heart className="size-full" strokeWidth={1.75} />
          <motion.span
            className="absolute inset-0 inline-flex"
            initial={false}
            animate={{ clipPath: on ? "circle(75% at 50% 55%)" : "circle(0% at 50% 55%)" }}
            transition={reduce ? { duration: 0 } : on ? BLOOM : DRAIN}
          >
            <Heart className="size-full fill-current" strokeWidth={1.75} />
          </motion.span>
        </motion.span>
      </span>
      {total !== undefined && (
        <>
          <MicroActionsRoll text={formatCount(total)} direction={on ? "up" : "down"} align="end" reduce={reduce} />
          <span id={countId} hidden>
            {describeCount(total)}
          </span>
        </>
      )}
    </motion.button>
  );
}
