/*!
 * Kiln · Porcelain · Resend button
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/resend-button.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens instead of shadcn colours (the charge is an accent tint over the inset well, the ready
 * button the primary fill, Code sent the accent wash as in Send); Kiln's sizes and the family's press, springs and
 * label roll; label props instead of a messages object; no sounds.
 */
"use client";

import { useEffect, useId, useRef, useState, type ComponentProps } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, LoaderCircle, RotateCw } from "lucide-react";
import { fillLabel } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings, springs } from "../../../../core/motion.js";
import {
  MicroActionsRoll,
  microActionsFormatCountdown,
  microActionsSpring,
  microActionsTap,
  useMicroActionsAnnounce,
  useMicroActionsTimers,
} from "../../../../core/micro-actions.js";

export type ResendButtonSize = "sm" | "md" | "lg";

type NativeButton = Omit<ComponentProps<"button">, "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface ResendButtonProps extends NativeButton {
  /** Length of the cooldown in seconds, e.g. 60. */
  seconds?: number;
  /** Sends the code again, e.g. `() => api.resendCode(email)`. Return a promise to show Sending until it settles; Code sent shows once it resolves, then the cooldown starts again. If it rejects, the button is ready again. */
  onResend?: () => unknown;
  /** Start in the cooldown, as right after the first code went out. Turn it off when nothing has been sent yet. */
  startOnMount?: boolean;
  /** Called once the cooldown ends and the button can be pressed, e.g. to show a hint. */
  onAvailable?: () => void;
  /** The button's name and its ready words, e.g. "Resend email". */
  label?: string;
  /** The words during the cooldown; {time} becomes the countdown, e.g. "Try again in {time}". */
  cooldownLabel?: string;
  /** The words while it sends, e.g. "Sending email". */
  sendingLabel?: string;
  /** The words once sent, also announced, e.g. "Email sent". */
  sentLabel?: string;
  /** Read with the button during the cooldown; {time} becomes the countdown, e.g. "You can ask again in {time}". */
  waitLabel?: string;
  /** Announced when the cooldown ends, e.g. "You can resend the email now". */
  availableLabel?: string;
  /** 32, 36 or 40 px tall. */
  size?: ResendButtonSize;
}

type Phase = "cooling" | "ready" | "sending" | "sent";

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

const SIZES: Record<ResendButtonSize, string> = {
  sm: "h-8 gap-1.5 px-3 text-label leading-[18px]",
  md: "h-9 gap-2 px-3.5 text-body leading-5",
  lg: "h-10 gap-2 px-4 text-body-lg leading-5",
};

// Checks the clock a few times a second, so a late timer never skips a digit.
const TICK_MS = 200;
// Sending shows at least this long; Code sent holds this long before the next cooldown starts.
const SENDING_MS = 500;
const SENT_MS = 1200;

const EXIT = { duration: 0.12, ease: easings.out } as const;
const FADE = { duration: 0.16, ease: easings.out } as const;
// The countdown growing in or out beside the words, as the pill resizes.
const RESIZE = { duration: 0.24, ease: easings.out } as const;
// A spinner turns evenly.
const SPIN = { duration: 0.8, ease: "linear", repeat: Infinity } as const;

// The charge, clipped from the right so the pill's own rounding stays.
const EMPTY = "inset(0 100% 0 0)";
const FULL = "inset(0 0% 0 0)";
const charged = (left: number) => `inset(0 ${Math.round(left * 100)}% 0 0)`;

const isThenable = (value: unknown): value is PromiseLike<unknown> => typeof value === "object" && value !== null && typeof (value as { then?: unknown }).then === "function";

/**
 * A resend-code button that is its own timer. During the cooldown an accent tint charges across the pill while the
 * seconds roll down. Fully charged, it turns into the primary button, the arrow spins a full turn and the words roll
 * to Resend code. Pressing shows a spinner while the code sends, pops a check with Code sent, then charges again.
 */
export function ResendButton({
  seconds = 30,
  onResend,
  startOnMount = true,
  onAvailable,
  label = "Resend code",
  cooldownLabel = "Resend in {time}",
  sendingLabel = "Sending",
  sentLabel = "Code sent",
  waitLabel = "Available in {time}",
  availableLabel = "You can resend the code now",
  size = "md",
  type = "button",
  disabled,
  onClick,
  "aria-describedby": describedBy,
  className = "",
  ...rest
}: ResendButtonProps) {
  const reduce = useReduceMotion();
  const descriptionId = useId();
  const { later } = useMicroActionsTimers();
  const [said, say] = useMicroActionsAnnounce();
  const [phase, setPhase] = useState<Phase>(startOnMount ? "cooling" : "ready");
  // The length of the running cooldown, fixed when it starts.
  const [total, setTotal] = useState(seconds);
  const [remaining, setRemaining] = useState(seconds);
  // Counts cooldowns, so each one remounts the charge and starts it empty.
  const [cycle, setCycle] = useState(0);

  // The latest callbacks and words, so the clock never restarts when they change.
  const latest = useRef({ onAvailable, availableLabel, say });
  useEffect(() => {
    latest.current = { onAvailable, availableLabel, say };
  });

  useEffect(() => {
    if (phase !== "cooling") return;
    const end = Date.now() + total * 1000;
    const id = setInterval(() => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setRemaining(left);
      if (left > 0) return;
      clearInterval(id);
      setPhase("ready");
      latest.current.say(latest.current.availableLabel);
      latest.current.onAvailable?.();
    }, TICK_MS);
    return () => clearInterval(id);
    // Every cooldown starts from another phase, so `phase` restarts the clock.
  }, [phase, total]);

  const startCooldown = () => {
    setTotal(seconds);
    setRemaining(seconds);
    setCycle((n) => n + 1);
    setPhase("cooling");
  };

  // Code sent holds a beat, then the next cooldown starts charging.
  const confirmSent = () => {
    setPhase("sent");
    say(sentLabel);
    later(startCooldown, SENT_MS);
  };

  const resend = async () => {
    const result = onResend?.();
    if (!isThenable(result)) return confirmSent();
    setPhase("sending");
    const started = Date.now();
    try {
      await result;
    } catch {
      setPhase("ready");
      return;
    }
    later(confirmSent, Math.max(0, SENDING_MS - (Date.now() - started)));
  };

  const ready = phase === "ready";
  const cooling = phase === "cooling";
  const [before, after = ""] = cooldownLabel.split("{time}");
  const time = microActionsFormatCountdown(remaining);
  const left = total > 0 ? remaining / total : 0;
  const words = cooling ? before! : phase === "sending" ? sendingLabel : phase === "sent" ? sentLabel : label;
  const swap = {
    initial: { opacity: 0, scale: reduce ? 1 : 0.5 },
    animate: { opacity: 1, scale: 1, transition: reduce ? FADE : microActionsSpring },
    exit: { opacity: 0, scale: reduce ? 1 : 0.5, transition: reduce ? { duration: 0 } : EXIT },
  };

  return (
    <span className="relative inline-flex shrink-0">
      <motion.button
        {...rest}
        type={type}
        disabled={disabled}
        aria-label={label}
        aria-disabled={!ready || undefined}
        aria-busy={phase === "sending" || undefined}
        aria-describedby={[describedBy, cooling ? descriptionId : null].filter(Boolean).join(" ") || undefined}
        data-state={phase}
        whileTap={microActionsTap(reduce, disabled || !ready)}
        transition={microActionsSpring}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented || !ready) return;
          void resend();
        }}
        className={`relative isolate inline-flex shrink-0 select-none items-center justify-center overflow-hidden whitespace-nowrap rounded-full font-medium tabular-nums transition-[box-shadow,color,opacity] duration-200 before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:opacity-0 before:transition-opacity before:duration-150 disabled:pointer-events-none disabled:opacity-[0.45] ${focusRing} ${SIZES[size]} ${
          cooling
            ? "cursor-not-allowed bg-inset text-ink-muted shadow-[0_0_0_1px_var(--kiln-line)]"
            : phase === "sent"
              ? "bg-signal-wash text-signal-ink shadow-[0_0_0_1px_color-mix(in_srgb,var(--kiln-signal)_30%,transparent)]"
              : `bg-[image:var(--kiln-button-primary-fill)] text-on-contrast shadow-button-primary before:bg-on-contrast ${ready ? "hover:before:opacity-[0.08]" : ""}`
        } ${className}`}
      >
        {/* The charge fills the pill left to right as the cooldown runs. Reduced motion steps it once a second. */}
        <AnimatePresence initial={false}>
          {cooling && (
            <motion.span
              key={cycle}
              aria-hidden
              className="pointer-events-none absolute inset-0 -z-10 bg-signal/18"
              initial={{ clipPath: reduce ? charged(1) : EMPTY, opacity: 1 }}
              animate={{ clipPath: reduce ? charged(left) : FULL, opacity: 1 }}
              exit={{ opacity: 0, transition: reduce ? { duration: 0 } : FADE }}
              transition={reduce ? { duration: 0 } : { duration: total, ease: "linear" }}
            />
          )}
        </AnimatePresence>

        {/* Arrow, spinner and check trade places in one slot. The arrow stays mounted from cooldown to ready, so it can wake. */}
        <span aria-hidden className="relative size-4 shrink-0">
          <AnimatePresence initial={false}>
            {cooling || ready ? (
              <motion.span
                key="arrow"
                className="absolute inset-0"
                initial={swap.initial}
                animate={{
                  opacity: ready ? 1 : 0.6,
                  scale: 1,
                  rotate: ready && !reduce ? 360 : 0,
                  transition: { default: reduce ? FADE : microActionsSpring, rotate: ready ? springs.wobble : { duration: 0 } },
                }}
                exit={swap.exit}
              >
                <RotateCw className="size-4" strokeWidth={2} />
              </motion.span>
            ) : phase === "sending" ? (
              <motion.span key="spinner" className="absolute inset-0" {...swap}>
                <motion.span className="block size-4" animate={reduce ? { rotate: 0 } : { rotate: 360 }} transition={reduce ? { duration: 0 } : SPIN}>
                  <LoaderCircle className="size-4" strokeWidth={2} />
                </motion.span>
              </motion.span>
            ) : (
              <motion.span
                key="check"
                className="absolute inset-0"
                initial={reduce ? swap.initial : { opacity: 0, scale: 0.3, rotate: -45 }}
                animate={reduce ? swap.animate : { opacity: 1, scale: 1, rotate: 0, transition: { default: springs.wobble, opacity: FADE } }}
                exit={swap.exit}
              >
                <Check className="size-4" strokeWidth={2.5} />
              </motion.span>
            )}
          </AnimatePresence>
        </span>

        {/* The pill fits the words: they roll and resize, and the countdown grows in and out beside them. */}
        <span aria-hidden className="relative inline-flex items-baseline whitespace-pre">
          <MicroActionsRoll text={words} reduce={reduce} />
          <AnimatePresence initial={false}>
            {cooling && (
              <motion.span
                key="time"
                className="inline-flex items-baseline overflow-hidden text-ink"
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: "auto", opacity: 1, transition: reduce ? { duration: 0 } : RESIZE }}
                exit={{ width: 0, opacity: 0, transition: reduce ? { duration: 0 } : RESIZE }}
              >
                <MicroActionsRoll text={time} direction="down" align="end" reduce={reduce} />
                {after}
              </motion.span>
            )}
          </AnimatePresence>
        </span>
        {cooling && (
          <span id={descriptionId} hidden>
            {fillLabel(waitLabel, { time })}
          </span>
        )}
      </motion.button>
      {/* Speaks when the button wakes and when a code is sent, never on each second. */}
      <span className="sr-only" role="status" aria-live="polite">
        {said}
      </span>
    </span>
  );
}
