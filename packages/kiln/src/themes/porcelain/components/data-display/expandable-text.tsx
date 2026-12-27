/*!
 * Kiln · Porcelain · Expandable text
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/expandable-text/expandable-text.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: utilities instead of a CSS module; the open state through Kiln's controllable pair; the toggle's
 * focus ring; text that can't be measured yet (in a hidden tab) keeps its toggle instead of losing it; the shared
 * reduced-motion hook (it opens and closes at once) and Kiln's tokens.
 */
"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ComponentProps, type FocusEvent, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { animate, motion, useMotionValue, useTransform, type AnimationPlaybackControls } from "motion/react";
import { useMergedRefs } from "../../../../core/refs.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { useControllableState } from "../../../../core/state.js";

export interface ExpandableTextProps extends Omit<ComponentProps<"div">, "children"> {
  /** The text: a string, paragraphs or inline links, e.g. a product description. Screen readers get all of it while it is clamped. */
  children: ReactNode;
  /** How many lines show while it is closed, e.g. 2. */
  lines?: number;
  /** Whether it is open, for controlled use. */
  expanded?: boolean;
  /** Whether it starts open when uncontrolled. */
  defaultExpanded?: boolean;
  /** Called with the new state when Read more or Show less is pressed, e.g. (open) => track("description", open). */
  onExpandedChange?: (expanded: boolean) => void;
  /** The toggle's label while closed, e.g. "Show full description". */
  moreLabel?: string;
  /** The toggle's label while open, e.g. "Hide description". */
  lessLabel?: string;
}

/** A soft ease-out: it answers the press at once, then spends most of its time settling, so a long text glides open. */
const EASE = [0.32, 0.5, 0.2, 1] as const;
/** Opening takes 500 to 600 ms and closing 400 to 450 ms, growing gently with the distance the text travels. */
const openFor = (distance: number) => 0.5 + Math.min(distance / 1600, 0.1);
const closeFor = (distance: number) => 0.4 + Math.min(distance / 2000, 0.05);

/**
 * Long text clamped to a few lines with a soft fade over the last one. Read more opens it to its full height, and Show
 * less closes it again, bringing its start back into view if that had scrolled away. The toggle appears only when the
 * text really overflows, and stays right as the width or font changes.
 */
export function ExpandableText({
  children,
  lines = 3,
  expanded: expandedProp,
  defaultExpanded = false,
  onExpandedChange,
  moreLabel = "Read more",
  lessLabel = "Show less",
  className = "",
  style,
  onFocusCapture,
  ref,
  ...rest
}: ExpandableTextProps) {
  const [expanded, setExpanded] = useControllableState(expandedProp, defaultExpanded, onExpandedChange);
  // Long text is the common case, so the first render has the toggle and the first measurement removes it if the text fits.
  const [overflowing, setOverflowing] = useState(true);
  const [moving, setMoving] = useState(false);
  // The state the text has settled in. The clamp only changes once a move ends, so the height can be read before anything lifts.
  const [settled, setSettled] = useState(expanded);
  const reduce = useReduceMotion();
  const contentId = useId();
  const root = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const probe = useRef<HTMLSpanElement>(null);
  const clampHeight = useRef(0);
  const range = useRef({ from: 0, to: 0 });
  const running = useRef<AnimationPlaybackControls | null>(null);
  const lastExpanded = useRef(expanded);
  /** 0 is clamped, 1 is fully open. The height, the fade and the chevron all follow it, so they move in step. */
  const progress = useMotionValue(expanded ? 1 : 0);
  const height = useMotionValue<number | "auto">("auto");
  const rotate = useTransform(progress, [0, 1], [0, 180]);
  // The fade eases away as the text opens and returns only near the clamp, so new lines rise through a soft edge.
  const maskImage = useTransform(progress, (value) => {
    const fade = Math.pow(1 - Math.min(Math.max(value, 0), 1), 1.35);
    return fade <= 0.002 ? "none" : `linear-gradient(to bottom, black calc(100% - 1.6lh), color-mix(in srgb, black ${((1 - fade * 0.96) * 100).toFixed(1)}%, transparent) 100%)`;
  });

  useEffect(
    () =>
      progress.on("change", (value) => {
        if (!running.current) return;
        const { from, to } = range.current;
        height.set(from + (to - from) * value);
      }),
    [progress, height],
  );

  // The probe is exactly `lines` lines tall in the text's own line height, so fonts, sizes and wrapping never need
  // working out by hand. Nothing laid out yet (a hidden tab) decides nothing.
  useLayoutEffect(() => {
    const probeNode = probe.current;
    const innerNode = inner.current;
    if (!probeNode || !innerNode) return;
    const measure = () => {
      const clamp = probeNode.getBoundingClientRect().height;
      if (clamp <= 0) return;
      clampHeight.current = clamp;
      setOverflowing(innerNode.getBoundingClientRect().height > clamp + 1);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(probeNode);
    observer.observe(innerNode);
    return () => observer.disconnect();
  }, [lines]);

  // Move whenever the open state changes, from the toggle or the caller. A change mid-way carries on from the current height.
  useLayoutEffect(() => {
    if (lastExpanded.current === expanded) return;
    lastExpanded.current = expanded;
    const node = content.current;
    const innerNode = inner.current;
    running.current?.stop();
    running.current = null;
    if (!node || !innerNode || reduce || !clampHeight.current) {
      progress.set(expanded ? 1 : 0);
      height.set("auto");
      setMoving(false);
      setSettled(expanded);
      return;
    }
    const full = innerNode.getBoundingClientRect().height;
    const clamp = Math.min(clampHeight.current, full);
    const current = node.getBoundingClientRect().height;
    range.current = { from: clamp, to: full };
    const span = Math.max(full - clamp, 1);
    progress.jump(Math.min(Math.max((current - clamp) / span, 0), 1));
    // Pin the current height before the clamp lifts, so nothing jumps for a frame.
    node.style.height = `${current}px`;
    height.set(current);
    setMoving(true);
    const target = expanded ? 1 : 0;
    const distance = Math.abs(target - progress.get()) * span;
    running.current = animate(progress, target, {
      duration: expanded ? openFor(distance) : closeFor(distance),
      ease: [...EASE],
      onComplete: () => {
        running.current = null;
        height.set("auto");
        setMoving(false);
        setSettled(expanded);
      },
    });
  }, [expanded, reduce, progress, height]);

  useEffect(() => () => running.current?.stop(), []);

  const toggle = (next: boolean) => {
    // Closing from far down the page would leave the reader below the text: bring its start back into view.
    const node = root.current;
    if (!next && node && node.getBoundingClientRect().top < 0) node.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
    setExpanded(next);
  };

  // A link or button hidden below the clamp opens the text when it takes keyboard focus.
  const onFocus = (event: FocusEvent<HTMLDivElement>) => {
    onFocusCapture?.(event);
    const box = content.current;
    if (expanded || !overflowing || !box || event.target === box || !box.contains(event.target)) return;
    if (event.target.getBoundingClientRect().bottom > box.getBoundingClientRect().bottom + 1) toggle(true);
  };

  const clamped = !settled && !moving && overflowing;
  const masked = overflowing && (!settled || moving);
  const lineBox = `calc(${lines} * 1lh)`;
  return (
    <div {...rest} ref={useMergedRefs(root, ref)} onFocusCapture={onFocus} className={`grid min-w-0 justify-items-start gap-2 text-body leading-6 text-ink-muted ${className}`} style={style}>
      <motion.div
        ref={content}
        id={contentId}
        data-clamped={clamped ? "" : undefined}
        className="relative w-full min-w-0 overflow-hidden [overflow-wrap:anywhere]"
        style={{ height, maxHeight: clamped ? lineBox : undefined, WebkitMaskImage: masked ? maskImage : "none", maskImage: masked ? maskImage : "none" }}
      >
        <span ref={probe} aria-hidden="true" className="pointer-events-none invisible absolute top-0 left-0 w-0" style={{ height: lineBox } as CSSProperties} />
        <div ref={inner} className="[&>:first-child]:mt-0 [&>:last-child]:mb-0 [&_p]:mt-0 [&_p]:mb-3">
          {children}
        </div>
      </motion.div>
      {overflowing && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={contentId}
          onClick={() => toggle(!expanded)}
          className="-ml-1 inline-flex min-h-7 items-center gap-1 rounded-control-xs px-1 font-medium text-ink outline-none transition-colors duration-150 hover:text-ink-muted focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel active:text-ink-faint"
        >
          {/* Both labels share one cell, so the button keeps the wider width and the chevron never jumps as they cross. */}
          <span className="inline-grid justify-items-start">
            {[moreLabel, lessLabel].map((text, index) => {
              const active = (index === 1) === expanded;
              return (
                <span
                  key={index}
                  aria-hidden={active ? undefined : true}
                  className={`pointer-events-none col-start-1 row-start-1 ${reduce ? "" : "transition-[opacity,transform,filter] duration-300 ease-glide"} ${active ? "translate-y-0 opacity-100 blur-none" : `${index === 0 ? "-translate-y-1" : "translate-y-1"} opacity-0 blur-[2px]`}`}
                >
                  {text}
                </span>
              );
            })}
          </span>
          <motion.span aria-hidden="true" className="inline-flex text-ink-muted" style={{ rotate }}>
            <ChevronDown size={16} strokeWidth={1.75} />
          </motion.span>
        </button>
      )}
    </div>
  );
}
