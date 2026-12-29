/*!
 * Kiln · Porcelain · Clap button
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/clap-button.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens instead of shadcn colours (the streak bubble is the inverse fill, as a tooltip is); Kiln's
 * sizes, an outline or ghost look, the family's press and springs; counts roll with Kiln's own label roll; the total is
 * the button's description so its name stays steady, and reaching the cap is announced once; no sounds.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps } from "react";
import { AnimatePresence, motion, useAnimate, type Transition } from "motion/react";
import { Hand } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { fillLabel } from "../../../../core/controls.js";
import { MicroActionsRoll, microActionsFormatCount, microActionsSpring, microActionsTap, useMicroActionsAnnounce } from "../../../../core/micro-actions.js";

export type ClapButtonSize = "sm" | "md" | "lg";
export type ClapButtonVariant = "outline" | "ghost";

type NativeButton = Omit<ComponentProps<"button">, "children" | "onChange" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface ClapButtonProps extends NativeButton {
  /** Claps from everyone, the viewer's included, for controlled use, e.g. `count={post.claps}`. */
  count?: number;
  /** Claps from everyone it starts with when uncontrolled, e.g. 1204. */
  defaultCount?: number;
  /** Called with the new total after each clap, e.g. `setCount`. */
  onCountChange?: (count: number) => void;
  /** Claps from this viewer, for controlled use, e.g. `claps={post.myClaps}`. */
  claps?: number;
  /** Claps from this viewer it starts with when uncontrolled. */
  defaultClaps?: number;
  /** Called with the viewer's new clap count after each clap, e.g. `(claps) => saveClaps(post.id, claps)`. */
  onClapsChange?: (claps: number) => void;
  /** Most claps one viewer can give; at the cap a press shakes the hands instead, e.g. 50. */
  maxClaps?: number;
  /** The locale numbers are written in, e.g. "de-DE". Default "en-US", so a page built on a server matches. */
  locale?: string;
  /** Turns the total into text, e.g. `(n) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n))`. Default: 1,284. */
  formatCount?: (count: number) => string;
  /** Reads the claps to screen readers as the button's description, e.g. `(count, mine) => `${count} claps, ${mine} yours``. */
  describeCount?: (count: number, claps: number) => string;
  /** Announced once when the viewer reaches the cap, e.g. `(max) => `That’s the most you can give: ${max}``. */
  maxLabel?: (max: number) => string;
  /** Outline for a button on its own, ghost for a row of post actions. */
  variant?: ClapButtonVariant;
  /** The words it writes itself, to translate them, e.g. `{ clap: "Applaudieren", max: "Mehr geht nicht: {max}" }`. */
  labels?: Partial<ClapButtonLabels>;
  /** 32, 36 or 40 px tall. */
  size?: ClapButtonSize;
  /** The button's name, e.g. "Clap for this story". */
  "aria-label"?: string;
}

/** Every word Clap button writes itself. */
export interface ClapButtonLabels {
  /** The button's name when there is no `aria-label`: "Clap". */
  clap: string;
  /** The claps, as the button's description; gets the numbers and how they are written: "1,284 claps, 3 from you". */
  count: (total: number, mine: number, totalText: string, mineText: string) => string;
  /** Announced once at the cap; `{max}` is the cap: "You’ve given the most claps you can, {max}". */
  max: string;
}

const DEFAULT_LABELS: ClapButtonLabels = {
  clap: "Clap",
  count: (total, mine, totalText, mineText) => `${totalText} ${total === 1 ? "clap" : "claps"}${mine > 0 ? `, ${mineText} from you` : ""}`,
  max: "You’ve given the most claps you can, {max}",
};

type Bubble = { kind: "streak"; value: number } | { kind: "max" };

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

const SIZES: Record<ClapButtonSize, string> = {
  sm: "h-8 gap-1.5 px-3 text-label leading-[18px]",
  md: "h-9 gap-1.5 px-3.5 text-body leading-5",
  lg: "h-10 gap-2 px-4 text-body-lg leading-5",
};

// Hover tints a ::before layer under the content, so each fill keeps its own colour.
const LOOKS: Record<ClapButtonVariant, { rest: string; on: string }> = {
  outline: {
    rest: "bg-panel text-ink-muted shadow-[0_0_0_1px_var(--kiln-line-soft)] hover:text-ink hover:before:opacity-[0.04] dark:bg-transparent dark:shadow-[0_0_0_1px_var(--kiln-line)]",
    on: "bg-signal-wash text-signal-ink shadow-[0_0_0_1px_color-mix(in_srgb,var(--kiln-signal)_30%,transparent)] hover:before:opacity-[0.04]",
  },
  ghost: { rest: "text-ink-muted hover:text-ink hover:before:opacity-[0.06]", on: "text-signal-ink hover:before:opacity-[0.06]" },
};

// The bubble stays up this long after the last clap (ms).
const STREAK_IDLE = 1000;
// Holding the button claps on its own after this delay, then at a steady rate (ms). Long enough that a slow tap never repeats.
const HOLD_DELAY = 380;
const HOLD_RATE = 120;
// Five short lines fanning upward from the hands, in degrees from straight up.
const RAYS = [-64, -32, 0, 32, 64];

// A deliberate beat, a little longer than plain press feedback, so quick taps still read as separate claps.
const POP = { duration: 0.26, ease: easings.out } as const;
// Each hand swings in until the fingertips meet, then springs back: fast in, slower out, like a real clap.
const SMACK: Transition = { duration: 0.24, ease: easings.out, times: [0, 0.3, 1] };
const SWING = 14;
const CLOSE = 1.8;
const KICK: Transition = { duration: 0.22, ease: easings.out, times: [0, 0.35, 1] };
const SHAKE = { duration: 0.32, ease: easings.out } as const;
const RAY = { duration: 0.36, ease: easings.out } as const;
const BUBBLE_IN = { duration: 0.24, ease: easings.out } as const;
const BUBBLE_OUT = { duration: 0.16, ease: easings.out } as const;

/**
 * A clap button with a running total. Each tap pops the hands, fans out a few lines and floats a +N bubble with this
 * streak's claps while the total rolls up. Holding the button claps at a steady rate. At the cap the hands shake and the
 * bubble shows the cap instead. With reduced motion only the numbers change.
 */
export function ClapButton({
  count,
  defaultCount = 0,
  onCountChange,
  claps,
  defaultClaps = 0,
  onClapsChange,
  maxClaps = 50,
  locale = "en-US",
  formatCount = (n: number) => microActionsFormatCount(n, locale),
  labels,
  describeCount: describeCountProp,
  maxLabel: maxLabelProp,
  variant = "outline",
  size = "md",
  "aria-label": ariaLabelProp,
  "aria-describedby": describedBy,
  type = "button",
  disabled,
  onClick,
  onPointerDown,
  onPointerUp,
  onPointerLeave,
  onPointerCancel,
  onContextMenu,
  className = "",
  ...rest
}: ClapButtonProps) {
  const buttonSkin = useSkin("button", variant, disabled);
  const t = { ...DEFAULT_LABELS, ...labels };
  const ariaLabel = ariaLabelProp ?? t.clap;
  const describeCount = describeCountProp ?? ((total: number, mine: number) => t.count(total, mine, microActionsFormatCount(total, locale), microActionsFormatCount(mine, locale)));
  const maxLabel = maxLabelProp ?? ((max: number) => fillLabel(t.max, { max: microActionsFormatCount(max, locale) }));
  const reduce = useReduceMotion();
  const [total, setTotal] = useControllableState(count, defaultCount, onCountChange);
  const [mine, setMine] = useControllableState(claps, defaultClaps, onClapsChange);
  const [bubble, setBubble] = useState<Bubble | null>(null);
  // Each clap gets its own burst of lines; 0 means none has played yet.
  const [burst, setBurst] = useState(0);
  const [said, say] = useMicroActionsAnnounce();
  const [scope, animate] = useAnimate<HTMLSpanElement>();
  const bubbleRef = useRef<HTMLSpanElement>(null);
  const descriptionId = useId();
  const s = LOOKS[variant];

  const streak = useRef(0);
  // What the bubble shows, for the timers: the cap is announced once per visit.
  const showing = useRef<Bubble["kind"] | null>(null);
  const idleTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const holdTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const holdLoop = useRef<ReturnType<typeof setInterval>>(undefined);
  // Set once a hold has clapped, so the click on release adds no extra clap.
  const held = useRef(false);

  // What the timers read: the latest values and props.
  const latest = useRef({ total, mine, maxClaps, reduce, maxLabel });
  useLayoutEffect(() => {
    latest.current = { total, mine, maxClaps, reduce, maxLabel };
  });

  const stopHold = () => {
    clearTimeout(holdTimer.current);
    clearInterval(holdLoop.current);
    holdTimer.current = undefined;
    holdLoop.current = undefined;
  };

  const clap = () => {
    const now = latest.current;
    clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => {
      streak.current = 0;
      showing.current = null;
      setBubble(null);
    }, STREAK_IDLE);

    if (now.mine >= now.maxClaps) {
      stopHold();
      if (showing.current !== "max") say(now.maxLabel(now.maxClaps));
      showing.current = "max";
      setBubble({ kind: "max" });
      if (!now.reduce && scope.current) animate(scope.current, { x: [0, -2.5, 2.5, -1.5, 1.5, 0], scale: 1, rotate: 0 }, SHAKE);
      return;
    }

    streak.current += 1;
    showing.current = "streak";
    setBubble({ kind: "streak", value: streak.current });
    if (!now.reduce) {
      setBurst((b) => b + 1);
      if (scope.current) {
        animate(scope.current, { scale: [1, 1.14, 1], rotate: [0, -6, 0], x: 0 }, POP);
        animate("[data-hand='left']", { rotate: [0, SWING, 0], x: [0, CLOSE, 0] }, SMACK);
        animate("[data-hand='right']", { rotate: [0, -SWING, 0], x: [0, -CLOSE, 0] }, SMACK);
      }
      // A kick on the bubble already up; a new bubble springs in on its own.
      if (streak.current > 1 && bubbleRef.current) animate(bubbleRef.current, { y: [0, -4, 0], scale: [1, 1.1, 1] }, KICK);
    }
    // Seen by a hold tick that lands before the next render.
    latest.current = { ...now, mine: now.mine + 1, total: now.total + 1 };
    setMine(now.mine + 1);
    setTotal(now.total + 1);
  };

  useEffect(
    () => () => {
      clearTimeout(idleTimer.current);
      clearTimeout(holdTimer.current);
      clearInterval(holdLoop.current);
    },
    [],
  );
  useEffect(() => {
    if (disabled) {
      clearTimeout(holdTimer.current);
      clearInterval(holdLoop.current);
    }
  }, [disabled]);

  const bubbleText = bubble === null ? "" : bubble.kind === "max" ? `${formatCount(maxClaps)} max` : `+${formatCount(bubble.value)}`;

  return (
    <span className="relative inline-flex shrink-0">
      <motion.button
        {...buttonSkin?.host}
        {...rest}
        type={type}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-describedby={[describedBy, descriptionId].filter(Boolean).join(" ")}
        data-state={mine > 0 ? "on" : "off"}
        whileTap={microActionsTap(reduce, disabled)}
        transition={microActionsSpring}
        onPointerDown={(event) => {
          onPointerDown?.(event);
          if (event.defaultPrevented || event.button !== 0) return;
          held.current = false;
          stopHold();
          holdTimer.current = setTimeout(() => {
            held.current = true;
            clap();
            holdLoop.current = setInterval(clap, HOLD_RATE);
          }, HOLD_DELAY);
        }}
        onPointerUp={(event) => {
          onPointerUp?.(event);
          stopHold();
        }}
        onPointerLeave={(event) => {
          onPointerLeave?.(event);
          stopHold();
        }}
        onPointerCancel={(event) => {
          onPointerCancel?.(event);
          stopHold();
        }}
        onContextMenu={(event) => {
          onContextMenu?.(event);
          // A long touch would otherwise open the context menu mid-hold.
          if (held.current || holdTimer.current !== undefined) event.preventDefault();
        }}
        onClick={(event) => {
          onClick?.(event);
          if (held.current) {
            held.current = false;
            return;
          }
          if (!event.defaultPrevented) clap();
        }}
        className={`relative isolate inline-flex shrink-0 touch-manipulation select-none items-center justify-center whitespace-nowrap rounded-full font-medium tabular-nums transition-[background-color,box-shadow,color,opacity] duration-200 [-webkit-touch-callout:none] before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:bg-ink before:opacity-0 before:transition-opacity before:duration-150 disabled:pointer-events-none disabled:opacity-[0.45] ${focusRing} ${SIZES[size]} ${
          mine > 0 ? s.on : s.rest
        } ${className}`}
      >
        {buttonSkin?.layer}
        <span aria-hidden className="relative inline-flex size-4 shrink-0 items-center justify-center">
          {burst > 0 && !reduce && (
            <span key={burst} className="pointer-events-none absolute inset-0">
              {RAYS.map((angle) => (
                <span key={angle} className="absolute left-1/2 top-1/2 size-0" style={{ rotate: `${angle}deg` }}>
                  <motion.span
                    className="absolute left-0 top-0 h-[5px] w-[1.5px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-signal"
                    initial={{ opacity: 0, y: -9, scaleY: 0.4 }}
                    animate={{ opacity: [0, 1, 0], y: -15, scaleY: 1 }}
                    transition={RAY}
                  />
                </span>
              ))}
            </span>
          )}
          <span ref={scope} className="relative inline-flex size-4">
            {/* Two open palms leaning in; each swings about its wrist, so the fingertips meet. */}
            <span data-hand="left" className="absolute inset-0 origin-[30%_100%]">
              <Hand strokeWidth={1.75} fill="currentColor" fillOpacity={mine > 0 ? 0.2 : 0} className="absolute -left-1 top-0.5 size-3.5 -rotate-[18deg] transition-[fill-opacity] duration-200" />
            </span>
            <span data-hand="right" className="absolute inset-0 origin-[70%_100%]">
              <Hand strokeWidth={1.75} fill="currentColor" fillOpacity={mine > 0 ? 0.2 : 0} className="absolute -right-1 top-0.5 size-3.5 -scale-x-100 rotate-[18deg] transition-[fill-opacity] duration-200" />
            </span>
          </span>
        </span>
        <MicroActionsRoll text={formatCount(total)} align="end" reduce={reduce} />
        <span id={descriptionId} hidden>
          {describeCount(total, mine)}
        </span>
      </motion.button>
      {/* For the eye only: the description already carries the counts. */}
      <span aria-hidden className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2">
        <AnimatePresence>
          {bubble && (
            <motion.span
              key="bubble"
              className="inline-flex origin-bottom"
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.6 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              // It keeps rising as it fades, quicker than it came.
              exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -6, transition: BUBBLE_OUT }}
              transition={reduce ? BUBBLE_IN : { default: springs.wobble, opacity: BUBBLE_IN }}
            >
              {/* The inner layer takes the per-clap kick, so it never fights the entrance. */}
              <span
                ref={bubbleRef}
                className="relative inline-flex h-7 origin-bottom items-center whitespace-nowrap rounded-full bg-contrast px-2.5 text-label font-semibold tabular-nums text-on-contrast shadow-floating"
              >
                {/* A small tail pointing at the button, so it reads as the button speaking. */}
                <span className="absolute -bottom-[3px] left-1/2 size-2 -translate-x-1/2 rotate-45 rounded-micro bg-contrast" />
                <span className="relative">
                  <MicroActionsRoll text={bubbleText} align="end" reduce={reduce} />
                </span>
              </span>
            </motion.span>
          )}
        </AnimatePresence>
      </span>
      <span className="sr-only" role="status" aria-live="polite">
        {said}
      </span>
    </span>
  );
}
