/*!
 * Kiln · Porcelain · Rolling number
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/data-display/rolling-number.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/digit-swap.tsx, number-ticker.tsx and
 * animated-number.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Also from Arc (https://github.com/kuratlielia/uiarc), registry/components/animated-counter/animated-counter.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens. Rewritten for Kiln
 * (scripts/port-uistacks.mjs no longer regenerates it) to add beUI's and Arc's options: `animation="roll"` turns each
 * digit on its own reel, the way the number moved (the reels are Slot text's, in core/text-effects); `startOnView`
 * counts or rolls up from zero the first time it scrolls in, digits landing one after another; `masked` shows dots in
 * place of the digits and rolls them in when turned off, with screen readers hearing `maskLabel` instead.
 */
"use client";

import { useEffect, useMemo, useRef, useState, type ComponentProps } from "react";
import { AnimatePresence, animate, motion } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { TextEffectsReels, useTextEffectsInView } from "../../../../core/text-effects.js";

export type RollingNumberSize = "md" | "lg";
export type RollingNumberDirection = "up" | "down";
export type RollingNumberAnimation = "count" | "roll";

export interface RollingNumberProps extends Omit<ComponentProps<"span">, "children"> {
  /** The number to show. When it changes, it counts from the last shown value to the new one, in place. */
  value: number;
  /** Turns the number into text, on every frame of the count; currency, separators and units stay put. Default: `currency` with cents in `locale`. */
  format?: (value: number) => string;
  /** BCP 47 locale for the default format, e.g. "de-DE" (default "en-US"). */
  locale?: string;
  /** ISO 4217 currency for the default format, e.g. "EUR" (default "USD"). */
  currency?: string;
  /** md: 20 px figures with a 20 px chip. lg: 36 px figures with a 24 px chip (default). */
  size?: RollingNumberSize;
  /**
   * The chip after the number. Leave it out and it shows the last change once the value moves
   * (+$1,284.60); pass a number to show that change instead; false hides it.
   */
  delta?: number | false;
  /** Formats the chip's amount, without its sign. Defaults to `format`. */
  formatDelta?: (amount: number) => string;
  /** Which way is good news: up (default) shows a rise in green and a fall in red; down swaps them. */
  goodDirection?: RollingNumberDirection;
  /**
   * How a change plays: "count" (default) runs the whole number from the old value to the new one; "roll" turns each
   * digit on its own reel, like an odometer, in the direction the number moved, e.g. for a live visitor count.
   */
  animation?: RollingNumberAnimation;
  /** Seconds between digits as they land, left to right, when they roll in on entry or out of `masked`, e.g. 0.06. */
  stagger?: number;
  /** Count (or roll) up from zero the first time it scrolls into view, e.g. for a row of stats on a landing page. */
  startOnView?: boolean;
  /** Shows a dot in place of each digit, e.g. to hide a balance until asked; turning it off rolls the digits in. The chip hides too. */
  masked?: boolean;
  /** What screen readers hear in place of the value while it is masked, e.g. "Balance hidden". */
  maskLabel?: string;
  /** Reads the final value out once each count lands, in a polite live region (default true). Turn it off for numbers that change every second. */
  announce?: boolean;
  /** Spoken before the value in the announcement, e.g. "Available balance". */
  label?: string;
}

const MINUS = "−";
const MASK = "•";
const SIZES: Record<RollingNumberSize, { text: string; gap: string; chip: string }> = {
  lg: { text: "text-display-lg leading-[44px] tracking-[-0.022em]", gap: "gap-x-3 gap-y-1", chip: "h-6 px-2 text-label leading-5 tracking-[-0.003em]" },
  md: { text: "text-title leading-6 tracking-[-0.017em]", gap: "gap-x-2 gap-y-1", chip: "h-5 px-1.5 text-caption leading-4" },
};
/** Seconds a count or a reel takes for a live change; an entrance takes longer, so it reads as a reveal. */
const COUNT = 0.6;
const ENTRY_COUNT = 1.2;
/** Live changes roll every digit almost at once: a long stagger on an update reads as lag. */
const LIVE_STAGGER = 0.015;

/** Decimal places in the value as written (at most 6), so the frames of a count never show more digits than the value has. */
const places = (n: number) => Math.min(6, (String(n).split(".")[1] ?? "").length);
const digitsAs = (text: string, glyph: string) => text.replace(/\d/g, glyph);

/**
 * A number that counts from the last shown value to the new one in place, with a chip for the change: up in green,
 * down in red. It can roll its digits like an odometer instead, count up as it scrolls into view, and hide its digits
 * behind dots.
 */
export function RollingNumber({
  value,
  format: formatProp,
  locale = "en-US",
  currency = "USD",
  size = "lg",
  delta,
  formatDelta,
  goodDirection = "up",
  animation = "count",
  stagger = 0.04,
  startOnView = false,
  masked = false,
  maskLabel = "Hidden",
  announce = true,
  label,
  className = "",
  ref,
  ...rest
}: RollingNumberProps) {
  const reduce = useReduceMotion();
  const root = useRef<HTMLSpanElement>(null);
  const money = useMemo(() => new Intl.NumberFormat(locale, { style: "currency", currency }), [locale, currency]);
  const format = formatProp ?? ((n: number) => money.format(n));
  // With reduced motion there is no entrance to wait for: the value is simply there.
  const seen = useTextEffectsInView(root, { enabled: startOnView, once: true, amount: 0.6 }) || reduce;
  const text = format(value);
  const s = SIZES[size];
  const roll = animation === "roll";

  // The last value and its change, adjusted while rendering (no effect, no extra paint).
  const [last, setLast] = useState({ value, text, change: 0 });
  if (value !== last.value || text !== last.text) {
    setLast({ value, text, change: value - last.value });
  }

  // The entrance (with `startOnView`) staggers its digits; once it has played, changes roll almost at once.
  const [entering, setEntering] = useState(startOnView);
  useEffect(() => {
    if (!entering || !seen) return;
    const id = window.setTimeout(() => setEntering(false), (ENTRY_COUNT + text.length * stagger) * 1000);
    return () => window.clearTimeout(id);
    // Times the entrance from the moment it is seen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seen]);

  // The count: about 0.6 s on an ease-out, from wherever the last count is (even mid-way) to the new value. Before an
  // entrance it waits at zero.
  const [shown, setShown] = useState(startOnView ? 0 : value);
  const from = useRef(startOnView ? 0 : value);
  useEffect(() => {
    if (roll || !seen) return;
    // Reduced motion: the new value at once, without waiting a frame for a zero-length count.
    if (reduce) {
      from.current = value;
      setShown(value);
      return;
    }
    const step = 10 ** places(value);
    const controls = animate(from.current, value, {
      duration: entering ? ENTRY_COUNT : COUNT,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => {
        from.current = v;
        setShown(v === value ? v : Math.round(v * step) / step);
      },
    });
    return () => controls.stop();
    // `entering` only picks the first count's length.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, reduce, roll, seen]);
  // A roll keeps the count's frame current, so switching animation never replays an old count.
  useEffect(() => {
    if (!roll || !seen) return;
    from.current = value;
    setShown(value);
  }, [roll, seen, value]);

  // Masking plays on the reels, digits landing one after another. The roll is on reels already; the count hands its
  // figure to reels for the change (starting from what it showed) and takes it back once the digits have landed.
  const [maskShift, setMaskShift] = useState(false);
  const [maskReels, setMaskReels] = useState(masked);
  const [maskFrom, setMaskFrom] = useState<string | undefined>(undefined);
  const [lastMasked, setLastMasked] = useState(masked);
  if (lastMasked !== masked) {
    setLastMasked(masked);
    setMaskShift(true);
    if (!roll && masked && !maskReels) {
      setMaskReels(true);
      setMaskFrom(format(shown));
    }
  }
  useEffect(() => {
    if (!maskShift) return;
    const id = window.setTimeout(
      () => {
        setMaskShift(false);
        if (masked) return;
        setMaskReels(false);
        setMaskFrom(undefined);
      },
      reduce ? 0 : (COUNT + text.length * stagger) * 1000 + 100,
    );
    return () => window.clearTimeout(id);
    // Times each change of `masked`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maskShift, masked, reduce]);

  const shownDelta = masked || delta === false ? null : typeof delta === "number" ? delta : last.change !== 0 ? last.change : null;
  const fmtDelta = formatDelta ?? format;
  const deltaText = shownDelta === null ? "" : `${shownDelta > 0 ? "+" : shownDelta < 0 ? MINUS : ""}${fmtDelta(Math.abs(shownDelta))}`;
  const good = shownDelta === null || shownDelta === 0 ? null : (shownDelta > 0) === (goodDirection === "up");
  const tone = good === null ? "bg-tint text-ink-muted" : good ? "bg-positive-wash text-positive-ink" : "bg-critical-wash text-critical-ink";

  // One announcement per change, once the count has landed. Never while masked.
  const [spoken, setSpoken] = useState("");
  // The last text handled: skips the first render (and its Strict Mode replay), never a later return to it.
  const seenText = useRef(text);
  useEffect(() => {
    // Tracked while muted too, so turning announce on speaks only the next change.
    const changed = text !== seenText.current;
    seenText.current = text;
    if (!announce || !changed || masked) return;
    setSpoken("");
    const words = shownDelta ? `, ${shownDelta > 0 ? "up" : "down"} ${fmtDelta(Math.abs(shownDelta))}` : "";
    const id = window.setTimeout(() => setSpoken(`${label ? `${label}: ` : ""}${text}${words}`), reduce ? 0 : 650);
    return () => window.clearTimeout(id);
    // Speak once per new text; the wording follows that text.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, announce]);

  // What the figure shows: dots while masked, zeros before an entrance, the count's frame or the reels' target.
  const target = masked ? digitsAs(text, MASK) : seen ? text : digitsAs(text, "0");
  const reels = roll || maskReels;
  const rising = masked || entering || last.change >= 0;

  return (
    // The chip moves under the number when the line is too narrow for both.
    <span {...rest} ref={useMergedRefs(root, ref)} className={`relative inline-flex min-w-0 flex-wrap items-center ${s.gap} ${className}`}>
      <span className={`relative whitespace-nowrap font-medium text-ink tabular-nums ${s.text}`}>
        <span className="sr-only">{masked ? maskLabel : text}</span>
        {reels ? (
          <TextEffectsReels
            text={target}
            initialText={maskFrom}
            align="end"
            rising={rising}
            duration={entering || maskShift ? COUNT : COUNT * 0.75}
            stagger={entering || maskShift ? stagger : LIVE_STAGGER}
            spins={entering ? 1 : 0}
            reduce={reduce}
            className="select-none"
          />
        ) : (
          // The counting figures are generated content, so the hidden copy adds nothing to copied text or textContent.
          <span aria-hidden data-n={format(shown)} className="select-none whitespace-pre before:content-[attr(data-n)]" />
        )}
      </span>
      <AnimatePresence initial={false} mode="popLayout">
        {deltaText && (
          <motion.span
            key={`${deltaText}${last.value}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            transition={reduce ? { duration: 0.15 } : { duration: 0.28, delay: 0.08 }}
            className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full font-medium tabular-nums ${s.chip} ${tone}`}
          >
            <span dir="ltr">{deltaText}</span>
          </motion.span>
        )}
      </AnimatePresence>
      <span role="status" aria-live="polite" className="sr-only">
        {spoken}
      </span>
    </span>
  );
}
