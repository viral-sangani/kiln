/*!
 * Kiln · Porcelain · Notification stack
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/notification-stack.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens instead of shadcn colours (the count is the solid accent); the stack is a list and the footer
 * is the disclosure button (aria-expanded, aria-controls) instead of one button whose name hid every card from screen
 * readers; it opens upward or downward; an optional icon per card; Escape is cancelled when it collapses the stack; the
 * footer says "Show less" when there is no View all to follow; Kiln's motion tokens and reduced-motion hook.
 */
"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { AnimatePresence, motion, type Transition } from "motion/react";
import { ArrowUpRight, BellOff } from "lucide-react";
import { fillLabel } from "../../../../core/controls.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { useControllableState } from "../../../../core/state.js";
import { useMergedRefs } from "../../../../core/refs.js";

export interface NotificationStackItem {
  /** Unique key, e.g. "order-118". */
  id: string;
  /** The card's heading, e.g. "Order 118 is ready to collect". */
  title: ReactNode;
  /** A line under the title, e.g. "Two seeded loaves, paid online." */
  description?: ReactNode;
  /** Small text at the card's top right, such as the time, e.g. "2m". */
  trailing?: ReactNode;
  /** A 32 px leading visual, e.g. <Avatar size="sm" name="Ines Duarte" />. */
  icon?: ReactNode;
}

export interface NotificationStackProps extends Omit<ComponentProps<"section">, "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd"> {
  /** The notifications, newest first; the first sits on top. */
  items: NotificationStackItem[];
  /** Whether the cards are fanned out, for controlled use. */
  expanded?: boolean;
  /** Starts fanned out when uncontrolled. */
  defaultExpanded?: boolean;
  /** Called when the stack fans out or folds, e.g. setExpanded. */
  onExpandedChange?: (expanded: boolean) => void;
  /** Called by the footer once the stack is open, e.g. to go to the inbox. Without it the footer folds the stack. */
  onViewAll?: () => void;
  /** The most cards shown, at least 1. */
  maxVisible?: number;
  /** Which way the cards fan out. "up" keeps the footer in place, for the bottom of a screen or panel. */
  direction?: "up" | "down";
  /** Replace any built-in word, e.g. `{ title: "Orders", empty: "No new orders" }`. */
  labels?: Partial<NotificationStackLabels>;
}

/** Every word the stack shows or reads out. `{count}` is filled in. */
export const notificationStackLabels = {
  /** The footer's word while folded, which also names the section. */
  title: "Notifications",
  /** The footer's word while open, when `onViewAll` is set. */
  viewAll: "View all",
  /** The footer's word while open, without `onViewAll`. */
  collapse: "Show less",
  /** Shown when there are no notifications. */
  empty: "All caught up",
  /** Read before the footer's word. */
  countOne: "1 notification.",
  countOther: "{count} notifications.",
};

export type NotificationStackLabels = typeof notificationStackLabels;

const PEEK = 8;
const INSET = 12;
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

function CardContent({ item }: { item: NotificationStackItem }) {
  return (
    <span className="flex min-w-0 items-start gap-3 py-3.5">
      {item.icon && <span className="grid shrink-0 place-items-center pt-0.5">{item.icon}</span>}
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex min-w-0 items-start justify-between gap-3">
          <span className="min-w-0 text-body font-medium leading-5 text-ink">{item.title}</span>
          {item.trailing && <span className="shrink-0 text-caption leading-5 tabular-nums text-ink-muted">{item.trailing}</span>}
        </span>
        {item.description && <span className="text-caption leading-4 text-ink-muted">{item.description}</span>}
      </span>
    </span>
  );
}

/**
 * Recent notifications as a compact stack of cards that fans out into a list when pointed at, tapped or opened from its
 * footer, then folds back. The footer shows the count and, once open, leads to the full inbox.
 */
export function NotificationStack({
  items,
  expanded,
  defaultExpanded = false,
  onExpandedChange,
  onViewAll,
  maxVisible = 3,
  direction = "up",
  labels,
  className = "",
  ref,
  onPointerEnter,
  onPointerLeave,
  onPointerUp,
  onBlur,
  onKeyDown,
  ...rest
}: NotificationStackProps) {
  const text = { ...notificationStackLabels, ...labels };
  const reduce = useReduceMotion();
  const listId = useId();
  const root = useRef<HTMLElement>(null);
  const setRoot = useMergedRefs(root, ref);
  const [open, setOpen] = useControllableState(expanded, defaultExpanded, onExpandedChange);
  // Set when a finger opened it: a finger never "leaves", so a tap elsewhere folds it.
  const [tapped, setTapped] = useState(false);

  useEffect(() => {
    if (!open || !tapped) return;
    const down = (event: PointerEvent) => {
      if (root.current?.contains(event.target as Node)) return;
      setTapped(false);
      setOpen(false);
    };
    document.addEventListener("pointerdown", down, true);
    return () => document.removeEventListener("pointerdown", down, true);
  }, [open, tapped, setOpen]);

  const visible = items.slice(0, Math.max(1, maxVisible));
  const primary = visible[0];
  const cardTransition: Transition = reduce ? { duration: 0 } : { duration: 0.32, ease: easings.out };
  const layoutTransition: Transition = reduce ? { duration: 0 } : springs.glide;

  if (!primary) {
    return (
      <section
        {...rest}
        ref={ref}
        aria-label={text.title}
        className={`flex w-full max-w-[22rem] items-center justify-center gap-2 rounded-panel-lg bg-tint px-5 py-8 text-body font-medium leading-5 text-ink-muted ${className}`}
      >
        <BellOff className="size-4" strokeWidth={1.75} aria-hidden />
        {text.empty}
      </section>
    );
  }

  const up = direction === "up";
  const footerWord = open ? (onViewAll ? text.viewAll : text.collapse) : text.title;
  const count = items.length;

  return (
    <section
      {...rest}
      ref={setRoot}
      aria-label={text.title}
      data-state={open ? "open" : "closed"}
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        if (!event.defaultPrevented && event.pointerType === "mouse") setOpen(true);
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        if (event.pointerType === "mouse" && !root.current?.contains(document.activeElement)) setOpen(false);
      }}
      onPointerUp={(event) => {
        onPointerUp?.(event);
        if (event.defaultPrevented) return;
        // A finger on the folded cards opens them; the footer button handles its own presses.
        if (event.pointerType === "mouse" || open || (event.target as Element).closest("button")) return;
        setTapped(true);
        setOpen(true);
      }}
      onBlur={(event) => {
        onBlur?.(event);
        if (!event.currentTarget.contains(event.relatedTarget as Node | null) && !event.currentTarget.matches(":hover")) setOpen(false);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.key !== "Escape" || !open || event.defaultPrevented) return;
        event.preventDefault();
        setOpen(false);
      }}
      className={`relative z-10 block w-full max-w-[22rem] ${className}`}
    >
      {/* An invisible copy of the folded stack gives the section its compact footprint. */}
      <span aria-hidden className="invisible block p-2.5">
        <span className="block rounded-nested px-4">
          <CardContent item={primary} />
        </span>
        <span className="mt-2 block h-9" />
      </span>

      <span className={`absolute inset-x-0 block p-2.5 ${up ? "bottom-0" : "top-0"}`}>
        <motion.span aria-hidden layout initial={false} transition={layoutTransition} className="absolute inset-0 rounded-panel-lg bg-tint" />
        <ul id={listId} className={`relative z-10 m-0 grid list-none gap-1 p-0 ${open ? "" : "pb-2"}`}>
          {visible.map((item, index) => (
            <motion.li
              key={item.id}
              layout="position"
              initial={false}
              animate={{ y: open ? 0 : index * PEEK }}
              transition={cardTransition}
              className="relative block px-4"
              style={{ zIndex: visible.length - index, gridColumn: 1, gridRow: open ? index + 1 : 1 }}
            >
              {/* The card's surface, apart from its text: behind the first it is narrower, and its shadow with it. */}
              <motion.span
                aria-hidden
                initial={false}
                animate={{ left: open ? 0 : index * INSET, right: open ? 0 : index * INSET }}
                transition={cardTransition}
                className="absolute inset-y-0 rounded-nested bg-panel shadow-resting"
              />
              {/* Folded, the cards behind the first only peek: their text is hidden from the eye and from screen readers. */}
              <span className={`relative block ${index > 0 && !open ? "invisible" : ""}`}>
                <CardContent item={item} />
              </span>
            </motion.li>
          ))}
        </ul>

        <motion.span layout="position" transition={layoutTransition} className="relative z-10 mt-2 flex">
          <button
            type="button"
            aria-expanded={open}
            aria-controls={listId}
            onClick={(event) => {
              if (!open) {
                setOpen(true);
                if (event.detail > 0 && (event.nativeEvent as PointerEvent).pointerType !== "mouse") setTapped(true);
                return;
              }
              if (onViewAll) onViewAll();
              else setOpen(false);
            }}
            className={`flex min-h-9 items-center gap-2 rounded-full py-1 ps-1 pe-3 text-body font-medium leading-5 text-ink transition-colors hover:bg-panel/60 ${focusRing}`}
          >
            <span aria-hidden className="grid h-7 min-w-7 shrink-0 place-items-center rounded-full bg-signal-ink px-1.5 text-caption font-semibold tabular-nums text-on-contrast">
              {count}
            </span>
            <span className="sr-only">{`${count === 1 ? text.countOne : fillLabel(text.countOther, { count })} `}</span>
            <span className="relative inline-flex overflow-hidden">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={footerWord}
                  className="inline-flex items-center gap-1 whitespace-nowrap"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, y: "100%" }}
                  animate={{ opacity: 1, y: "0%" }}
                  exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: "-100%", transition: { duration: durations.fast } }}
                  transition={reduce ? { duration: durations.fast } : springs.snap}
                >
                  {footerWord}
                  {open && onViewAll && <ArrowUpRight className="size-4" strokeWidth={1.75} aria-hidden />}
                </motion.span>
              </AnimatePresence>
            </span>
          </button>
        </motion.span>
      </span>
    </section>
  );
}
