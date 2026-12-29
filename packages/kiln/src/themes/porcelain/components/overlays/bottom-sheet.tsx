/*!
 * Kiln · Porcelain · Bottom sheet
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/bottom-sheet/bottom-sheet.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: a native <dialog> opened with showModal() instead of Radix (src/core/modal.ts), token utilities
 * instead of CSS modules, Kiln's API (a trigger or a controlled `open`, `snap` / `defaultSnap` / `onSnapChange`, a
 * render-prop `close`), backdrop and Escape dismissal that can each be turned off, a 28 px handle with a visible focus
 * ring and a 3:1 bar, a hint that names its arrow keys, and instant exits with reduced motion.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type Ref,
  type RefObject,
  type WheelEvent,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, animate, motion, useMotionValue, usePresence, useTransform } from "motion/react";
import { X } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useCloseRequest, useModal, useModalState, useScrollEdges, type ModalTrigger } from "../../../../core/modal.js";
import { IconButton } from "../actions/icon-button.js";

export interface BottomSheetApi {
  /** Closes the sheet; focus goes back to whatever opened it. */
  close: () => void;
  /** Moves the sheet to a snap point by index, e.g. `snapTo(1)` to open it all the way. */
  snapTo: (index: number) => void;
}

type NativeDialog = Omit<ComponentProps<"dialog">, "open" | "title" | "children" | "role" | "className">;

/** The words Bottom sheet writes itself. */
export interface BottomSheetLabels {
  /** Names the close button. */
  close: string;
  /** Names the drag handle, which also resizes it with the arrow keys. */
  handle: string;
  /** How the handle is described to screen readers. */
  handleHint: string;
  /** Read out when it rests at its tallest. */
  expanded: string;
  /** Read out when it rests at its lowest. */
  collapsed: string;
  /** Read out when it rests in between, e.g. (percent) => `Sheet at ${percent} percent height`. */
  at: (percent: number) => string;
}

const LABELS: BottomSheetLabels = {
  close: "Close",
  handle: "Resize sheet",
  handleHint: "Up and down arrow keys resize it.",
  expanded: "Sheet expanded",
  collapsed: "Sheet collapsed",
  at: (percent) => `Sheet at ${percent} percent height`,
};

export interface BottomSheetProps extends NativeDialog {
  /** The button that opens it, e.g. `<Button>Share</Button>`. Leave it out and drive `open` yourself. */
  trigger?: ModalTrigger;
  /** The heading, which also names the sheet, e.g. "Trip details". */
  title: ReactNode;
  /** A sentence under the title that screen readers announce with it. */
  description?: ReactNode;
  /** The content. It scrolls once the sheet is at its tallest snap point. Pass a function to get `close` and `snapTo`. */
  children?: ReactNode | ((api: BottomSheetApi) => ReactNode);
  /** Heights it rests at, as fractions of the screen height, e.g. [0.5, 0.92]. It never grows past the largest. */
  snapPoints?: number[];
  /** Controlled snap point: an index into the sorted `snapPoints`. */
  snap?: number;
  /** The snap point it opens at, uncontrolled. Defaults to the smallest. */
  defaultSnap?: number;
  /** Called with the new index when a drag, the handle or the keyboard moves it to another snap point. */
  onSnapChange?: (index: number) => void;
  /** Controlled open state. */
  open?: boolean;
  /** Open on first render, uncontrolled. */
  defaultOpen?: boolean;
  /** Called with false when a drag down, Escape, the backdrop or the close button closes it, and with true when the trigger opens it. */
  onOpenChange?: (open: boolean) => void;
  /** Where focus lands when it opens. Defaults to the sheet itself, so its content below the fold is not scrolled to. */
  initialFocus?: RefObject<HTMLElement | null>;
  /** Escape closes it. */
  dismissOnEscape?: boolean;
  /** A press on the dimmed page above it closes it. */
  dismissOnBackdrop?: boolean;
  /** The words it writes itself, e.g. { close: "Fermer" }. */
  labels?: Partial<BottomSheetLabels>;
  /** The <dialog> element (a full-viewport box). Other props, such as `aria-*` and `data-*`, go on it too. */
  ref?: Ref<HTMLDialogElement>;
  /** Classes for the sheet. */
  className?: string;
}

type Stop = number | "closed";
type Drag = { startY: number; origin: number; from: number; moved: boolean; samples: { t: number; y: number }[] };

/** Extra surface below the viewport, so an upward stretch never shows a gap under the sheet. */
const EXTENSION = 160;
/** Enough travel below the edge to hide the floating shadow as well as the sheet. */
const CLOSED_GAP = 40;
/** How far a release coasts, in seconds of its velocity, before the nearest snap point is chosen. */
const PROJECTION = 0.2;
/** A release faster than this (px/s) always moves at least one snap point in its direction. */
const FLICK = 320;
/** The limit an upward stretch approaches past the tallest snap point. */
const STRETCH = 120;
/** How much of the full dim remains at the smallest snap point. */
const LOW_DIM = 0.78;

const settle = springs.glide;
/** Leaving is a touch quicker than arriving; a flick keeps its velocity through the same spring. */
const leave = springs.snap;
const fade = { duration: durations.fast, ease: easings.out };

/** iOS-style resistance: follows the finger at first, then approaches STRETCH. */
const rubber = (distance: number) => (1 - 1 / ((distance * 0.55) / STRETCH + 1)) * STRETCH;
const unrubber = (stretch: number) => ((1 / (1 - Math.min(stretch, STRETCH - 1) / STRETCH) - 1) * STRETCH) / 0.55;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function velocityOf(samples: Drag["samples"], now: number) {
  const recent = samples.filter((sample) => now - sample.t <= 80);
  const first = recent[0];
  const last = recent[recent.length - 1];
  // A pause before letting go drops the momentum, so a slow, deliberate release settles where it is.
  if (!first || !last || last === first || now - last.t > 60) return 0;
  return (last.y - first.y) / ((last.t - first.t) / 1000);
}

export function BottomSheet({
  trigger,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  snapPoints = [0.5, 0.92],
  snap,
  defaultSnap = 0,
  onSnapChange,
  dismissOnEscape = true,
  dismissOnBackdrop = true,
  labels: labelsProp,
  className = "",
  ...rest
}: BottomSheetProps) {
  const modal = useModalState({ open: openProp, defaultOpen, onOpenChange, trigger });
  const { setOpen } = modal;
  const close = useCallback(() => setOpen(false), [setOpen]);
  return (
    <>
      {modal.trigger}
      {modal.host.root &&
        createPortal(
          // The sheet stays mounted while it leaves, so a close can be caught and reversed mid-flight.
          <AnimatePresence>
            {modal.open && (
              <SheetFrame
                key="sheet"
                {...rest}
                id={modal.id}
                dark={modal.host.dark}
                snapPoints={snapPoints}
                snap={snap}
                defaultSnap={snap ?? defaultSnap}
                onSnapChange={onSnapChange}
                dismissOnEscape={dismissOnEscape}
                dismissOnBackdrop={dismissOnBackdrop}
                labels={{ ...LABELS, ...labelsProp }}
                className={className}
                close={close}
                returnFocus={modal.opener}
              />
            )}
          </AnimatePresence>,
          modal.host.root,
        )}
    </>
  );
}

interface FrameProps extends Omit<BottomSheetProps, "trigger" | "open" | "defaultOpen" | "onOpenChange" | "id"> {
  id: string;
  dark: boolean;
  snapPoints: number[];
  defaultSnap: number;
  labels: BottomSheetLabels;
  close: () => void;
  returnFocus: () => HTMLElement | null;
}

function SheetFrame({
  id,
  dark,
  title,
  description,
  children,
  snapPoints,
  snap,
  defaultSnap,
  onSnapChange,
  initialFocus,
  dismissOnEscape,
  dismissOnBackdrop,
  labels,
  className,
  close,
  returnFocus,
  ref,
  onKeyDown,
  ...rest
}: FrameProps) {
  const dialogSkin = useSkin("dialog", "panel");
  const [isPresent, safeToRemove] = usePresence();
  const reduced = useReduceMotion();
  const uid = useId();
  const key = snapPoints.join(",");
  const stops = useMemo(
    () =>
      key
        .split(",")
        .map(Number)
        .filter((stop) => stop > 0)
        .sort((a, b) => a - b),
    [key],
  );
  const topStop = stops.length - 1;
  const [detent, setDetent] = useState(() => clamp(Math.round(defaultSnap), 0, topStop));
  const [announcement, setAnnouncement] = useState("");
  const dialog = useRef<HTMLDialogElement | null>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  /** Offset of the sheet below its tallest snap point, in px. Starts far below the fold so the first frame never flashes. */
  const y = useMotionValue(4000);
  const height = useMotionValue(0);
  const presence = useMotionValue(1);
  const detentRef = useRef(detent);
  const aim = useRef<Stop>(detent);
  const drag = useRef<Drag | null>(null);
  const arrive = useRef<(() => void) | undefined>(undefined);
  const suppressClick = useRef(false);
  const mounted = useRef(false);
  const pressedBackdrop = useRef(false);

  const modal = useModal(dialog, {
    active: isPresent,
    onEscape: () => dismissOnEscape && close(),
    initialFocus: () => initialFocus?.current ?? sheetRef.current,
    returnFocus,
  });
  useScrollEdges(bodyRef, sheetRef);
  const setDialog = useCallback(
    (node: HTMLDialogElement | null) => {
      dialog.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );

  const offset = useCallback(
    (stop: Stop) => {
      const full = Math.max(height.get(), 0);
      return stop === "closed" ? full + CLOSED_GAP : full * (1 - stops[stop]! / stops[topStop]!);
    },
    [height, stops, topStop],
  );

  // The backdrop is a function of where the sheet is, so it darkens and clears with a drag instead of on a timer.
  const backdrop = useTransform([y, height, presence], ([offsetY = 0, full = 0, shown = 0]: number[]) => {
    if (full <= 0) return shown;
    const low = full * (1 - stops[0]! / stops[topStop]!);
    const closed = full + CLOSED_GAP;
    const dim = offsetY <= low ? 1 - (1 - LOW_DIM) * (low ? offsetY / low : 0) : LOW_DIM * (1 - (offsetY - low) / (closed - low));
    return clamp(dim, 0, 1) * shown;
  });

  // Every move retargets the one motion value from wherever it is. A new target drops the previous arrival callback.
  const go = useCallback(
    (stop: Stop, velocity?: number, onArrive?: () => void) => {
      aim.current = stop;
      arrive.current = onArrive;
      const target = offset(stop);
      const done = () => {
        const callback = arrive.current;
        arrive.current = undefined;
        callback?.();
      };
      if (reduced) {
        y.jump(target);
        done();
        return;
      }
      animate(y, target, { ...(stop === "closed" ? leave : settle), ...(velocity === undefined ? {} : { velocity }), onComplete: done });
    },
    [offset, reduced, y],
  );

  const settleAt = useCallback(
    (stop: number, velocity?: number, notify = true) => {
      if (stop !== detentRef.current) {
        detentRef.current = stop;
        setDetent(stop);
        if (notify) onSnapChange?.(stop);
        setAnnouncement(stop === topStop ? labels.expanded : stop === 0 ? labels.collapsed : labels.at(Math.round(stops[stop]! * 100)));
      }
      // Collapsing takes the content back to its start, so the peek always shows the top of it.
      const body = bodyRef.current;
      if (stop !== topStop && body && body.scrollTop > 0) body.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
      go(stop, velocity);
    },
    [go, onSnapChange, reduced, stops, topStop],
  );

  // A controlled `snap` moves the sheet when it changes.
  useEffect(() => {
    if (snap === undefined || !isPresent) return;
    const next = clamp(Math.round(snap), 0, topStop);
    if (next !== detentRef.current) settleAt(next, undefined, false);
  }, [snap, topStop, isPresent, settleAt]);

  // Enter, leave, and a reopen caught mid-exit all retarget the same motion value from wherever it is.
  useLayoutEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    if (!mounted.current) {
      mounted.current = true;
      height.set(sheet.offsetHeight - EXTENSION);
      y.jump(offset("closed"));
      if (reduced) {
        y.jump(offset(detentRef.current));
        presence.jump(0);
      }
    }
    if (isPresent) {
      if (reduced) {
        y.jump(offset(detentRef.current));
        animate(presence, 1, fade);
        return;
      }
      presence.jump(1);
      go(detentRef.current);
      return;
    }
    // With reduced motion the sheet leaves at once. AnimatePresence only starts listening for the exit in its own
    // layout effect, after this one, so the removal waits a microtask.
    if (reduced) {
      presence.jump(0);
      queueMicrotask(() => safeToRemove?.());
      return;
    }
    // A flick has already started the exit with its own velocity; only the unmount waits for it.
    if (aim.current === "closed" && y.isAnimating()) arrive.current = safeToRemove;
    else go("closed", undefined, safeToRemove);
  }, [go, height, isPresent, offset, presence, reduced, safeToRemove, y]);

  // A viewport change (rotation, the mobile toolbar) moves every snap point. Keep the sheet on its own, retargeting any flight.
  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      const next = sheet.offsetHeight - EXTENSION;
      if (next === height.get()) return;
      height.set(next);
      const stop = aim.current;
      if (drag.current || stop === "closed") return;
      if (y.isAnimating()) go(stop);
      else y.jump(offset(stop));
    });
    observer.observe(sheet);
    return () => observer.disconnect();
  }, [go, height, offset, y]);

  const beginDrag = useCallback(
    (clientY: number, time: number) => {
      // Catch the sheet where it is, even mid-flight; an overstretched sheet converts back to finger distance so nothing jumps.
      y.stop();
      const current = y.get();
      drag.current = { startY: clientY, origin: current < 0 ? -unrubber(-current) : current, from: detentRef.current, moved: false, samples: [{ t: time, y: clientY }] };
    },
    [y],
  );

  const moveDrag = useCallback(
    (clientY: number, time: number) => {
      const state = drag.current;
      if (!state) return;
      const delta = clientY - state.startY;
      if (!state.moved) {
        if (Math.abs(delta) < 3) return;
        state.moved = true;
        sheetRef.current?.setAttribute("data-dragging", "");
      }
      const raw = state.origin + delta;
      // Down follows the finger 1:1 so it can dismiss; up past the tallest snap point resists like a rubber band.
      y.set(raw < 0 ? -rubber(-raw) : raw);
      state.samples.push({ t: time, y: clientY });
      if (state.samples.length > 12) state.samples.shift();
    },
    [y],
  );

  // A parent that keeps `open` true after a fling gets the sheet back at its snap point.
  const asked = useCloseRequest(isPresent, () => go(detentRef.current));

  const endDrag = useCallback(
    (time: number) => {
      const state = drag.current;
      drag.current = null;
      sheetRef.current?.removeAttribute("data-dragging");
      if (!state) return;
      if (!state.moved) {
        const stop = aim.current;
        if (stop !== "closed") go(stop);
        return;
      }
      suppressClick.current = true;
      const current = y.get();
      // A stretched sheet springs back without the finger's speed, so it never launches past the stretch.
      const velocity = current < 0 ? 0 : velocityOf(state.samples, time);
      const projected = current + velocity * PROJECTION;
      const candidates: Stop[] = [...stops.map((_, index) => index), "closed"];
      let target = candidates.reduce((best, stop) => (Math.abs(offset(stop) - projected) < Math.abs(offset(best) - projected) ? stop : best));
      // A quick flick always travels at least one snap point, and a flick down from the smallest one closes the sheet.
      if (Math.abs(velocity) > FLICK && target === state.from) target = velocity < 0 ? Math.min(state.from + 1, topStop) : state.from === 0 ? "closed" : state.from - 1;
      // The exit starts in this frame with the finger's velocity; closing only waits for it to land.
      if (target === "closed") {
        if (!reduced) go("closed", velocity);
        close();
        asked();
        return;
      }
      settleAt(target, velocity);
    },
    [asked, close, go, offset, reduced, settleAt, stops, topStop, y],
  );

  // Touch drags on the content move the sheet until it is fully open; once open, the content scrolls and a pull down
  // from its top moves the sheet again.
  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    let gesture: { x: number; y: number; mode: "pending" | "sheet" | "native" } | null = null;
    const start = (event: TouchEvent) => {
      const touch = event.touches[0];
      gesture = event.touches.length === 1 && touch ? { x: touch.clientX, y: touch.clientY, mode: "pending" } : null;
    };
    const move = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (!gesture || !touch || event.touches.length !== 1) return;
      const dx = touch.clientX - gesture.x;
      const dy = touch.clientY - gesture.y;
      if (gesture.mode === "pending") {
        if (detentRef.current === topStop) {
          const scrollable = body.scrollHeight > body.clientHeight + 1;
          gesture.mode = Math.abs(dy) >= Math.abs(dx) && (!scrollable || (body.scrollTop <= 0 && dy > 0)) ? "sheet" : "native";
        } else {
          if (Math.hypot(dx, dy) < 4) return;
          gesture.mode = Math.abs(dy) >= Math.abs(dx) ? "sheet" : "native";
        }
        if (gesture.mode === "sheet") beginDrag(touch.clientY, event.timeStamp);
      }
      if (gesture.mode !== "sheet") return;
      if (event.cancelable) event.preventDefault();
      moveDrag(touch.clientY, event.timeStamp);
    };
    const end = (event: TouchEvent) => {
      if (gesture?.mode === "sheet") endDrag(event.timeStamp);
      gesture = null;
    };
    body.addEventListener("touchstart", start, { passive: true });
    body.addEventListener("touchmove", move, { passive: false });
    body.addEventListener("touchend", end);
    body.addEventListener("touchcancel", end);
    return () => {
      body.removeEventListener("touchstart", start);
      body.removeEventListener("touchmove", move);
      body.removeEventListener("touchend", end);
      body.removeEventListener("touchcancel", end);
    };
  }, [beginDrag, endDrag, moveDrag, topStop]);

  function headerDown(event: ReactPointerEvent<HTMLDivElement>) {
    const target = event.target instanceof Element ? event.target : null;
    if (event.button !== 0 || !event.isPrimary) return;
    if (target?.closest("button, a, input, select, textarea, [role='button']") && !target.closest("[data-grabber]")) return;
    beginDrag(event.clientY, event.timeStamp);
    // Moves arrive once per frame, so a fast flick can leave the header before its first move lands. Until the header
    // captures the pointer, the window follows it; once captured, the header's own handlers take over.
    const header = event.currentTarget;
    const pointer = event.pointerId;
    const outside = (next: PointerEvent) => next.pointerId === pointer && !(next.target instanceof Node && header.contains(next.target));
    const move = (next: PointerEvent) => {
      if (!outside(next) || !drag.current) return;
      moveDrag(next.clientY, next.timeStamp);
      if (drag.current?.moved && !header.hasPointerCapture(pointer)) {
        try {
          header.setPointerCapture(pointer);
        } catch {
          // The pointer is already gone.
        }
      }
    };
    const up = (next: PointerEvent) => {
      if (next.pointerId !== pointer) return;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      if (outside(next)) endDrag(next.timeStamp);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  }
  // Capture only once the pointer has really moved, so a plain click still lands on the handle.
  function headerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!drag.current) return;
    if (event.pointerType === "mouse" && event.buttons === 0) {
      endDrag(event.timeStamp);
      return;
    }
    moveDrag(event.clientY, event.timeStamp);
    if (drag.current.moved && !event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.setPointerCapture(event.pointerId);
  }
  function headerUp(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    endDrag(event.timeStamp);
  }

  function handleClick() {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    settleAt(detentRef.current === topStop ? 0 : topStop);
  }
  // The handle steps through the snap points: up is taller, down is shorter, Home is the tallest, End the smallest.
  function handleKey(event: KeyboardEvent<HTMLButtonElement>) {
    const current = detentRef.current;
    const next =
      event.key === "ArrowUp" ? Math.min(current + 1, topStop) : event.key === "ArrowDown" ? Math.max(current - 1, 0) : event.key === "Home" ? topStop : event.key === "End" ? 0 : null;
    if (next === null) return;
    event.preventDefault();
    settleAt(next);
  }

  // Scrolling or tabbing into content that is still below the fold opens the sheet the rest of the way.
  function bodyWheel(event: WheelEvent<HTMLDivElement>) {
    if (detentRef.current !== topStop && event.deltaY > 4 && !drag.current) settleAt(topStop);
  }
  function bodyFocus(event: FocusEvent<HTMLDivElement>) {
    if (detentRef.current === topStop || !(event.target instanceof Element)) return;
    const bottom = dialog.current?.getBoundingClientRect().bottom ?? window.innerHeight;
    if (event.target.getBoundingClientRect().bottom > bottom - 8) settleAt(topStop);
  }

  // With focus on the sheet or its content, reading keys open the sheet first and then scroll the content.
  function sheetKey(event: KeyboardEvent<HTMLDivElement>) {
    const body = bodyRef.current;
    if (!body || (event.target !== event.currentTarget && event.target !== body)) return;
    const down = event.key === "ArrowDown" || event.key === "PageDown" || (event.key === " " && !event.shiftKey);
    const up = event.key === "ArrowUp" || event.key === "PageUp" || (event.key === " " && event.shiftKey);
    if (!down && !up) return;
    event.preventDefault();
    if (down && detentRef.current !== topStop) {
      settleAt(topStop);
      return;
    }
    const step = event.key.startsWith("Arrow") ? 48 : body.clientHeight * 0.85;
    body.scrollBy({ top: down ? step : -step, behavior: reduced ? "auto" : "smooth" });
  }

  const backdropDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    pressedBackdrop.current = e.target === e.currentTarget;
  };
  const backdropClick = (e: MouseEvent<HTMLDivElement>) => {
    if (pressedBackdrop.current && e.target === e.currentTarget && dismissOnBackdrop) close();
    pressedBackdrop.current = false;
  };

  const expanded = detent === topStop;
  const api: BottomSheetApi = { close, snapTo: (index) => settleAt(clamp(Math.round(index), 0, topStop)) };
  const style: CSSProperties = {
    // cqh: the height of the <dialog>, which is the viewport, or the layer container it opened in.
    height: `calc(${stops[topStop]! * 100}cqh + ${EXTENSION}px)`,
    bottom: -EXTENSION,
    paddingBottom: `calc(${EXTENSION}px + env(safe-area-inset-bottom, 0px))`,
  };

  return (
    <dialog
      {...rest}
      ref={setDialog}
      id={id}
      aria-modal="true"
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-desc` : undefined}
      tabIndex={-1}
      data-closing={isPresent ? undefined : ""}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        modal.onKeyDown(e);
      }}
      className={`fixed inset-0 m-0 size-full max-h-none max-w-none overflow-visible [container-type:size] border-0 bg-transparent p-0 text-ink outline-none backdrop:bg-transparent data-[closing]:pointer-events-none ${dark ? "dark" : ""}`}
    >
      <motion.div aria-hidden className="absolute inset-0 bg-scrim" style={{ opacity: backdrop }} onPointerDown={backdropDown} onClick={backdropClick} />
      <motion.div
        {...dialogSkin?.host}
        onUpdate={dialogSkin?.moved && (() => sheetRef.current && dialogSkin.moved?.(sheetRef.current))}
        ref={sheetRef}
        tabIndex={-1}
        style={{ ...style, y, opacity: presence }}
        data-expanded={expanded ? "" : undefined}
        onKeyDown={sheetKey}
        className={`group/sheet absolute inset-x-0 mx-auto flex w-full max-w-xl flex-col overflow-hidden rounded-t-panel-lg bg-panel text-start text-body leading-5 text-ink shadow-floating outline-none will-change-transform dark:bg-float ${className}`}
      >
        {dialogSkin?.layer}
        {/* The whole header is the handle, so a drag can start anywhere above the content. */}
        <div
          className="relative shrink-0 cursor-grab touch-none select-none px-4 pb-4 pt-1 after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-line-soft after:opacity-0 after:transition-opacity after:duration-150 group-data-[dragging]/sheet:cursor-grabbing group-data-[scrolled]/sheet:after:opacity-100 sm:px-5"
          onPointerDown={headerDown}
          onPointerMove={headerMove}
          onPointerUp={headerUp}
          onPointerCancel={headerUp}
        >
          <button
            type="button"
            data-grabber=""
            aria-label={labels.handle}
            aria-expanded={expanded}
            aria-describedby={`${uid}-hint`}
            onClick={handleClick}
            onKeyDown={handleKey}
            className="group/handle mx-auto mb-1 flex h-7 w-14 cursor-[inherit] items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-signal"
          >
            <span aria-hidden className="h-[5px] w-9 rounded-full bg-ink-faint transition-colors duration-150 group-hover/handle:bg-ink-muted group-data-[dragging]/sheet:bg-ink-muted" />
          </button>
          <span id={`${uid}-hint`} hidden>
            {labels.handleHint}
          </span>
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 pt-1">
              <h2 id={`${id}-title`} className="text-title-sm font-semibold leading-6 tracking-[-0.01em] text-ink">
                {title}
              </h2>
              {description && (
                <p id={`${id}-desc`} className="mt-0.5 text-body leading-5 text-ink-muted">
                  {description}
                </p>
              )}
            </div>
            <IconButton aria-label={labels.close} variant="soft" size="sm" onClick={close} className="shrink-0">
              <X strokeWidth={1.75} />
            </IconButton>
          </div>
        </div>
        {/* The content scrolls only at the tallest snap point; below it, a drag or a scroll opens the sheet first. */}
        <div
          ref={bodyRef}
          onWheel={bodyWheel}
          onFocus={bodyFocus}
          className={`min-h-0 flex-1 overscroll-contain px-4 pb-6 pt-1 sm:px-5 ${expanded ? "touch-pan-y overflow-y-auto" : "touch-none overflow-hidden"}`}
        >
          <div>{typeof children === "function" ? children(api) : children}</div>
        </div>
        <span role="status" aria-live="polite" className="sr-only">
          {announcement}
        </span>
      </motion.div>
    </dialog>
  );
}
