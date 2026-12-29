/*!
 * Kiln · Porcelain · Toast
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/toast-stack/toast-stack.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from Arc (https://github.com/kuratlielia/uiarc), registry/components/toast/toast.tsx @ 8302b52. Copyright (c) 2026 Elia Kuratli.
 * Changed for Kiln: tokens and utilities instead of the CSS modules; one app-wide queue behind a `toast()` function
 * (success, error, warning, info, loading, promise, dismiss) in place of a provider and hook; the region renders in the
 * top layer (popover="manual"), rises above an open modal dialog when a toast arrives and moves into the modal on top
 * so it stays clickable, without re-mounting, so timers keep their time and nothing enters again; a Toaster that mounts
 * again carries on the same way, so toasts outlive a route change; six positions, swipe toward the nearer edge; timers
 * also pause while the window is in the background; F8 jumps to the toasts;
 * announcements go through hidden live regions, polite (role status) and assertive for errors; Kiln's Button and
 * IconButton; the shared reduced-motion hook, motion tokens and helpers.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, animate, motion, useIsPresent, useMotionValue, usePresence, useTransform, type HTMLMotionProps, type MotionProps, type Transition } from "motion/react";
import { CircleCheck, CircleX, Info, TriangleAlert, X } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { fillLabel, isFocusVisible, rubberBand } from "../../../../core/controls.js";
import { openModals } from "../../../../core/modal.js";
import { layerContainer } from "../../../../core/layer.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { Button } from "../actions/button.js";
import { IconButton } from "../actions/icon-button.js";

export type ToastTone = "neutral" | "accent" | "success" | "warning" | "danger";
export type ToastPosition = "top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right";

export interface ToastAction {
  /** The button's text, e.g. "Undo". */
  label: string;
  /** Runs the action. The toast closes afterwards, unless the handler updates it (pass its id back to `toast`), so an Undo can turn into its result. */
  onClick: (id: string) => void;
}

export interface ToastOptions {
  /** Reuse an id to update a toast in place instead of stacking a new one, e.g. the id `toast.loading` returned. */
  id?: string;
  /** The main line, e.g. "Order placed". */
  title: string;
  /** A second line in muted text, e.g. "We'll email you when it's out of the oven." */
  description?: string;
  /** Neutral (default), accent for information, success, warning or danger. Sets the icon and how it is announced. */
  tone?: ToastTone;
  /** Shows a spinner and keeps the toast until it is updated or dismissed. */
  loading?: boolean;
  /** Replaces the tone's icon, e.g. `<Archive />`. */
  icon?: ReactNode;
  /** One button beside the copy: `{ label: "Undo", onClick: restore }`. */
  action?: ToastAction;
  /** Milliseconds before it closes itself. Defaults to the Toaster's `duration` (warnings and errors stay 1.6 times longer); Infinity keeps it. */
  duration?: number;
  /** False hides the close button and turns off swipe and Escape, for a toast that must be answered by its action. */
  dismissible?: boolean;
  /** Called with the id once the toast closes, by the timer, a swipe, a button or `toast.dismiss`. */
  onDismiss?: (id: string) => void;
}

/** Options for the tone helpers: everything but the title and tone. */
export type ToastMessageOptions = Omit<ToastOptions, "title" | "tone">;

/** What a promise toast says at each stage: a title, full options, or a function of the result or error. */
export type ToastPromiseMessage<V> = string | Omit<ToastOptions, "id" | "loading"> | ((value: V) => string | Omit<ToastOptions, "id" | "loading">);

export interface ToastPromiseMessages<T> {
  /** While it runs, e.g. "Uploading 3 files". */
  loading: string | Omit<ToastOptions, "id" | "loading" | "tone">;
  /** Once it resolves, e.g. `(files) => `${files.length} files uploaded``. */
  success: ToastPromiseMessage<T>;
  /** If it rejects, e.g. `(error) => error.message`. */
  error: ToastPromiseMessage<unknown>;
}

export interface ToastFunction {
  /** Shows a toast and returns its id: `toast("Link copied")` or `toast({ title, description, action })`. */
  (title: string, options?: Omit<ToastOptions, "title">): string;
  (options: ToastOptions): string;
  /** A green check: `toast.success("Changes saved")`. */
  success: (title: string, options?: ToastMessageOptions) => string;
  /** A red cross, announced at once: `toast.error("Payment failed", { description: "The card was declined." })`. */
  error: (title: string, options?: ToastMessageOptions) => string;
  /** An amber warning, announced at once: `toast.warning("Storage almost full")`. */
  warning: (title: string, options?: ToastMessageOptions) => string;
  /** An accent info icon: `toast.info("New version available")`. */
  info: (title: string, options?: ToastMessageOptions) => string;
  /** A spinner that stays until you update the toast by its id: `const id = toast.loading("Exporting")`. */
  loading: (title: string, options?: ToastMessageOptions) => string;
  /** Loading, then success or error as the promise settles. Returns the toast's id; it never rethrows. */
  promise: <T>(promise: Promise<T> | (() => Promise<T>), messages: ToastPromiseMessages<T>) => string;
  /** Closes one toast, or every toast without an id. */
  dismiss: (id?: string) => void;
}

export interface ToasterProps extends Omit<ComponentProps<"section">, "children" | "popover"> {
  /** Where the stack sits (default bottom-right). On phones it spans the width at that edge. */
  position?: ToastPosition;
  /** How many toasts show at once (default 3). Older ones wait behind and return as the front ones close. */
  visibleToasts?: number;
  /** Base lifetime in milliseconds (default 5000). Warnings and errors stay 1.6 times longer; loading toasts wait for an update. */
  duration?: number;
  /** The key that moves focus to the toasts (default "F8", as in Radix and Sonner); false turns it off. */
  hotkey?: string | false;
  /** Shows a close button on each toast (default true). */
  closeButton?: boolean;
  /** Replace any built-in word, e.g. for another language: `{ region: "Benachrichtigungen", dismiss: "Schließen" }`. */
  labels?: Partial<ToasterLabels>;
}

/** Every word the Toaster shows or reads out. `{hotkey}` is filled in. */
export const toasterLabels = {
  /** The region's name. */
  region: "Notifications",
  /** Added to the region's name while the hotkey is on. */
  regionHotkey: "{region} ({hotkey})",
  /** The close button on each toast. */
  dismiss: "Dismiss notification",
  /** Read before the title of a loading toast. */
  loading: "In progress",
  /** Read before the title, by tone. */
  neutral: "Notice",
  accent: "Info",
  success: "Success",
  warning: "Warning",
  danger: "Error",
};

export type ToasterLabels = typeof toasterLabels;

type ToastRecord = Required<Pick<ToastOptions, "title" | "tone">> &
  Omit<ToastOptions, "title" | "tone"> & { id: string; loading: boolean; dismissible: boolean; seq: number; version: number };
type Target = { y: number; scale: number; height: number; opacity: number; content: number };

/* ─── The queue: one per page, so `toast()` works from anywhere, before or after the Toaster mounts ─── */

const EMPTY: ToastRecord[] = [];
const LIMIT = 20;
let records: ToastRecord[] = EMPTY;
let seq = 0;
const listeners = new Set<() => void>();
/*
 * What outlives a Toaster that unmounts and mounts again, as in a layout a route change replaces: each toast's time
 * left on its current version, the toasts that have entered, and the version of each that was last read out. An entry
 * goes when its toast leaves the queue.
 */
const clocks = new Map<string, { version: number; duration: number; left: number }>();
const entered = new Set<string>();
const announced = new Map<string, number>();
const queued = (id: string) => records.some((r) => r.id === id);
const commit = (next: ToastRecord[]) => {
  records = next;
  for (const id of [...clocks.keys(), ...entered, ...announced.keys()]) {
    if (queued(id)) continue;
    clocks.delete(id);
    entered.delete(id);
    announced.delete(id);
  }
  listeners.forEach((listener) => listener());
};

function show(options: ToastOptions): string {
  const found = options.id === undefined ? undefined : records.find((r) => r.id === options.id);
  // An update replaces the copy, action and icon, so a loading toast that succeeds loses its "Uploading" line.
  const record: ToastRecord = {
    ...options,
    id: found?.id ?? options.id ?? `toast-${++seq}`,
    tone: options.tone ?? "neutral",
    loading: options.loading ?? false,
    dismissible: options.dismissible ?? true,
    seq: found?.seq ?? ++seq,
    version: (found?.version ?? -1) + 1,
  };
  commit(found ? records.map((r) => (r.id === record.id ? record : r)) : [record, ...records].slice(0, LIMIT));
  return record.id;
}

function dismiss(id?: string) {
  const leaving = id === undefined ? records : records.filter((r) => r.id === id);
  if (!leaving.length) return;
  commit(id === undefined ? EMPTY : records.filter((r) => r.id !== id));
  leaving.forEach((r) => r.onDismiss?.(r.id));
}

function runAction(id: string) {
  const found = records.find((r) => r.id === id);
  if (!found?.action) return;
  found.action.onClick(id);
  if (records.find((r) => r.id === id)?.version === found.version) dismiss(id);
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const getSnapshot = () => records;
const getServerSnapshot = () => EMPTY;

const withTone = (tone: ToastTone, loading = false) => (title: string, options?: ToastMessageOptions) => show({ ...options, title, tone, loading });

function settle<V>(message: ToastPromiseMessage<V>, value: V, fallback: ToastTone, id: string) {
  const resolved = typeof message === "function" ? message(value) : message;
  const options = typeof resolved === "string" ? { title: resolved } : resolved;
  return show({ tone: fallback, ...options, id, loading: false });
}

/** Shows toasts from anywhere: `toast("Saved")`, `toast.success(...)`, `toast.promise(...)`. Mount one `<Toaster />` to see them. */
export const toast: ToastFunction = Object.assign(
  (input: string | ToastOptions, options?: Omit<ToastOptions, "title">) => show(typeof input === "string" ? { ...options, title: input } : input),
  {
    success: withTone("success"),
    error: withTone("danger"),
    warning: withTone("warning"),
    info: withTone("accent"),
    loading: (title: string, options?: ToastMessageOptions) => show({ ...options, title, tone: "neutral", loading: true }),
    promise<T>(input: Promise<T> | (() => Promise<T>), messages: ToastPromiseMessages<T>) {
      const start = typeof messages.loading === "string" ? { title: messages.loading } : messages.loading;
      const id = show({ ...start, tone: "neutral", loading: true });
      let running: Promise<T>;
      try {
        running = typeof input === "function" ? input() : input;
      } catch (error) {
        running = Promise.reject(error);
      }
      running.then(
        (value) => settle(messages.success, value, "success", id),
        (error: unknown) => settle(messages.error, error, "danger", id),
      );
      return id;
    },
    dismiss,
  },
);

/* ─── Layout ─── */

/** Each tucked toast shows this many pixels past the one in front of it. */
const PEEK = 14;
/** Space between toasts when the stack is open. */
const GAP = 12;
/** Tucked toasts shrink by this much per step back. */
const STEP = 0.05;
/** A swipe this far toward the edge has faded most of the way out. */
const SWIPE_FADE = 280;

const TONE_ICONS: Partial<Record<ToastTone, { icon: typeof Info; color: string }>> = {
  accent: { icon: Info, color: "text-signal-ink" },
  success: { icon: CircleCheck, color: "text-positive-ink" },
  warning: { icon: TriangleAlert, color: "text-caution-ink" },
  danger: { icon: CircleX, color: "text-critical-ink" },
};

const PLACES: Record<ToastPosition, string> = {
  "top-left": "top-6 left-6",
  "top-center": "top-6 inset-x-0 mx-auto",
  "top-right": "top-6 right-6",
  "bottom-left": "bottom-6 left-6",
  "bottom-center": "bottom-6 inset-x-0 mx-auto",
  "bottom-right": "bottom-6 right-6",
};

const out = [...easings.out] as [number, number, number, number];
const fade: Transition = { duration: durations.fast, ease: out };
const enterFade: Transition = { duration: durations.base, ease: out };
const textSwap: MotionProps = {
  initial: { opacity: 0, y: "0.3em" },
  animate: { opacity: 1, y: "0em", scale: 1 },
  exit: { opacity: 0, y: "-0.3em", transition: fade },
  transition: enterFade,
};
const iconSwap: MotionProps = {
  initial: { opacity: 0, scale: 0.6 },
  animate: { opacity: 1, y: "0em", scale: 1 },
  exit: { opacity: 0, scale: 0.6, transition: fade },
  transition: { ...springs.snap, opacity: fade },
};
const fadeOnly: MotionProps = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0, transition: fade }, transition: fade };

const durationFor = (r: ToastRecord, base: number) => r.duration ?? (r.loading ? Infinity : r.tone === "warning" || r.tone === "danger" ? base * 1.6 : base);
/** Where a release at this velocity would come to rest, with a fast scroll's deceleration. */
const project = (velocity: number) => ((velocity / 1000) * 0.99) / (1 - 0.99);
const subscribeBackground = (listener: () => void) => {
  document.addEventListener("visibilitychange", listener);
  window.addEventListener("blur", listener);
  window.addEventListener("focus", listener);
  return () => {
    document.removeEventListener("visibilitychange", listener);
    window.removeEventListener("blur", listener);
    window.removeEventListener("focus", listener);
  };
};
const inBackground = () => document.visibilityState === "hidden" || !document.hasFocus();
const noSubscribe = () => () => {};
const isModal = (dialog: HTMLDialogElement) => {
  try {
    return dialog.matches(":modal");
  } catch {
    return false; // No :modal (jsdom, old engines).
  }
};
/**
 * The open modal dialog on top, if any. Kiln's modal layers know the order they opened in, so the top one is the one
 * opened last, wherever it sits in the DOM. A modal <dialog> the page opened itself (showModal) has no such record: it
 * counts when it sits inside the top layer, or when no layer is open, and then the last one in DOM order wins.
 */
function topModal(home: Element): HTMLDialogElement | null {
  // A region in a layer container follows the layers in that container; one in the page, the page's.
  const scope = layerContainer(home);
  const layers = openModals().filter((dialog) => dialog.isConnected && layerContainer(dialog) === scope);
  const layer = layers[layers.length - 1] ?? null;
  let own: HTMLDialogElement | null = null;
  for (const dialog of document.querySelectorAll<HTMLDialogElement>("dialog[open]")) {
    if (!layers.includes(dialog) && (!layer || layer.contains(dialog)) && isModal(dialog) && layerContainer(dialog) === scope) own = dialog;
  }
  return own ?? layer;
}
/** The element the region is portalled into. React never moves it, so the Toaster can, without re-mounting anything. */
function createSlot() {
  if (typeof document === "undefined") return null;
  const slot = document.createElement("div");
  slot.className = "contents";
  return slot;
}

/**
 * Closed, tucked toasts take the front toast's height so their edges line up; open, each takes its own and they
 * stack with a gap. `dir` is -1 when the stack grows up from the bottom edge and 1 when it hangs from the top.
 */
function layoutStack(toasts: ToastRecord[], heights: Record<string, number>, expanded: boolean, visible: number, dir: number) {
  const front = toasts.length ? (heights[toasts[0]!.id] ?? 0) : 0;
  const tops = toasts.reduce<number[]>((sum, item, index) => [...sum, sum[index]! + (index < visible ? (heights[item.id] ?? 0) + GAP : 0)], [0]);
  const targets = toasts.map((item, index): Target => {
    const shown = index < visible;
    const depth = Math.min(index, visible);
    return expanded
      ? { y: dir * tops[index]!, scale: 1, height: heights[item.id] ?? 0, opacity: shown ? 1 : 0, content: 1 }
      : { y: dir * PEEK * depth, scale: 1 - STEP * depth, height: index === 0 ? (heights[item.id] ?? 0) : front, opacity: shown ? 1 : 0, content: index === 0 ? 1 : 0 };
  });
  const listHeight = !toasts.length ? 0 : expanded ? tops[toasts.length]! - GAP : front + PEEK * (Math.min(toasts.length, visible) - 1);
  return { targets, listHeight };
}

/** Outgoing copies are hidden from assistive tech while they fade, so only the current text is read. */
function Swap(props: HTMLMotionProps<"span">) {
  const present = useIsPresent();
  return <motion.span {...props} aria-hidden={present ? props["aria-hidden"] : true} />;
}

type Gesture = { pointerId: number; startX: number; startY: number; origin: number; active: boolean; samples: { t: number; x: number }[] };

interface ItemProps {
  toast: ToastRecord;
  target: Target;
  expanded: boolean;
  front: boolean;
  hidden: boolean;
  paused: boolean;
  reduce: boolean;
  dir: number;
  swipeDir: number;
  base: number;
  closeButton: boolean;
  dismissLabel: string;
  onMeasure: (id: string, height: number) => void;
  onDragChange: (dragging: boolean) => void;
  onTap: () => void;
  onHandOff: (leaving: HTMLElement, keyboard: boolean) => void;
}

function ToastItem({ toast: record, target, expanded, front, hidden, paused, reduce, dir, swipeDir, base, closeButton, dismissLabel, onMeasure, onDragChange, onTap, onHandOff }: ItemProps) {
  const menuSkin = useSkin("menu", front || expanded ? "float" : "plain");
  const { id } = record;
  const [isPresent, safeToRemove] = usePresence();
  const itemRef = useRef<HTMLLIElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  // Stack geometry lives in motion values, so following the stack, a finger or a timer never re-renders per frame.
  const y = useMotionValue(0);
  const scale = useMotionValue(1);
  const height = useMotionValue(0);
  const opacity = useMotionValue(0);
  const contentOpacity = useMotionValue(1);
  const x = useMotionValue(0);
  const swipeFade = useTransform(x, (value) => (value * swipeDir > 0 ? 1 - Math.min((value * swipeDir) / SWIPE_FADE, 1) * 0.75 : 1));
  /** The expanded state the last target was applied under; null until the toast has entered. */
  const applied = useRef<boolean | null>(null);
  const swiped = useRef(false);
  const duration = durationFor(record, base);
  const gesture = useRef<Gesture | null>(null);
  const suppressClick = useRef(false);
  const pointerType = useRef("mouse");

  // Measure before the first paint, so the toast enters from exactly its own height beyond the edge.
  useLayoutEffect(() => {
    const node = contentRef.current;
    if (!node) return;
    onMeasure(id, node.offsetHeight);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => onMeasure(id, node.offsetHeight));
    observer.observe(node);
    return () => observer.disconnect();
  }, [id, onMeasure]);

  // Every stack change retargets the running springs from wherever they are, so rapid toasts and hovers never queue.
  useLayoutEffect(() => {
    if (!isPresent) return;
    if (target.height <= 0) {
      // Nothing measured (no layout yet): show it in place rather than leave it invisible.
      if (applied.current === null) opacity.jump(target.opacity);
      return;
    }
    // A toast that was on screen before its Toaster mounted again takes its place at once instead of entering again.
    const returning = applied.current === null && entered.has(id);
    const entering = applied.current === null && !returning;
    const morph = !entering && !returning && applied.current !== expanded;
    applied.current = expanded;
    if (queued(id)) entered.add(id);
    if (reduce || returning) {
      y.jump(target.y);
      scale.jump(target.scale);
      height.jump(target.height);
      if (returning) {
        opacity.jump(target.opacity);
        contentOpacity.jump(target.content);
        return;
      }
      animate(opacity, target.opacity, fade);
      animate(contentOpacity, target.content, fade);
      return;
    }
    if (entering) {
      y.jump(target.y - dir * target.height);
      scale.jump(target.scale);
      height.jump(target.height);
      contentOpacity.jump(target.content);
      opacity.jump(0);
    }
    const spring = morph ? springs.glide : springs.snap;
    animate(y, target.y, spring);
    animate(scale, target.scale, spring);
    if (!entering) animate(height, target.height, spring);
    animate(opacity, target.opacity, entering ? enterFade : fade);
    animate(contentOpacity, target.content, fade);
  }, [contentOpacity, dir, expanded, height, id, isPresent, opacity, reduce, scale, target.content, target.height, target.opacity, target.scale, target.y, y]);

  // An update restarts the clock; pausing keeps whatever time is left, and so does unmounting: the time left is kept
  // with the queue, so a Toaster that mounts again carries on from there.
  useEffect(() => {
    if (!isPresent || paused || !Number.isFinite(duration) || duration <= 0) return;
    const saved = clocks.get(id);
    const left = saved && saved.version === record.version && saved.duration === duration ? saved.left : duration;
    const started = performance.now();
    const timer = window.setTimeout(() => dismiss(id), Math.max(left, 0));
    return () => {
      window.clearTimeout(timer);
      if (queued(id)) clocks.set(id, { version: record.version, duration, left: left - (performance.now() - started) });
    };
  }, [id, isPresent, paused, record.version, duration]);

  // Leaving: hand focus on before the toast turns inert, then fade out quickly. A closed toast sinks toward its edge;
  // a thrown one keeps flying.
  useEffect(() => {
    if (isPresent) return;
    const node = itemRef.current;
    if (node) {
      const active = document.activeElement;
      if (active instanceof HTMLElement && node.contains(active)) onHandOff(node, isFocusVisible(active));
      node.setAttribute("inert", "");
    }
    const done = () => safeToRemove?.();
    if (reduce) {
      animate(opacity, 0, fade).then(done);
      return;
    }
    if (!swiped.current) {
      animate(y, y.get() - dir * 10, springs.glide);
      animate(scale, scale.get() * 0.96, springs.glide);
    }
    animate(opacity, 0, { duration: swiped.current ? 0.22 : 0.18, ease: out }).then(done);
  }, [dir, isPresent, onHandOff, opacity, reduce, safeToRemove, scale, y]);

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    pointerType.current = event.pointerType;
    suppressClick.current = false;
    if (event.button !== 0 || !isPresent || !record.dismissible || (event.target as Element).closest("button, a")) return;
    // Catch a toast that is still springing back, from exactly where it is.
    x.stop();
    gesture.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, origin: x.get(), active: false, samples: [] };
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const current = gesture.current;
    if (!current || current.pointerId !== event.pointerId) return;
    if (!current.active) {
      const dx = event.clientX - current.startX;
      const dy = event.clientY - current.startY;
      if (Math.hypot(dx, dy) < 6) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        gesture.current = null;
        return;
      }
      // Start following from here, so crossing the slop never makes the toast jump.
      current.active = true;
      current.startX = event.clientX;
      suppressClick.current = true;
      event.currentTarget.setPointerCapture?.(event.pointerId);
      event.currentTarget.dataset.dragging = "";
      window.getSelection()?.removeAllRanges();
      onDragChange(true);
    }
    const raw = current.origin + event.clientX - current.startX;
    // Toward the edge follows the finger one to one; the other way resists like an overscroll.
    x.set(raw * swipeDir >= 0 ? raw : -swipeDir * rubberBand(Math.abs(raw), event.currentTarget.offsetWidth));
    current.samples.push({ t: event.timeStamp, x: raw });
    while (current.samples.length > 2 && event.timeStamp - current.samples[0]!.t > 100) current.samples.shift();
  }

  function onPointerEnd(event: ReactPointerEvent<HTMLDivElement>, cancelled: boolean) {
    const current = gesture.current;
    if (!current || current.pointerId !== event.pointerId) return;
    gesture.current = null;
    if (!current.active) return;
    delete event.currentTarget.dataset.dragging;
    onDragChange(false);
    const first = current.samples[0];
    const last = current.samples[current.samples.length - 1];
    // A finger that stopped before lifting carries no throw.
    const velocity = cancelled || !first || !last || last.t === first.t || event.timeStamp - last.t > 60 ? 0 : ((last.x - first.x) / (last.t - first.t)) * 1000;
    const width = event.currentTarget.offsetWidth;
    const offset = x.get() * swipeDir;
    const speed = velocity * swipeDir;
    if (!cancelled && offset > 0 && speed > -200 && offset + project(speed) > width * 0.4) {
      swiped.current = true;
      if (!reduce) animate(x, swipeDir * (width + 40), { type: "spring", visualDuration: 0.32, bounce: 0, velocity: swipeDir * Math.max(speed, 0) });
      dismiss(id);
      return;
    }
    if (reduce) x.jump(0);
    else animate(x, 0, { ...springs.snap, velocity: offset < 0 ? velocity * 0.3 : velocity });
  }

  function onCardClick(event: MouseEvent<HTMLDivElement>) {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    // Touch has no hover, so a tap on the card opens or closes the stack instead.
    if (pointerType.current !== "mouse" && !(event.target as Element).closest("button, a")) onTap();
  }

  // An action that updates its toast usually removes itself; keyboard focus lands on the close button, not the page.
  function onAction(event: MouseEvent<HTMLButtonElement>) {
    const keyboard = isFocusVisible(event.currentTarget);
    runAction(id);
    if (keyboard && !records.find((r) => r.id === id)?.action) closeRef.current?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLLIElement>) {
    if (event.key !== "Escape" || !record.dismissible) return;
    event.stopPropagation();
    dismiss(id);
  }

  const tone = TONE_ICONS[record.tone];
  const Icon = tone?.icon;
  const hasIcon = record.loading || record.icon !== undefined || Icon !== undefined;
  const swap = reduce ? fadeOnly : textSwap;
  const iconKey = record.loading ? "loading" : record.icon !== undefined ? `custom-${record.version}` : record.tone;

  return (
    <motion.li
      ref={itemRef}
      onUpdate={menuSkin?.moved && (() => itemRef.current && menuSkin.moved?.(itemRef.current))}
      tabIndex={hidden ? -1 : 0}
      inert={hidden || undefined}
      onKeyDown={onKeyDown}
      data-front={front}
      style={{ y, scale, height, opacity, zIndex: record.seq }}
      className={`absolute inset-x-0 rounded-menu outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page ${
        dir < 0 ? "bottom-0 origin-top" : "top-0 origin-bottom"
      }`}
    >
      <motion.div
        {...menuSkin?.host}
        onUpdate={menuSkin?.moved && (() => itemRef.current && menuSkin.moved?.(itemRef.current))}
        style={{ x, opacity: swipeFade }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => onPointerEnd(e, false)}
        onPointerCancel={(e) => onPointerEnd(e, true)}
        onClick={onCardClick}
        className={`@container absolute inset-0 touch-pan-y overflow-hidden rounded-menu text-ink transition-colors duration-200 [-webkit-tap-highlight-color:transparent] data-[dragging]:cursor-grabbing data-[dragging]:select-none ${
          front || expanded ? "bg-float shadow-floating" : "bg-inset shadow-resting"
        }`}
      >
        {menuSkin?.layer}
        <motion.div ref={contentRef} style={{ opacity: contentOpacity }} className="flex items-start gap-3 py-3 ps-4 pe-3 @max-[21rem]:flex-wrap @max-[21rem]:gap-y-2">
          {hasIcon && (
            // A new tone morphs its icon in place: the old glyph shrinks away while the new one grows.
            <span aria-hidden className={`relative mt-px grid size-5 shrink-0 place-items-center [&_svg]:size-[18px] ${record.icon !== undefined ? "text-ink-muted" : (tone?.color ?? "text-ink-muted")}`}>
              <AnimatePresence mode="popLayout" initial={false}>
                <Swap key={iconKey} className="col-start-1 row-start-1 grid place-items-center" {...(reduce ? fadeOnly : iconSwap)}>
                  {record.loading ? (
                    <span className={`block size-[15px] rounded-full border-[1.75px] border-current border-r-transparent ${reduce ? "" : "animate-spin"}`} />
                  ) : (
                    (record.icon ?? (Icon && <Icon strokeWidth={1.75} />))
                  )}
                </Swap>
              </AnimatePresence>
            </span>
          )}
          <div className="relative min-w-0 flex-1">
            <span className="relative block text-body font-medium leading-5 [overflow-wrap:anywhere]">
              <AnimatePresence mode="popLayout" initial={false}>
                <Swap key={record.title} className="block" {...swap}>
                  {record.title}
                </Swap>
              </AnimatePresence>
            </span>
            <AnimatePresence mode="popLayout" initial={false}>
              {record.description ? (
                <Swap key={record.description} className="mt-0.5 block text-label leading-5 text-ink-muted [overflow-wrap:anywhere]" {...swap}>
                  {record.description}
                </Swap>
              ) : null}
            </AnimatePresence>
          </div>
          {/* The action folds its width away when an update removes it, so the copy widens instead of snapping. */}
          <AnimatePresence initial={false}>
            {record.action ? (
              <motion.div
                key="action"
                initial={reduce ? { opacity: 0 } : { width: 0, opacity: 0 }}
                animate={{ width: "auto", opacity: 1 }}
                exit={reduce ? { opacity: 0, transition: fade } : { width: 0, opacity: 0 }}
                transition={reduce ? fade : { width: springs.glide, opacity: fade }}
                className={`-my-1 flex shrink-0 justify-end overflow-hidden p-1 @max-[21rem]:order-1 @max-[21rem]:basis-full @max-[21rem]:justify-start ${hasIcon ? "@max-[21rem]:ps-8" : ""}`}
              >
                <Button size="xs" variant="secondary" onClick={onAction} className="whitespace-nowrap">
                  {record.action.label}
                </Button>
              </motion.div>
            ) : null}
          </AnimatePresence>
          {closeButton && record.dismissible && (
            <IconButton ref={closeRef} size="xs" variant="ghost" aria-label={dismissLabel} onClick={() => dismiss(id)} className="-my-1 -me-1">
              <X strokeWidth={1.75} />
            </IconButton>
          )}
        </motion.div>
      </motion.div>
    </motion.li>
  );
}

type Announcement = { key: number; text: string };

/**
 * The region toasts appear in. Mount it once near the root of the app, then call `toast()` from anywhere. One that
 * unmounts and mounts again, in a layout a route change replaces, carries on where it stopped: toasts still showing keep
 * their place and the time they had left, and nothing is read out twice. New toasts rise from the edge and older ones
 * tuck behind; hovering or focusing the stack fans it out. Timers pause while the stack is open, while a toast is
 * dragged and while the window is in the background. Swipe toward the edge, press the close button or press Escape on a
 * focused toast to close it; F8 moves focus to the toasts.
 */
export function Toaster({
  position = "bottom-right",
  visibleToasts = 3,
  duration = 5000,
  hotkey = "F8",
  closeButton = true,
  labels,
  className = "",
  onFocus: onFocusProp,
  onBlur: onBlurProp,
  ref,
  ...rest
}: ToasterProps) {
  const toasts = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const reduce = useReduceMotion();
  const background = useSyncExternalStore(subscribeBackground, inBackground, () => false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [focusWithin, setFocusWithin] = useState(false);
  const [tapped, setTapped] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [heights, setHeights] = useState<Record<string, number>>({});
  const [polite, setPolite] = useState<Announcement[]>([]);
  const [assertive, setAssertive] = useState<Announcement[]>([]);
  // The region renders on the client only, into `slot`, which sits in `home` (where the Toaster is) or in a dialog.
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  const [slot] = useState(createSlot);
  const homeRef = useRef<HTMLDivElement>(null);
  /** The open modal dialog around the region (it moved in, or its home is inside), or null while none is open. */
  const placed = useRef<HTMLDialogElement | null>(null);
  // The region lives in the top layer, so it paints above everything, an open modal dialog included. jsdom and old
  // engines have no popover support: there it stays an ordinary fixed element.
  // In a layer container it stays an ordinary fixed element too, so the container keeps it inside its box.
  const [contained, setContained] = useState(false);
  const canPop = hydrated && !contained && typeof HTMLElement !== "undefined" && typeof HTMLElement.prototype.showPopover === "function";
  const regionRef = useRef<HTMLElement>(null);
  // The region's own ref, and the caller's `ref` too.
  const setRegion = useMergedRefs(regionRef, ref);
  const text = { ...toasterLabels, ...labels };
  // Read in the announcement effect, which runs on toasts alone, so new words apply from the next toast on.
  const words = useRef(text);
  useLayoutEffect(() => {
    words.current = text;
  });
  const listRef = useRef<HTMLOListElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const timers = useRef(new Set<number>());
  if (tapped && toasts.length === 0) setTapped(false);
  const expanded = toasts.length > 0 && (hovered || focused || tapped);
  const paused = expanded || focusWithin || dragging || background;
  const dir = position.startsWith("top") ? 1 : -1;
  const swipeDir = position.endsWith("left") ? -1 : 1;

  const measure = useCallback((id: string, height: number) => setHeights((current) => (current[id] === height ? current : { ...current, [id]: height })), []);
  const prune = useCallback(() => setHeights((current) => Object.fromEntries(getSnapshot().filter((r) => r.id in current).map((r) => [r.id, current[r.id]!]))), []);
  const toggleTap = useCallback(() => setTapped((open) => !open), []);

  /** Keyboard users land on the next toast; with none left they go back to where they were before F8. */
  const handOff = useCallback((leaving: HTMLElement, keyboard: boolean) => {
    const items = Array.from(listRef.current?.children ?? []) as HTMLElement[];
    const at = items.indexOf(leaving);
    const candidates = items.filter((item) => item !== leaving && !item.hasAttribute("inert"));
    const next = candidates.find((item) => items.indexOf(item) > at) ?? candidates[candidates.length - 1];
    if (keyboard && next) next.focus();
    else if (keyboard && returnFocus.current?.isConnected) returnFocus.current.focus();
    else (document.activeElement as HTMLElement | null)?.blur();
  }, []);

  // A modal dialog makes everything outside it inert, toasts in the top layer included. While one is open the region
  // moves into the one on top, so Undo and close stay clickable, and back home once none is left. The move is the slot's
  // alone, so nothing re-mounts: timers keep their time and toasts stay where they are. It happens as the dialog opens
  // or closes, before the next frame, so nothing blinks. A region whose home is in a dark scope stays dark in a dialog
  // outside that scope.
  useLayoutEffect(() => {
    const home = homeRef.current;
    if (!slot || !home) return;
    setContained(!!layerContainer(home));
    const place = () => {
      const top = topModal(home);
      const dialog = top && !top.contains(home) ? top : null;
      const parent = dialog ?? home;
      placed.current = top;
      slot.classList.toggle("dark", !!dialog && !!home.closest(".dark") && !dialog.closest(".dark"));
      if (slot.parentNode === parent) return;
      const focused = document.activeElement;
      parent.append(slot);
      // Moving takes the region out of the top layer and drops focus inside it: show it again, now above the dialog
      // too, and put focus back.
      const node = regionRef.current;
      if (node?.hasAttribute("popover") && !node.matches(":popover-open")) node.showPopover();
      if (focused instanceof HTMLElement && slot.contains(focused) && document.activeElement !== focused) focused.focus({ preventScroll: true });
    };
    place();
    const observer = new MutationObserver(place);
    observer.observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["open"] });
    return () => {
      observer.disconnect();
      slot.remove();
      placed.current = null;
    };
  }, [slot]);
  useLayoutEffect(() => {
    const node = regionRef.current;
    if (!canPop || !node?.isConnected) return;
    if (!node.matches(":popover-open")) node.showPopover();
    return () => {
      if (node.isConnected && node.matches(":popover-open")) node.hidePopover();
    };
  }, [canPop]);

  // A toast that arrives while a modal dialog is open shows the region again, which moves it to the top of the top
  // layer, above the dialog and anything it opened. Skipped while focus is in the region, which hiding would drop.
  const newest = toasts[0]?.id;
  useLayoutEffect(() => {
    const node = regionRef.current;
    if (!canPop || !node || !newest) return;
    if (!placed.current || node.contains(document.activeElement)) return;
    if (node.matches(":popover-open")) node.hidePopover();
    node.showPopover();
  }, [canPop, newest]);

  // Each new toast, and each update to one, is read out once, even across Toasters: errors and warnings at once, the
  // rest politely.
  useEffect(() => {
    for (const r of [...toasts].reverse()) {
      if (announced.get(r.id) === r.version || !records.includes(r)) continue;
      announced.set(r.id, r.version);
      const said = [r.loading ? words.current.loading : words.current[r.tone], ": ", r.title, r.description ? `. ${r.description}` : ""].join("");
      const message = { key: r.seq * 1000 + r.version, text: said };
      const urgent = !r.loading && (r.tone === "danger" || r.tone === "warning");
      (urgent ? setAssertive : setPolite)((list) => [...list, message].slice(-4));
      // The hidden copy goes after a while, so reading the page later finds the toast itself, not a duplicate.
      const timer = window.setTimeout(() => {
        timers.current.delete(timer);
        (urgent ? setAssertive : setPolite)((list) => list.filter((m) => m.key !== message.key));
      }, 7000);
      timers.current.add(timer);
    }
  }, [toasts]);
  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((t) => window.clearTimeout(t));
  }, []);

  useEffect(() => {
    if (!hotkey) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== hotkey || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
      const target = listRef.current?.querySelector<HTMLElement>(":scope > li:not([inert])");
      if (!target) return;
      event.preventDefault();
      if (!regionRef.current?.contains(document.activeElement)) returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      // Browsers skip the focus ring after a shortcut key, so the hotkey asks for it and opens the stack itself.
      target.focus({ focusVisible: true } as FocusOptions);
      setFocused(true);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [hotkey]);

  useEffect(() => {
    if (!tapped) return;
    const onDown = (event: PointerEvent) => {
      if (!regionRef.current?.contains(event.target as Node)) setTapped(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [tapped]);

  const { targets, listHeight } = layoutStack(toasts, heights, expanded, visibleToasts, dir);

  function onFocus(event: FocusEvent<HTMLElement>) {
    onFocusProp?.(event);
    const from = event.relatedTarget;
    if (!(from instanceof Node) || !event.currentTarget.contains(from)) {
      if (!returnFocus.current?.isConnected || from instanceof HTMLElement) returnFocus.current = from instanceof HTMLElement ? from : returnFocus.current;
    }
    setFocusWithin(true);
    // Only keyboard focus opens the stack; a click on a button should not pin it open.
    if (isFocusVisible(event.target)) setFocused(true);
  }

  function onBlur(event: FocusEvent<HTMLElement>) {
    onBlurProp?.(event);
    if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
      setFocused(false);
      setFocusWithin(false);
    }
  }

  const name = hotkey ? fillLabel(text.regionHotkey, { region: text.region, hotkey }) : text.region;

  const region = (
    <section
      {...rest}
      ref={setRegion}
      popover={canPop ? "manual" : undefined}
      aria-label={name}
      onFocus={onFocus}
      onBlur={onBlur}
      // The region only holds the list; it never blocks clicks outside the toasts themselves.
      className={`pointer-events-none fixed z-50 m-0 inset-auto w-[min(22.5rem,calc(100vw-2rem))] overflow-visible border-0 bg-transparent p-0 text-ink max-[30rem]:inset-x-4 max-[30rem]:mx-0 max-[30rem]:w-auto ${PLACES[position]} ${
        dir < 0 ? "max-[30rem]:bottom-4" : "max-[30rem]:top-4"
      } ${className}`}
    >
      <ol
        ref={listRef}
        style={{ height: listHeight }}
        className="pointer-events-auto relative m-0 list-none p-0"
        onPointerEnter={(e) => {
          if (e.pointerType !== "touch") setHovered(true);
        }}
        onPointerMove={(e) => {
          if (e.pointerType !== "touch" && !hovered) setHovered(true);
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== "touch") setHovered(false);
        }}
      >
        <AnimatePresence onExitComplete={prune}>
          {toasts.map((item, index) => (
            <ToastItem
              key={item.id}
              toast={item}
              target={targets[index]!}
              expanded={expanded}
              front={index === 0}
              hidden={index >= visibleToasts}
              paused={paused}
              reduce={reduce}
              dir={dir}
              swipeDir={swipeDir}
              base={duration}
              closeButton={closeButton}
              dismissLabel={text.dismiss}
              onMeasure={measure}
              onDragChange={setDragging}
              onTap={toggleTap}
              onHandOff={handOff}
            />
          ))}
        </AnimatePresence>
      </ol>
      {/* What screen readers hear: each toast once, as it arrives or changes. */}
      <div role="status" aria-live="polite" aria-relevant="additions" className="sr-only">
        {polite.map((m) => (
          <p key={m.key}>{m.text}</p>
        ))}
      </div>
      <div role="alert" aria-live="assertive" aria-relevant="additions" className="sr-only">
        {assertive.map((m) => (
          <p key={m.key}>{m.text}</p>
        ))}
      </div>
    </section>
  );
  return (
    <>
      {/* Home: the region's place while no modal dialog is open. It has no box, so the region sits as if right here. */}
      <div ref={homeRef} className="contents" />
      {hydrated && slot ? createPortal(region, slot) : null}
    </>
  );
}
