/*!
 * Kiln · Porcelain · Chromatic text
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/chromatic-text-reveal.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: the colours come from theme tokens through `palette` (as Shader background's do) and the text
 * settles in Kiln's ink, instead of hard-coded hexes; it plays through once by default, pauses on hover and
 * takes `paused`, so a looping line can be stopped (WCAG 2.2.2); screen readers read the phrase once; the shared
 * reduced-motion hook (words swap without the sweep) and Kiln's motion tokens.
 */
"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import { motion, type MotionStyle } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings } from "../../../../core/motion.js";
import { useTextEffectsInView } from "../../../../core/text-effects.js";

export type ChromaticTextPalette = "viz" | "signal" | "ai";

export interface ChromaticTextProps extends Omit<ComponentProps<"span">, "children"> {
  /** The words that stay put before the changing one, e.g. "Built for". Leave it out to reveal the words alone. */
  prefix?: string;
  /** The words revealed one after another, e.g. ["designers", "engineers", "everyone"]. One word reveals once. */
  words: string[];
  /** Which tokens colour the moving edge: the chart hues ("viz"), the accent family ("signal") or the AI accent ("ai"). */
  palette?: ChromaticTextPalette;
  /** Seconds the colour takes to sweep across a word, e.g. 1.6. */
  duration?: number;
  /** Seconds to wait before the first sweep, e.g. 0.3. */
  delay?: number;
  /** Seconds a revealed word rests before the next one, e.g. 1.2. */
  hold?: number;
  /** Start over after the last word. Off by default: it plays through once and rests on the last word. A loop pauses
   *  while pointed at; give people a way to stop it with `paused` too. */
  loop?: boolean;
  /** Hold on the current word, e.g. from a Pause button next to a looping headline. */
  paused?: boolean;
  /** Wait until it scrolls into view before the first sweep (default). */
  startOnView?: boolean;
}

/** Each palette's five hues, from the trailing edge to the leading one. */
const PALETTES: Record<ChromaticTextPalette, readonly string[]> = {
  viz: ["var(--kiln-viz-1)", "var(--kiln-viz-3)", "var(--kiln-viz-4)", "var(--kiln-viz-2)", "var(--kiln-viz-5)"],
  signal: ["var(--kiln-signal-ink)", "var(--kiln-signal)", "var(--kiln-viz-3)", "var(--kiln-viz-1)", "var(--kiln-signal-wash)"],
  ai: ["var(--kiln-ai-ink)", "var(--kiln-ai)", "var(--kiln-viz-5)", "var(--kiln-signal)", "var(--kiln-signal-wash)"],
};
/** Half the coloured edge's width, as a share of the word. */
const EDGE = 14;
const START = `-${EDGE}%`;
const FINISH = `${100 + EDGE}%`;

/** Settled ink behind the edge, the palette along it, and nothing (yet) ahead of it. */
function gradient(colors: readonly string[]) {
  const stops = colors.map((color, index) => {
    const offset = colors.length === 1 ? 0 : -EDGE + (index / (colors.length - 1)) * EDGE * 2;
    return `${color} calc(var(--chromatic-sweep) ${offset < 0 ? "-" : "+"} ${Math.abs(offset).toFixed(2)}%)`;
  });
  return `linear-gradient(90deg, var(--kiln-ink) 0%, var(--kiln-ink) calc(var(--chromatic-sweep) - ${EDGE}%), ${stops.join(", ")}, transparent calc(var(--chromatic-sweep) + ${EDGE}%), transparent 100%)`;
}

/**
 * A line whose last word is revealed by a moving edge of colour, then settles in ink; with several words it reveals
 * them one after another in the same place, so the words before never shift. Screen readers read the phrase with the
 * word on screen.
 */
export function ChromaticText({
  prefix,
  words,
  palette = "viz",
  duration = 1.2,
  delay = 0,
  hold = 1.2,
  loop = false,
  paused = false,
  startOnView = true,
  className = "",
  onPointerEnter,
  onPointerLeave,
  ref,
  ...rest
}: ChromaticTextProps) {
  const reduce = useReduceMotion();
  const own = useRef<HTMLSpanElement | null>(null);
  const seen = useTextEffectsInView(own, { enabled: startOnView, once: true, amount: 0.4 });
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(-1);
  const [hovered, setHovered] = useState(false);
  const count = words.length;
  const active = count ? index % count : 0;
  const word = words[active] ?? "";
  const play = reduce || seen;
  const waiting = paused || hovered;

  // Once the current word has landed, rest, then move on (unless it is the last word and there is no loop).
  useEffect(() => {
    if (revealed !== index || waiting || count < 2) return;
    if (active === count - 1 && !loop) return;
    const id = window.setTimeout(() => setIndex((i) => i + 1), hold * 1000);
    return () => window.clearTimeout(id);
  }, [revealed, index, waiting, count, active, loop, hold]);

  // Reduced motion has no sweep to wait for: the word counts as landed as soon as it shows.
  useEffect(() => {
    if (reduce && play) setRevealed(index);
  }, [reduce, play, index]);

  const spoken = [prefix, word].filter(Boolean).join(" ");
  return (
    <span
      {...rest}
      ref={(node) => {
        own.current = node;
        if (typeof ref === "function") return ref(node);
        if (ref) ref.current = node;
      }}
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        setHovered(true);
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        setHovered(false);
      }}
      className={`inline-flex flex-wrap items-baseline text-ink ${className}`}
    >
      <span className="sr-only">{spoken}</span>
      {prefix && (
        <span aria-hidden="true" className="whitespace-pre">
          {prefix}{" "}
        </span>
      )}
      {count > 0 && (
        <span aria-hidden="true" className="relative inline-grid">
          {/* Every word, unseen, in one cell: the slot keeps the widest one's width, so nothing around it moves. */}
          {Array.from(new Set(words)).map((w) => (
            <span key={w} className="invisible col-start-1 row-start-1 whitespace-nowrap">
              {w}
            </span>
          ))}
          <motion.span
            key={`${word}-${index}`}
            className="absolute start-0 top-0 whitespace-nowrap bg-clip-text bg-no-repeat [-webkit-text-fill-color:transparent] [background-size:100%_100%] [contain:paint] forced-colors:bg-none forced-colors:[-webkit-text-fill-color:currentColor]"
            style={{ "--chromatic-sweep": play ? (reduce ? FINISH : START) : START, backgroundImage: gradient(PALETTES[palette]) } as MotionStyle}
            initial={reduce ? false : { opacity: 0.56, filter: "blur(6px)", y: 5 }}
            animate={{ "--chromatic-sweep": play ? FINISH : START, opacity: 1, filter: "blur(0px)", y: 0 }}
            transition={
              reduce
                ? { duration: 0 }
                : {
                    "--chromatic-sweep": { duration, delay: index === 0 ? delay : 0, ease: easings.inOut },
                    opacity: { duration: 0.28, ease: easings.out },
                    filter: { duration: 0.36, ease: easings.out },
                    y: { duration: 0.36, ease: easings.out },
                  }
            }
            onAnimationComplete={() => {
              if (play) setRevealed(index);
            }}
          >
            {word}
          </motion.span>
        </span>
      )}
    </span>
  );
}
