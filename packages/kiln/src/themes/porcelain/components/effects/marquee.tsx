/*!
 * Kiln · Porcelain · Marquee
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/marquee.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from Arc (https://github.com/kuratlielia/uiarc), registry/blocks/logo-marquee/logo-marquee.tsx @ 8302b52 (the pause control, the list semantics and the reduced-motion layout). Copyright (c) 2026 Elia Kuratli.
 * Changed for Kiln: the keyframes ship with the component; the track repeats as often as it takes to fill the strip,
 * so a short list never leaves a gap; a `paused` / `defaultPaused` / `onPausedChange` pair, a Pause and Play button
 * (WCAG 2.2.2) and a pause while anything inside has focus; `duration` in seconds per loop; the first copy is a named
 * list and the copies are hidden and inert; with reduced motion nothing moves and the items wrap, centred.
 */
"use client";

import { Children, useId, useLayoutEffect, useRef, useState, type ComponentProps, type CSSProperties, type ReactNode, type Ref } from "react";
import { Pause, Play } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { useControllableState } from "../../../../core/state.js";
import { IconButton } from "../actions/icon-button.js";

export type MarqueeDirection = "left" | "right" | "up" | "down";

export interface MarqueeProps extends Omit<ComponentProps<"div">, "children" | "ref"> {
  /** The items, each one a child: logos, testimonials, tags. Each is wrapped in a list item. */
  children: ReactNode;
  /** Names the strip and its list, e.g. "Teams that ship with us". Read before the items. */
  label: string;
  /** Which way the items travel. "up" and "down" need a height on the marquee. */
  direction?: MarqueeDirection;
  /** Seconds for one full loop, so higher is slower, e.g. 40. */
  duration?: number;
  /** Space between items, and between the repeats, as a CSS length, e.g. "3rem". */
  gap?: string;
  /** Holds the strip still while the pointer is over it, so an item can be read. */
  pauseOnHover?: boolean;
  /** Fades the leading and trailing edges. */
  fade?: boolean;
  /** Shows a Pause and Play button after the strip. Moving content that lasts more than five seconds needs one (WCAG 2.2.2): turn it off only when you offer your own, through `paused`. */
  controls?: boolean;
  /** Whether it is paused, for controlled use. */
  paused?: boolean;
  /** Whether it starts paused, uncontrolled. */
  defaultPaused?: boolean;
  /** Called with the new state when the Pause and Play button is pressed. */
  onPausedChange?: (paused: boolean) => void;
  /** Names the button while the strip moves, e.g. "Pause logos". */
  pauseLabel?: string;
  /** Names the button while the strip is paused, e.g. "Play logos". */
  playLabel?: string;
  ref?: Ref<HTMLDivElement>;
}

const KEYFRAMES =
  "@keyframes kiln-marquee-x{from{transform:translate3d(0,0,0)}to{transform:translate3d(calc(-100% - var(--marquee-gap)),0,0)}}@keyframes kiln-marquee-y{from{transform:translate3d(0,0,0)}to{transform:translate3d(0,calc(-100% - var(--marquee-gap)),0)}}";

/** A strip of items that scrolls on a seamless loop: logos under a hero, testimonials, a ticker of tags. */
export function Marquee({
  children,
  label,
  direction = "left",
  duration = 30,
  gap = "2.5rem",
  pauseOnHover = true,
  fade = true,
  controls = true,
  paused: pausedProp,
  defaultPaused = false,
  onPausedChange,
  pauseLabel = "Pause scrolling",
  playLabel = "Resume scrolling",
  className = "",
  style,
  ref,
  ...rest
}: MarqueeProps) {
  const reduce = useReduceMotion();
  const [paused, setPaused] = useControllableState(pausedProp, defaultPaused, onPausedChange);
  const vertical = direction === "up" || direction === "down";
  const reverse = direction === "right" || direction === "down";
  const items = Children.toArray(children);
  const listId = useId();
  const strip = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLUListElement>(null);
  // Enough copies to cover the strip once more than its length, so the loop never shows a gap.
  const [copies, setCopies] = useState(2);

  useLayoutEffect(() => {
    if (reduce) return;
    const box = strip.current;
    const track = first.current;
    if (!box || !track || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const room = vertical ? box.clientHeight : box.clientWidth;
      const length = vertical ? track.offsetHeight : track.offsetWidth;
      if (!room || !length) return;
      const next = Math.min(12, Math.max(2, Math.ceil(room / length) + 1));
      setCopies((was) => (was === next ? was : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    observer.observe(track);
    return () => observer.disconnect();
  }, [reduce, vertical, items.length]);

  const mask = vertical
    ? "linear-gradient(to bottom, transparent, #000 10%, #000 90%, transparent)"
    : "linear-gradient(to right, transparent, #000 8%, #000 92%, transparent)";
  const moving = !reduce;

  const list = (index: number) => (
    <ul
      key={index}
      ref={index === 0 ? first : undefined}
      id={index === 0 ? listId : undefined}
      aria-label={index === 0 ? label : undefined}
      aria-hidden={index > 0 || undefined}
      inert={index > 0}
      style={
        moving
          ? {
              animationName: vertical ? "kiln-marquee-y" : "kiln-marquee-x",
              animationDuration: `${duration}s`,
              animationTimingFunction: "linear",
              animationIterationCount: "infinite",
              animationDirection: reverse ? "reverse" : "normal",
              animationPlayState: paused ? "paused" : undefined,
            }
          : undefined
      }
      className={`m-0 flex ${moving ? "shrink-0" : "min-w-0 flex-1"} list-none items-center gap-(--marquee-gap) p-0 ${vertical ? "flex-col" : "flex-row"} ${
        moving && pauseOnHover ? "group-hover/marquee:[animation-play-state:paused]" : ""
      } ${moving ? "group-focus-within/marquee:[animation-play-state:paused] will-change-transform" : "flex-wrap justify-center gap-y-4"}`}
    >
      {items.map((child, i) => (
        <li key={i} className="flex shrink-0 items-center">
          {child}
        </li>
      ))}
    </ul>
  );

  return (
    <div
      {...rest}
      ref={ref}
      data-slot="marquee"
      data-paused={paused || undefined}
      style={{ ...style, "--marquee-gap": gap } as CSSProperties}
      className={`flex min-w-0 gap-2 ${vertical ? "flex-col" : "items-center"} ${className}`}
    >
      {moving && <style>{KEYFRAMES}</style>}
      <div
        ref={strip}
        style={moving && fade ? { maskImage: mask, WebkitMaskImage: mask } : undefined}
        className={`group/marquee relative flex min-h-0 min-w-0 flex-1 gap-(--marquee-gap) ${vertical ? "flex-col overflow-hidden" : "flex-row overflow-hidden"} ${moving ? "" : "justify-center"}`}
      >
        {moving ? Array.from({ length: copies }, (_, i) => list(i)) : list(0)}
      </div>
      {controls && moving && (
        <IconButton
          size="xs"
          variant="ghost"
          aria-label={paused ? playLabel : pauseLabel}
          aria-controls={listId}
          onClick={() => setPaused(!paused)}
          className={vertical ? "self-end" : ""}
        >
          {paused ? <Play strokeWidth={1.75} /> : <Pause strokeWidth={1.75} />}
        </IconButton>
      )}
    </div>
  );
}
