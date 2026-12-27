/*!
 * Kiln · Porcelain · Pull to refresh
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/pull-to-refresh.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: token utilities; a calm ring that fills toward the threshold and spins while refreshing, in
 * place of the mascot; a Refresh button that appears on keyboard focus, so the gesture is never the only way; only
 * "Refreshing" and its end are announced, not every pull; `onStatusChange`; Kiln's motion tokens and reduced-motion
 * hook (the content still follows the finger, and settles at once).
 */
"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useTransform, type AnimationPlaybackControls } from "motion/react";
import { RefreshCw } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { resistPull } from "../../../../core/gestures.js";
import { useMergedRefs } from "../../../../core/refs.js";

export type PullToRefreshStatus = "idle" | "pulling" | "ready" | "refreshing";

type NativeSection = Omit<ComponentProps<"section">, "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface PullToRefreshProps extends NativeSection {
  /** Runs when someone pulls past the threshold and lets go, or presses Refresh. Return a promise to hold the spinner until it settles. */
  onRefresh: () => void | Promise<void>;
  /** The scrolling content, e.g. a feed or an inbox list. */
  children: ReactNode;
  /** Holds the refreshing state while a refresh you started elsewhere runs, e.g. a sync on app focus. */
  refreshing?: boolean;
  /** Turns the pull and the Refresh button off. */
  disabled?: boolean;
  /** How far, in px after resistance, a pull must travel to refresh on release. Default 72. */
  threshold?: number;
  /** The furthest the content can be pulled, in px after resistance. Default 128. */
  maxPull?: number;
  /** How far the content stays down while refreshing, in px. Default 56. */
  holdDistance?: number;
  /** Replace any built-in word, e.g. `{ pulling: "Zum Aktualisieren ziehen" }`. */
  labels?: Partial<PullToRefreshLabels>;
  /** Called as the gesture moves through idle, pulling, ready and refreshing, e.g. to vibrate on "ready". */
  onStatusChange?: (status: PullToRefreshStatus) => void;
}

/** Every word the area shows or reads out. */
export const pullToRefreshLabels = {
  /** Under the ring while pulling short of the threshold. */
  pulling: "Pull to refresh",
  /** Once past the threshold. */
  release: "Release to refresh",
  /** While refreshing, also read out. */
  refreshing: "Refreshing",
  /** Read out when a refresh ends. */
  done: "Up to date",
  /** The keyboard button, shown when it has focus. */
  refresh: "Refresh",
  /** Names the scrolling region, unless `aria-label` does. */
  region: "Refreshable content",
};

export type PullToRefreshLabels = typeof pullToRefreshLabels;

interface Gesture {
  startX: number;
  startY: number;
  pointer: number | null;
}

const RING = 2 * Math.PI * 9;
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

/**
 * A scroll area that refreshes when pulled down from the top, as a mobile feed does. Works with touch, a mouse or a
 * pen, and a Refresh button appears on keyboard focus.
 */
export function PullToRefresh({
  onRefresh,
  children,
  refreshing = false,
  disabled = false,
  threshold = 72,
  maxPull = 128,
  holdDistance = 56,
  labels,
  "aria-label": ariaLabel,
  onStatusChange,
  className = "",
  ref,
  onPointerDown: onPointerDownProp,
  onPointerMove: onPointerMoveProp,
  onPointerUp,
  onPointerCancel,
  ...rest
}: PullToRefreshProps) {
  const words = { ...pullToRefreshLabels, ...labels };
  const { refreshing: refreshingLabel, done: doneLabel } = words;
  const reduce = useReduceMotion();
  const root = useRef<HTMLElement>(null);
  const setRoot = useMergedRefs(root, ref);
  const gesture = useRef<Gesture | null>(null);
  const settling = useRef<AnimationPlaybackControls | null>(null);
  const [status, setStatusState] = useState<PullToRefreshStatus>("idle");
  const statusRef = useRef<PullToRefreshStatus>("idle");
  const [running, setRunning] = useState(false);
  const [announce, setAnnounce] = useState("");
  const busy = refreshing || running;
  const reach = Math.max(24, threshold);
  const limit = Math.max(maxPull, reach + 24);
  const hold = Math.min(Math.max(0, holdDistance), reach);
  const y = useMotionValue(0);
  const progress = useTransform(y, [0, reach], [0, 1], { clamp: true });
  const dash = useTransform(progress, (p) => `${p * RING * 0.92} ${RING}`);
  const turn = useTransform(progress, [0, 1], [-140, 0]);
  const opacity = useTransform(y, [0, 12, reach], [0, 0.5, 1]);
  const scale = useTransform(y, [0, reach], [0.8, 1]);

  const latest = useRef({ disabled, busy, refreshing, onRefresh, onStatusChange });
  useLayoutEffect(() => {
    latest.current = { disabled, busy, refreshing, onRefresh, onStatusChange };
  });

  const setStatus = useCallback((next: PullToRefreshStatus) => {
    if (statusRef.current === next) return;
    statusRef.current = next;
    setStatusState(next);
    latest.current.onStatusChange?.(next);
  }, []);

  const settle = useCallback(
    (target: number) => {
      settling.current?.stop();
      if (reduce) y.jump(target);
      else settling.current = animate(y, target, springs.glide);
    },
    [reduce, y],
  );

  const pullTo = useCallback(
    (distance: number) => {
      if (latest.current.disabled || latest.current.busy) return;
      settling.current?.stop();
      const next = resistPull(distance, limit);
      y.set(next);
      setStatus(next >= reach ? "ready" : "pulling");
    },
    [limit, reach, setStatus, y],
  );

  const run = useCallback(async () => {
    if (latest.current.disabled || latest.current.busy) return;
    setRunning(true);
    setStatus("refreshing");
    setAnnounce(refreshingLabel);
    settle(hold);
    try {
      await latest.current.onRefresh();
    } finally {
      setRunning(false);
      // A synchronous refresh can finish before React commits `running`, so let go here too.
      if (!latest.current.refreshing) {
        setStatus("idle");
        setAnnounce(doneLabel);
        settle(0);
      }
    }
  }, [doneLabel, hold, refreshingLabel, setStatus, settle]);

  const finish = useCallback(() => {
    const ready = y.get() >= reach && !latest.current.disabled && !latest.current.busy;
    gesture.current = null;
    if (ready) {
      void run();
      return;
    }
    if (statusRef.current !== "refreshing") setStatus("idle");
    if (!latest.current.busy) settle(0);
  }, [reach, run, setStatus, settle, y]);

  // A refresh started from outside holds the content down; its end lets it go.
  useEffect(() => {
    if (busy) {
      setStatus("refreshing");
      settle(hold);
      return;
    }
    if (statusRef.current === "refreshing") {
      setStatus("idle");
      setAnnounce(doneLabel);
      settle(0);
    }
  }, [busy, hold, doneLabel, setStatus, settle]);

  useEffect(() => {
    if (refreshing) setAnnounce(refreshingLabel);
  }, [refreshing, refreshingLabel]);

  // A finger goes through native listeners: only a non-passive touchmove can stop the page scrolling while the pull
  // takes over, which React's passive handlers cannot.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const onStart = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (event.touches.length !== 1 || !touch || el.scrollTop > 0 || latest.current.disabled || latest.current.busy) return;
      gesture.current = { startX: touch.clientX, startY: touch.clientY, pointer: null };
    };
    const onMove = (event: TouchEvent) => {
      const g = gesture.current;
      const touch = event.touches[0];
      if (!g || g.pointer !== null || !touch) return;
      const dx = touch.clientX - g.startX;
      const dy = touch.clientY - g.startY;
      if (el.scrollTop > 0 || dy < 0) {
        gesture.current = null;
        if (statusRef.current !== "refreshing") settle(0);
        return;
      }
      if (Math.abs(dx) > dy) return;
      if (event.cancelable) event.preventDefault();
      pullTo(dy);
    };
    const onEnd = () => {
      if (gesture.current && gesture.current.pointer === null) finish();
    };
    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: false });
    el.addEventListener("touchend", onEnd);
    el.addEventListener("touchcancel", onEnd);
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("touchcancel", onEnd);
    };
  }, [finish, pullTo, settle]);

  useEffect(() => () => settling.current?.stop(), []);

  // A mouse or a pen: a pen fires no touch events, so this is its only way in.
  const onPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    onPointerDownProp?.(event);
    if (event.defaultPrevented) return;
    if (event.pointerType === "touch" || event.button !== 0 || event.currentTarget.scrollTop > 0 || disabled || busy) return;
    if ((event.target as Element).closest("button, a, input, textarea, select, [contenteditable]")) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    gesture.current = { startX: event.clientX, startY: event.clientY, pointer: event.pointerId };
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    onPointerMoveProp?.(event);
    const g = gesture.current;
    if (!g || g.pointer !== event.pointerId) return;
    const dx = event.clientX - g.startX;
    const dy = event.clientY - g.startY;
    if (dy < 0 || Math.abs(dx) > dy) return;
    event.preventDefault();
    pullTo(dy);
  };
  const onPointerEnd = (event: ReactPointerEvent<HTMLElement>) => {
    if (gesture.current?.pointer === event.pointerId) finish();
  };

  const text = status === "refreshing" ? words.refreshing : status === "ready" ? words.release : words.pulling;
  const pulling = status === "pulling" || status === "ready";

  return (
    <section
      {...rest}
      ref={setRoot}
      aria-label={ariaLabel ?? words.region}
      aria-busy={busy || undefined}
      data-state={status}
      data-disabled={disabled || undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(event) => {
        onPointerUp?.(event);
        onPointerEnd(event);
      }}
      onPointerCancel={(event) => {
        onPointerCancel?.(event);
        onPointerEnd(event);
      }}
      // No touch-none: this is the scroller, and the pull only takes over at the top. The callout is off from the
      // first frame, since iOS decides on it while the finger rests.
      className={`relative w-full overflow-y-auto overscroll-contain bg-panel [-webkit-touch-callout:none] ${pulling ? "cursor-grabbing select-none" : disabled || busy ? "" : "pointer-fine:cursor-grab"} ${className}`}
    >
      {/* Pressed by keyboard and switch users; hidden until it has focus. */}
      <button
        type="button"
        onClick={() => void run()}
        disabled={disabled || busy}
        className={`sr-only left-1/2 top-2 z-30 -translate-x-1/2 items-center gap-1.5 rounded-full bg-float px-3 text-label font-medium text-ink shadow-floating focus-visible:not-sr-only focus-visible:absolute focus-visible:inline-flex focus-visible:h-8 ${ring}`}
      >
        <RefreshCw aria-hidden className="size-4" />
        {words.refresh}
      </button>
      <motion.div
        aria-hidden
        style={{ opacity: busy ? 1 : opacity, height: Math.max(hold, 48) }}
        className="pointer-events-none absolute inset-x-0 top-0 z-0 flex flex-col items-center justify-center gap-1 text-ink-muted"
      >
        <motion.span style={reduce ? undefined : { scale }} className="grid size-7 place-items-center rounded-full bg-float shadow-floating">
          <motion.svg
            key={busy ? "busy" : "idle"}
            viewBox="0 0 24 24"
            className="size-5"
            style={busy ? undefined : { rotate: reduce ? 0 : turn }}
            animate={busy ? (reduce ? { opacity: [1, 0.45, 1] } : { rotate: 360 }) : { opacity: 1 }}
            transition={busy ? (reduce ? { duration: 1.4, repeat: Infinity, ease: "easeInOut" } : { duration: 0.9, repeat: Infinity, ease: "linear" }) : { duration: 0 }}
          >
            <circle cx="12" cy="12" r="9" fill="none" strokeWidth="2" className="stroke-rail" />
            <motion.circle
              cx="12"
              cy="12"
              r="9"
              fill="none"
              strokeWidth="2"
              strokeLinecap="round"
              transform="rotate(-90 12 12)"
              style={{ strokeDasharray: busy ? `${RING * 0.28} ${RING}` : dash }}
              className={status === "ready" || busy ? "stroke-ink" : "stroke-ink-muted"}
            />
          </motion.svg>
        </motion.span>
        <span className="relative h-4 w-40 text-center text-caption font-medium leading-4">
          <AnimatePresence initial={false} mode="wait">
            <motion.span
              key={text}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -3 }}
              transition={{ duration: reduce ? 0 : durations.fast, ease: easings.out }}
              className="absolute inset-x-0 whitespace-nowrap"
            >
              {text}
            </motion.span>
          </AnimatePresence>
        </span>
      </motion.div>
      <span role="status" className="sr-only">
        {announce}
      </span>
      <motion.div style={{ y }} className="relative z-10 min-h-full bg-panel">
        {children}
      </motion.div>
    </section>
  );
}
