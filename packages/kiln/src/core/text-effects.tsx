/*!
 * Kiln · core · text effect helpers
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/slot-text/slot-text.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from Arc (https://github.com/kuratlielia/uiarc), registry/components/in-view-title/in-view-title.tsx @ 8302b52 (titles
 * already scrolled past show at once). Copyright (c) 2026 Elia Kuratli.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/text-reveal.tsx, text-morph.tsx and
 * text-scramble.tsx @ 76c1804 (the word split, the letter pairing and the scramble). Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: one copy of each for every text effect; pure helpers take their randomness as an argument, so they
 * can be tested; the reels take a reduced-motion flag and an entrance stagger, so Rolling number's roll and Slot text
 * share them; inline styles instead of a CSS module, since core is not a Tailwind source.
 */
"use client";

// Shared by Porcelain's text effects: Text reveal, Scroll reveal, Text morph, Text scramble, Slot text and Rolling
// number. Pure helpers are tested in packages/kiln/test/text-effects.test.ts.

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { AnimatePresence, animate, motion, useInView, useMotionValue, usePresence, useTransform, useVelocity } from "motion/react";
import { splitLetters, splitNumber } from "./letters.js";

/* Words and stagger ----------------------------------------------------------------------------------------------- */

export interface TextEffectsWord {
  /** The word, without the space after it. */
  text: string;
  /** The whitespace after it, kept so a run of spaces or a tab survives. */
  trailing: string;
}

/**
 * A line as the words it is made of, each carrying the whitespace that follows it. Word and letter effects share it,
 * so they agree on what counts as a word; a run of leading whitespace is its own group.
 */
export function textEffectsWords(line: string): TextEffectsWord[] {
  const chunks = line.match(/\S+\s*|\s+/g) ?? [];
  return chunks.map((chunk) => {
    const text = chunk.replace(/\s+$/, "");
    return { text, trailing: chunk.slice(text.length) };
  });
}

/** The gap between units, in seconds: `step`, shortened so `count` units finish starting within `total`. */
export function textEffectsStep(count: number, step: number, total: number): number {
  return count <= 1 ? step : Math.min(step, total / (count - 1));
}

/* Letters that two texts share ------------------------------------------------------------------------------------ */

/** Index pairs [old, new] of the longest common subsequence of two lists of characters. */
export function textEffectsLcs(a: readonly string[], b: readonly string[]): [number, number][] {
  const cols = b.length + 1;
  const table = new Uint16Array((a.length + 1) * cols);
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      table[i * cols + j] = a[i] === b[j] ? table[(i + 1) * cols + j + 1]! + 1 : Math.max(table[(i + 1) * cols + j]!, table[i * cols + j + 1]!);
    }
  }
  const pairs: [number, number][] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      pairs.push([i, j]);
      i++;
      j++;
    } else if (table[(i + 1) * cols + j]! >= table[i * cols + j + 1]!) i++;
    else j++;
  }
  return pairs;
}

export interface TextEffectsGlyph {
  /** Stable while the letter stays, so its element glides instead of being replaced. */
  id: number;
  char: string;
}

export interface TextEffectsMorph {
  text: string;
  glyphs: TextEffectsGlyph[];
  nextId: number;
  /** For each new letter, its place in the arrival order, left to right. */
  entering: Map<number, number>;
}

/** The first text of a morph: every letter is there already. */
export function textEffectsMorphStart(text: string): TextEffectsMorph {
  const glyphs = splitLetters(text).map((char, id) => ({ id, char }));
  return { text, glyphs, nextId: glyphs.length, entering: new Map() };
}

/**
 * The next text of a morph. Letters the two texts share, paired by their longest common subsequence, keep their ids;
 * the rest arrive with new ids, numbered in reading order.
 */
export function textEffectsMorphNext(previous: TextEffectsMorph, text: string): TextEffectsMorph {
  const chars = splitLetters(text);
  const reuse = new Map(textEffectsLcs(previous.glyphs.map((g) => g.char), chars).map(([o, n]) => [n, previous.glyphs[o]!.id]));
  let nextId = previous.nextId;
  const entering = new Map<number, number>();
  const glyphs = chars.map((char, index) => {
    const kept = reuse.get(index);
    if (kept !== undefined) return { id: kept, char };
    const id = nextId++;
    entering.set(id, entering.size);
    return { id, char };
  });
  return { text, glyphs, nextId, entering };
}

/* Scramble --------------------------------------------------------------------------------------------------------- */

/** What unresolved letters cycle through: capitals and digits that read as code, with no look-alikes (I, O). */
export const TEXT_EFFECTS_SCRAMBLE_GLYPHS = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&@$?/";

/**
 * One frame of a scramble that resolves left to right: at `progress` (0 to 1) the first share of the letters is
 * final and the rest are drawn from `glyphs`. Whitespace never scrambles, so words keep their shape. `random`
 * returns numbers in [0, 1); pass a seeded one for repeatable frames.
 */
export function textEffectsScramble(text: string, progress: number, glyphs: string = TEXT_EFFECTS_SCRAMBLE_GLYPHS, random: () => number = Math.random): string {
  const pool = Array.from(glyphs);
  if (progress >= 1 || pool.length === 0) return text;
  const chars = Array.from(text);
  const settled = Math.floor(Math.max(0, progress) * chars.length);
  return chars.map((char, index) => (index < settled || /\s/.test(char) ? char : pool[Math.floor(random() * pool.length)]!)).join("");
}

/* Reels ------------------------------------------------------------------------------------------------------------ */

const DIGITS = "0123456789";
const LOWER = "abcdefghijklmnopqrstuvwxyz";
const UPPER = LOWER.toUpperCase();
const setOf = (char: string) => (DIGITS.includes(char) ? DIGITS : LOWER.includes(char) ? LOWER : UPPER.includes(char) ? UPPER : null);

/** A small repeatable random source (a linear congruential generator), so the same change always spins the same letters. */
export function textEffectsSeeded(seed: number): () => number {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/**
 * The cells one reel passes, from the character on screen to the new one. A digit counts through the wheel in the
 * direction the number moved, plus `spins` full turns; a letter shuffles through its own alphabet; anything else
 * (a separator, a mask dot) swaps straight to the new character.
 */
export function textEffectsReelStrip(from: string, to: string, spins: number, rising: boolean, seed: number): string[] {
  if (from === to) return [to];
  const set = setOf(to);
  if (!set) return [from, to];
  if (set === DIGITS && setOf(from) === DIGITS) {
    const a = Number(from);
    const b = Number(to);
    const steps = Math.max(0, Math.floor(spins)) * 10 + (rising ? (b - a + 10) % 10 : (a - b + 10) % 10);
    return Array.from({ length: steps + 1 }, (_, i) => String((a + (rising ? i : -i) + 100) % 10));
  }
  const random = textEffectsSeeded(seed);
  const fillers = Array.from({ length: Math.max(2, Math.floor(spins) * 5 + 2) }, () => set[Math.floor(random() * set.length)]!);
  return [from, ...fillers, to];
}

/**
 * A key per character that stays with its place when the text changes length. From the end (numbers): 999 to 1,000
 * keeps the ones as the ones and grows on the left, and a leading run of symbols (a currency sign, a minus) is keyed
 * from the start, so it never spins into a digit. From the start (words): Save to Saved adds one reel at the end.
 */
export function textEffectsReelKeys(chars: readonly string[], align: "start" | "end"): string[] {
  const lead = align === "end" ? chars.findIndex((char) => /[\p{L}\p{N}]/u.test(char)) : 0;
  const prefix = lead < 0 ? chars.length : lead;
  return chars.map((_, i) => (i < prefix ? `p${i}` : align === "end" ? `e${chars.length - 1 - i}` : `s${i}`));
}

/** Fast out, a long soft landing, never past the target. */
const LANDING = [0.12, 0.8, 0.16, 1] as const;
/** Cell pitch in em: taller than the line, so a landed glyph's neighbours sit fully outside the window. */
const CELL = 1.6;
const LINE = 1.15;
const nbsp = (char: string) => (char === " " ? " " : char);

const rootStyle: CSSProperties = { position: "relative", display: "inline-block", whiteSpace: "nowrap", lineHeight: LINE };
const rowStyle: CSSProperties = { display: "inline-flex", height: `${LINE}em`, alignItems: "flex-start" };
const slotStyle: CSSProperties = { position: "relative", display: "inline-block", height: `${LINE}em`, flex: "none" };
const sizerStyle: CSSProperties = { display: "inline-block", visibility: "hidden", whiteSpace: "pre" };
// The window reaches a little past the line, so glyphs fade at its edges instead of being cut.
const windowStyle: CSSProperties = {
  position: "absolute",
  inset: "-0.22em -0.08em",
  overflow: "hidden",
  maskImage: "linear-gradient(to bottom, transparent, black 0.24em, black calc(100% - 0.24em), transparent)",
  WebkitMaskImage: "linear-gradient(to bottom, transparent, black 0.24em, black calc(100% - 0.24em), transparent)",
};
const stripStyle: CSSProperties = { position: "absolute", top: "-0.005em", left: "0.08em", right: "0.08em", display: "flex", flexDirection: "column", alignItems: "center" };
const cellStyle: CSSProperties = { display: "block", height: `${CELL}em`, paddingTop: "0.225em", boxSizing: "border-box", lineHeight: LINE, whiteSpace: "pre" };

interface ReelProps {
  char: string;
  /** What the reel shows at mount, before it spins to `char`. */
  from?: string;
  order: number;
  entering: boolean;
  rising: boolean;
  duration: number;
  stagger: number;
  spins: number;
  reduce: boolean;
}

/** One character on its reel. A new target restarts the reel from the cell on screen, keeping its sub-cell offset. */
function Reel({ char, from, order, entering, rising, duration, stagger, spins, reduce }: ReelProps) {
  const pos = useMotionValue(0);
  const width = useMotionValue<number | "auto">("auto");
  const sizer = useRef<HTMLSpanElement>(null);
  const [isPresent, safeToRemove] = usePresence();
  const [reel, setReel] = useState(() => ({
    char,
    strip: reduce ? [char] : from !== undefined ? textEffectsReelStrip(from, char, spins, rising, char.charCodeAt(0) * 31 + from.charCodeAt(0) * 7 + order) : entering ? textEffectsReelStrip("", char, spins, rising, char.charCodeAt(0) + order) : [char],
    from: 0,
    grow: entering && from === undefined,
    time: duration + order * stagger,
  }));
  if (reel.char !== char) {
    const current = pos.get();
    const index = Math.max(0, Math.min(reel.strip.length - 1, Math.round(current)));
    const visible = reel.strip[index]!;
    setReel({
      char,
      strip: reduce ? [char] : textEffectsReelStrip(visible, char, spins, rising, char.charCodeAt(0) * 31 + visible.charCodeAt(0) * 7 + order + reel.strip.length),
      from: reduce ? 0 : current - index,
      grow: false,
      time: duration + order * stagger,
    });
  }

  const blur = useTransform(useVelocity(pos), (velocity) => {
    const amount = Math.min(Math.abs(velocity) * 0.05, 2.4);
    return amount < 0.15 ? "none" : `blur(${amount.toFixed(2)}px)`;
  });
  const y = useTransform(pos, (value) => `translate3d(0, ${(-value * CELL).toFixed(4)}em, 0)`);

  useLayoutEffect(() => {
    const measured = sizer.current?.getBoundingClientRect().width ?? 0;
    const last = reel.strip.length - 1;
    if (reduce) {
      pos.jump(last);
      width.jump(measured);
      return;
    }
    pos.jump(reel.from);
    const spin = animate(pos, last, { duration: last === 0 ? 0.2 : reel.time, ease: [...LANDING] });
    if (reel.grow) width.jump(0);
    if (width.get() === "auto") {
      width.jump(measured);
      return () => spin.stop();
    }
    const size = animate(width, measured, { type: "spring", visualDuration: Math.min(reel.time, 0.6), bounce: 0 });
    return () => {
      spin.stop();
      size.stop();
    };
  }, [reel, pos, width, reduce]);

  useLayoutEffect(() => {
    if (isPresent) return;
    if (reduce) {
      safeToRemove();
      return;
    }
    const exit = animate(width, 0, { type: "spring", visualDuration: 0.35, bounce: 0, onComplete: safeToRemove });
    return () => exit.stop();
  }, [isPresent, safeToRemove, width, reduce]);

  return (
    <motion.span style={{ ...slotStyle, width }}>
      <span ref={sizer} style={sizerStyle}>
        {nbsp(char)}
      </span>
      <span style={windowStyle}>
        <motion.span style={{ ...stripStyle, transform: y, filter: blur }}>
          {reel.strip.map((cell, i) => (
            <span key={i} style={cellStyle}>
              {nbsp(cell)}
            </span>
          ))}
        </motion.span>
      </span>
    </motion.span>
  );
}

export interface TextEffectsReelsProps {
  /** What the reels show. Each character is a reel; a change spins the reels whose character changed. */
  text: string;
  /** "end" for numbers (places line up from the right), "start" for words. */
  align: "start" | "end";
  /** Digits count up through the wheel when true, down when false. */
  rising: boolean;
  /** Seconds the first reel spins; each later one adds `stagger`. */
  duration: number;
  /** Seconds between reels landing, left to right. */
  stagger: number;
  /** Extra full turns a digit makes before it lands. */
  spins: number;
  /** Reduced motion: characters change in place. */
  reduce: boolean;
  /** What the reels show as they mount, before spinning to `text`, e.g. the digits as zeros for a count-up on entry.
   *  Without it they show `text` at once. */
  initialText?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * Characters on slot-machine reels: they spin into a new text one after another, in reading order, with a soft landing
 * and no overshoot; each slot's width follows its character on a spring. A number's digits stand left to right in every
 * language, and what is around them where its own script puts it. Drawn for the eye only (aria-hidden): the component
 * around it renders the text for screen readers.
 */
export function TextEffectsReels({ text, align, rising, duration, stagger, spins, reduce, initialText, className, style }: TextEffectsReelsProps) {
  const chars = splitLetters(text);
  const keys = textEffectsReelKeys(chars, align);
  // Reels there on the first render show at once (or spin from `initialText`); later ones spin in.
  const [initial] = useState(() => new Set(keys));
  const [start] = useState(() => {
    if (initialText === undefined) return new Map<string, string>();
    const startChars = splitLetters(initialText);
    const startKeys = textEffectsReelKeys(startChars, align);
    return new Map(startKeys.map((key, i) => [key, startChars[i]!]));
  });
  const reels = (first: number, end: number) => (
    <AnimatePresence initial={false}>
      {chars.slice(first, end).map((char, n) => {
        const i = first + n;
        return (
          <Reel
            key={keys[i]}
            char={char}
            from={initial.has(keys[i]!) ? start.get(keys[i]!) : undefined}
            order={i}
            entering={!initial.has(keys[i]!)}
            rising={rising}
            duration={duration}
            stagger={stagger}
            spins={spins}
            reduce={reduce}
          />
        );
      })}
    </AnimatePresence>
  );
  // A number: its first and last digit, and the marks between them.
  const { before, number } = align === "end" ? splitNumber(text) : { before: "", number: "" };
  const from = splitLetters(before).length;
  const to = from + splitLetters(number).length;
  return (
    <span aria-hidden="true" className={className} style={{ ...rootStyle, ...style }}>
      <span dir="auto" style={rowStyle}>
        {number ? (
          <>
            {reels(0, from)}
            <span dir="ltr" style={rowStyle}>
              {reels(from, to)}
            </span>
            {reels(to, chars.length)}
          </>
        ) : (
          reels(0, chars.length)
        )}
      </span>
    </span>
  );
}

/* In view ---------------------------------------------------------------------------------------------------------- */

export interface TextEffectsInViewOptions {
  /** False skips the wait: the hook reads true at once. */
  enabled?: boolean;
  /** Stay true after the first entry (default), or follow every entry and exit. */
  once?: boolean;
  /** How much of the element must show, 0 to 1. */
  amount?: number;
  /** A scrolling box to watch instead of the viewport. */
  root?: RefObject<Element | null>;
}

/**
 * True once `ref` has scrolled into view. With `once`, something already scrolled past (above the viewport or the
 * `root` box, say after a jump to an anchor lower down) counts as seen, so it shows at once instead of waiting for a
 * scroll back up.
 */
export function useTextEffectsInView(ref: RefObject<Element | null>, { enabled = true, once = true, amount = 0.4, root }: TextEffectsInViewOptions = {}): boolean {
  const inView = useInView(ref, { once, amount, root });
  const [passed, setPassed] = useState(false);
  useEffect(() => {
    if (!enabled || !once || inView || passed) return;
    const box = root?.current ?? null;
    const check = () => {
      const node = ref.current;
      if (node && node.getBoundingClientRect().bottom < (box ? box.getBoundingClientRect().top : 0)) setPassed(true);
    };
    check();
    const scroller = box ?? window;
    scroller.addEventListener("scroll", check, { passive: true });
    return () => scroller.removeEventListener("scroll", check);
  }, [enabled, once, inView, passed, ref, root]);
  return !enabled || inView || passed;
}
