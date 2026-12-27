/*!
 * Kiln · Porcelain · Text reveal
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/text-reveal/text-reveal.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/text-reveal.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: utilities and one hoisted keyframes sheet instead of a CSS module; beUI's letter-by-letter split,
 * stagger, blur and start-on-view join Arc's CSS entrance, which still plays on first paint and never leaves text
 * hidden while scripts load; the shared reduced-motion hook (a short fade) and Kiln's easing token.
 */
"use client";

import { Fragment, useRef, type CSSProperties, type HTMLAttributes, type Ref } from "react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { splitLetters } from "../../../../core/letters.js";
import { textEffectsStep, textEffectsWords, useTextEffectsInView } from "../../../../core/text-effects.js";

export type TextRevealSplit = "word" | "char";
export type TextRevealElement = "h1" | "h2" | "h3" | "h4" | "p" | "span" | "div";

export interface TextRevealProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
  /** The headline or sentence, e.g. "Ship the release notes before lunch". A "\n" starts a new line. */
  text: string;
  /** The element it renders as, e.g. "h1" for a hero. Headings take their name from the text, so it is read once. */
  as?: TextRevealElement;
  /** Rise word by word (default) or letter by letter, e.g. "char" for a short title. */
  split?: TextRevealSplit;
  /** Seconds before the first word rises, e.g. 0.2 to follow an image in. */
  delay?: number;
  /** Seconds between words or letters, e.g. 0.08 for a slower read. By default it shortens for long text, so the last word starts within 0.6 s. */
  stagger?: number;
  /** How soft each word starts, in px, e.g. 12. Default 8 for headings, 4 for body text. */
  blur?: number;
  /** Wait until it scrolls into view before playing, e.g. for a heading further down a landing page. */
  startOnView?: boolean;
  /** With `startOnView`, play only the first time (default), or every time it comes back into view. */
  once?: boolean;
  ref?: Ref<HTMLElement>;
}

const KEYFRAMES =
  "@keyframes kiln-text-reveal-rise{from{transform:translateY(.62em)}}" +
  "@keyframes kiln-text-reveal-fade{from{opacity:0}}" +
  "@keyframes kiln-text-reveal-focus{from{filter:blur(var(--text-reveal-blur,4px))}}" +
  // Before scripts know the reader's setting, the stylesheet already honours it.
  "@media (prefers-reduced-motion: reduce){.kiln-text-reveal-unit{animation:kiln-text-reveal-fade .15s ease-out backwards !important}}";

/** The clip hides the rise below the line through a feathered bottom edge, so a blurred word surfaces softly; its padding,
 *  undone by negative margins, leaves room for descenders and the blur without changing the layout. */
const CLIP = "inline-block align-top px-[0.16em] pt-[0.1em] pb-[0.24em] -mx-[0.16em] -mt-[0.1em] -mb-[0.24em] [mask-image:linear-gradient(black_calc(100%-0.18em),transparent)]";
const HEADINGS = new Set<TextRevealElement>(["h1", "h2", "h3", "h4"]);

/**
 * A headline or sentence that rises into place word by word (or letter by letter), each piece sharpening out of a soft
 * blur through its own clip. It plays as it mounts, from CSS, so it starts on first paint; change its `key` to replay
 * it. Screen readers read the plain text once.
 */
export function TextReveal({ text, as = "h2", split = "word", delay = 0, stagger, blur, startOnView = false, once = true, className = "", style, ref, ...rest }: TextRevealProps) {
  const reduce = useReduceMotion();
  const own = useRef<HTMLElement | null>(null);
  const seen = useTextEffectsInView(own, { enabled: startOnView, once, amount: 0.4 });
  const lines = text.split("\n").map(textEffectsWords);
  const units = lines.reduce((sum, words) => sum + words.reduce((n, w) => n + (split === "char" ? splitLetters(w.text).length : w.text ? 1 : 0), 0), 0);
  const step = stagger ?? textEffectsStep(units, split === "char" ? 0.02 : 0.05, 0.6);
  const named = HEADINGS.has(as);
  const spoken = text.replace(/\s*\n\s*/g, " ");
  const Tag = as as "h2";
  let index = 0;

  const unit = (piece: string, lineIndex: number) => {
    const at = delay + index++ * step + lineIndex * step;
    const unitStyle: CSSProperties = !seen
      ? { opacity: 0 }
      : reduce
        ? { animation: "kiln-text-reveal-fade 0.15s ease-out backwards" }
        : {
            animation: `kiln-text-reveal-rise .76s var(--kiln-ease-out) ${at}s backwards, kiln-text-reveal-fade .44s var(--kiln-ease-out) ${at}s backwards, kiln-text-reveal-focus .58s var(--kiln-ease-out) ${at}s backwards`,
          };
    return (
      <span key={index} className={`kiln-text-reveal-unit inline-block ${split === "char" ? "whitespace-pre" : ""}`} style={unitStyle}>
        {piece}
      </span>
    );
  };

  return (
    <>
      <style href="kiln-text-reveal" precedence="kiln">
        {KEYFRAMES}
      </style>
      <Tag
        {...rest}
        ref={(node: HTMLElement | null) => {
          own.current = node;
          if (typeof ref === "function") return ref(node);
          if (ref) ref.current = node;
        }}
        aria-label={named ? spoken : undefined}
        className={`m-0 text-balance text-ink ${className}`}
        style={{ ...style, "--text-reveal-blur": `${blur ?? (named ? 8 : 4)}px` } as CSSProperties}
      >
        {named ? null : <span className="sr-only">{spoken}</span>}
        {lines.map((words, lineIndex) => (
          <Fragment key={lineIndex}>
            <span className="block" aria-hidden="true">
              <span dir="auto">
                {words.map((word, wordIndex) => (
                  <Fragment key={wordIndex}>
                    {word.text && <span className={CLIP}>{split === "char" ? splitLetters(word.text).map((char) => unit(char, lineIndex)) : unit(word.text, lineIndex)}</span>}
                    {word.trailing}
                  </Fragment>
                ))}
              </span>
            </span>
            {lineIndex < lines.length - 1 ? " " : null}
          </Fragment>
        ))}
      </Tag>
    </>
  );
}
