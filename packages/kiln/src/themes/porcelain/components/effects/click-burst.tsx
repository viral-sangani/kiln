/*!
 * Kiln · Porcelain · Click burst
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/click-burst.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: Confetti's token colours by default instead of fixed hex ones; the pieces come from a shared,
 * testable helper; a click on a label's text bursts once, not again for the click it passes to its control; Kiln's
 * reduced-motion hook.
 */
"use client";

import { useEffect, useRef, useState, type ComponentProps, type MouseEvent, type ReactNode } from "react";
import { motion } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings } from "../../../../core/motion.js";
import { microActionsBurst, type MicroActionsBurstPiece } from "../../../../core/micro-actions.js";
import { CONFETTI_COLORS } from "./confetti.js";

export type ClickBurstOrigin = "pointer" | "center";

export interface ClickBurstProps extends Omit<ComponentProps<"span">, "children"> {
  /** The control to burst from, e.g. a checkbox, a like button or a card. Its own clicks still work. */
  children: ReactNode;
  /** Whether a click bursts right now, e.g. `!done` so checking a task bursts and unchecking it does not. */
  enabled?: boolean;
  /** Where the burst starts: the click point, or the wrapper's centre. A click from the keyboard always uses the centre. */
  origin?: ClickBurstOrigin;
  /** How many pieces fly out, e.g. 16. */
  count?: number;
  /** How far the pieces fly, in px, e.g. 48. */
  spread?: number;
  /** Piece colours, any CSS colour, e.g. ["var(--kiln-signal)", "var(--kiln-positive)"]. Confetti's by default. */
  colors?: readonly string[];
}

interface Burst {
  id: number;
  x: number;
  y: number;
  pieces: MicroActionsBurstPiece[];
}

// Out fast and fading as they slow: a pop, not a drift.
const FLY = { duration: 0.6, ease: easings.out } as const;
// A burst is cleared once its slowest piece has landed.
const LIFETIME_MS = 760;
// A four-point star with curved-in sides, in a 24 box.
const STAR = "M12 0C12.6 7.4 16.6 11.4 24 12C16.6 12.6 12.6 16.6 12 24C11.4 16.6 7.4 12.6 0 12C7.4 11.4 11.4 7.4 12 0Z";

/**
 * Wraps any clickable control and throws a small burst of stars and dots from the point you click: a moment of delight
 * on a check, a like or a save. The control keeps its own behaviour; the burst is drawn on top, takes no pointer events
 * and is hidden from assistive technology. With reduced motion nothing is drawn. For a page-wide celebration use
 * Confetti instead.
 */
export function ClickBurst({ children, enabled = true, origin = "pointer", count = 12, spread = 34, colors = CONFETTI_COLORS, onClick, className = "", ...rest }: ClickBurstProps) {
  const reduce = useReduceMotion();
  const [bursts, setBursts] = useState<Burst[]>([]);
  const nextId = useRef(0);
  const timers = useRef<number[]>([]);
  // A click on a label's text is passed on to its control as a second click; that one must not burst again.
  const forwarded = useRef<EventTarget | null>(null);

  useEffect(
    () => () => {
      for (const timer of timers.current) window.clearTimeout(timer);
    },
    [],
  );

  const fire = (event: MouseEvent<HTMLSpanElement>) => {
    const target = event.target as HTMLElement;
    if (forwarded.current !== null && target === forwarded.current) {
      forwarded.current = null;
      return;
    }
    const control = target.closest?.("label")?.control;
    if (control && control !== target && event.currentTarget.contains(control)) {
      forwarded.current = control;
      // The label passes the click on straight away, or not at all if it was cancelled.
      window.setTimeout(() => (forwarded.current = null), 0);
    }
    const box = event.currentTarget.getBoundingClientRect();
    // A click from the keyboard has no pointer position (its detail is 0).
    const fromPointer = origin === "pointer" && event.detail > 0;
    const x = fromPointer ? event.clientX - box.left : box.width / 2;
    const y = fromPointer ? event.clientY - box.top : box.height / 2;
    const id = nextId.current++;
    setBursts((current) => [...current, { id, x, y, pieces: microActionsBurst(count, spread, colors) }]);
    timers.current.push(window.setTimeout(() => setBursts((current) => current.filter((burst) => burst.id !== id)), LIFETIME_MS));
  };

  return (
    // Listens to clicks that bubble up from the control inside; a keyboard press on that control arrives as a click too.
    <span
      {...rest}
      onClick={(event) => {
        onClick?.(event);
        if (enabled && !reduce && !event.defaultPrevented) fire(event);
      }}
      className={`relative inline-flex ${className}`}
    >
      {children}
      <span aria-hidden className="pointer-events-none absolute inset-0 overflow-visible" data-slot="click-burst">
        {bursts.map((burst) => (
          <span key={burst.id} className="absolute" style={{ left: burst.x, top: burst.y }}>
            {burst.pieces.map((piece) => (
              <motion.span
                key={piece.id}
                className="absolute"
                style={{ width: piece.size, height: piece.size, left: -piece.size / 2, top: -piece.size / 2, color: piece.color }}
                initial={{ x: 0, y: 0, scale: 0.4, opacity: 0, rotate: 0 }}
                animate={{ x: piece.x, y: piece.y, scale: [0.4, 1, 0.5], opacity: [0, 1, 0], rotate: piece.spin }}
                transition={{ ...FLY, delay: piece.delay }}
              >
                {piece.star ? (
                  <svg viewBox="0 0 24 24" className="size-full" fill="currentColor">
                    <path d={STAR} />
                  </svg>
                ) : (
                  <span className="block size-full rounded-full bg-current" />
                )}
              </motion.span>
            ))}
          </span>
        ))}
      </span>
    </span>
  );
}
