/*!
 * Kiln · Porcelain · Slot text
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/slot-text/slot-text.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/text-cascade.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: the reels live in core/text-effects, shared with Rolling number's roll; beUI's letter cascade is
 * `effect="cascade"`, drawn by Kiln's ActionSwapText as beUI's own was; Kiln's API (native span props, `ref`); the
 * shared reduced-motion hook (characters change in place).
 */
"use client";

import { useState, type ComponentProps } from "react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { TextEffectsReels } from "../../../../core/text-effects.js";
import { ActionSwapText } from "../actions/action-swap.js";

export type SlotTextEffect = "reel" | "cascade";

export interface SlotTextProps extends Omit<ComponentProps<"span">, "children"> {
  /** What to show, e.g. 12480 or "Launching". Numbers pass through `format`; a new value spins into place. */
  value: string | number;
  /** Turns a number into text, e.g. (n) => `$${n.toFixed(2)}`. Defaults to en-US grouping, so 12480 reads 12,480. */
  format?: (value: number) => string;
  /** "reel": every character spins on its own reel, digits counting the way the number moved and letters shuffling,
   *  landing left to right. "cascade": the old letters drop away as the new ones roll in, one after another. */
  effect?: SlotTextEffect;
  /** Seconds the first reel spins, e.g. 1.2; later reels add `stagger`. */
  duration?: number;
  /** Seconds between reels landing, left to right, e.g. 0.1. */
  stagger?: number;
  /** Extra full turns a digit makes before it lands, e.g. 2; 0 rolls straight to the new digit. */
  spins?: number;
  /** Which end the reels line up from when the length changes. Numbers default to "end", so 999 to 1,000 grows on the left. */
  align?: "start" | "end";
  /** Read each new value out politely, e.g. for a price that changes while someone reads. */
  announce?: boolean;
}

const grouping = new Intl.NumberFormat("en-US");

/**
 * Text and numbers that spin into a new value like slot-machine reels: digits count through the wheel in the
 * direction the number moved, letters shuffle through the alphabet, and the reels stop one after another, left to
 * right, with a soft landing. Or, as a cascade, the letters roll over one by one. Screen readers read the value.
 */
export function SlotText({ value, format, effect = "reel", duration = 0.9, stagger = 0.07, spins = 1, align, announce = false, className = "", ...rest }: SlotTextProps) {
  const reduce = useReduceMotion();
  const text = typeof value === "number" ? (format ? format(value) : grouping.format(value)) : value;
  const [trend, setTrend] = useState({ value, rising: true });
  if (trend.value !== value) {
    setTrend({ value, rising: typeof value === "number" && typeof trend.value === "number" ? value >= trend.value : true });
  }

  if (effect === "cascade") {
    // ActionSwapText reads its text to screen readers itself; as a live region, the change is announced.
    return (
      <span {...rest} aria-live={announce ? "polite" : undefined} className={`inline-flex whitespace-nowrap tabular-nums ${className}`}>
        <ActionSwapText text={text} effect="cascade" />
      </span>
    );
  }

  return (
    <span {...rest} className={`relative inline-block whitespace-nowrap tabular-nums ${className}`}>
      <span className="sr-only" aria-live={announce ? "polite" : undefined}>
        {text}
      </span>
      <TextEffectsReels
        text={text}
        align={align ?? (typeof value === "number" ? "end" : "start")}
        rising={trend.rising}
        duration={duration}
        stagger={stagger}
        spins={spins}
        reduce={reduce}
      />
    </span>
  );
}
