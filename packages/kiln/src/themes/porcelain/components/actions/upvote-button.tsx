/*!
 * Kiln · Porcelain · Upvote button
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/upvote-button.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens instead of shadcn colours (the vote fills with the solid accent under on-contrast text);
 * the family's press and springs; the count rolls with Kiln's own label roll and is read as the button's description,
 * so the name stays steady while aria-pressed carries the vote; the swap and the +1 also play when the caller changes
 * the vote; no sounds.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useId, type ComponentProps } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowBigUp } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings } from "../../../../core/motion.js";
import { MicroActionsRoll, microActionsFormatCount, microActionsSpring, microActionsTap, useMicroActionsToggle } from "../../../../core/micro-actions.js";

export type UpvoteButtonOrientation = "vertical" | "horizontal";

type NativeButton = Omit<ComponentProps<"button">, "children" | "onChange" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface UpvoteButtonProps extends NativeButton {
  /** Whether the viewer has voted, for controlled use, e.g. `voted={idea.votedByMe}`. */
  voted?: boolean;
  /** Whether it starts voted when uncontrolled. */
  defaultVoted?: boolean;
  /** Called with the new state when the viewer votes or takes it back, e.g. `(voted) => vote(idea.id, voted)`. */
  onVotedChange?: (voted: boolean) => void;
  /** Votes from everyone else, e.g. 128. The viewer's own vote is added on top. */
  count: number;
  /** Vertical stacks the arrow over the count, as on a launch list; horizontal is a 36 px pill for a row. */
  orientation?: UpvoteButtonOrientation;
  /** The locale numbers are written in, e.g. "de-DE". Default "en-US", so a page built on a server matches. */
  locale?: string;
  /** Turns the count into text, e.g. `(n) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n))`. Default: 1,284. */
  formatCount?: (count: number) => string;
  /** Reads the count to screen readers as the button's description, e.g. `(n) => `${n} votes``. */
  describeCount?: (count: number) => string;
  /** The button's name, steady while aria-pressed says whether you voted, e.g. "Upvote Dark mode for reports". */
  "aria-label"?: string;
}

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

const EXIT = { duration: 0.16, ease: easings.out } as const;
// The fill rises like a level and drains a little faster than it rose.
const RISE = { duration: 0.34, ease: easings.out } as const;
const DRAIN = { duration: 0.24, ease: easings.out } as const;
const FLOAT = { duration: 0.6, ease: easings.out } as const;

type Swap = { dir: number; reduce: boolean };
// The arrow travels through its slot: a vote sends the old arrow out of the top as the new one rises from below.
const ARROW = {
  enter: ({ dir, reduce }: Swap) => ({ y: reduce ? "0%" : `${dir * 110}%`, opacity: reduce ? 0 : 1 }),
  center: { y: "0%", opacity: 1 },
  exit: ({ dir, reduce }: Swap) => ({ y: reduce ? "0%" : `${-dir * 110}%`, opacity: reduce ? 0 : 1, transition: reduce ? { duration: 0 } : EXIT }),
};

/**
 * A vote toggle where the vote rises through the button: it fills with colour from the bottom, the arrow shoots out of
 * the top as a filled one rises in, a +1 floats away and the count rolls up. Taking the vote back drains the fill and
 * runs it all downward. With reduced motion the fill and arrow change in place.
 */
export function UpvoteButton({
  voted,
  defaultVoted = false,
  onVotedChange,
  count,
  orientation = "vertical",
  locale = "en-US",
  formatCount = (n: number) => microActionsFormatCount(n, locale),
  describeCount = (n) => `${microActionsFormatCount(n, locale)} ${n === 1 ? "vote" : "votes"}`,
  "aria-label": ariaLabel = "Upvote",
  "aria-describedby": describedBy,
  type = "button",
  disabled,
  onClick,
  className = "",
  ...rest
}: UpvoteButtonProps) {
  const reduce = useReduceMotion();
  const { on, toggle, turnedOn, turnedOff } = useMicroActionsToggle(voted, defaultVoted, onVotedChange);
  const buttonSkin = useSkin("button", on ? "plain" : "outline", disabled);
  const countId = useId();
  const vertical = orientation === "vertical";
  const total = count + (on ? 1 : 0);
  const swap: Swap = { dir: on ? 1 : -1, reduce };

  return (
    <span className="relative inline-flex shrink-0">
      {/* The +1 floats above the button, outside its clipping. */}
      <AnimatePresence>
        {on && turnedOn > 0 && !reduce && (
          <motion.span
            key={turnedOn}
            aria-hidden
            className="pointer-events-none absolute -top-1 left-1/2 -translate-x-1/2 text-caption font-semibold leading-4 tabular-nums text-signal-ink"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: [0, 1, 0], y: -18 }}
            exit={{ opacity: 0 }}
            transition={FLOAT}
          >
            +1
          </motion.span>
        )}
      </AnimatePresence>
      <motion.button
        {...buttonSkin?.host}
        {...rest}
        type={type}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-pressed={on}
        aria-describedby={[describedBy, countId].filter(Boolean).join(" ")}
        data-state={on ? "on" : "off"}
        whileTap={microActionsTap(reduce, disabled)}
        transition={microActionsSpring}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) toggle();
        }}
        className={`relative isolate inline-flex shrink-0 select-none items-center justify-center overflow-hidden font-medium tabular-nums transition-[box-shadow,color,opacity] duration-200 before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:bg-ink before:opacity-0 before:transition-opacity before:duration-150 disabled:pointer-events-none disabled:opacity-[0.45] ${focusRing} ${
          vertical ? "min-w-12 flex-col gap-0.5 rounded-control-lg px-2.5 py-2 text-label leading-[18px]" : "h-9 gap-1.5 rounded-full ps-3 pe-3.5 text-body leading-5"
        } ${
          on
            ? "text-on-contrast shadow-[0_0_0_1px_var(--kiln-signal-ink)]"
            : "bg-panel text-ink shadow-[0_0_0_1px_var(--kiln-line-soft)] hover:before:opacity-[0.04] dark:bg-transparent dark:shadow-[0_0_0_1px_var(--kiln-line)]"
        } ${className}`}
      >
        {buttonSkin?.layer}
        {/* The fill: rises from the bottom on a vote and drains back down. */}
        <motion.span
          aria-hidden
          className="absolute inset-0 -z-10 bg-signal-ink"
          initial={false}
          animate={{ clipPath: on ? "inset(0% 0 0 0)" : "inset(100% 0 0 0)" }}
          transition={reduce ? { duration: 0 } : on ? RISE : DRAIN}
        />
        <span aria-hidden className="relative inline-flex size-[18px] shrink-0 overflow-hidden">
          <AnimatePresence initial={false} custom={swap}>
            <motion.span
              key={turnedOn + turnedOff}
              custom={swap}
              variants={ARROW}
              initial="enter"
              animate="center"
              exit="exit"
              transition={reduce ? { duration: 0 } : microActionsSpring}
              className="absolute inset-0 inline-flex"
            >
              <ArrowBigUp className={`size-[18px] ${on ? "fill-current" : ""}`} strokeWidth={1.75} />
            </motion.span>
          </AnimatePresence>
        </span>
        <MicroActionsRoll text={formatCount(total)} direction={on ? "up" : "down"} align="end" reduce={reduce} />
        <span id={countId} hidden>
          {describeCount(total)}
        </span>
      </motion.button>
    </span>
  );
}
