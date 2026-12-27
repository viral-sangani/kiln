/*!
 * Kiln · Porcelain · Scroll reveal
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/in-view-title/in-view-title.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/scroll-reveal.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: beUI's reveal for any block and Arc's five title styles in one module, sharing Arc's safety nets
 * (content already scrolled past shows at once; server-rendered content shows by itself if scripts are late);
 * content that takes keyboard focus shows at once; utilities instead of a CSS module; the shared reduced-motion hook
 * (no movement: it is simply there) and Kiln's motion tokens.
 */
"use client";

import { Fragment, useRef, useState, useSyncExternalStore, type ComponentProps, type ReactNode, type Ref, type RefObject } from "react";
import { motion, type Transition } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { splitLetters } from "../../../../core/letters.js";
import { durations, easings } from "../../../../core/motion.js";
import { useTextEffectsInView } from "../../../../core/text-effects.js";

export type ScrollRevealTitleVariant = "blur" | "word" | "line" | "tracking" | "wipe";

type NativeDiv = Omit<ComponentProps<"div">, "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface ScrollRevealProps extends NativeDiv {
  /** What shows as it scrolls in, e.g. a feature card or a row of logos. */
  children: ReactNode;
  /** How far below its place it starts, in px, e.g. 24. */
  y?: number;
  /** How soft it starts, in px, e.g. 4. 0 turns the blur off. */
  blur?: number;
  /** Seconds the reveal takes, e.g. 0.8. */
  duration?: number;
  /** Seconds to wait once it is in view, e.g. 0.1 times its place in a row, to stagger a grid. */
  delay?: number;
  /** Reveal only the first time (default), or hide again when it leaves and reveal on every entry. */
  once?: boolean;
  /** How much of it must show before it reveals, 0 to 1, e.g. 0.5. */
  amount?: number;
  /** A scrolling box to watch instead of the page, e.g. a panel's ref. */
  root?: RefObject<Element | null>;
  ref?: Ref<HTMLDivElement>;
}

export interface ScrollRevealTitleProps extends NativeDiv {
  /** The title, e.g. "Everything your team ships, in one place". Screen readers read it once, as written. */
  text: string;
  /** How it arrives: "blur" sharpens word by word and suits most headings; "word" and "line" rise out of a clip, for
   *  editorial pages; "tracking" opens tight letter spacing; "wipe" uncovers it left to right through a soft edge. */
  variant?: ScrollRevealTitleVariant;
  /** The heading level, e.g. "h1" for the page title. */
  as?: "h1" | "h2" | "h3" | "h4";
  /** Where the lines break for "line", e.g. ["Everything your team ships,", "in one place"]. Defaults to one line. */
  lines?: string[];
  /** Classes for the heading itself, e.g. "text-display font-semibold". `className` goes on the box around it. */
  titleClassName?: string;
  /** Reveal only the first time (default), or every time it comes back into view. */
  once?: boolean;
  /** A scrolling box to watch instead of the page, e.g. a panel's ref. */
  root?: RefObject<Element | null>;
  ref?: Ref<HTMLDivElement>;
}

const KEYFRAMES =
  "@keyframes kiln-scroll-reveal-settle{to{opacity:1;transform:none;filter:none;--wipe:0%;mask-image:none;-webkit-mask-image:none}}" +
  // Server-rendered content starts hidden; if scripts have not taken over after 2.4 s it shows anyway.
  ".kiln-scroll-reveal-pending .kiln-scroll-reveal-part,.kiln-scroll-reveal-pending.kiln-scroll-reveal-part{animation:kiln-scroll-reveal-settle .4s ease-out 2.4s forwards}" +
  "@media (prefers-reduced-motion: reduce){.kiln-scroll-reveal-pending .kiln-scroll-reveal-part,.kiln-scroll-reveal-pending.kiln-scroll-reveal-part{animation:kiln-scroll-reveal-settle 0s forwards}}";

const noSubscribe = () => () => {};

/** True after hydration; false on the server and in the first client render, so both agree. */
function useHydrated() {
  return useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );
}

function mergeRefs(own: RefObject<HTMLDivElement | null>, ref: Ref<HTMLDivElement> | undefined) {
  return (node: HTMLDivElement | null) => {
    own.current = node;
    if (typeof ref === "function") return ref(node);
    if (ref) ref.current = node;
  };
}

/** Transform settles longest, blur clears sooner and opacity leads, so text reads before it has fully arrived. Hiding
 *  again is one quick fade with no stagger. */
function reveal(instant: boolean, visible: boolean, delay: number, settle = 0.8): Transition {
  if (instant) return { duration: 0 };
  if (!visible) return { duration: durations.fast, ease: easings.out };
  const track = (duration: number) => ({ duration, delay, ease: easings.out });
  return { y: track(settle), x: track(settle), "--wipe": track(settle), filter: track(settle * 0.78), opacity: track(settle * 0.56) };
}

/**
 * Fades and lifts any block into place as it scrolls into view, sharpening from a soft blur. Content above the viewport
 * shows at once, focus inside shows it at once, and with reduced motion it is simply there.
 */
export function ScrollReveal({ children, y = 16, blur = 6, duration = 0.6, delay = 0, once = true, amount = 0.3, root, className = "", onFocusCapture, ref, ...rest }: ScrollRevealProps) {
  const reduce = useReduceMotion();
  const hydrated = useHydrated();
  const own = useRef<HTMLDivElement | null>(null);
  const seen = useTextEffectsInView(own, { once, amount, root });
  // Keyboard focus that lands inside shows it at once, so focus never sits on something invisible.
  const [focused, setFocused] = useState(false);
  const visible = reduce || seen || focused;
  const hidden = { opacity: 0, y, filter: blur > 0 ? `blur(${blur}px)` : "blur(0px)" };
  const shown = { opacity: 1, y: 0, filter: "blur(0px)" };
  return (
    <>
      <style href="kiln-scroll-reveal" precedence="kiln">
        {KEYFRAMES}
      </style>
      <motion.div
        {...rest}
        ref={mergeRefs(own, ref)}
        onFocusCapture={(event) => {
          onFocusCapture?.(event);
          setFocused(true);
        }}
        initial={false}
        animate={visible ? shown : hidden}
        transition={reduce || focused ? { duration: 0 } : visible ? { duration, delay, ease: easings.out } : { duration: durations.fast, ease: easings.out }}
        className={`kiln-scroll-reveal-part ${hydrated ? "" : "kiln-scroll-reveal-pending"} ${className}`}
      >
        {children}
      </motion.div>
    </>
  );
}

/**
 * A section title that reveals itself once it scrolls into view, in one of five styles. Titles already scrolled past
 * show at once, server-rendered titles appear by themselves if scripts are slow, and with reduced motion the title is
 * simply there.
 */
export function ScrollRevealTitle({ text, variant = "blur", as = "h2", lines, titleClassName = "", once = true, root, className = "", ref, ...rest }: ScrollRevealTitleProps) {
  const reduce = useReduceMotion();
  const hydrated = useHydrated();
  const own = useRef<HTMLDivElement | null>(null);
  const seen = useTextEffectsInView(own, { once, amount: 0.45, root });
  const visible = reduce || seen;
  const instant = reduce;
  const Tag = as;
  const words = text.split(/\s+/).filter(Boolean);
  const step = Math.min(0.06, 0.4 / Math.max(words.length, 1));
  const part = "kiln-scroll-reveal-part inline-block";
  const heading = `m-0 text-ink ${titleClassName}`;

  let body: ReactNode;
  if (variant === "wipe") {
    // A soft-edged mask sweeps across instead of a hard clip, so no letter is ever cut mid-stroke. The mask is 2.3 times
    // the title's width, so its feather sits fully outside at both ends of the sweep.
    body = (
      <motion.div
        className="kiln-scroll-reveal-part -mx-[0.12em] -mt-[0.1em] -mb-[0.22em] px-[0.12em] pt-[0.1em] pb-[0.22em] [mask-image:linear-gradient(90deg,black_44%,transparent_56%)] [mask-position:var(--wipe,0%)_0] [mask-repeat:no-repeat] [mask-size:230%_100%]"
        initial={false}
        animate={visible ? { "--wipe": "0%", x: "0em" } : { "--wipe": "100%", x: "-0.12em" }}
        transition={reveal(instant, visible, 0, 0.9)}
      >
        <Tag className={heading}>{text}</Tag>
      </motion.div>
    );
  } else if (variant === "line") {
    const titleLines = lines?.length ? lines : [text];
    body = (
      <Tag aria-label={text} className={heading}>
        {titleLines.map((line, index) => (
          <span key={`${line}-${index}`} aria-hidden="true" className="-mx-[0.12em] -mt-[0.06em] -mb-[0.18em] block overflow-hidden px-[0.12em] pt-[0.06em] pb-[0.18em]">
            <motion.span className={part} initial={false} animate={visible ? { y: "0%", opacity: 1 } : { y: "112%", opacity: 0 }} transition={reveal(instant, visible, index * 0.08, 0.86)}>
              {line}
            </motion.span>
          </span>
        ))}
      </Tag>
    );
  } else {
    body = (
      <Tag aria-label={text} className={heading}>
        <span dir="auto">
          {words.map((word, index) => (
            <Fragment key={`${word}-${index}`}>
              {variant === "word" ? (
                <span aria-hidden="true" className="-mx-[0.14em] -mt-[0.08em] -mb-[0.2em] inline-block overflow-hidden px-[0.14em] pt-[0.08em] pb-[0.2em] align-top">
                  <motion.span className={part} initial={false} animate={visible ? { y: "0em", opacity: 1 } : { y: "0.9em", opacity: 0 }} transition={reveal(instant, visible, index * step)}>
                    {word}
                  </motion.span>
                </span>
              ) : variant === "blur" ? (
                <motion.span
                  aria-hidden="true"
                  className={part}
                  initial={false}
                  animate={visible ? { opacity: 1, y: "0em", filter: "blur(0px)" } : { opacity: 0, y: "0.2em", filter: "blur(8px)" }}
                  transition={reveal(instant, visible, index * step)}
                >
                  {word}
                </motion.span>
              ) : (
                <TrackingWord word={word} delay={index * 0.032} visible={visible} instant={instant} />
              )}
              {index < words.length - 1 ? " " : null}
            </Fragment>
          ))}
        </span>
      </Tag>
    );
  }

  return (
    <>
      <style href="kiln-scroll-reveal" precedence="kiln">
        {KEYFRAMES}
      </style>
      <div {...rest} ref={mergeRefs(own, ref)} className={`min-w-0 ${hydrated ? "" : "kiln-scroll-reveal-pending"} ${className}`}>
        {body}
      </div>
    </>
  );
}

/** Letters start bunched toward the word's centre and open out to their places as the word sharpens. */
function TrackingWord({ word, delay, visible, instant }: { word: string; delay: number; visible: boolean; instant: boolean }) {
  const letters = splitLetters(word);
  const center = (letters.length - 1) / 2;
  return (
    <motion.span
      aria-hidden="true"
      className="kiln-scroll-reveal-part inline-block whitespace-nowrap"
      initial={false}
      animate={visible ? { opacity: 1, filter: "blur(0px)" } : { opacity: 0, filter: "blur(4px)" }}
      transition={reveal(instant, visible, delay, 0.9)}
    >
      {letters.map((letter, index) => (
        <motion.span key={index} className="kiln-scroll-reveal-part inline-block" initial={false} animate={{ x: visible ? "0em" : `${(center - index) * 0.06}em` }} transition={reveal(instant, visible, delay, 1)}>
          {letter}
        </motion.span>
      ))}
    </motion.span>
  );
}
