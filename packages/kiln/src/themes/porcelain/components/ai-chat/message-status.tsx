/*!
 * Kiln · Porcelain · Message status
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/message-status.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens instead of shadcn colours (Read takes the accent ink); the halo between the two badges takes
 * `--message-status-halo` (the panel by default), so it matches a bubble; the word rolls with Kiln's label roll instead
 * of beUI's TextMorph; Kiln's motion tokens and reduced-motion hook (the badges land in place); `labels` for other words.
 */
"use client";

import type { ComponentProps } from "react";
import { motion } from "motion/react";
import { easings, springs } from "../../../../core/motion.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { MicroActionsRoll } from "../../../../core/micro-actions.js";

export type MessageStatusValue = "sending" | "sent" | "delivered" | "read";

export interface MessageStatusProps extends Omit<ComponentProps<"span">, "children"> {
  /** The delivery stage, e.g. "delivered". Moving forward animates the badges to the next stage. */
  status: MessageStatusValue;
  /** Shows the stage as a word after the badges, e.g. "Delivered". Without it the badges are an image named for it. */
  showLabel?: boolean;
  /** Other words for the stages, e.g. `{ read: "Seen" }`. */
  labels?: Partial<Record<MessageStatusValue, string>>;
}

export const MESSAGE_STATUS_LABELS: Record<MessageStatusValue, string> = { sending: "Sending", sent: "Sent", delivered: "Delivered", read: "Read" };

const FADE = { duration: 0.16, ease: easings.out } as const;
const QUICK_OUT = { duration: 0.12, ease: [0.55, 0, 1, 0.45] } as const;
// While it sends the ring creeps toward full and never quite gets there.
const PROGRESS = { duration: 2.4, ease: easings.out } as const;
// On send the ring closes, then the badge fills and the check draws.
const CLOSE = { duration: 0.18, ease: easings.out } as const;
const FILL = { ...springs.snap, delay: 0.14 } as const;
const DRAW = { duration: 0.24, ease: easings.out, delay: 0.24 } as const;
const POP = { duration: 0.34, ease: easings.out } as const;
// For Read the colour lands on the back badge first, then the front.
const READ_STAGGER = 0.1;
const INSTANT = { duration: 0 } as const;

// Two 20 px badges overlap by half when delivered.
const WIDTH = 30;
const CENTER = 5;
const FRONT = 10;
const CHECK = "M6.4 10.3l2.4 2.4 4.8-5";

/** One round badge: an optional progress ring, then a filled disc with a check. */
function Tick({ filled, ring, progress, read, delay, reduce }: { filled: boolean; ring: boolean; progress: number; read: boolean; delay: number; reduce: boolean }) {
  return (
    <motion.svg
      viewBox="0 0 20 20"
      fill="none"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={`size-5 overflow-visible transition-colors duration-300 ${read ? "text-signal-ink" : "text-ink-muted"}`}
      style={{ transitionDelay: read ? `${delay}s` : "0s" }}
      initial={false}
      animate={read && !reduce ? { scale: [1, 1.16, 1] } : { scale: 1 }}
      transition={read ? { ...POP, delay } : FADE}
    >
      {ring && (
        <>
          <motion.circle cx="10" cy="10" r="8" stroke="currentColor" initial={false} animate={{ opacity: filled ? 0 : 0.25 }} transition={FADE} />
          <motion.circle
            cx="10"
            cy="10"
            r="8"
            stroke="currentColor"
            transform="rotate(-90 10 10)"
            initial={{ pathLength: 0 }}
            // Each new send restarts the ring from empty.
            animate={{ pathLength: progress === 1 ? 1 : reduce ? progress : [0, progress] }}
            transition={reduce ? INSTANT : progress === 1 ? CLOSE : PROGRESS}
          />
        </>
      )}
      <motion.g
        style={{ transformBox: "fill-box", originX: 0.5, originY: 0.5 }}
        initial={false}
        animate={{ scale: filled || reduce ? 1 : 0, opacity: filled ? 1 : 0 }}
        transition={filled ? { scale: reduce ? INSTANT : FILL, opacity: { ...FADE, delay: reduce ? 0 : 0.14 } } : QUICK_OUT}
      >
        {/* A halo in the surface colour, so overlapping badges read as a stack. */}
        <circle cx="10" cy="10" r="11.5" style={{ fill: "var(--message-status-halo, var(--kiln-panel))" }} />
        <circle cx="10" cy="10" r="9.5" fill="currentColor" />
        <motion.path
          d={CHECK}
          style={{ stroke: "var(--message-status-halo, var(--kiln-panel))" }}
          initial={false}
          animate={{ pathLength: filled ? 1 : 0 }}
          transition={reduce ? INSTANT : filled ? DRAW : QUICK_OUT}
        />
      </motion.g>
    </motion.svg>
  );
}

/**
 * The delivery state of a sent message as round badges: a ring fills while it sends, then closes into a filled badge
 * with a check for Sent; a second badge slides out from behind it for Delivered; and both take the accent, one after the
 * other, when it is read. Set `--message-status-halo` to the bubble's colour when it sits on one.
 */
export function MessageStatus({ status, showLabel = false, labels, className = "", ...rest }: MessageStatusProps) {
  const reduce = useReduceMotion();
  const sending = status === "sending";
  const read = status === "read";
  const double = status === "delivered" || read;
  const word = labels?.[status] ?? MESSAGE_STATUS_LABELS[status];

  const icon = (
    <span aria-hidden className="relative inline-flex h-5 shrink-0" style={{ width: WIDTH }}>
      {/* The back badge: tucked behind the front one until delivered. */}
      <motion.span
        className="absolute left-0 top-0"
        initial={false}
        animate={double ? { x: 0, scale: 1, opacity: 1 } : { x: reduce ? 0 : CENTER, scale: reduce ? 1 : 0.6, opacity: 0 }}
        transition={double ? (reduce ? FADE : { ...springs.glide, opacity: FADE }) : QUICK_OUT}
      >
        <Tick filled ring={false} progress={1} read={read} delay={0} reduce={reduce} />
      </motion.span>
      {/* The front badge: centred alone, it moves aside for the second. */}
      <motion.span className="absolute left-0 top-0" initial={false} animate={{ x: double ? FRONT : CENTER }} transition={reduce ? INSTANT : springs.glide}>
        <Tick filled={!sending} ring progress={sending ? 0.85 : 1} read={read} delay={READ_STAGGER} reduce={reduce} />
      </motion.span>
    </span>
  );
  const box = `inline-flex items-center gap-1 text-caption leading-4 transition-colors duration-300 ${read ? "text-signal-ink" : "text-ink-muted"} ${className}`;

  return showLabel ? (
    <span {...rest} data-status={status} className={box}>
      {icon}
      <MicroActionsRoll text={word} reduce={reduce} speak />
    </span>
  ) : (
    <span {...rest} role="img" aria-label={rest["aria-label"] ?? word} data-status={status} className={box}>
      {icon}
    </span>
  );
}
