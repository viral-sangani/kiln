/*!
 * Kiln · Porcelain · Confirm button
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/confirm-morph/confirm-morph.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/delete-button.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: utilities instead of the CSS module; Kiln's API (native div props, the `state` pair); beUI's
 * icon-only bin that opens into a cross and a tick (`compact`), with Cancel focused first for danger; visible focus
 * rings instead of fills only; colours on Kiln's proven pairs; Escape claimed so a modal around it stays open; the
 * shared hold timeline and reduced-motion hook, and Kiln's springs.
 */
"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useIsPresent, useMotionValue, useMotionValueEvent, useTransform, type AnimationPlaybackControls, type MotionValue, type Variants } from "motion/react";
import { Check, CircleAlert, Trash2, X } from "lucide-react";
import { useMergedRefs } from "../../../../core/refs.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { ButtonSpinner, isThenable, useHold } from "../../../../core/buttons.js";

/** Where it is: resting, asking, working, finished or failed. */
export type ConfirmButtonState = "idle" | "confirming" | "pending" | "done" | "error";
/** How the question is answered: a press, a press held until the fill completes, or a press then a short countdown. */
export type ConfirmButtonMode = "press" | "hold" | "countdown";
export type ConfirmButtonTone = "danger" | "neutral";

export interface ConfirmButtonProps extends Omit<ComponentProps<"div">, "children" | "prompt"> {
  /** The resting label, and the bin's name when `compact`, e.g. "Delete project". */
  label: string;
  /** Before the resting label, e.g. <Trash2 />. A bin when `compact`. */
  icon?: ReactNode;
  /** The question while confirming, e.g. "Delete 3 files?". The label with a question mark by default. */
  prompt?: string;
  /** The answer that goes ahead, e.g. "Delete". */
  confirmLabel?: string;
  /** The answer that backs out. */
  cancelLabel?: string;
  /** Beside the spinner while `onConfirm` runs, e.g. "Deleting". */
  pendingLabel?: string;
  /** The result, e.g. "Deleted". */
  doneLabel?: string;
  /** Shown when `onConfirm` throws or rejects. */
  errorLabel?: string;
  /** The button that runs it again after an error. */
  retryLabel?: string;
  /** The button that reverses it, shown with `onUndo`. */
  undoLabel?: string;
  /** Beside the spinner while `onUndo` runs. */
  undoingLabel?: string;
  /** Danger colours the answer red, for actions that destroy something; Neutral uses the accent, for ones that can be reversed. */
  tone?: ConfirmButtonTone;
  /** Press confirms at once; Hold asks for a press held for `holdDuration`; Countdown confirms, then counts down
   *  `countdown` seconds that Cancel or Escape can still stop. */
  confirmMode?: ConfirmButtonMode;
  /** How long Confirm must be held in hold mode, in ms. */
  holdDuration?: number;
  /** Seconds counted down in countdown mode. */
  countdown?: number;
  /** Text before the seconds in countdown mode, e.g. "Deleting in". The pending label and "in" by default. */
  countdownLabel?: string;
  /** Replaces the words it announces itself, e.g. `{ cancelled: "Abgebrochen" }`. `{action}`, `{seconds}`, `{done}` and `{undo}` are filled in. */
  labels?: Partial<ConfirmButtonLabels>;
  /** Runs on confirm, e.g. () => deleteProject(id). Return a promise to show the pending face; a rejection shows the error. */
  onConfirm?: () => unknown;
  /** Adds Undo to the result, e.g. () => restore(id). A promise shows a pending face while it runs. */
  onUndo?: () => unknown;
  /** Called when the question is backed out of. */
  onCancel?: () => void;
  /** Controlled state, e.g. state={state}. */
  state?: ConfirmButtonState;
  /** Starting state when uncontrolled. */
  defaultState?: ConfirmButtonState;
  /** Called with each new state, e.g. setState. */
  onStateChange?: (state: ConfirmButtonState) => void;
  /** Ms before an unanswered question goes back to rest; a pointer resting on it pauses the clock. 0 turns it off. */
  confirmTimeout?: number;
  /** Ms a result stays before going back to rest; a pointer resting on it pauses the clock. 0 turns it off. */
  resultTimeout?: number;
  /** A press outside cancels an open question. */
  cancelOnOutsidePress?: boolean;
  /** An icon-only bin that opens into a cross and a tick, for a row of items. */
  compact?: boolean;
  /** Ignores presses at rest. */
  disabled?: boolean;
}


/** The words a ConfirmButton announces itself, beyond its own button labels. */
const fill = (template: string, values: Record<string, string | number>) => template.replace(/\{(\w+)\}/g, (match, key: string) => String(values[key] ?? match));

export const confirmButtonLabels = {
  /** After Undo ran. */
  undone: "Undone",
  /** After the question was backed out of. */
  cancelled: "Cancelled",
  /** After it finished, when Undo is offered. */
  undoAvailable: "{done}. {undo} is available.",
  /** When a hold was let go early; `{action}` is the confirm label in lower case. */
  keepHolding: "Keep holding to {action}",
  /** When the countdown starts; `{action}` is `countdownLabel`, or the pending label and "in". */
  countdown: "{action} {seconds} seconds",
  /** Joins the pending label and the seconds when there is no `countdownLabel`. */
  pendingIn: "{pending} in",
};

export type ConfirmButtonLabels = typeof confirmButtonLabels;

/** A press this soon after the question appears is the tail of the press that opened it, not an answer. */
const ARM_MS = 280;
/** Growing follows new content with a little life; shrinking settles without overshoot. */
const GROW = springs.glide;
const SHRINK = { type: "spring", stiffness: 520, damping: 46 } as const;

// Faces never move or scale: each sits at its natural width against the pill's leading edge, and the pill's clip
// reveals it as the width springs. The old face fades fast; the new one's parts arrive in reading order.
const FACE: Variants = {
  hidden: { opacity: 1 },
  shown: { opacity: 1, transition: { staggerChildren: 0.04, delayChildren: 0.05 } },
  gone: { opacity: 0, filter: "blur(2px)", transition: { duration: durations.instant, ease: easings.out } },
};
const PART: Variants = {
  hidden: { opacity: 0, filter: "blur(4px)" },
  shown: { opacity: 1, filter: "blur(0px)", transition: { duration: 0.26, ease: easings.out } },
};
const FACE_STILL: Variants = { hidden: { opacity: 0 }, shown: { opacity: 1, transition: { duration: 0.14 } }, gone: { opacity: 0, transition: { duration: 0.1 } } };
const PART_STILL: Variants = { hidden: { opacity: 1 }, shown: { opacity: 1 } };

type FaceKey = ConfirmButtonState | "counting";

const TONES: Record<ConfirmButtonTone, { answer: string; fill: string; ring: string }> = {
  danger: {
    answer:
      "bg-critical-wash text-critical-ink hover:bg-[color-mix(in_srgb,var(--kiln-critical)_85%,black)] hover:text-white dark:hover:bg-[color-mix(in_srgb,var(--kiln-critical)_72%,black)]",
    // Button's destructive fill: the white label stays AA in both modes (scripts/check-contrast.mjs).
    fill: "bg-[color-mix(in_srgb,var(--kiln-critical)_85%,black)] text-white dark:bg-[color-mix(in_srgb,var(--kiln-critical)_72%,black)]",
    ring: "stroke-critical",
  },
  neutral: { answer: "bg-signal-ink text-on-contrast hover:opacity-90", fill: "bg-contrast text-on-contrast", ring: "stroke-signal" },
};

const pill = "relative inline-flex h-7 flex-none touch-manipulation items-center justify-center rounded-full font-medium outline-none transition-[background-color,color,opacity] duration-150 focus-visible:ring-2 focus-visible:ring-signal";
const quiet = `${pill} px-3 text-ink-muted hover:bg-[color-mix(in_srgb,var(--kiln-ink)_7%,transparent)] hover:text-ink focus-visible:text-ink active:bg-[color-mix(in_srgb,var(--kiln-ink)_11%,transparent)]`;

function Face({ id, reduce, onSize, children, labelledBy }: { id: FaceKey; reduce: boolean; onSize: (width: number) => void; children: ReactNode; labelledBy?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const present = useIsPresent();
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node || !present) return;
    // Fractional widths, so the spring lands where the pill's natural width is and the hand back to auto is seamless.
    const report = () => onSize(node.getBoundingClientRect().width);
    report();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(report);
    observer.observe(node);
    return () => observer.disconnect();
  }, [onSize, present]);
  return (
    <motion.div
      ref={ref}
      data-face={id}
      role={labelledBy ? "group" : undefined}
      aria-labelledby={labelledBy}
      variants={reduce ? FACE_STILL : FACE}
      initial="hidden"
      animate="shown"
      exit="gone"
      inert={!present || undefined}
      // A leaving face steps out of the flow exactly where it was, and fades while the pill springs to the next.
      className={`flex h-full flex-none items-center gap-0.5 whitespace-nowrap ${id === "idle" ? "" : "px-1"} ${present ? "" : "pointer-events-none absolute start-0 top-0"}`}
    >
      {children}
    </motion.div>
  );
}

function Part({ reduce, className = "", children }: { reduce: boolean; className?: string; children: ReactNode }) {
  return (
    <motion.span className={`inline-flex h-full items-center ${className}`} variants={reduce ? PART_STILL : PART}>
      {children}
    </motion.span>
  );
}

/** A success disc that pops in with a tick drawing across it. */
function Done({ reduce }: { reduce: boolean }) {
  return (
    <svg className="size-[18px] flex-none" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <motion.circle className="fill-positive" cx="9" cy="9" r="8" style={{ transformOrigin: "9px 9px" }} initial={reduce ? false : { scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ scale: springs.snap, opacity: { duration: 0.12 } }} />
      <motion.path className="stroke-page" d="M5.6 9.3 7.8 11.4 12.4 6.7" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.3, ease: easings.out, delay: 0.14 }} />
    </svg>
  );
}

/** A ring that drains with the countdown. */
function Ring({ progress, stroke }: { progress: MotionValue<number>; stroke: string }) {
  return (
    <svg className="size-4 flex-none" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle className="stroke-line" cx="8" cy="8" r="6.25" strokeWidth="1.75" />
      <motion.circle className={stroke} cx="8" cy="8" r="6.25" strokeWidth="1.75" strokeLinecap="round" style={{ pathLength: progress, rotate: -90, transformOrigin: "8px 8px" }} />
    </svg>
  );
}

/** Seconds that swap in place on tabular figures, so the width holds. */
function Seconds({ value, reduce }: { value: number; reduce: boolean }) {
  return (
    <span className="inline-grid min-w-[1ch] tabular-nums text-ink">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={value}
          className="[grid-area:1/1]"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6, filter: "blur(2px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6, filter: "blur(2px)" }}
          transition={{ duration: 0.22, ease: easings.out }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/**
 * A button for destructive or important actions that asks in place. Pressing it morphs the same pill into a question
 * with Cancel and Confirm, then a spinner, then a result with Undo, the width springing to each face so nothing around
 * it jumps. Confirm can need a hold or run after a short countdown. Escape, a press outside or the timeout put it back
 * to rest; focus moves with it. Use it where a dialog would be heavy: deleting a project, revoking access.
 */
export function ConfirmButton({
  label,
  icon,
  prompt,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  pendingLabel = "Deleting",
  doneLabel = "Deleted",
  errorLabel = "Couldn’t finish",
  retryLabel = "Retry",
  undoLabel = "Undo",
  undoingLabel = "Restoring",
  tone = "danger",
  confirmMode = "press",
  holdDuration = 1000,
  countdown = 3,
  countdownLabel,
  labels,
  onConfirm,
  onUndo,
  onCancel,
  state: stateProp,
  defaultState = "idle",
  onStateChange,
  confirmTimeout = 6000,
  resultTimeout = 5000,
  cancelOnOutsidePress = true,
  compact = false,
  disabled = false,
  ref,
  className = "",
  onKeyDown,
  onPointerEnter,
  onPointerLeave,
  ...rest
}: ConfirmButtonProps) {
  const reduce = useReduceMotion();
  const words = { ...confirmButtonLabels, ...labels };
  const uid = useId();
  const promptId = `${uid}-prompt`;
  const holdHintId = `${uid}-hold`;
  const root = useRef<HTMLDivElement | null>(null);
  const mergedRef = useMergedRefs(root, ref);
  const t = TONES[tone];

  const [inner, setInner] = useState<ConfirmButtonState>(defaultState);
  const state = stateProp ?? inner;
  const [working, setWorking] = useState<"confirm" | "undo">("confirm");
  const [counting, setCounting] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const faceKey: FaceKey = state === "confirming" && counting ? "counting" : state;

  const live = useRef({ state, onStateChange, controlled: stateProp !== undefined });
  useLayoutEffect(() => {
    live.current = { state, onStateChange, controlled: stateProp !== undefined };
  });
  const pendingFocus = useRef(false);
  const run = useRef(0);
  const askedAt = useRef(0);

  const keepFocus = useCallback(() => {
    const node = root.current;
    // Focus follows the control between faces only when it was already inside; a timeout never steals it from elsewhere.
    pendingFocus.current = !!node && (node.contains(document.activeElement) || document.activeElement === document.body);
  }, []);

  const go = useCallback(
    (next: ConfirmButtonState) => {
      if (next !== "confirming") setCounting(false);
      if (next === live.current.state) return;
      keepFocus();
      if (next === "confirming") askedAt.current = performance.now();
      if (!live.current.controlled) setInner(next);
      live.current.state = next;
      live.current.onStateChange?.(next);
    },
    [keepFocus],
  );

  // A controlled parent can move the state on its own; the countdown never survives that.
  const [seenState, setSeenState] = useState(state);
  if (seenState !== state) {
    setSeenState(state);
    if (state !== "confirming") setCounting(false);
  }

  const toIdle = useCallback(() => {
    run.current++;
    go("idle");
  }, [go]);

  const perform = useCallback(
    async (kind: "confirm" | "undo") => {
      const handler = kind === "confirm" ? onConfirm : onUndo;
      const token = ++run.current;
      setWorking(kind);
      setCounting(false);
      let result: unknown;
      try {
        result = handler?.();
      } catch {
        go("error");
        setAnnouncement(errorLabel);
        return;
      }
      if (isThenable(result)) {
        go("pending");
        setAnnouncement(kind === "confirm" ? pendingLabel : undoingLabel);
        try {
          await result;
        } catch {
          if (token !== run.current) return;
          go("error");
          setAnnouncement(errorLabel);
          return;
        }
        if (token !== run.current) return;
      }
      if (kind === "undo") {
        go("idle");
        setAnnouncement(words.undone);
        return;
      }
      go("done");
      setAnnouncement(onUndo ? fill(words.undoAvailable, { done: doneLabel, undo: undoLabel }) : doneLabel);
    },
    [doneLabel, errorLabel, go, onConfirm, onUndo, pendingLabel, undoLabel, undoingLabel],
  );

  const cancel = useCallback(() => {
    onCancel?.();
    toIdle();
    setAnnouncement(words.cancelled);
  }, [onCancel, toIdle]);
  const expire = useRef(() => {});
  useLayoutEffect(() => {
    expire.current = () => {
      if (live.current.state === "confirming") cancel();
      else toIdle();
    };
  });

  // One pill whose width springs to whichever face is current. At rest it is auto, so it renders right before hydration.
  const width = useMotionValue<number | "auto">("auto");
  const target = useRef(0);
  const flight = useRef(0);
  // Only the present face reports (a leaving one stops observing), so every report is the current face's width.
  const onFaceSize = useCallback(
    (w: number) => {
      if (Math.abs(w - target.current) < 0.25) return;
      const from = target.current;
      target.current = w;
      if (!from || reduce) {
        flight.current++;
        width.jump("auto");
        return;
      }
      const now = width.get();
      if (now === "auto") width.jump(from);
      const token = ++flight.current;
      animate(width, w, w > (typeof now === "number" ? now : from) ? GROW : SHRINK).then(() => {
        if (token === flight.current) width.jump("auto");
      });
    },
    [reduce, width],
  );

  // The timeout is an invisible clock. A pointer resting on the control holds it, and so does a hidden tab.
  const drain = useMotionValue(1);
  const clock = useRef<AnimationPlaybackControls | null>(null);
  const holds = useRef({ hover: false, hidden: false });
  const timeout = state === "confirming" && !counting ? confirmTimeout : state === "done" || state === "error" ? resultTimeout : 0;
  const sync = useCallback(() => {
    const control = clock.current;
    if (!control) return;
    if (holds.current.hover || holds.current.hidden) control.pause();
    else control.play();
  }, []);
  useEffect(() => {
    if (!timeout) return;
    drain.jump(1);
    const control = animate(drain, 0, { duration: timeout / 1000, ease: "linear" });
    clock.current = control;
    control.then(() => {
      if (clock.current === control) {
        clock.current = null;
        expire.current();
      }
    });
    sync();
    return () => {
      if (clock.current === control) clock.current = null;
      control.stop();
    };
  }, [drain, state, sync, timeout]);
  useEffect(() => {
    const visibility = () => {
      holds.current.hidden = document.hidden;
      sync();
    };
    document.addEventListener("visibilitychange", visibility);
    return () => document.removeEventListener("visibilitychange", visibility);
  }, [sync]);

  // Countdown: a short grace period after the answer, drawn as a draining ring and ticking seconds.
  const remaining = useMotionValue(1);
  const [seconds, setSeconds] = useState(countdown);
  const performRef = useRef(perform);
  useLayoutEffect(() => {
    performRef.current = perform;
  });
  useMotionValueEvent(remaining, "change", (value) => setSeconds(Math.max(1, Math.ceil(value * countdown))));
  useEffect(() => {
    if (!counting) return;
    remaining.jump(1);
    const control = animate(remaining, 0, { duration: countdown, ease: "linear" });
    control.then(() => void performRef.current("confirm"));
    return () => control.stop();
  }, [counting, countdown, remaining]);

  // Hold: Confirm fills from the start while pressed, and drains back if let go early.
  const hold = useHold({
    duration: holdDuration,
    disabled: confirmMode !== "hold" || state !== "confirming",
    reduced: reduce,
    onComplete: () => void perform("confirm"),
    onHoldChange: (holding) => {
      if (!holding && hold.progress.get() < 1) setAnnouncement(fill(words.keepHolding, { action: confirmLabel.toLowerCase() }));
    },
  });
  const fillClip = useTransform(hold.progress, (value) => `inset(0 ${(1 - value) * 100}% 0 0 round 999px)`);
  useEffect(() => {
    if (state !== "confirming") hold.progress.jump(0);
  }, [hold.progress, state]);

  const answer = () => {
    if (performance.now() - askedAt.current < ARM_MS) return;
    if (confirmMode === "countdown") {
      keepFocus();
      setCounting(true);
      setAnnouncement(fill(words.countdown, { action: countdownLabel ?? fill(words.pendingIn, { pending: pendingLabel }), seconds: countdown }));
      return;
    }
    void perform("confirm");
  };

  // An outside press answers the question with no.
  useEffect(() => {
    if (state !== "confirming" || !cancelOnOutsidePress) return;
    const down = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) cancel();
    };
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [cancel, cancelOnOutsidePress, state]);

  // Focus moves with the morph: the safe answer while asking (Cancel for danger, Confirm for neutral), the root while
  // counting or working, Undo or Retry on a result, the trigger at rest.
  useLayoutEffect(() => {
    if (!pendingFocus.current) return;
    pendingFocus.current = false;
    const node = root.current;
    if (!node) return;
    const face = node.querySelector<HTMLElement>(`[data-face="${faceKey}"]`);
    const first = face?.querySelector<HTMLElement>("[data-autofocus]:not(:disabled)");
    (first ?? node).focus({ preventScroll: true });
  }, [faceKey]);

  const shownPrompt = prompt ?? `${label}?`;
  const shownCountdown = countdownLabel ?? fill(words.pendingIn, { pending: pendingLabel });
  const cancelFirst = tone === "danger";
  const answerBase = `${pill} ${compact ? "w-7" : "px-3"} overflow-clip ${t.answer}`;

  const holdEvents = {
    onPointerDown: hold.handlers.onPointerDown,
    onPointerMove: hold.handlers.onPointerMove,
    onPointerUp: hold.handlers.onPointerUp,
    onPointerCancel: hold.handlers.onPointerCancel,
    onLostPointerCapture: hold.handlers.onLostPointerCapture,
    onKeyDown: hold.handlers.onKeyDown,
    onKeyUp: hold.handlers.onKeyUp,
    onBlur: hold.handlers.onBlur,
    onContextMenu: hold.handlers.onContextMenu,
  };
  const answerContent = compact ? <Check aria-hidden="true" className="size-4" strokeWidth={2.5} /> : <span>{confirmLabel}</span>;
  const confirmButton =
    confirmMode === "hold" ? (
      <button type="button" className={`${answerBase} select-none [-webkit-touch-callout:none]`} data-autofocus={cancelFirst ? undefined : ""} aria-label={compact ? confirmLabel : undefined} aria-describedby={holdHintId} {...holdEvents}>
        {answerContent}
        <motion.span aria-hidden="true" style={{ clipPath: fillClip }} className={`pointer-events-none absolute inset-0 inline-flex items-center justify-center ${t.fill}`}>
          {answerContent}
        </motion.span>
      </button>
    ) : (
      <button
        type="button"
        className={answerBase}
        data-autofocus={cancelFirst ? undefined : ""}
        aria-label={compact ? confirmLabel : undefined}
        onClick={answer}
        onKeyDown={(event) => {
          if (event.repeat) event.preventDefault();
        }}
      >
        {answerContent}
      </button>
    );
  const cancelButton = (
    <button type="button" className={`${quiet} ${compact ? "w-7 px-0" : ""}`} data-autofocus={cancelFirst ? "" : undefined} aria-label={compact ? cancelLabel : undefined} onClick={cancel}>
      {compact ? <X aria-hidden="true" className="size-4" /> : cancelLabel}
    </button>
  );
  const status = "gap-2 px-3 font-medium tabular-nums";

  const face = (() => {
    switch (faceKey) {
      case "confirming":
        return (
          <>
            <Part reduce={reduce} className={compact ? "sr-only" : "max-w-64 overflow-hidden pe-2 ps-3 font-medium text-ink"}>
              <span id={promptId} className="truncate">
                {shownPrompt}
              </span>
            </Part>
            <Part reduce={reduce}>{cancelButton}</Part>
            <Part reduce={reduce} className={compact ? "ps-0.5" : ""}>
              {confirmButton}
            </Part>
            {confirmMode === "hold" && (
              <span id={holdHintId} className="sr-only">
                Press and hold
              </span>
            )}
          </>
        );
      case "counting":
        return (
          <>
            <Part reduce={reduce} className={`${status} pe-1.5 text-ink-muted`}>
              <Ring progress={remaining} stroke={t.ring} />
              <span className={compact ? "sr-only" : "inline-flex items-baseline gap-1"}>{shownCountdown}</span>
              <Seconds value={seconds} reduce={reduce} />
            </Part>
            <Part reduce={reduce}>{cancelButton}</Part>
          </>
        );
      case "pending":
        return (
          <Part reduce={reduce} className={`${status} ${compact ? "px-2.5" : "pe-4"} text-ink-muted`}>
            <ButtonSpinner reduced={reduce} size={16} />
            <span className={compact ? "sr-only" : ""}>{working === "undo" ? undoingLabel : pendingLabel}</span>
          </Part>
        );
      case "done":
        return (
          <>
            <Part reduce={reduce} className={`${status} text-ink ${onUndo ? "" : "pe-3.5"}`}>
              <Done reduce={reduce} />
              <span>{doneLabel}</span>
            </Part>
            {onUndo && (
              <Part reduce={reduce}>
                <button type="button" className={`${quiet} text-ink`} data-autofocus="" onClick={() => void perform("undo")}>
                  {undoLabel}
                </button>
              </Part>
            )}
          </>
        );
      case "error":
        return (
          <>
            <Part reduce={reduce} className={`${status} text-ink`}>
              <CircleAlert className="size-4 flex-none text-critical" strokeWidth={1.75} aria-hidden="true" />
              <span>{errorLabel}</span>
            </Part>
            <Part reduce={reduce}>
              <button type="button" className={`${quiet} text-ink`} data-autofocus="" onClick={() => void perform(working)}>
                {retryLabel}
              </button>
            </Part>
          </>
        );
      default:
        return (
          <Part reduce={reduce}>
            <button
              type="button"
              data-autofocus=""
              disabled={disabled}
              aria-label={compact ? label : undefined}
              onClick={() => {
                setAnnouncement(shownPrompt);
                go("confirming");
              }}
              className={`inline-flex h-full items-center rounded-full font-medium text-ink outline-none transition-colors duration-150 hover:bg-[color-mix(in_srgb,var(--kiln-ink)_5%,transparent)] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal active:bg-[color-mix(in_srgb,var(--kiln-ink)_9%,transparent)] disabled:cursor-not-allowed disabled:text-ink-muted disabled:hover:bg-transparent ${compact ? "w-9 justify-center text-ink-muted hover:text-critical-ink" : "gap-2 pe-4 ps-3.5"}`}
            >
              {(icon || compact) && (
                <span aria-hidden="true" className={`grid size-4 place-items-center [&_svg]:size-4 ${compact ? "" : "text-ink-muted"}`}>
                  {icon ?? <Trash2 strokeWidth={1.75} />}
                </span>
              )}
              {compact ? null : <span>{label}</span>}
            </button>
          </Part>
        );
    }
  })();

  return (
    <div
      {...rest}
      ref={mergedRef}
      data-state={state}
      data-face={faceKey}
      data-tone={tone}
      data-mode={confirmMode}
      data-disabled={disabled || undefined}
      tabIndex={-1}
      aria-busy={state === "pending" || undefined}
      onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
        onKeyDown?.(event);
        if (event.defaultPrevented) return;
        if (event.key === "Escape") {
          // Claimed (preventDefault), so a modal around it reads the key as this control's and stays open.
          if (state === "confirming") {
            event.preventDefault();
            event.stopPropagation();
            cancel();
          } else if (state === "done" || state === "error") {
            event.preventDefault();
            event.stopPropagation();
            toIdle();
          }
          return;
        }
        // Enter answers yes from anywhere in the question except its own buttons (Cancel keeps meaning Cancel).
        if (event.key === "Enter" && state === "confirming" && !event.repeat && !(event.target instanceof HTMLButtonElement)) {
          event.preventDefault();
          if (counting) void perform("confirm");
          else if (confirmMode !== "hold") answer();
        }
      }}
      onPointerEnter={(event) => {
        holds.current.hover = true;
        sync();
        onPointerEnter?.(event);
      }}
      onPointerLeave={(event) => {
        holds.current.hover = false;
        sync();
        onPointerLeave?.(event);
      }}
      className={`relative inline-flex min-w-0 max-w-full rounded-full align-middle text-body leading-5 outline-none [-webkit-tap-highlight-color:transparent] focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page ${className}`}
    >
      {/* The edge is an overlay, so it never changes a measurement. */}
      <motion.div
        style={{ width }}
        className={`relative flex h-9 max-w-full justify-start overflow-clip rounded-full bg-float after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:border after:border-line-soft dark:after:border-line ${disabled && state === "idle" ? "" : "shadow-resting"}`}
      >
        <AnimatePresence initial={false}>
          <Face key={faceKey} id={faceKey} reduce={reduce} onSize={onFaceSize} labelledBy={faceKey === "confirming" ? promptId : undefined}>
            {face}
          </Face>
        </AnimatePresence>
      </motion.div>
      <span className="sr-only" role="status" aria-live="polite">
        {announcement}
      </span>
    </div>
  );
}
