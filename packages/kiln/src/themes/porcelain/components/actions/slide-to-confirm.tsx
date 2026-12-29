/*!
 * Kiln · Porcelain · Slide to confirm
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/slide-action-button.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens; Kiln's API (`label`, the `completed` pair, `disabled`); a spoken hint and a status
 * line, so the keyboard path (Enter or Space) and the result are announced; `resetDelay` of 0 keeps it complete; the
 * shared reduced-motion hook and Kiln's springs.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps } from "react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { useMergedRefs } from "../../../../core/refs.js";

export interface SlideToConfirmProps extends Omit<ComponentProps<"div">, "children"> {
  /** The instruction on the track, and the handle's name, e.g. "Slide to pay". */
  label: string;
  /** Shown once it completes, e.g. "Paid". */
  completeLabel?: string;
  /** How far along the track (0 to 1) the handle must pass to complete, e.g. 0.9. */
  threshold?: number;
  /** Ms before the handle slides back after completing. 0 keeps it complete until `completed` turns false. */
  resetDelay?: number;
  /** Called when the handle is let go past the threshold, or on Enter or Space, e.g. () => pay(). */
  onComplete?: () => void;
  /** Controlled completed state, e.g. completed={paid}. */
  completed?: boolean;
  /** Starting completed state when uncontrolled. */
  defaultCompleted?: boolean;
  /** Called when it completes or resets, e.g. setPaid. */
  onCompletedChange?: (completed: boolean) => void;
  /** Dims it and stops the handle. */
  disabled?: boolean;
  /** The words it writes itself, to translate them, e.g. `{ hint: "Zum Ende ziehen oder Enter drücken." }`. */
  labels?: Partial<SlideToConfirmLabels>;
}

/** Every word Slide to confirm writes itself. */
export interface SlideToConfirmLabels {
  /** Read after the handle's name, to say how to use it: "Drag to the end, or press Enter, to confirm." */
  hint: string;
}

const DEFAULT_LABELS: SlideToConfirmLabels = {
  hint: "Drag to the end, or press Enter, to confirm.",
};

/** The handle's chevron bends into a check as it travels. */
const PATHS = ["M 8 5 L 15 12 L 8 19", "M 7 8 L 12 14 L 17 10", "M 5 12 L 10 17 L 19 7"];

/**
 * A track with a handle to drag to the end, for an action that should take a deliberate gesture, such as paying or
 * unlocking. A fill trails the handle, the instruction fades as it goes, and the chevron bends into a check. Let go
 * early and it springs back. With a keyboard, Enter or Space on the handle completes it.
 */
export function SlideToConfirm({
  label,
  completeLabel = "Confirmed",
  threshold = 0.82,
  resetDelay = 1200,
  onComplete,
  completed,
  defaultCompleted = false,
  onCompletedChange,
  disabled = false,
  labels,
  className = "",
  ref,
  ...rest
}: SlideToConfirmProps) {
  const lensSkin = useSkin("lens", "selection");
  const t = { ...DEFAULT_LABELS, ...labels };
  const reduce = useReduceMotion();
  const hintId = useId();
  const track = useRef<HTMLDivElement>(null);
  const trackRef = useMergedRefs(track, ref);
  const thumb = useRef<HTMLButtonElement>(null);
  const [done, setDone] = useControllableState(completed, defaultCompleted, onCompletedChange);
  const x = useMotionValue(0);
  const [max, setMax] = useState(0);
  const safe = Math.max(max, 1);
  const progress = useTransform(x, [0, safe], [0, 1]);
  const labelOpacity = useTransform(x, [0, safe * 0.35, safe * 0.65], [1, 0.75, 0]);
  const path = useTransform(progress, [0, 0.5, 1], PATHS);

  useLayoutEffect(() => {
    const t = track.current;
    const h = thumb.current;
    if (!t || !h) return;
    const measure = () => setMax(Math.max(t.clientWidth - h.offsetWidth - 8, 0));
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(t);
    observer.observe(h);
    return () => observer.disconnect();
  }, []);

  // The handle follows the state: to the end when complete, home when not.
  useEffect(() => {
    const to = done ? max : 0;
    if (reduce) return x.set(to);
    const controls = animate(x, to, springs.glide);
    return () => controls.stop();
  }, [done, max, reduce, x]);

  useEffect(() => {
    if (!done || !resetDelay) return;
    const timer = setTimeout(() => setDone(false), resetDelay);
    return () => clearTimeout(timer);
  }, [done, resetDelay, setDone]);

  const complete = () => {
    if (done || disabled) return;
    setDone(true);
    onComplete?.();
  };

  return (
    <div
      {...rest}
      ref={trackRef}
      data-state={done ? "complete" : "idle"}
      className={`relative h-14 w-72 max-w-full select-none overflow-hidden rounded-panel bg-inset p-1 shadow-[inset_0_0_0_1px_var(--kiln-line-soft)] ${disabled ? "opacity-[0.45]" : ""} ${className}`}
    >
      <motion.span aria-hidden="true" style={{ scaleX: progress }} className="absolute inset-0 origin-left bg-contrast will-change-transform" />
      <motion.span aria-hidden="true" style={{ opacity: labelOpacity }} className="pointer-events-none absolute inset-0 grid place-items-center ps-12 text-body font-medium text-ink">
        {label}
      </motion.span>
      <motion.span
        aria-hidden="true"
        initial={false}
        animate={{ opacity: done ? 1 : 0 }}
        transition={{ duration: reduce ? 0 : durations.fast, ease: easings.out }}
        className="pointer-events-none absolute inset-0 grid place-items-center text-body font-medium text-on-contrast"
      >
        {completeLabel}
      </motion.span>
      <motion.button
        {...lensSkin?.host}
        onUpdate={lensSkin?.moved && (() => thumb.current && lensSkin.moved?.(thumb.current))}
        ref={thumb}
        type="button"
        aria-label={label}
        aria-describedby={hintId}
        disabled={disabled}
        aria-disabled={done || undefined}
        drag={done || disabled ? false : "x"}
        dragConstraints={{ left: 0, right: max }}
        dragElastic={0}
        dragMomentum={false}
        style={{ x }}
        onDragEnd={() => {
          if (x.get() >= max * threshold) complete();
          else if (reduce) x.set(0);
          else animate(x, 0, springs.glide);
        }}
        onKeyDown={(event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          complete();
        }}
        whileTap={reduce || done || disabled ? undefined : { scale: 0.94 }}
        transition={springs.snap}
        className={`relative z-10 grid size-12 cursor-grab touch-none place-items-center rounded-[calc(var(--kiln-radius-panel)-4px)] outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-inset active:cursor-grabbing disabled:cursor-not-allowed ${done ? "cursor-default bg-panel text-ink shadow-button" : lensSkin ? "bg-panel text-ink shadow-button" : "bg-contrast text-on-contrast shadow-button-primary"}`}
      >
        {lensSkin?.layer}
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className="size-5">
          <motion.path d={path} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
        </svg>
      </motion.button>
      <span id={hintId} className="sr-only">
        {t.hint}
      </span>
      <span className="sr-only" role="status">
        {done ? completeLabel : ""}
      </span>
    </div>
  );
}
