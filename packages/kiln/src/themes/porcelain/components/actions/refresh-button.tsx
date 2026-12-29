/*!
 * Kiln · Porcelain · Refresh button
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/refresh-button.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens instead of shadcn colours (the accent wash once updated); Kiln's sizes, an outline or ghost
 * look, the family's press, springs and task round; the label rolls with Kiln's own label roll; Updated is announced;
 * presses are ignored while it works (aria-disabled); label props instead of a messages object; no sounds.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useEffect, useRef, useState, type ComponentProps } from "react";
import { AnimatePresence, animate, motion, useMotionValue, type AnimationPlaybackControls } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings } from "../../../../core/motion.js";
import { MicroActionsRoll, microActionsEaseIn, microActionsSpring, microActionsTap, useMicroActionsAnnounce, useMicroActionsTask, type MicroActionsTaskPhase } from "../../../../core/micro-actions.js";

export type RefreshButtonSize = "sm" | "md" | "lg";
/** Ready, working, or showing that it worked. */
export type RefreshButtonStatus = MicroActionsTaskPhase;
export type RefreshButtonVariant = "outline" | "ghost";

type NativeButton = Omit<ComponentProps<"button">, "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface RefreshButtonProps extends NativeButton {
  /** Refreshes. Return a promise to keep spinning until it settles, e.g. `() => refetch()`. If it rejects, the button is ready again at once. */
  onRefresh?: () => unknown;
  /** The word before refreshing, e.g. "Sync". */
  label?: string;
  /** The word while it works, e.g. "Syncing". */
  refreshingLabel?: string;
  /** The word once done, also announced, e.g. "Up to date". */
  updatedLabel?: string;
  /** Outline for a button on its own, ghost for a toolbar. */
  variant?: RefreshButtonVariant;
  /** 32, 36 or 40 px tall. */
  /** The phase, when the parent controls it: "busy" while its own request runs, "done" when it worked, "idle" again
   *  when it failed. Without it the button runs its own round from `onRefresh`. */
  status?: RefreshButtonStatus;
  /** Called with each phase the button moves to. */
  onStatusChange?: (status: RefreshButtonStatus) => void;
  size?: RefreshButtonSize;
}

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

const SIZES: Record<RefreshButtonSize, string> = {
  sm: "h-8 gap-1.5 px-3 text-label leading-[18px]",
  md: "h-9 gap-2 px-3.5 text-body leading-5",
  lg: "h-10 gap-2 px-4 text-body-lg leading-5",
};

// Hover tints a ::before layer under the content, so each fill keeps its own colour.
const LOOKS: Record<RefreshButtonVariant, { rest: string; busy: string; done: string }> = {
  outline: {
    rest: "bg-panel text-ink shadow-[0_0_0_1px_var(--kiln-line-soft)] hover:before:opacity-[0.04] dark:bg-transparent dark:shadow-[0_0_0_1px_var(--kiln-line)]",
    busy: "bg-panel text-ink-muted shadow-[0_0_0_1px_var(--kiln-line-soft)] dark:bg-transparent dark:shadow-[0_0_0_1px_var(--kiln-line)]",
    done: "bg-signal-wash text-signal-ink shadow-[0_0_0_1px_color-mix(in_srgb,var(--kiln-signal)_30%,transparent)]",
  },
  ghost: { rest: "text-ink hover:before:opacity-[0.06]", busy: "text-ink-muted", done: "text-signal-ink" },
};

// Spins at least this long, so a quick refresh still reads as one; Updated holds this long.
const REFRESHING_MS = 1100;
const UPDATED_MS = 1600;

const EXIT = { duration: 0.14, ease: easings.out } as const;
const FADE = { duration: 0.16, ease: easings.out } as const;
const DRAW = { duration: 0.28, ease: easings.out, delay: 0.06 } as const;
// A short pull back before it goes, like winding a cord.
const WIND = { angle: -40, duration: 0.18 } as const;
// The first turn speeds up from rest; after that it turns evenly.
const SPIN_UP = { duration: 0.5, ease: microActionsEaseIn } as const;
const TURN_SECONDS = 0.6;
// The spin coasts to a stop and lands upright.
const SETTLE = { duration: 0.65, ease: easings.out } as const;
// While it works the arc breathes, long and short, like a spinner.
const BREATHE = { duration: 1.1, ease: easings.inOut, repeat: Infinity } as const;

/**
 * A refresh that finishes cleanly. Pressing winds the arrows back, then they spin up from rest; while it works the
 * arrowhead tucks away and the arc breathes like a spinner. On finish the spin coasts to land upright and the arrowhead
 * clicks back in, then a check takes over as the label rolls to Updated. With reduced motion only the words change.
 */
export function RefreshButton({
  onRefresh,
  label = "Refresh",
  refreshingLabel = "Refreshing",
  updatedLabel = "Updated",
  variant = "outline",
  size = "md",
  status,
  onStatusChange,
  type = "button",
  disabled,
  onClick,
  className = "",
  ...rest
}: RefreshButtonProps) {
  const buttonSkin = useSkin("button", variant, disabled);
  const reduce = useReduceMotion();
  const [said, say] = useMicroActionsAnnounce();
  const { phase, run } = useMicroActionsTask({ minBusy: REFRESHING_MS, doneFor: UPDATED_MS, status, onStatusChange, onDone: () => say(updatedLabel) });

  const [settling, setSettling] = useState(false);
  const settlingNow = useRef(false);
  const rotate = useMotionValue(0);
  const spin = useRef<AnimationPlaybackControls | null>(null);
  const look = LOOKS[variant];

  // Driven from the phase, so a parent render never restarts the spin.
  useEffect(() => {
    if (phase === "idle") rotate.set(0);
    if (phase !== "busy" || reduce) return;
    let cancelled = false;
    const stop = () => cancelled || settlingNow.current;
    void (async () => {
      spin.current = animate(rotate, WIND.angle, { duration: WIND.duration, ease: easings.out });
      await spin.current.finished;
      if (stop()) return;
      spin.current = animate(rotate, 360, SPIN_UP);
      await spin.current.finished;
      if (stop()) return;
      spin.current = animate(rotate, [360, 720], { duration: TURN_SECONDS, ease: "linear", repeat: Infinity });
    })();
    return () => {
      cancelled = true;
      spin.current?.stop();
    };
  }, [phase, reduce, rotate]);

  // Between the work and Updated: coast at least half a turn more, so the stop always reads as coasting.
  const settle = async () => {
    if (reduce) return;
    settlingNow.current = true;
    setSettling(true);
    spin.current?.stop();
    await animate(rotate, Math.ceil((rotate.get() + 180) / 360) * 360, SETTLE);
    settlingNow.current = false;
    setSettling(false);
  };

  const working = phase === "busy" && !settling && !reduce;
  const word = phase === "idle" ? label : phase === "done" ? updatedLabel : refreshingLabel;

  return (
    <span className="relative inline-flex shrink-0">
      <motion.button
        {...buttonSkin?.host}
        {...rest}
        type={type}
        disabled={disabled}
        aria-busy={phase === "busy" || undefined}
        aria-disabled={phase !== "idle" || undefined}
        data-state={phase === "busy" ? "refreshing" : phase === "done" ? "updated" : "idle"}
        whileTap={microActionsTap(reduce, disabled || phase !== "idle")}
        transition={microActionsSpring}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented || phase !== "idle") return;
          void run(onRefresh, settle);
        }}
        className={`relative isolate inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-full font-medium transition-[background-color,box-shadow,color,opacity] duration-200 before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:bg-ink before:opacity-0 before:transition-opacity before:duration-150 disabled:pointer-events-none disabled:opacity-[0.45] ${focusRing} ${SIZES[size]} ${
          phase === "idle" ? look.rest : phase === "done" ? look.done : look.busy
        } ${className}`}
      >
        {buttonSkin?.layer}
        <span aria-hidden className="relative inline-flex size-4 shrink-0">
          <AnimatePresence initial={false}>
            {phase === "done" ? (
              <motion.svg
                key="updated"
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
            ) : (
              <motion.svg
                key="arrows"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="absolute inset-0 size-4"
                style={{ rotate }}
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.6, transition: EXIT }}
                transition={reduce ? FADE : { scale: microActionsSpring, opacity: FADE }}
              >
                <motion.path
                  d="M21 12a9 9 0 1 1-2.64-6.36L21 8"
                  initial={false}
                  animate={working ? { pathLength: [0.9, 0.3, 0.9] } : { pathLength: 1 }}
                  transition={working ? { ...BREATHE, delay: WIND.duration } : { duration: 0.3, ease: easings.out }}
                />
                {/* The arrowhead tucks away while it spins and clicks back in at the end. */}
                <motion.path
                  d="M21 3v5h-5"
                  style={{ transformBox: "fill-box", originX: 1, originY: 1 }}
                  initial={false}
                  animate={working ? { opacity: 0, scale: 0.4 } : { opacity: 1, scale: 1 }}
                  transition={working ? { duration: 0.14, ease: microActionsEaseIn, delay: WIND.duration } : { scale: { ...microActionsSpring, delay: 0.3 }, opacity: { ...FADE, delay: 0.3 } }}
                />
              </motion.svg>
            )}
          </AnimatePresence>
        </span>
        <MicroActionsRoll text={word} reserve={[label, refreshingLabel, updatedLabel]} reduce={reduce} speak />
      </motion.button>
      <span className="sr-only" role="status" aria-live="polite">
        {said}
      </span>
    </span>
  );
}
