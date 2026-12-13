/*!
 * Kiln · Porcelain · Text scramble
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/text-scramble.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: the line keeps the final text's width while it scrambles, so nothing around it shifts; it can also
 * play on mount and on hover or focus; the frame maker lives in core/text-effects, where it is tested; Kiln's API
 * (native span props, `ref`); the shared reduced-motion hook (the text simply changes).
 */
"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { TEXT_EFFECTS_SCRAMBLE_GLYPHS, textEffectsScramble } from "../../../../core/text-effects.js";

export interface TextScrambleProps extends Omit<ComponentProps<"span">, "children"> {
  /** The text it resolves to, e.g. "Access granted". A new value scrambles into place. */
  text: string;
  /** Milliseconds the scramble takes, e.g. 900. By default it grows with the text, from 420 to 760. */
  duration?: number;
  /** The characters unresolved letters cycle through, e.g. "01" for a binary look. */
  glyphs?: string;
  /** Scramble once as it mounts, e.g. for a hero tag line. */
  playOnMount?: boolean;
  /** Scramble again when pointed at or focused, e.g. for a nav item. Inside a link or button, the link or button is what
   *  is pointed at and focused. */
  playOnHover?: boolean;
}

/** Steps between frames, in ms: about 25 changes a second reads as scrambling, faster as flicker. */
const FRAME = 40;

/**
 * Text that scrambles through random characters and resolves letter by letter, left to right, when it changes. The
 * line keeps the final text's width throughout, and screen readers read only the final text.
 */
export function TextScramble({
  text,
  duration,
  glyphs = TEXT_EFFECTS_SCRAMBLE_GLYPHS,
  playOnMount = false,
  playOnHover = false,
  className = "",
  ref,
  ...rest
}: TextScrambleProps) {
  const reduce = useReduceMotion();
  const [shown, setShown] = useState(text);
  // Each play bumps the run; the first render only plays with `playOnMount`.
  const [run, setRun] = useState(playOnMount ? 1 : 0);
  const [lastText, setLastText] = useState(text);
  if (lastText !== text) {
    setLastText(text);
    setRun((n) => n + 1);
  }
  const playing = useRef(false);

  useEffect(() => {
    if (run === 0 || reduce || !glyphs) {
      setShown(text);
      return;
    }
    const length = Array.from(text).length;
    const total = duration ?? Math.min(760, Math.max(420, length * 32));
    const started = performance.now();
    let frame = 0;
    let last = 0;
    playing.current = true;
    const tick = (now: number) => {
      if (now - last >= FRAME) {
        last = now;
        setShown(textEffectsScramble(text, (now - started) / total, glyphs));
      }
      if (now - started < total) frame = requestAnimationFrame(tick);
      else {
        playing.current = false;
        setShown(text);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      playing.current = false;
    };
  }, [run, text, duration, glyphs, reduce]);

  // Hover and focus are read on the link or button around it when there is one, since that is what people point at
  // and tab to; otherwise on the text itself.
  const own = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const node = own.current;
    if (!playOnHover || !node) return;
    const target = node.closest<HTMLElement>("a, button, [role='button'], [role='link'], [role='menuitem'], [role='tab']") ?? node;
    const replay = () => {
      if (!playing.current) setRun((n) => n + 1);
    };
    target.addEventListener("pointerenter", replay);
    target.addEventListener("focusin", replay);
    return () => {
      target.removeEventListener("pointerenter", replay);
      target.removeEventListener("focusin", replay);
    };
  }, [playOnHover]);

  return (
    <span
      {...rest}
      ref={(node) => {
        own.current = node;
        if (typeof ref === "function") return ref(node);
        if (ref) ref.current = node;
      }}
      className={`relative inline-grid whitespace-pre ${className}`}>
      <span className="sr-only">{text}</span>
      {/* The final text, unseen, holds the width; the scrambled frame sits over it in the same cell. */}
      <span aria-hidden="true" className="invisible col-start-1 row-start-1">
        {text}
      </span>
      <span aria-hidden="true" className="col-start-1 row-start-1">
        {reduce ? text : shown}
      </span>
    </span>
  );
}
