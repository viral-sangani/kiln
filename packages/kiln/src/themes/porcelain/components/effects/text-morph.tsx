/*!
 * Kiln · Porcelain · Text morph
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/text-morph/text-morph.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/text-morph.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: beUI's longest-common-subsequence pairing (in core/text-effects) decides which letters stay, so a
 * kept letter glides even when it moves past a change; Arc's soft trailing edge, sharpening letters and springing
 * width; `text` like Kiln's other text effects; utilities instead of a CSS module; the shared reduced-motion hook
 * (letters change in place) and Kiln's motion tokens; the trailing edge is on the left in a right-to-left page.
 */
"use client";

import { useEffect, useLayoutEffect, useRef, useState, type HTMLAttributes, type Ref } from "react";
import { AnimatePresence, animate, motion, type AnimationPlaybackControls } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { textEffectsMorphNext, textEffectsMorphStart } from "../../../../core/text-effects.js";

export type TextMorphElement = "span" | "div" | "p" | "strong" | "h1" | "h2" | "h3" | "h4";

export interface TextMorphProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
  /** The text; a new value morphs from the last one, e.g. "Publishing" after "Publish". Screen readers read it as written. */
  text: string;
  /** The element it renders as, e.g. "h2" for a title that changes with a tab. */
  as?: TextMorphElement;
  ref?: Ref<HTMLElement>;
}

/** Leaving letters start to clear just before the first new one sharpens in their place. */
const HANDOFF = 0.05;
const STAGGER = 0.032;
const measure = (node: HTMLElement) => node.getBoundingClientRect().width;

/**
 * One short line that morphs into the next in place: letters both texts share glide to their new places, new letters
 * rise and sharpen in one after another, and leaving ones blur away, while the width follows on a spring so the text
 * around it glides instead of jumping. For words that change a few letters at a time, such as Publish, Publishing and
 * Published. It stays on one line.
 */
export function TextMorph({ text, as = "span", className = "", ref, ...rest }: TextMorphProps) {
  const reduce = useReduceMotion();
  const [morph, setMorph] = useState(() => textEffectsMorphStart(text));
  // The next morph is worked out while rendering, so the new letters and their ids land in the same commit as the text.
  let current = morph;
  if (morph.text !== text) {
    current = textEffectsMorphNext(morph, text);
    setMorph(current);
  }

  const frame = useRef<HTMLSpanElement>(null);
  const track = useRef<HTMLSpanElement>(null);
  const width = useRef(0);
  const sizing = useRef<AnimationPlaybackControls | null>(null);

  // The frame holds an explicit width, so a new text never snaps it; the spring follows the track, which already has
  // the new letters in place.
  useLayoutEffect(() => {
    const frameNode = frame.current;
    const trackNode = track.current;
    if (!frameNode || !trackNode) return;
    const next = measure(trackNode);
    if (width.current && Math.abs(next - width.current) > 0.5 && !reduce) sizing.current = animate(frameNode, { width: next }, springs.glide);
    else {
      sizing.current?.stop();
      frameNode.style.width = next ? `${next}px` : "";
    }
    width.current = next;
  }, [text, reduce]);

  // Fonts loading or a responsive size change the width without a new text: follow at once.
  useEffect(() => {
    const frameNode = frame.current;
    const trackNode = track.current;
    if (!frameNode || !trackNode || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      const next = measure(trackNode);
      if (Math.abs(next - width.current) < 0.5) return;
      sizing.current?.stop();
      frameNode.style.width = `${next}px`;
      width.current = next;
    });
    observer.observe(trackNode);
    return () => observer.disconnect();
  }, []);

  const Tag = as as "span";
  return (
    <Tag {...rest} ref={ref as Ref<HTMLSpanElement>} className={className}>
      <span className="sr-only">{text}</span>
      {/* The mask feathers the trailing edge: new letters show through it as the frame grows, leaving ones fade as it
          shrinks. Padding undone by negative margins gives the blur room without changing the layout. */}
      <span
        ref={frame}
        aria-hidden="true"
        className="relative -my-[0.5em] -me-[0.5em] -ms-[0.2em] box-content inline-block whitespace-nowrap py-[0.5em] pe-[0.5em] ps-[0.2em] text-start align-bottom [mask-image:linear-gradient(90deg,black_calc(100%-0.5em),transparent)] rtl:[mask-image:linear-gradient(270deg,black_calc(100%-0.5em),transparent)]"
      >
        <span ref={track} dir="auto" className="relative inline-block whitespace-nowrap">
          <AnimatePresence mode="popLayout" initial={false}>
            {current.glyphs.map(({ id, char }) => {
              const order = current.entering.get(id) ?? 0;
              return (
                <motion.span
                  key={id}
                  layout={reduce ? false : "position"}
                  layoutDependency={current}
                  className="inline-block origin-[50%_60%] whitespace-pre"
                  initial={reduce ? false : { opacity: 0, scale: 0.8, y: "0.14em", filter: "blur(4px)" }}
                  animate={{ opacity: 1, scale: 1, y: "0em", filter: "blur(0px)" }}
                  exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.86, y: "-0.1em", filter: "blur(4px)", transition: { duration: durations.base, ease: easings.out } }}
                  transition={reduce ? { duration: 0 } : { layout: springs.glide, default: { duration: durations.slow, ease: easings.out, delay: HANDOFF + Math.min(order, 8) * STAGGER } }}
                >
                  {char === " " ? " " : char}
                </motion.span>
              );
            })}
          </AnimatePresence>
        </span>
      </span>
    </Tag>
  );
}
