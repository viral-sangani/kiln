/*!
 * Kiln · Porcelain · Send button
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/send-button.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens instead of shadcn colours (the primary fill, then the accent wash once sent); Kiln's sizes,
 * the family's press, springs and task round; the label rolls with Kiln's own label roll; Sent is announced; presses
 * are ignored while it sends (aria-disabled); label props instead of a messages object; no sounds.
 */
"use client";

import { useState, type ComponentProps } from "react";
import { AnimatePresence, motion, type Transition } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings } from "../../../../core/motion.js";
import { MicroActionsRoll, microActionsEaseIn, microActionsSpring, microActionsTap, useMicroActionsAnnounce, useMicroActionsTask, type MicroActionsTaskPhase } from "../../../../core/micro-actions.js";

export type SendButtonSize = "sm" | "md" | "lg";
/** Ready, working, or showing that it worked. */
export type SendButtonStatus = MicroActionsTaskPhase;

type NativeButton = Omit<ComponentProps<"button">, "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface SendButtonProps extends NativeButton {
  /** Sends. Return a promise to keep Sending up until it settles, e.g. `() => api.sendInvite(email)`. If it rejects, the button is ready again at once. */
  onSend?: () => unknown;
  /** The word before sending, e.g. "Send invite". */
  label?: string;
  /** The word while it sends, e.g. "Sending invite". */
  sendingLabel?: string;
  /** The word once sent, also announced, e.g. "Invite sent". */
  sentLabel?: string;
  /** 32, 36 or 40 px tall. */
  /** The phase, when the parent controls it: "busy" while its own request runs, "done" when it worked, "idle" again
   *  when it failed. Without it the button runs its own round from `onSend`. */
  status?: SendButtonStatus;
  /** Called with each phase the button moves to. */
  onStatusChange?: (status: SendButtonStatus) => void;
  size?: SendButtonSize;
}

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

const SIZES: Record<SendButtonSize, string> = {
  sm: "h-8 gap-1.5 px-3 text-label leading-[18px]",
  md: "h-9 gap-2 px-3.5 text-body leading-5",
  lg: "h-10 gap-2 px-4 text-body-lg leading-5",
};

// Sending shows at least this long, so the flight always reads; Sent holds this long.
const SENDING_MS = 1000;
const SENT_MS = 1800;

const EXIT = { duration: 0.14, ease: easings.out } as const;
const FADE = { duration: 0.16, ease: easings.out } as const;
const DRAW = { duration: 0.28, ease: easings.out, delay: 0.08 } as const;
// A short wind-up back and down, then away, accelerating like a throw.
const LAUNCH: Transition = { duration: 0.55, times: [0, 0.22, 1], ease: [easings.out, microActionsEaseIn] };
// The contrail starts as the plane leaves the wind-up, then erases from its tail.
const TRAIL: Transition = { duration: 0.8, times: [0, 0.5, 1], ease: [microActionsEaseIn, easings.out], delay: 0.14 };
// The dots bounce in a wave while it sends.
const BOUNCE: Transition = { duration: 0.6, ease: easings.inOut, repeat: Infinity, repeatDelay: 0.1 };

/**
 * A send you can watch go. The paper plane winds up and takes off through the top right of the pill, drawing a
 * contrail that erases from its tail; three dots bounce while it sends; a check pops in for Sent; then the plane flies
 * back in from the bottom left, as if it had looped around. With reduced motion the faces simply swap.
 */
export function SendButton({
  onSend,
  label = "Send",
  sendingLabel = "Sending",
  sentLabel = "Sent",
  size = "md",
  status,
  onStatusChange,
  type = "button",
  disabled,
  onClick,
  className = "",
  ...rest
}: SendButtonProps) {
  const reduce = useReduceMotion();
  const [said, say] = useMicroActionsAnnounce();
  const { phase, run } = useMicroActionsTask({ minBusy: SENDING_MS, doneFor: SENT_MS, status, onStatusChange, onDone: () => say(sentLabel) });
  // Counts sends, so each one replays the contrail.
  const [flights, setFlights] = useState(0);
  const idle = phase === "idle";

  return (
    <span className="relative inline-flex shrink-0">
      <motion.button
        {...rest}
        type={type}
        disabled={disabled}
        aria-busy={phase === "busy" || undefined}
        aria-disabled={!idle || undefined}
        data-state={phase === "busy" ? "sending" : phase === "done" ? "sent" : "idle"}
        whileTap={microActionsTap(reduce, disabled || !idle)}
        transition={microActionsSpring}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented || !idle) return;
          setFlights((n) => n + 1);
          void run(onSend);
        }}
        className={`relative isolate inline-flex shrink-0 select-none items-center justify-center overflow-hidden whitespace-nowrap rounded-full font-medium transition-[box-shadow,color,opacity] duration-200 before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:opacity-0 before:transition-opacity before:duration-150 disabled:pointer-events-none disabled:opacity-[0.45] ${focusRing} ${SIZES[size]} ${
          phase === "done"
            ? "bg-signal-wash text-signal-ink shadow-[0_0_0_1px_color-mix(in_srgb,var(--kiln-signal)_30%,transparent)]"
            : `bg-[image:var(--kiln-button-primary-fill)] text-on-contrast shadow-button-primary before:bg-on-contrast ${idle ? "hover:before:opacity-[0.08]" : ""}`
        } ${className}`}
      >
        <span aria-hidden className="relative inline-flex size-4 shrink-0">
          {/* The contrail, from the plane's tail up and out of the pill. */}
          {flights > 0 && !reduce && (
            <svg
              key={flights}
              viewBox="0 0 40 40"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              strokeLinecap="round"
              className="pointer-events-none absolute left-1/2 top-1/2 size-10 -translate-x-1/2 -translate-y-1/2 overflow-visible"
            >
              <motion.path
                d="M14 26 Q 22 22 40 4"
                initial={{ pathLength: 0, pathOffset: 0, opacity: 0.5 }}
                animate={{ pathLength: [0, 1, 1], pathOffset: [0, 0, 1], opacity: [0.5, 0.5, 0] }}
                transition={TRAIL}
              />
            </svg>
          )}
          <AnimatePresence initial={false}>
            {idle ? (
              <motion.svg
                key="plane"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="absolute inset-0 size-4"
                // Comes back in from the bottom left, as if it looped around.
                initial={reduce ? { opacity: 0 } : { x: -18, y: 18, opacity: 0 }}
                animate={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
                exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { x: [0, -2, 30], y: [0, 2, -30], rotate: [0, -12, 0], opacity: [1, 1, 0], transition: LAUNCH }}
                transition={reduce ? FADE : { ...microActionsSpring, opacity: FADE }}
              >
                <path d="M21 3L10.5 13.5" />
                <path d="M21 3l-6.5 18-4-7.5L3 9.5 21 3z" />
              </motion.svg>
            ) : phase === "busy" ? (
              <motion.span
                key="dots"
                className="absolute inset-0 flex items-center justify-center gap-[2px]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: reduce ? { duration: 0 } : EXIT }}
                // Waits for the plane to clear the pill.
                transition={{ ...FADE, delay: reduce ? 0 : 0.32 }}
              >
                {[0, 1, 2].map((dot) => (
                  <motion.span
                    key={dot}
                    className="size-[3px] rounded-full bg-current"
                    animate={reduce ? undefined : { y: [0, -3, 0] }}
                    transition={{ ...BOUNCE, delay: 0.32 + dot * 0.12 }}
                  />
                ))}
              </motion.span>
            ) : (
              <motion.svg
                key="check"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.25}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="absolute inset-0 size-4"
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.6, transition: EXIT }}
                transition={reduce ? FADE : { scale: microActionsSpring, opacity: FADE }}
              >
                <motion.path d="M4.5 12.5l5 5L19.5 7" initial={{ pathLength: reduce ? 1 : 0 }} animate={{ pathLength: 1 }} transition={reduce ? { duration: 0 } : DRAW} />
              </motion.svg>
            )}
          </AnimatePresence>
        </span>
        <MicroActionsRoll text={idle ? label : phase === "busy" ? sendingLabel : sentLabel} reserve={[label, sendingLabel, sentLabel]} reduce={reduce} speak />
      </motion.button>
      <span className="sr-only" role="status" aria-live="polite">
        {said}
      </span>
    </span>
  );
}
