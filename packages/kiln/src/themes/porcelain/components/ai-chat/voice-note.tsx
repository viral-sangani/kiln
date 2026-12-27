/*!
 * Kiln · Porcelain · Voice note
 * Ported from beUI (https://github.com/starc007/ui-components), components/agents/voice-note.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: Porcelain tokens and motion tokens; Kiln's Tooltip; the clock helper lives in
 * core/sidebars-data.ts; the live region also says when a recording was discarded; with reduced motion the recording
 * dot holds still, the strip does not scroll and the bar fades in and out without a morph.
 */
"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps } from "react";
import { animate, AnimatePresence, isMotionValue, motion, useMotionTemplate, useMotionValue, type AnimationPlaybackControls, type MotionValue } from "motion/react";
import { ArrowUp, Check, Mic, Trash2 } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { formatClock } from "../../../../core/sidebars-data.js";
import { Tooltip } from "../overlays/tooltip.js";
import { useMergedRefs } from "../../../../core/refs.js";

/** Every string the voice note shows or announces. */
export const voiceNoteLabels = {
  record: "Record voice note",
  send: "Send voice note",
  discard: "Discard recording",
  recording: "Recording",
  sent: "Voice note sent",
  discarded: "Recording discarded",
};

export type VoiceNoteLabels = typeof voiceNoteLabels;

export interface VoiceNoteProps extends Omit<ComponentProps<"div">, "children" | "onSubmit"> {
  /** The live input level from 0 to 1 while recording, as a number or a MotionValue, e.g. from an AnalyserNode.
   *  Without it the waveform idles softly. */
  level?: number | MotionValue<number>;
  /** Called when recording starts. Start your recorder here: the component never opens the microphone. */
  onRecordStart?: () => void;
  /** Called when the recording is thrown away, from the discard button or Escape. Stop and drop your recorder. */
  onDiscard?: () => void;
  /** Called with the recording's length in ms when it is sent, e.g. `(ms) => upload(recorder.stop(), ms)`. */
  onSend?: (durationMs: number) => void;
  /** Stops and sends once the recording reaches this many seconds, e.g. 120 (default no limit). */
  maxDuration?: number;
  /** Blocks starting a recording. */
  disabled?: boolean;
  /** Replace any built-in string, e.g. for another language. */
  labels?: Partial<VoiceNoteLabels>;
}

// Half the control's height: the mic's radius and the bar's end caps.
const RADIUS = 20;
const BARS = 56;
const SAMPLE_MS = 90;
// One bar plus its gap, in px: how far the strip moves per sample.
const BAR_STEP = 5;
// How far each sample moves toward the new level (0 to 1); lower is smoother.
const SMOOTHING = 0.6;
const SENT_MS = 1200;
// Room in px on each side for the opening bounce to overshoot into.
const OVERSHOOT = 16;
const BAR_IN = { duration: 0.14, ease: easings.out };
const CONTENT_IN = { duration: durations.base, ease: easings.out, delay: 0.08 };
const CONTENT_OUT = { duration: durations.instant, ease: easings.out };
const ICON_IN = { duration: 0.16, ease: easings.out, delay: 0.06 };
// A visible bounce both ways, local because only this morph wants it. Closing is gentler, or it would pinch the
// 40 px circle to a sliver.
const OPEN_BOUNCE = { type: "spring", duration: 0.55, bounce: 0.34 } as const;
const CLOSE_BOUNCE = { type: "spring", duration: 0.5, bounce: 0.25 } as const;

type Sample = { id: number; value: number };
const emptyWave = (): Sample[] => Array.from({ length: BARS }, (_, id) => ({ id, value: 0 }));

/**
 * A mic button that opens into a recording bar: discard, a timer, a live waveform and send. The bar springs out of the
 * mic to both sides and folds back into it on send or discard, where the mic briefly shows a check. Recording itself
 * is yours: start it in `onRecordStart` and pass the input level in, so the waveform moves with the voice.
 */
export function VoiceNote({ level, onRecordStart, onDiscard, onSend, maxDuration, disabled = false, labels, className = "", ref, ...rest }: VoiceNoteProps) {
  const text = { ...voiceNoteLabels, ...labels };
  const reduce = useReduceMotion();
  const [recording, setRecording] = useState(false);
  // The bar stays mounted while it folds away, after recording has stopped.
  const [barShown, setBarShown] = useState(false);
  const [outcome, setOutcome] = useState<"sent" | "discarded" | null>(null);
  const [elapsed, setElapsed] = useState(0);
  // Each sample keeps its id for life, so its bar keeps its height as the strip moves.
  const [samples, setSamples] = useState<Sample[]>(emptyWave);
  const sampleId = useRef(BARS);
  const smoothed = useRef(0);
  const scroll = useMotionValue(0);
  const startedAt = useRef(0);
  const root = useRef<HTMLDivElement>(null);
  const rootRef = useMergedRefs(root, ref);
  const mic = useRef<HTMLButtonElement>(null);
  const send = useRef<HTMLButtonElement>(null);
  const morph = useRef<AnimationPlaybackControls | undefined>(undefined);
  const latest = useRef({ level, onSend, maxDuration });
  useLayoutEffect(() => {
    latest.current = { level, onSend, maxDuration };
  });

  // How far in px the bar is clipped from each side: at half the width less the radius it is exactly the mic's
  // circle, at OVERSHOOT it is the full bar. One spring drives it, so the bar opens both ways without animating width.
  const inset = useMotionValue(10_000);
  const frameClip = useMotionTemplate`inset(0 ${inset}px round ${RADIUS}px)`;
  // The surface sits 1 px inside the frame, so the frame shows as a hairline that travels with the ends.
  const surfaceClip = useMotionTemplate`inset(0 ${inset}px round ${RADIUS - 1}px)`;
  const closedInset = () => Math.max(0, (root.current?.offsetWidth ?? 0) / 2 + OVERSHOOT - RADIUS);
  const sent = outcome === "sent";

  const start = () => {
    if (disabled || recording) return;
    startedAt.current = performance.now();
    setElapsed(0);
    setSamples(emptyWave());
    smoothed.current = 0;
    setOutcome(null);
    setRecording(true);
    setBarShown(true);
    onRecordStart?.();
    morph.current?.stop();
    if (reduce) inset.set(OVERSHOOT);
    else {
      if (!barShown) inset.set(closedInset());
      morph.current = animate(inset, OVERSHOOT, OPEN_BOUNCE);
    }
  };

  const fold = () => {
    morph.current?.stop();
    if (reduce) {
      inset.set(closedInset());
      setBarShown(false);
      return;
    }
    // Settled on the mic's circle with the mic's icon in it: swap the real button back in, which looks the same.
    morph.current = animate(inset, closedInset(), { ...CLOSE_BOUNCE, onComplete: () => setBarShown(false) });
  };

  const stop = (sending: boolean) => {
    if (!recording) return;
    setRecording(false);
    fold();
    if (sending) {
      latest.current.onSend?.(performance.now() - startedAt.current);
      setOutcome("sent");
    } else {
      onDiscard?.();
      setOutcome("discarded");
    }
  };
  // The timer reads the current stop through a ref, so it never acts on the render that started it.
  const stopRef = useRef(stop);
  useLayoutEffect(() => {
    stopRef.current = stop;
  });

  // Sample the level into a rolling waveform, and run the clock.
  useEffect(() => {
    if (!recording) return;
    const timer = window.setInterval(() => {
      const { level: input, maxDuration: limit } = latest.current;
      const raw = input === undefined ? 0.12 + Math.random() * 0.14 : isMotionValue(input) ? input.get() : input;
      smoothed.current += (Math.max(0, Math.min(1, raw)) - smoothed.current) * SMOOTHING;
      const id = sampleId.current++;
      setSamples((current) => [...current.slice(1), { id, value: smoothed.current }]);
      // The new bar pushes the strip left one slot: start it a slot to the right and slide it home in one sample.
      if (!reduce) {
        scroll.set(BAR_STEP);
        animate(scroll, 0, { duration: SAMPLE_MS / 1000, ease: "linear" });
      }
      const now = performance.now() - startedAt.current;
      setElapsed(now);
      if (limit !== undefined && now >= limit * 1000) stopRef.current(true);
    }, SAMPLE_MS);
    return () => window.clearInterval(timer);
  }, [recording, reduce, scroll]);

  // Focus moves to send while recording, and back to the mic once the bar has landed as the mic again.
  useEffect(() => {
    if (recording) send.current?.focus({ preventScroll: true });
  }, [recording]);
  const wasShown = useRef(false);
  useEffect(() => {
    if (wasShown.current && !barShown) mic.current?.focus({ preventScroll: true });
    wasShown.current = barShown;
  }, [barShown]);

  useEffect(() => {
    if (!sent) return;
    const timer = window.setTimeout(() => setOutcome((now) => (now === "sent" ? null : now)), SENT_MS);
    return () => window.clearTimeout(timer);
  }, [sent]);

  useEffect(() => () => morph.current?.stop(), []);

  const glyph = (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={sent ? "sent" : "mic"}
        initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6, filter: "blur(2px)" }}
        animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
        exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.6, filter: "blur(2px)" }}
        transition={reduce ? { duration: 0 } : springs.snap}
        className="grid place-items-center"
      >
        {sent ? <Check size={16} strokeWidth={2} /> : <Mic size={16} strokeWidth={1.75} />}
      </motion.span>
    </AnimatePresence>
  );

  return (
    <div {...rest} ref={rootRef} data-state={recording ? "recording" : sent ? "sent" : "idle"} className={`relative flex h-10 w-full justify-center ${className}`}>
      <span aria-live="polite" className="sr-only">
        {recording ? text.recording : outcome ? text[outcome] : ""}
      </span>

      <Tooltip content={text.record} disabled={barShown || disabled}>
        <motion.button
          ref={mic}
          type="button"
          aria-label={text.record}
          disabled={disabled}
          inert={barShown}
          onClick={start}
          // The bar covers it while open and lands back as an exact copy of it, so the swap is instant and invisible.
          initial={false}
          animate={{ opacity: barShown ? 0 : 1 }}
          transition={{ duration: 0 }}
          whileTap={reduce ? undefined : { scale: 0.95 }}
          className={`grid size-10 shrink-0 place-items-center rounded-full border border-line bg-panel outline-none transition-colors focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page disabled:pointer-events-none disabled:opacity-[0.45] dark:bg-float ${
            sent ? "text-positive-ink" : "text-ink-muted hover:text-ink"
          }`}
        >
          {glyph}
        </motion.button>
      </Tooltip>

      {barShown && (
        <motion.div
          inert={!recording}
          // With reduced motion the bar does not morph: it fades in, and goes at once.
          initial={reduce ? { opacity: 0 } : false}
          animate={{ opacity: 1 }}
          transition={{ duration: reduce ? durations.fast : 0 }}
          style={{ clipPath: frameClip, borderRadius: RADIUS }}
          onKeyDown={(event) => {
            if (event.key !== "Escape") return;
            event.preventDefault();
            stop(false);
          }}
          className="absolute inset-y-0 -inset-x-4 bg-line p-px"
        >
          <motion.div style={{ clipPath: surfaceClip, borderRadius: RADIUS - 1 }} className="relative size-full bg-panel dark:bg-float">
            {/* Folding, the bar becomes the mic: its icon fades in at the centre. */}
            <motion.span
              aria-hidden
              initial={{ opacity: 0 }}
              animate={{ opacity: recording ? 0 : 1, transition: recording ? CONTENT_OUT : ICON_IN }}
              className={`pointer-events-none absolute inset-0 grid place-items-center ${sent ? "text-positive-ink" : "text-ink-muted"}`}
            >
              {sent ? <Check size={16} strokeWidth={2} /> : <Mic size={16} strokeWidth={1.75} />}
            </motion.span>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: recording ? 1 : 0, transition: recording ? CONTENT_IN : CONTENT_OUT }}
              // The visible bar starts OVERSHOOT in from the surface's edge.
              className="flex size-full items-center gap-2 px-[19px]"
            >
              <Tooltip content={text.discard}>
                <motion.button
                  type="button"
                  aria-label={text.discard}
                  onClick={() => stop(false)}
                  whileTap={reduce ? undefined : { scale: 0.95 }}
                  transition={springs.snap}
                  className="grid size-8 shrink-0 place-items-center rounded-full text-ink-muted outline-none transition-colors hover:bg-tint hover:text-critical-ink focus-visible:ring-2 focus-visible:ring-signal"
                >
                  <Trash2 size={16} strokeWidth={1.75} />
                </motion.button>
              </Tooltip>

              <span aria-hidden className="flex shrink-0 items-center gap-1.5 font-mono text-caption tabular-nums text-ink">
                <motion.span
                  className="size-1.5 rounded-full bg-critical"
                  animate={reduce ? { opacity: 1 } : { opacity: [1, 0.35, 1] }}
                  transition={reduce ? { duration: 0 } : { duration: 1.2, ease: "easeInOut", repeat: Infinity }}
                />
                {formatClock(elapsed)}
              </span>

              {/* Newest sample on the right. The strip scrolls left as a whole and each bar keeps its height; the
                  oldest fade out at the left edge instead of being cut off. */}
              <span aria-hidden className="flex h-6 min-w-0 flex-1 items-center justify-end overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_28px)]">
                <motion.span style={{ x: scroll }} className="flex h-full shrink-0 items-center gap-[2px]">
                  {samples.map((sample) => (
                    <motion.span
                      key={sample.id}
                      initial={sample.id >= BARS && !reduce ? { scaleY: 0.12 } : false}
                      animate={{ scaleY: Math.max(0.12, sample.value) }}
                      transition={reduce ? { duration: 0 } : BAR_IN}
                      className="h-full w-[3px] shrink-0 origin-center rounded-full bg-ink-muted"
                    />
                  ))}
                </motion.span>
              </span>

              <Tooltip content={text.send}>
                <motion.button
                  ref={send}
                  type="button"
                  aria-label={text.send}
                  onClick={() => stop(true)}
                  whileTap={reduce ? undefined : { scale: 0.95 }}
                  transition={springs.snap}
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-contrast text-on-contrast outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel dark:focus-visible:ring-offset-float"
                >
                  <ArrowUp size={16} strokeWidth={2} />
                </motion.button>
              </Tooltip>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}
