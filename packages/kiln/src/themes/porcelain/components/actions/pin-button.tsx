/*!
 * Kiln · Porcelain · Pin button
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/pin-button.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens instead of shadcn colours; Kiln's sizes, an outline or ghost look, the family's press and
 * springs (the landing bounce is Kiln's wobble); the label rolls with Kiln's own label roll; the icon-only button uses
 * Kiln's Tooltip; label props instead of a messages object; no sounds.
 */
"use client";

import { useEffect, useRef, type ComponentProps } from "react";
import { motion, useAnimate, type Transition } from "motion/react";
import { Pin } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings, springs } from "../../../../core/motion.js";
import { MicroActionsRoll, microActionsSpring, microActionsTap, useMicroActionsToggle } from "../../../../core/micro-actions.js";
import { Tooltip } from "../overlays/tooltip.js";

export type PinButtonSize = "sm" | "md" | "lg";
export type PinButtonVariant = "outline" | "ghost";

type NativeButton = Omit<ComponentProps<"button">, "children" | "onChange" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface PinButtonProps extends NativeButton {
  /** Whether the item is pinned, for controlled use, e.g. `pinned={note.pinned}`. */
  pinned?: boolean;
  /** Whether it starts pinned when uncontrolled. */
  defaultPinned?: boolean;
  /** Called with the new state on every press, e.g. `(pinned) => pinNote(note.id, pinned)`. */
  onPinnedChange?: (pinned: boolean) => void;
  /** The word before pinning, and the button's name unless `aria-label` says more, e.g. "Pin to top". */
  label?: string;
  /** The word once pinned, e.g. "Pinned to top". */
  pinnedLabel?: string;
  /** Shows the word next to the pin. Without it the button is a round icon with a tooltip. */
  showLabel?: boolean;
  /** Outline for a button on its own, ghost for a row of item actions. */
  variant?: PinButtonVariant;
  /** 32, 36 or 40 px tall. */
  size?: PinButtonSize;
  /** The button's name, steady while aria-pressed says whether it is pinned, e.g. "Pin Launch checklist". */
  "aria-label"?: string;
}

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

const SIZES: Record<PinButtonSize, { pill: string; round: string; icon: string }> = {
  sm: { pill: "h-8 gap-1.5 px-3 text-label leading-[18px]", round: "size-8", icon: "size-4" },
  md: { pill: "h-9 gap-1.5 px-3.5 text-body leading-5", round: "size-9", icon: "size-4" },
  lg: { pill: "h-10 gap-2 px-4 text-body-lg leading-5", round: "size-10", icon: "size-[18px]" },
};

// Hover tints a ::before layer under the content, so each fill keeps its own colour.
const LOOKS: Record<PinButtonVariant, { rest: string; on: string }> = {
  outline: {
    rest: "bg-panel text-ink-muted shadow-[0_0_0_1px_var(--kiln-line-soft)] hover:text-ink hover:before:opacity-[0.04] dark:bg-transparent dark:shadow-[0_0_0_1px_var(--kiln-line)]",
    on: "bg-signal-wash text-signal-ink shadow-[0_0_0_1px_color-mix(in_srgb,var(--kiln-signal)_30%,transparent)] hover:before:opacity-[0.04]",
  },
  ghost: { rest: "text-ink-muted hover:text-ink hover:before:opacity-[0.06]", on: "text-signal-ink hover:before:opacity-[0.06]" },
};

// How high the pin lifts (px) and how far it leans (deg) before it drops, and how it pops when pulled out.
const LIFT = -7;
const LEAN = -22;
const POP = -6;
const POP_LEAN = 18;
// The wind-up before the drop: quick, so the press still feels instant.
const WIND_UP = { duration: 0.12, ease: easings.out } as const;
// The shadow under the tip: small and faint while the pin is up, full as it lands, then gone once it has seated.
const SHADOW_UP = { duration: 0.12, ease: easings.out } as const;
const SHADOW_LAND = { duration: 0.14, ease: easings.out } as const;
const SHADOW_OUT = { duration: 0.3, ease: easings.out, delay: 0.12 } as const;
// Pulling out is one quicker pop and back, with no bounce.
const UNPIN: Transition = { duration: 0.24, ease: easings.out, times: [0, 0.4, 1] };
// The ring at the tip pulses once as the pin lands.
const RING = { duration: 0.4, ease: easings.out, delay: 0.06 } as const;
const FILL = { duration: 0.2, ease: easings.out } as const;
const DRAIN = { duration: 0.12, ease: easings.out } as const;

/**
 * A pin toggle. Pinning lifts the pin and leans it back, then drops it straight into place with a small bounce while a
 * ring pulses at its tip and the head fills. Unpinning pops it up and back to the outline, faster, while the label
 * rolls between Pin and Pinned. With reduced motion the head simply fills.
 */
export function PinButton({
  pinned,
  defaultPinned = false,
  onPinnedChange,
  label = "Pin",
  pinnedLabel = "Pinned",
  showLabel = true,
  variant = "outline",
  size = "md",
  "aria-label": ariaLabel,
  type = "button",
  disabled,
  onClick,
  className = "",
  ...rest
}: PinButtonProps) {
  const reduce = useReduceMotion();
  const { on, toggle } = useMicroActionsToggle(pinned, defaultPinned, onPinnedChange);
  const [scope, animate] = useAnimate<HTMLSpanElement>();
  const previous = useRef(on);
  const s = SIZES[size];
  const look = LOOKS[variant];
  const name = ariaLabel ?? label;

  // Runs on every change of state, from a press or from the caller, and never on mount.
  useEffect(() => {
    if (previous.current === on) return;
    previous.current = on;
    if (reduce) return;
    const head = scope.current?.querySelector<HTMLElement>("[data-pin-head]");
    const ring = scope.current?.querySelector<HTMLElement>("[data-pin-ring]");
    const shadow = scope.current?.querySelector<HTMLElement>("[data-pin-shadow]");
    if (!head || !ring || !shadow) return;
    let cancelled = false;
    if (on) {
      void (async () => {
        animate(shadow, { scale: 0.5, opacity: 0.25 }, SHADOW_UP);
        await animate(head, { y: LIFT, rotate: LEAN }, WIND_UP);
        if (cancelled) return;
        animate(ring, { scale: [0.4, 2.6], opacity: [0.9, 0] }, RING);
        void animate(shadow, { scale: 1, opacity: 0.6 }, SHADOW_LAND).then(() => {
          if (!cancelled) animate(shadow, { opacity: 0 }, SHADOW_OUT);
        });
        await animate(head, { y: 0, rotate: 0 }, springs.wobble);
      })();
    } else {
      animate(ring, { opacity: 0 }, { duration: 0 });
      // The shadow shrinks away as the pin yanks up.
      animate(shadow, { scale: [1, 0.4], opacity: [0.5, 0] }, UNPIN);
      animate(head, { y: [0, POP, 0], rotate: [0, POP_LEAN, 0] }, UNPIN);
    }
    return () => {
      cancelled = true;
    };
  }, [on, reduce, animate, scope]);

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
      <span ref={scope} aria-hidden className={`relative inline-flex shrink-0 ${s.icon}`}>
        {/* The shadow and ring sit on the surface at the tip, outside the moving pin. */}
        <span data-pin-shadow="" className="pointer-events-none absolute left-1/2 top-[94%] h-1 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-current opacity-0 blur-[1px]" />
        <span data-pin-ring="" className="pointer-events-none absolute left-1/2 top-[92%] size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-signal opacity-0" />
        {/* Leans about the tip, so the needle stays over the spot it lands on. */}
        <span data-pin-head="" className="relative inline-flex size-full origin-[50%_92%]">
          <Pin className="size-full" strokeWidth={1.75} />
          <motion.span className="absolute inset-0 inline-flex" initial={false} animate={{ opacity: on ? 1 : 0 }} transition={on ? { ...FILL, delay: reduce ? 0 : 0.12 } : DRAIN}>
            <Pin className="size-full fill-current" strokeWidth={1.75} />
          </motion.span>
        </span>
      </span>
      {showLabel && <MicroActionsRoll text={on ? pinnedLabel : label} reduce={reduce} />}
    </motion.button>
  );

  return showLabel ? button : <Tooltip content={name}>{button}</Tooltip>;
}
