/*!
 * Kiln · Porcelain · Action bar
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/expandable-action-bar.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: token utilities; a toolbar with roving focus (arrow keys, Home, End) instead of a row of tab
 * stops; labels stay in the accessibility tree while folded, so every button keeps its name; shortcuts as Kbd with
 * aria-keyshortcuts and counts as Badge; the shared state, tap and press-outside helpers; Escape folds the labels;
 * Kiln's motion tokens and reduced-motion hook.
 */
"use client";

import { useCallback, useEffect, useId, useRef, useState, type ComponentProps, type FocusEvent, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { LayoutGroup, motion } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { rovingIndex } from "../../../../core/controls.js";
import { ariaKeyShortcuts } from "../../../../core/menus.js";
import { usePressOutside, useTapIntent } from "../../../../core/gestures.js";
import { KbdCombo } from "../data-display/kbd.js";
import { Badge } from "../feedback/badge.js";

export type ActionBarSize = "sm" | "md";

export interface ActionBarItem {
  /** Unique key, matched against `activeId`, e.g. "comment". */
  id: string;
  /** The action's name, shown beside the icon while the bar is open, e.g. "Comment". */
  label: string;
  /** A 16 px glyph shown at all times, e.g. `<MessageSquare />`. */
  icon: ReactNode;
  /** Runs when the action is pressed, before the bar's `onAction`. */
  onClick?: () => void;
  /** Greys the action out and skips it with the arrow keys. */
  disabled?: boolean;
  /** Marks this action as the current one, e.g. the tool in use. `activeId` does the same from the bar. */
  active?: boolean;
  /** A small count on the button, e.g. 3. It sits on the corner while the bar is folded. */
  badge?: ReactNode;
  /** Its keyboard shortcut, shown after the label on wider screens, e.g. ["⌘", "K"]. */
  shortcut?: string[];
}

type NativeDiv = Omit<ComponentProps<"div">, "children" | "role" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface ActionBarProps extends NativeDiv {
  /** The actions, in order, as icon buttons. */
  items: ActionBarItem[];
  /** Whether the labels show, when you control it. */
  expanded?: boolean;
  /** Whether the labels show at first when uncontrolled. Default false. */
  defaultExpanded?: boolean;
  /** Called with true when the bar opens and false when it folds. */
  onExpandedChange?: (expanded: boolean) => void;
  /** The current action's id, e.g. the tool in use. Falls back to an item's own `active`. */
  activeId?: string;
  /** Called with the item after its own `onClick`. */
  onAction?: (item: ActionBarItem) => void;
  /** 36 or 44 px tall. Default md. */
  size?: ActionBarSize;
  /**
   * Opens when a hovering pointer rests on the bar. Default true. With no hover on touch, the first tap opens the
   * bar and the second one acts; set false to make every tap act at once.
   */
  expandOnHover?: boolean;
  /** Opens when keyboard focus moves into the bar. Default true. */
  expandOnFocus?: boolean;
  /** How long it waits before folding after the pointer or focus leaves, in ms. Default 90. */
  collapseDelay?: number;
  /** Names the toolbar, e.g. "Post actions". */
  "aria-label": string;
}

const SIZES: Record<ActionBarSize, { track: string; item: string; label: string }> = {
  sm: { track: "min-h-9 gap-0.5 p-1", item: "h-7 min-w-7 px-1.5 text-label", label: "ml-1.5" },
  md: { track: "min-h-11 gap-1 p-1.5", item: "h-8 min-w-8 px-2 text-body", label: "ml-2" },
};

const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-float";

/**
 * A floating pill of icon buttons whose labels slide out when you hover or tab into it, and fold away when you leave.
 * A toolbar: Tab reaches it once and the arrow keys move between actions.
 */
export function ActionBar({
  items,
  expanded,
  defaultExpanded = false,
  onExpandedChange,
  activeId,
  onAction,
  size = "md",
  expandOnHover = true,
  expandOnFocus = true,
  collapseDelay = 90,
  className = "",
  onKeyDown,
  ...rest
}: ActionBarProps) {
  const reduce = useReduceMotion();
  const group = useId();
  const [open, setOpen] = useControllableState(expanded, defaultExpanded, onExpandedChange);
  const [hovered, setHovered] = useState<string | null>(null);
  // Set by the tap that opened the bar: a finger has no pointer-leave, so the next tap elsewhere folds it.
  const [tapped, setTapped] = useState(false);
  const [stop, setStop] = useState(0);
  const timer = useRef<number | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const tap = useTapIntent();
  const s = SIZES[size];
  const isOff = (i: number) => Boolean(items[i]?.disabled);

  const clear = useCallback(() => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
  }, []);
  const expand = useCallback(() => {
    clear();
    setOpen(true);
  }, [clear, setOpen]);
  const fold = useCallback(
    (delay = collapseDelay) => {
      clear();
      const done = () => {
        setOpen(false);
        setHovered(null);
        setTapped(false);
      };
      if (delay <= 0) done();
      else timer.current = window.setTimeout(done, delay);
    },
    [clear, collapseDelay, setOpen],
  );
  useEffect(() => clear, [clear]);
  // A fold from outside takes the tap's arm with it, so the next tap opens again instead of acting unseen.
  useEffect(() => {
    if (!open) setTapped(false);
  }, [open]);
  usePressOutside(tapped && open, root, () => fold(0));

  const current = activeId ?? items.find((item) => item.active)?.id;
  const highlight = hovered ?? current;
  // The tab stop stays on a button that can take focus.
  const tabStop = isOff(stop) ? rovingIndex("Home", 0, items.length, (i) => !isOff(i)) : stop;

  const onBarKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (event.key === "Escape" && open) {
      event.preventDefault();
      fold(0);
      return;
    }
    const at = buttons.current.indexOf(event.target as HTMLButtonElement);
    if (at < 0) return;
    const to = rovingIndex(event.key, at, items.length, (i) => !isOff(i));
    if (to < 0) return;
    event.preventDefault();
    setStop(to);
    buttons.current[to]?.focus();
  };

  return (
    <LayoutGroup id={group}>
      <motion.div
        {...rest}
        ref={root}
        role="toolbar"
        aria-orientation="horizontal"
        layout
        layoutScroll
        transition={reduce ? { duration: 0 } : springs.snap}
        // Pointer events, not the mouse pair: a tap fires compatibility mouse events with no pointer type.
        onPointerEnter={(event: PointerEvent<HTMLDivElement>) => {
          if (event.pointerType === "mouse" && expandOnHover) expand();
        }}
        onPointerLeave={(event: PointerEvent<HTMLDivElement>) => {
          if (event.pointerType !== "mouse") return;
          setHovered(null);
          if (expandOnHover && !root.current?.contains(document.activeElement)) fold();
        }}
        onFocus={(event: FocusEvent<HTMLDivElement>) => {
          if (expandOnFocus && (event.target as Element).matches(":focus-visible")) expand();
        }}
        onBlur={(event: FocusEvent<HTMLDivElement>) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null) && expandOnFocus) fold();
        }}
        onKeyDown={onBarKeyDown}
        // A bar wider than its container scrolls its row instead of running off the edge.
        className={`relative inline-flex max-w-full items-center overflow-x-auto overflow-y-hidden rounded-full bg-float shadow-floating [scrollbar-width:none] ${s.track} ${className}`}
      >
        {items.map((item, i) => {
          const isActive = item.id === current;
          const lit = item.id === highlight;
          return (
            <motion.button
              key={item.id}
              ref={(el: HTMLButtonElement | null) => {
                buttons.current[i] = el;
              }}
              layout="position"
              type="button"
              disabled={item.disabled}
              tabIndex={i === tabStop ? 0 : -1}
              aria-pressed={item.active !== undefined || activeId !== undefined ? isActive : undefined}
              aria-keyshortcuts={item.shortcut ? ariaKeyShortcuts(item.shortcut) : undefined}
              title={open ? undefined : item.label}
              onPointerEnter={(event: PointerEvent<HTMLButtonElement>) => {
                if (event.pointerType !== "mouse") return;
                clear();
                setHovered(item.id);
              }}
              onPointerDown={tap.start}
              onPointerCancel={tap.drop}
              onFocus={() => setStop(i)}
              onClick={() => {
                const kind = tap.take();
                // Nothing reveals the labels to a finger, so its first tap opens the bar and the next one acts.
                if (kind && kind !== "mouse" && !open && !tapped && expandOnHover) {
                  setTapped(true);
                  expand();
                  setHovered(item.id);
                  return;
                }
                item.onClick?.();
                onAction?.(item);
              }}
              whileTap={reduce || item.disabled ? undefined : { scale: 0.96 }}
              transition={reduce ? { duration: 0 } : springs.snap}
              className={`relative isolate inline-flex shrink-0 items-center justify-center rounded-full font-medium transition-colors duration-150 disabled:pointer-events-none disabled:opacity-45 ${
                lit || isActive ? "text-ink" : "text-ink-muted"
              } ${s.item} ${ring}`}
            >
              {lit && (
                <motion.span
                  aria-hidden
                  layoutId="highlight"
                  transition={reduce ? { duration: 0 } : springs.snap}
                  className="absolute inset-0 -z-10 rounded-full bg-tint"
                />
              )}
              <span className="inline-flex size-4 shrink-0 items-center justify-center [&_svg]:size-4">{item.icon}</span>
              {/* Folded to zero width, not removed: the label stays the button's name. */}
              <motion.span
                initial={false}
                animate={
                  reduce
                    ? { width: open ? "auto" : 0, opacity: open ? 1 : 0 }
                    : { width: open ? "auto" : 0, opacity: open ? 1 : 0, x: open ? 0 : -4, filter: open ? "blur(0px)" : "blur(3px)" }
                }
                transition={reduce ? { duration: 0 } : springs.glide}
                className="inline-block overflow-hidden whitespace-nowrap"
              >
                <span className={`inline-block ${s.label}`}>{item.label}</span>
              </motion.span>
              {item.shortcut && (
                <motion.span
                  aria-hidden
                  initial={false}
                  animate={{ width: open ? "auto" : 0, opacity: open ? 1 : 0 }}
                  transition={reduce ? { duration: 0 } : springs.glide}
                  className="hidden overflow-hidden sm:inline-flex"
                >
                  <KbdCombo keys={item.shortcut} className="ml-2" />
                </motion.span>
              )}
              {item.badge !== undefined && item.badge !== null && (
                <Badge tone="danger" variant="solid" size="sm" className={open ? "ml-1.5" : "absolute -right-1 -top-1 min-w-[18px] justify-center px-1"}>
                  {item.badge}
                </Badge>
              )}
            </motion.button>
          );
        })}
      </motion.div>
    </LayoutGroup>
  );
}
