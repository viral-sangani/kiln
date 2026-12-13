/*!
 * Kiln · Porcelain · Expanding button group
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/expanding-button-group/expanding-button-group.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: utilities instead of the CSS module; Kiln's API (native div props, `aria-label`); a focus ring as
 * well as the expansion; danger and done states on Kiln's critical and positive wash pairs; the shared check, thenable
 * test and reduced-motion hook, and Kiln's springs.
 */
"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type FocusEvent, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useMotionValue, type TargetAndTransition, type Transition, type Variants } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { isFocusVisible } from "../../../../core/controls.js";
import { DrawnCheck, isThenable } from "../../../../core/buttons.js";

export type ExpandingButtonGroupSize = "sm" | "md";
export type ExpandingButtonGroupTone = "neutral" | "danger";

export interface ExpandingButtonGroupItem {
  /** Stable key, also passed to onAction, e.g. "archive". */
  id: string;
  /** The label shown once it expands, and always its name. A short verb, e.g. "Archive". */
  label: string;
  /** The icon shown while collapsed, e.g. <Archive />. Sized for you. */
  icon: ReactNode;
  /** Runs the action, e.g. () => archive(id). Return false, or reject, to skip the confirmation; a promise keeps it busy
   *  until it settles. */
  onSelect?: () => void | boolean | PromiseLike<void | boolean>;
  /** A past-tense word shown in place afterwards, e.g. "Archived"; the icon draws a check. Leave it out for actions
   *  that open something. */
  doneLabel?: string;
  /** Danger tints the expanded action red, for actions such as Delete. */
  tone?: ExpandingButtonGroupTone;
  /** Dims it and ignores presses. It stays focusable and still shows its label, so people can learn what it does. */
  disabled?: boolean;
}

export interface ExpandingButtonGroupProps extends Omit<ComponentProps<"div">, "children"> {
  /** The actions, in order. */
  items: readonly ExpandingButtonGroupItem[];
  /** Names the toolbar, e.g. "Message actions". */
  "aria-label": string;
  /** 28 or 36 px buttons. */
  size?: ExpandingButtonGroupSize;
  /** The action whose label shows at rest, e.g. "reply". The first enabled one by default: one action is always
   *  expanded, and the expansion comes back here when the pointer and focus leave. */
  defaultExpanded?: string | null;
  /** Called with the action's id whenever it runs, before its own onSelect, e.g. (id) => track(id). */
  onAction?: (id: string) => void;
  /** How long the confirmation stays, in ms. */
  confirmDuration?: number;
}

/** Geometry per size. The icon keeps the same left inset collapsed and expanded, so it never moves. */
const METRICS = {
  sm: { height: 28, icon: 14, start: 7, gap: 5, end: 11, text: "text-caption" },
  md: { height: 36, icon: 16, start: 10, gap: 7, end: 14, text: "text-label" },
} as const;

/** Pixels the pointer must travel into a neighbour before the expansion moves to it. */
const HYSTERESIS = 4;

/** The label slides out from behind the icon as the width opens, and tucks back a little faster than it came. */
const LABEL: Variants = {
  shown: { opacity: 1, x: 0, filter: "blur(0px)", transition: { duration: durations.base, ease: easings.out, delay: 0.04 } },
  hidden: { opacity: 0, x: -6, filter: "blur(2px)", transition: { duration: durations.instant, ease: easings.out } },
};
const LABEL_STILL: Variants = {
  shown: { opacity: 1, x: 0, filter: "blur(0px)", transition: { duration: 0 } },
  hidden: { opacity: 0, x: 0, filter: "blur(0px)", transition: { duration: 0 } },
};
const settled: TargetAndTransition = { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" };
const textIn: TargetAndTransition = { opacity: 0, y: "0.5em", filter: "blur(4px)" };
const textOut: TargetAndTransition = { opacity: 0, y: "-0.4em", filter: "blur(2px)", transition: { duration: durations.fast, ease: easings.out } };
const iconIn: TargetAndTransition = { opacity: 0, scale: 0.55, filter: "blur(2px)" };
const iconOut: TargetAndTransition = { ...iconIn, transition: { duration: durations.fast, ease: easings.out } };
const fadeIn: TargetAndTransition = { opacity: 0 };
const fadeOut: TargetAndTransition = { opacity: 0, transition: { duration: 0 } };
// Scale rides the spring; opacity and blur tween, so blur never overshoots below zero.
const iconEnter: Transition = { ...springs.snap, opacity: { duration: durations.fast, ease: easings.out }, filter: { duration: durations.fast, ease: easings.out } };
const instant: Transition = { duration: 0 };

interface ItemProps {
  item: ExpandingButtonGroupItem;
  size: ExpandingButtonGroupSize;
  expanded: boolean;
  done: boolean;
  busy: boolean;
  tabStop: boolean;
  reduce: boolean;
  onPointerDown: (item: ExpandingButtonGroupItem, event: PointerEvent<HTMLButtonElement>) => void;
  onClick: (item: ExpandingButtonGroupItem) => void;
  onFocus: (item: ExpandingButtonGroupItem, event: FocusEvent<HTMLButtonElement>) => void;
}

function Item({ item, size, expanded, done, busy, tabStop, reduce, onPointerDown, onClick, onFocus }: ItemProps) {
  const m = METRICS[size];
  const labelRef = useRef<HTMLSpanElement>(null);
  const doneRef = useRef<HTMLSpanElement>(null);
  const [text, setText] = useState(0);

  // Hidden copies of both words share the label's cell, so the slot is as wide as the longer one and the confirmation
  // never changes the width. Changes under half a pixel are ignored, so a re-measure never makes the row wobble.
  useLayoutEffect(() => {
    const measure = () => {
      const next = Math.max(labelRef.current?.getBoundingClientRect().width ?? 0, doneRef.current?.getBoundingClientRect().width ?? 0);
      setText((current) => (Math.abs(current - next) < 0.5 ? current : next));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    if (labelRef.current) observer.observe(labelRef.current);
    if (doneRef.current) observer.observe(doneRef.current);
    return () => observer.disconnect();
  }, [item.label, item.doneLabel, size]);

  const showDone = done && !!item.doneLabel;
  const measured = text > 0;
  const target = expanded && measured ? m.start + m.icon + m.gap + text + m.end : m.height;
  const width = useMotionValue<number>(target);
  const placed = useRef(false);

  // Width rides the glide spring, so neighbours slide and the group follows without a jump. The first measured width,
  // and every width under reduced motion, lands at once.
  useLayoutEffect(() => {
    if (!placed.current || reduce) {
      width.jump(target);
      if (measured) placed.current = true;
      return;
    }
    animate(width, target, springs.glide);
  }, [target, measured, reduce, width]);

  const word = showDone ? item.doneLabel! : item.label;
  const danger = item.tone === "danger";
  const state = item.disabled
    ? `cursor-not-allowed opacity-50 ${expanded ? "bg-[color-mix(in_srgb,var(--kiln-ink)_6%,transparent)]" : ""}`
    : showDone && !danger
      ? "bg-positive-wash text-ink [&_[data-icon]]:text-positive-ink"
      : expanded
        ? danger
          ? "bg-critical-wash text-critical-ink"
          : "bg-[color-mix(in_srgb,var(--kiln-ink)_6%,transparent)] text-ink"
        : "";
  const pressIcon = reduce || item.disabled ? "" : "[&:active_[data-icon]]:scale-[0.86] [&:active_[data-icon]]:duration-100";

  return (
    <motion.button
      type="button"
      style={{ width, height: m.height, minWidth: m.height, paddingLeft: m.start, gap: m.gap }}
      data-key={item.id}
      data-tone={item.tone ?? "neutral"}
      data-state={showDone ? "done" : "idle"}
      data-expanded={expanded || undefined}
      aria-label={item.label}
      aria-disabled={item.disabled || undefined}
      aria-busy={busy || undefined}
      tabIndex={tabStop ? 0 : -1}
      onPointerDown={(event) => onPointerDown(item, event)}
      onClick={() => onClick(item)}
      onFocus={(event) => onFocus(item, event)}
      className={`relative inline-flex flex-none touch-manipulation items-center justify-start overflow-clip whitespace-nowrap rounded-full font-medium leading-none tracking-[-0.006em] text-ink-muted outline-none transition-[color,background-color] duration-150 [-webkit-tap-highlight-color:transparent] focus-visible:ring-2 focus-visible:ring-signal aria-busy:cursor-progress ${m.text} ${state} ${pressIcon}`}
    >
      <motion.span
        data-icon=""
        aria-hidden="true"
        className={`relative grid flex-none place-items-center ${reduce ? "" : "transition-transform duration-300"}`}
        style={{ width: m.icon, height: m.icon }}
        animate={busy && !reduce ? { opacity: [1, 0.45, 1] } : { opacity: busy ? 0.6 : 1 }}
        transition={busy && !reduce ? { duration: 1.1, ease: easings.inOut, repeat: Infinity } : { duration: durations.fast }}
      >
        <AnimatePresence initial={false}>
          <motion.span
            key={showDone ? "done" : "icon"}
            className="grid size-full place-items-center [grid-area:1/1] [&_svg]:size-full"
            initial={reduce ? fadeIn : iconIn}
            animate={settled}
            exit={reduce ? fadeOut : iconOut}
            transition={reduce ? instant : iconEnter}
          >
            {showDone ? <DrawnCheck reduced={reduce} size={m.icon} delay={0.06} /> : item.icon}
          </motion.span>
        </AnimatePresence>
      </motion.span>
      <motion.span aria-hidden="true" className="inline-grid flex-none items-center justify-items-start" variants={reduce ? LABEL_STILL : LABEL} initial={false} animate={expanded ? "shown" : "hidden"}>
        <AnimatePresence initial={false}>
          <motion.span key={word} className="whitespace-nowrap [grid-area:1/1]" initial={reduce ? fadeIn : textIn} animate={settled} exit={reduce ? fadeOut : textOut} transition={reduce ? instant : { duration: durations.base, ease: easings.out }}>
            {word}
          </motion.span>
        </AnimatePresence>
        <span ref={labelRef} className="invisible pointer-events-none whitespace-nowrap [grid-area:1/1]">
          {item.label}
        </span>
        {item.doneLabel ? (
          <span ref={doneRef} className="invisible pointer-events-none whitespace-nowrap [grid-area:1/1]">
            {item.doneLabel}
          </span>
        ) : null}
      </motion.span>
    </motion.button>
  );
}

/**
 * A compact pill of icon buttons. One action always shows its label; the one you point at or focus takes it over while
 * its neighbours slide aside, and an action can confirm in place: the icon draws a check and the label turns past tense.
 * On touch, a first tap reveals the label and a second runs the action. Tab enters once; arrow keys, Home and End move.
 */
export function ExpandingButtonGroup({
  items,
  size = "md",
  defaultExpanded = null,
  onAction,
  confirmDuration = 1400,
  className = "",
  onKeyDown,
  onBlur,
  onPointerMove,
  onPointerLeave,
  ...rest
}: ExpandingButtonGroupProps) {
  const reduce = useReduceMotion();
  const root = useRef<HTMLDivElement>(null);
  const [intent, setIntent] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [focused, setFocused] = useState<string | null>(null);

  // Refs mirror what the pointer and keyboard are doing right now, so leave and blur can fall back correctly.
  const pointerOver = useRef<string | null>(null);
  const pointerAt = useRef<{ x: number; y: number } | null>(null);
  const keyFocus = useRef<string | null>(null);
  const touchOpen = useRef<string | null>(null);
  const press = useRef<{ id: string; kind: string; wasExpanded: boolean } | null>(null);
  const doneRef = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mounted = useRef(true);
  const count = useRef(0);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const has = (id: string | null) => !!id && items.some((item) => item.id === id);
  const firstEnabled = items.find((item) => !item.disabled)?.id ?? items[0]?.id ?? null;
  const restId = has(defaultExpanded) ? defaultExpanded : firstEnabled;
  const expandedId = has(intent) ? intent : restId;
  const tabStop = has(focused) ? focused : restId;

  // A tap outside closes a label a first tap opened.
  useEffect(() => {
    if (!intent || touchOpen.current !== intent) return;
    const down = (event: globalThis.PointerEvent) => {
      if (root.current?.contains(event.target as Node)) return;
      touchOpen.current = null;
      setIntent(doneRef.current ?? keyFocus.current);
    };
    document.addEventListener("pointerdown", down, true);
    return () => document.removeEventListener("pointerdown", down, true);
  }, [intent]);

  const confirm = useCallback(
    (item: ExpandingButtonGroupItem) => {
      if (timer.current) clearTimeout(timer.current);
      count.current += 1;
      doneRef.current = item.id;
      setDone(item.id);
      // A zero-width space alternates, so the same word is announced again on a repeat.
      setAnnouncement(`${item.doneLabel}${count.current % 2 ? "" : "​"}`);
      timer.current = setTimeout(() => {
        doneRef.current = null;
        setDone(null);
        // Collapse unless the pointer or the keyboard is still on it.
        if (pointerOver.current !== item.id && keyFocus.current !== item.id) {
          if (touchOpen.current === item.id) touchOpen.current = null;
          setIntent((current) => (current === item.id ? (pointerOver.current ?? keyFocus.current) : current));
        }
      }, confirmDuration);
    },
    [confirmDuration],
  );

  const activate = useCallback(
    async (item: ExpandingButtonGroupItem) => {
      if (item.disabled || busy === item.id || doneRef.current === item.id) return;
      setIntent(item.id);
      onAction?.(item.id);
      let result: void | boolean;
      try {
        const pending = item.onSelect?.();
        if (isThenable(pending)) {
          setBusy(item.id);
          result = (await pending) as void | boolean;
        } else result = pending;
      } catch {
        result = false;
      } finally {
        if (mounted.current) setBusy((current) => (current === item.id ? null : current));
      }
      if (!mounted.current || result === false || !item.doneLabel) return;
      confirm(item);
    },
    [busy, confirm, onAction],
  );

  const itemPointerDown = (item: ExpandingButtonGroupItem, event: PointerEvent<HTMLButtonElement>) => {
    press.current = { id: item.id, kind: event.pointerType, wasExpanded: expandedId === item.id };
  };

  const itemClick = (item: ExpandingButtonGroupItem) => {
    const last = press.current;
    press.current = null;
    // Touch has no hover: the first tap opens the label, the second runs it. One already showing its label runs at once.
    if (last && last.id === item.id && last.kind === "touch" && !last.wasExpanded) {
      touchOpen.current = item.id;
      setIntent(item.id);
      return;
    }
    if (last?.kind === "touch") touchOpen.current = item.id;
    void activate(item);
  };

  const itemFocus = (item: ExpandingButtonGroupItem, event: FocusEvent<HTMLButtonElement>) => {
    setFocused(item.id);
    // Only keyboard focus expands; a click or a tap has its own path, and would otherwise leave the label open.
    if (!isFocusVisible(event.currentTarget)) return;
    keyFocus.current = item.id;
    setIntent(item.id);
  };

  return (
    <div
      {...rest}
      ref={root}
      role="toolbar"
      aria-orientation="horizontal"
      onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
        onKeyDown?.(event);
        if (event.defaultPrevented) return;
        const list = Array.from(root.current?.querySelectorAll<HTMLButtonElement>("[data-key]") ?? []);
        const index = list.findIndex((button) => button === document.activeElement);
        if (index < 0) return;
        const last = list.length - 1;
        const rtl = getComputedStyle(root.current!).direction === "rtl";
        const forward = rtl ? "ArrowLeft" : "ArrowRight";
        const backward = rtl ? "ArrowRight" : "ArrowLeft";
        const target = event.key === forward ? (index === last ? 0 : index + 1) : event.key === backward ? (index === 0 ? last : index - 1) : event.key === "Home" ? 0 : event.key === "End" ? last : -1;
        if (target < 0) return;
        event.preventDefault();
        list[target]!.focus();
      }}
      onBlur={(event: FocusEvent<HTMLDivElement>) => {
        onBlur?.(event);
        if (root.current?.contains(event.relatedTarget as Node | null)) return;
        keyFocus.current = null;
        touchOpen.current = null;
        setIntent(pointerOver.current ?? doneRef.current);
      }}
      // Hover follows real pointer movement only: expanding moves the buttons, and one that slides under a resting
      // pointer must not take over, or two neighbours could trade places back and forth.
      onPointerMove={(event: PointerEvent<HTMLDivElement>) => {
        onPointerMove?.(event);
        if (event.pointerType !== "mouse") return;
        const at = pointerAt.current;
        if (at && Math.abs(at.x - event.clientX) < 1 && Math.abs(at.y - event.clientY) < 1) return;
        pointerAt.current = { x: event.clientX, y: event.clientY };
        const button = (event.target as HTMLElement).closest<HTMLElement>("[data-key]");
        const id = button?.dataset.key;
        if (!button || !id || id === pointerOver.current) return;
        // Hysteresis: the pointer must be a few pixels inside the new action, so resting on a boundary never flips.
        if (pointerOver.current) {
          const box = button.getBoundingClientRect();
          if (event.clientX < box.left + HYSTERESIS || event.clientX > box.right - HYSTERESIS) return;
        }
        pointerOver.current = id;
        setIntent(id);
      }}
      onPointerLeave={(event: PointerEvent<HTMLDivElement>) => {
        onPointerLeave?.(event);
        if (event.pointerType !== "mouse") return;
        pointerAt.current = null;
        pointerOver.current = null;
        setIntent(doneRef.current ?? keyFocus.current);
      }}
      className={`relative isolate inline-flex max-w-full flex-none items-center gap-0.5 rounded-full border border-line-soft bg-panel p-[3px] dark:border-line dark:bg-float ${className}`}
    >
      {items.map((item) => (
        <Item
          key={item.id}
          item={item}
          size={size}
          expanded={expandedId === item.id}
          done={done === item.id}
          busy={busy === item.id}
          tabStop={tabStop === item.id}
          reduce={reduce}
          onPointerDown={itemPointerDown}
          onClick={itemClick}
          onFocus={itemFocus}
        />
      ))}
      <span className="sr-only" role="status" aria-live="polite">
        {announcement}
      </span>
    </div>
  );
}
