/*!
 * Kiln · Porcelain · Download button
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/download-button.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens instead of shadcn colours (the fill is the solid accent under on-contrast text, its leading
 * edge a glint); Kiln's sizes, the family's press, springs and task round; the label rolls with Kiln's own label roll;
 * the progress bar sits beside the button, where screen readers can reach it, and Downloaded is announced; presses
 * are ignored while it works (aria-disabled); label props instead of a messages object; no sounds.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useEffect, useRef, useState, type ComponentProps } from "react";
import { AnimatePresence, animate, motion, useMotionTemplate, useMotionValue, useSpring, useTransform, type AnimationPlaybackControls, type Transition } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings, springs } from "../../../../core/motion.js";
import { clamp } from "../../../../core/controls.js";
import { MicroActionsRoll, microActionsEaseIn, microActionsSpring, microActionsTap, useMicroActionsAnnounce, useMicroActionsTask } from "../../../../core/micro-actions.js";

export type DownloadButtonSize = "sm" | "md" | "lg";

type NativeButton = Omit<ComponentProps<"button">, "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface DownloadButtonProps extends NativeButton {
  /**
   * Runs the download. Call `report` with progress from 0 to 1 to move the fill, and return a promise that settles when
   * it is done, e.g. `(report) => fetchWithProgress(url, report)`. If it rejects, the button is ready again at once.
   * Without it the fill runs on its own, as a demo.
   */
  onDownload?: (report: (progress: number) => void) => unknown;
  /** The word before downloading, e.g. "Download report". */
  label?: string;
  /** The word while it works, before the percentage, e.g. "Exporting". */
  downloadingLabel?: string;
  /** The button's name once done, also announced, e.g. "Report downloaded". */
  downloadedLabel?: string;
  /** Names the progress bar for screen readers, e.g. "Report download progress". */
  progressLabel?: string;
  /** 32, 36 or 40 px tall; done, the pill folds into a circle of that size. */
  size?: DownloadButtonSize;
  /** The pill's width in px, wide enough for the longest label and the percentage, e.g. 220. Default: 176, 184 or 192 by size. */
  width?: number;
}

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

const SIZES: Record<DownloadButtonSize, { box: string; height: number; width: number }> = {
  sm: { box: "h-8 text-label leading-[18px]", height: 32, width: 176 },
  md: { box: "h-9 text-body leading-5", height: 36, width: 184 },
  lg: { box: "h-10 text-body-lg leading-5", height: 40, width: 192 },
};

// The badge holds this long before it opens back into the button (ms).
const DONE_MS = 1300;
// Without onDownload, the fill runs over this long (s).
const DEMO_SECONDS = 2.4;
// One stripe period in px: the stripe layer slides this far per loop.
const STRIPE = 16;

const EXIT = { duration: 0.14, ease: easings.out } as const;
const FADE = { duration: 0.16, ease: easings.out } as const;
const DRAW = { duration: 0.32, ease: easings.out, delay: 0.22 } as const;
// While it works, an arrow keeps dropping into the tray.
const DROP: Transition = { duration: 0.9, ease: microActionsEaseIn, repeat: Infinity, times: [0, 0.6, 1] };
// The stripes drift evenly; easing would make them pulse.
const DRIFT = { duration: 0.7, ease: "linear", repeat: Infinity } as const;

/**
 * A download where the whole button is the progress bar. Colour sweeps across the pill with a bright leading edge and
 * drifting stripes, and the label turns light exactly where the fill has reached. Done, the pill folds into a round
 * badge where a check pops in, then opens back into the button as the colour drains away.
 */
export function DownloadButton({
  onDownload,
  label = "Download",
  downloadingLabel = "Downloading",
  downloadedLabel = "Downloaded",
  progressLabel = "Download progress",
  size = "md",
  width,
  type = "button",
  disabled,
  onClick,
  className = "",
  ...rest
}: DownloadButtonProps) {
  const buttonSkin = useSkin("button", "outline", disabled);
  const reduce = useReduceMotion();
  const { phase, run } = useMicroActionsTask({ minBusy: 0, doneFor: DONE_MS });
  const [percent, setPercent] = useState(0);
  const [said, say] = useMicroActionsAnnounce();
  const s = SIZES[size];
  const wide = width ?? s.width;

  // Progress drives one value; a spring smooths uneven reports into a steady sweep, and the clip and the edge read it.
  const target = useMotionValue(0);
  const smooth = useSpring(target, { stiffness: springs.glide.stiffness, damping: springs.glide.damping });
  const progress = reduce ? target : smooth;
  const right = useTransform(progress, (v) => `${(1 - clamp(v, 0, 1)) * 100}%`);
  const clip = useMotionTemplate`inset(0 ${right} 0 0)`;
  // The leading edge rides the fill: a full-width layer whose right edge sits at the progress.
  const edgeX = useTransform(progress, (v) => `${(clamp(v, 0, 1) - 1) * 100}%`);
  const fillOpacity = useMotionValue(0);
  const drain = useRef<AnimationPlaybackControls | null>(null);

  const report = (value: number) => {
    const v = clamp(value, 0, 1);
    target.set(v);
    setPercent(Math.round(v * 100));
  };
  const reset = () => {
    target.jump(0);
    smooth.jump(0);
    setPercent(0);
  };

  // Done gives way to idle: drain the colour as the pill opens back out, then reset the fill under it.
  const previous = useRef(phase);
  useEffect(() => {
    const was = previous.current;
    previous.current = phase;
    if (was !== "done" || phase !== "idle") return;
    const controls = animate(fillOpacity, 0, { duration: reduce ? 0 : 0.3, ease: easings.out });
    drain.current = controls;
    void controls.then(() => {
      if (drain.current !== controls) return;
      drain.current = null;
      target.jump(0);
      smooth.jump(0);
      setPercent(0);
    });
  }, [phase, reduce, fillOpacity, target, smooth]);

  const start = () => {
    // A press during the drain stops it, so it cannot pull the new fill back to 0.
    drain.current?.stop();
    drain.current = null;
    reset();
    fillOpacity.set(1);
    void run(async () => {
      if (onDownload) await onDownload(report);
      else await animate(0, 1, { duration: DEMO_SECONDS, ease: easings.inOut, onUpdate: report });
      report(1);
    }).then((ok) => {
      if (ok) say(downloadedLabel);
      else {
        fillOpacity.set(0);
        reset();
      }
    });
  };

  const done = phase === "done";
  const busy = phase === "busy";
  const word = phase === "idle" ? label : busy ? downloadingLabel : downloadedLabel;

  // The content is drawn twice, alike: in ink on the button, and light on the fill, clipped to the progress. Where the
  // fill has reached, you see the light copy.
  const content = (onFill: boolean) => (
    <motion.span
      aria-hidden={onFill || undefined}
      className="flex items-center justify-center gap-2 whitespace-nowrap"
      initial={false}
      animate={{ opacity: done ? 0 : 1, scale: done && !reduce ? 0.9 : 1 }}
      transition={done ? FADE : { ...FADE, delay: reduce ? 0 : 0.12 }}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-4 shrink-0 overflow-hidden">
        <path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
        <motion.g
          initial={false}
          animate={busy && !reduce ? { y: [-12, 0, 3], opacity: [0, 1, 0] } : { y: 0, opacity: 1 }}
          transition={busy && !reduce ? DROP : microActionsSpring}
        >
          <path d="M12 3v11" />
          <path d="M7.5 9.5L12 14l4.5-4.5" />
        </motion.g>
      </svg>
      <span className="inline-flex items-center gap-1">
        <MicroActionsRoll text={word} reserve={[label, downloadingLabel, downloadedLabel]} reduce={reduce} speak={!onFill} />
        {busy && (
          // A fixed slot, so the label never shifts as the number grows.
          <span aria-hidden className="inline-block w-[4ch] text-start tabular-nums">
            {percent}%
          </span>
        )}
      </span>
    </motion.span>
  );

  return (
    <span className="relative inline-flex shrink-0">
      <motion.button
        {...buttonSkin?.host}
        {...rest}
        type={type}
        disabled={disabled}
        aria-busy={busy || undefined}
        aria-disabled={phase !== "idle" || undefined}
        data-state={busy ? "downloading" : done ? "done" : "idle"}
        whileTap={microActionsTap(reduce, disabled || phase !== "idle")}
        initial={false}
        // Folds into a round badge when done, and opens back out after.
        animate={{ width: done ? s.height : wide }}
        transition={{ width: reduce ? { duration: 0 } : microActionsSpring, scale: microActionsSpring }}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented || phase !== "idle") return;
          start();
        }}
        className={`relative isolate inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full bg-panel font-medium text-ink shadow-[0_0_0_1px_var(--kiln-line-soft)] transition-[box-shadow,color,opacity] duration-200 before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:bg-ink before:opacity-0 before:transition-opacity before:duration-150 disabled:pointer-events-none disabled:opacity-[0.45] dark:bg-transparent dark:shadow-[0_0_0_1px_var(--kiln-line)] ${focusRing} ${s.box} ${
          phase === "idle" ? "hover:before:opacity-[0.04]" : ""
        } ${className}`}
      >
        {buttonSkin?.layer}
        {content(false)}

        {/* The fill, clipped to the progress, with the light copy of the content on it. */}
        <motion.span aria-hidden className="absolute inset-0 flex items-center justify-center overflow-hidden bg-signal-ink text-on-contrast" style={{ clipPath: clip, opacity: fillOpacity }}>
          {/* Fine stripes drifting through the fill while it works. */}
          {!reduce && (
            <motion.span
              className="absolute -inset-x-4 inset-y-0 bg-[repeating-linear-gradient(-45deg,transparent_0_6px,color-mix(in_oklab,currentColor_14%,transparent)_6px_8px)]"
              initial={false}
              animate={busy ? { x: [0, -STRIPE], opacity: 1 } : { x: 0, opacity: 0 }}
              transition={busy ? { x: DRIFT, opacity: FADE } : FADE}
            />
          )}
          {/* The bright leading edge, riding the front of the fill. */}
          <motion.span className="absolute inset-0" style={{ x: edgeX }}>
            <motion.span className="absolute inset-y-0 right-0 w-10 bg-linear-to-r from-transparent to-glint/30" initial={false} animate={{ opacity: busy ? 1 : 0 }} transition={FADE} />
          </motion.span>
          <span className="relative">{content(true)}</span>
        </motion.span>

        {/* The badge's check, popping in once the pill has folded. */}
        <AnimatePresence>
          {done && (
            <motion.svg
              key="check"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
              className="absolute size-[18px] text-on-contrast"
              initial={{ scale: reduce ? 1 : 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: reduce ? 1 : 0.6, opacity: 0, transition: reduce ? { duration: 0 } : EXIT }}
              transition={{ scale: reduce ? { duration: 0 } : { ...microActionsSpring, delay: 0.18 }, opacity: { ...FADE, delay: reduce ? 0 : 0.16 } }}
            >
              <motion.path d="M4.5 12.5l5 5L19.5 7" initial={{ pathLength: reduce ? 1 : 0 }} animate={{ pathLength: 1 }} transition={reduce ? { duration: 0 } : DRAW} />
            </motion.svg>
          )}
        </AnimatePresence>
      </motion.button>
      {busy && <span role="progressbar" aria-label={progressLabel} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="sr-only" />}
      <span className="sr-only" role="status" aria-live="polite">
        {said}
      </span>
    </span>
  );
}
