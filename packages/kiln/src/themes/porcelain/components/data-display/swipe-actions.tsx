/*!
 * Kiln · Porcelain · Swipe actions
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/swipe-actions/swipe-actions.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/swipeable-list.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: token utilities instead of the CSS module; Kiln's Dropdown menu and Icon button instead of Radix
 * for the More actions menu; beUI's controlled open row (`value` / `defaultValue` / `onValueChange`), action ids,
 * disabled actions and rows, and five tones on Badge's solid fills; Escape is claimed so a dialog around the list
 * stays open; with reduced motion the row jumps and a removed row leaves at once.
 */
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { AnimatePresence, animate, motion, useIsPresent, useMotionValue, useTransform, type AnimationPlaybackControls, type MotionValue } from "motion/react";
import { MoreHorizontal } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { clamp, fillLabel, rubberBand } from "../../../../core/controls.js";
import { releaseVelocity, type GestureSample } from "../../../../core/gestures.js";
import { DropdownMenu, type DropdownMenuEntry } from "../overlays/dropdown-menu.js";
import { IconButton } from "../actions/icon-button.js";

export type SwipeActionsTone = "neutral" | "accent" | "success" | "warning" | "danger";
export type SwipeActionsSide = "leading" | "trailing";

export interface SwipeActionsAction {
  /** Unique within its row, e.g. "archive". */
  id: string;
  /** Names the action under its icon and in the More actions menu, e.g. "Archive". Name a destructive result plainly. */
  label: string;
  /** A 20 px glyph, e.g. `<Archive />`. */
  icon: ReactNode;
  /** The fill behind it while revealed: neutral grey, accent, success, warning or danger. */
  tone?: SwipeActionsTone;
  /** Runs on a full swipe, a tap on the revealed action, or a pick from the menu. Remove the item here unless `keepRow`. */
  onSelect: () => void;
  /** The row springs home after the action instead of sliding away, for actions such as Mark as unread. */
  keepRow?: boolean;
  /** Greys the action out in the menu and ignores taps on it. */
  disabled?: boolean;
}

/** The open row and the side whose actions show. */
export interface SwipeActionsValue {
  /** The open row's `value`, e.g. "msg-12". */
  row: string;
  /** Leading actions sit under the left edge, trailing under the right. */
  side: SwipeActionsSide;
}

export interface SwipeActionsProps extends Omit<ComponentProps<"div">, "children" | "defaultValue"> {
  /** Names the list for screen readers, e.g. "Inbox". */
  "aria-label": string;
  /** The rows: `<SwipeActionsRow>` elements, each with a stable `key` so a removed row can animate out. */
  children: ReactNode;
  /** The open row, or null when every row is closed, when you control it. */
  value?: SwipeActionsValue | null;
  /** The row open at first when uncontrolled. Default: none. */
  defaultValue?: SwipeActionsValue | null;
  /** Called when a row opens (with its value and side) or closes (with null). */
  onValueChange?: (value: SwipeActionsValue | null) => void;
}

type NativeRow = Omit<ComponentProps<"li">, "children" | "value" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface SwipeActionsRowProps extends NativeRow {
  /** Identifies the row in the list's `value`, e.g. the message id "msg-12". Defaults to a generated id. */
  value?: string;
  /** Names the row in its menu button, e.g. the message subject "Invoice #1042". */
  label: string;
  /** Actions under the left edge, revealed by swiping right. The first one commits on a full swipe. */
  leading?: SwipeActionsAction[];
  /** Actions under the right edge, revealed by swiping left. The last one commits on a full swipe. */
  trailing?: SwipeActionsAction[];
  /** A long swipe commits the outermost action without a tap. On by default. */
  fullSwipe?: boolean;
  /** Turns off the swipe and the menu, and dims the row. */
  disabled?: boolean;
  /** The row's content: an avatar, a subject line and a preview, say. */
  children: ReactNode;
  /** The menu's words; `{label}` is the row's label. */
  labels?: Partial<typeof swipeActionsLabels>;
}

/** The row menu's own words, in English. */
export const swipeActionsLabels = {
  menu: "Actions for {label}",
  more: "More actions for {label}",
};

interface ListContext {
  open: SwipeActionsValue | null;
  setOpen: (next: SwipeActionsValue | null) => void;
  /** Each row's element, by value, so a press outside the open row can close it. */
  rows: Map<string, HTMLElement>;
}

const List = createContext<ListContext>({ open: null, setOpen: () => {}, rows: new Map() });

/** Width of one action while a row rests open. */
const ACTION = 76;
/** Movement before a press is read as a swipe, or handed to the page as a scroll. */
const SLOP = 8;
/** Seconds of travel projected from the release velocity. */
const PROJECTION = 0.1;
/** Release speed in px/s that counts as a flick. */
const FLICK = 900;
const morph = { type: "spring", stiffness: 380, damping: 32 } as const;

// Solid fills from Badge's solid tones (pnpm check:contrast proves each pair): deep with light text in Light, light
// with dark text in Dark. Neutral is a grey step under ink.
const TONES: Record<SwipeActionsTone, string> = {
  neutral: "bg-[color-mix(in_srgb,var(--kiln-ink)_16%,var(--kiln-panel))] text-ink",
  accent: "bg-signal-ink text-on-contrast",
  success: "bg-[color-mix(in_srgb,var(--kiln-positive)_80%,var(--kiln-ink))] text-on-contrast",
  warning: "bg-caution text-[color:color-mix(in_srgb,var(--kiln-caution)_25%,black)]",
  danger: "bg-[color-mix(in_srgb,var(--kiln-critical)_80%,var(--kiln-ink))] text-on-contrast",
};

const sideOf = (x: number): SwipeActionsSide | null => (x > 0 ? "leading" : x < 0 ? "trailing" : null);

/**
 * A list whose rows reveal actions on a sideways swipe, as a mail inbox does. Only one row stays open; a press
 * elsewhere or Escape puts it away. Every row also has a More actions menu with the same actions, so keyboard and
 * screen reader users never need the gesture.
 */
export function SwipeActions({ value, defaultValue = null, onValueChange, children, "aria-label": label, className = "", ...rest }: SwipeActionsProps) {
  const [open, setOpen] = useControllableState<SwipeActionsValue | null>(value, defaultValue, onValueChange);
  const [rows] = useState(() => new Map<string, HTMLElement>());

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const row = rows.get(open.row);
      if (row && event.target instanceof Node && row.contains(event.target)) return;
      setOpen(null);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      // Claimed, so a dialog around the list closes on the next Escape, not this one.
      event.preventDefault();
      setOpen(null);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, rows, setOpen]);

  const context = useMemo(() => ({ open, setOpen, rows }), [open, setOpen, rows]);
  return (
    <List.Provider value={context}>
      {/* The surface clips every row, so revealed actions never spill past its corners. */}
      <div {...rest} className={`overflow-hidden rounded-panel bg-panel shadow-resting has-[ul:empty]:hidden ${className}`}>
        {/* Pulled down a pixel so the last row's divider tucks under the edge. */}
        <ul role="list" aria-label={label} className="-mb-px">
          <AnimatePresence initial={false}>{children}</AnimatePresence>
        </ul>
      </div>
    </List.Provider>
  );
}

interface Drag {
  pointer: number;
  type: string;
  startX: number;
  startY: number;
  origin: number;
  locked: "x" | "y" | null;
  samples: GestureSample[];
}

/** One row. `leading` actions hide under the left edge and `trailing` under the right. */
export function SwipeActionsRow({
  value: rowValue,
  label,
  leading = [],
  trailing = [],
  fullSwipe = true,
  disabled = false,
  children,
  labels,
  className = "",
  ref,
  ...rest
}: SwipeActionsRowProps) {
  const text = { ...swipeActionsLabels, ...labels };
  const { open, setOpen, rows } = useContext(List);
  const generated = useId();
  const id = rowValue ?? generated;
  const reduce = useReduceMotion();
  const present = useIsPresent();
  const rowRef = useRef<HTMLLIElement>(null);
  const x = useMotionValue(0);
  // 0 to 1: how far the covering action has stretched across the row.
  const cover = useMotionValue(0);
  const [covering, setCovering] = useState<{ side: SwipeActionsSide; index: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const width = useRef(0);
  const drag = useRef<Drag | null>(null);
  const travel = useRef<AnimationPlaybackControls | null>(null);
  const stretch = useRef<AnimationPlaybackControls | null>(null);
  const armed = useRef(false);
  const leaving = useRef(false);
  const swallowClick = useRef(false);
  const restoreTimer = useRef(0);
  // Where the row was last sent, so an open state that comes back from the list does not restart the spring.
  const sentTo = useRef(0);

  const actionsOf = (side: SwipeActionsSide) => (side === "leading" ? leading : trailing);
  const openWidth = (side: SwipeActionsSide) => actionsOf(side).length * ACTION;
  const outermost = (side: SwipeActionsSide) => (side === "leading" ? 0 : trailing.length - 1);
  const canCommit = (side: SwipeActionsSide) => {
    const action = actionsOf(side)[outermost(side)];
    return fullSwipe && !!action && !action.disabled;
  };
  const threshold = (side: SwipeActionsSide) => Math.max(openWidth(side) + 48, (width.current || 320) * 0.56);

  const stretchTo = (target: number) => {
    stretch.current?.stop();
    if (reduce) cover.jump(target);
    else stretch.current = animate(cover, target, morph);
  };

  /** Springs the row to a stop, carrying the release velocity. Reports the open state to the list. */
  const settle = (target: number, velocity = 0) => {
    if (armed.current || (target !== 0 && cover.get() !== 0)) stretchTo(0);
    armed.current = false;
    sentTo.current = target;
    const from = x.get();
    const home = () => {
      if (target !== 0) return;
      stretch.current?.stop();
      cover.jump(0);
    };
    travel.current?.stop();
    if (reduce) {
      x.jump(target);
      home();
    } else {
      // Heading home, the spring may not carry the row past zero, or the opposite actions would flash.
      const toward = target === 0 && Math.sign(velocity) === -Math.sign(from);
      const launch = toward ? Math.sign(velocity) * Math.min(Math.abs(velocity), Math.abs(from) * 12) : velocity;
      travel.current = animate(x, target, { ...(target === 0 ? springs.glide : springs.snap), velocity: launch, onComplete: home });
    }
    const side = sideOf(target);
    if (side) setOpen({ row: id, side });
    else if (open?.row === id) setOpen(null);
  };

  /** The chosen action stretches over the row while the row leaves in its direction; the list then closes the gap. */
  const commit = (side: SwipeActionsSide, index: number, velocity = 0) => {
    const action = actionsOf(side)[index];
    if (!action || action.disabled || leaving.current) return;
    const direction = side === "leading" ? 1 : -1;
    armed.current = false;
    setCovering({ side, index });
    stretchTo(1);
    if (action.keepRow) {
      action.onSelect();
      settle(0, velocity);
      return;
    }
    leaving.current = true;
    const row = rowRef.current;
    if (row) row.dataset.removing = "";
    travel.current?.stop();
    sentTo.current = 0;
    const end = direction * ((width.current || 320) + 2);
    if (reduce) x.jump(end);
    else travel.current = animate(x, end, { ...springs.glide, velocity: Math.sign(velocity) === direction ? velocity : 0 });
    if (open?.row === id) setOpen(null);
    action.onSelect();
    // A list that keeps the item gets its row back instead of an empty band of colour.
    window.clearTimeout(restoreTimer.current);
    restoreTimer.current = window.setTimeout(() => {
      if (!leaving.current) return;
      leaving.current = false;
      if (row) delete row.dataset.removing;
      settle(0);
    }, 1400);
  };

  /** Past the full-swipe threshold the outermost action stretches over the row, so a release commits it. */
  const arm = (value: number, pointerType: string) => {
    const side = sideOf(value);
    if (!side) {
      if (armed.current) {
        armed.current = false;
        stretchTo(0);
      }
      return;
    }
    const limit = threshold(side);
    const next = canCommit(side) && Math.abs(value) > (armed.current ? limit - 20 : limit);
    if (next === armed.current) return;
    armed.current = next;
    if (next) {
      setCovering({ side, index: outermost(side) });
      if (pointerType === "touch") navigator.vibrate?.(8);
    }
    stretchTo(next ? 1 : 0);
  };

  /** Follows the finger up to the last stop, then resists like elastic. A side without actions does not move. */
  const constrain = (raw: number) => {
    const side = sideOf(raw);
    if (!side) return 0;
    const dimension = width.current || 320;
    const limit = actionsOf(side).length === 0 ? 0 : canCommit(side) ? dimension : openWidth(side);
    const distance = Math.abs(raw);
    return Math.sign(raw) * (distance <= limit ? distance : limit + Math.abs(rubberBand(distance - limit, dimension)));
  };

  const release = (velocity: number) => {
    const value = x.get();
    const side = sideOf(value);
    if (!side || actionsOf(side).length === 0) {
      settle(0, velocity);
      return;
    }
    const direction = side === "leading" ? 1 : -1;
    const distance = Math.abs(value);
    const outward = velocity * direction;
    const rest = openWidth(side);
    const projected = distance + outward * PROJECTION;
    const flung = distance > rest && outward > FLICK && projected > threshold(side);
    // A flick back toward home cancels an armed full swipe.
    if (canCommit(side) && ((armed.current && outward > -FLICK) || flung)) {
      commit(side, outermost(side), velocity);
      return;
    }
    settle(projected > rest / 2 ? direction * rest : 0, velocity);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    swallowClick.current = false;
    if (disabled || leaving.current || !event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
    // Catch the row mid-flight: the next move carries on from wherever it is now.
    travel.current?.stop();
    drag.current = {
      pointer: event.pointerId,
      type: event.pointerType,
      startX: event.clientX,
      startY: event.clientY,
      origin: x.get(),
      locked: null,
      samples: [[event.timeStamp, event.clientX]],
    };
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current || current.pointer !== event.pointerId || current.locked === "y") return;
    if (!current.locked) {
      const dx = event.clientX - current.startX;
      const dy = event.clientY - current.startY;
      if (Math.hypot(dx, dy) < SLOP) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        current.locked = "y";
        return;
      }
      // Measure from here, so crossing the slop never jumps the row.
      current.locked = "x";
      current.startX = event.clientX;
      event.currentTarget.setPointerCapture?.(event.pointerId);
      setDragging(true);
      if (open && open.row !== id) setOpen(null);
    }
    const value = constrain(current.origin + event.clientX - current.startX);
    x.set(value);
    current.samples.push([event.timeStamp, event.clientX]);
    if (current.samples.length > 12) current.samples.shift();
    arm(value, current.type);
  };

  const onPointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current || current.pointer !== event.pointerId) return;
    drag.current = null;
    if (current.locked === "x") {
      swallowClick.current = true;
      setDragging(false);
      current.samples.push([event.timeStamp, event.clientX]);
      release(event.type === "pointercancel" ? 0 : releaseVelocity(current.samples));
      return;
    }
    // A tap on an open row closes it instead of acting on what is underneath.
    if (current.locked === null && Math.abs(x.get()) > 0.5) {
      swallowClick.current = true;
      settle(0);
    }
  };

  const onClickCapture = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!swallowClick.current) return;
    swallowClick.current = false;
    event.preventDefault();
    event.stopPropagation();
  };

  /** After the menu removes this row, focus goes to the next row's menu button (or the previous one's). */
  const focusNeighbour = () => {
    const row = rowRef.current;
    if (!row) return;
    const staying = (step: "nextElementSibling" | "previousElementSibling") => {
      let node = row[step];
      while (node instanceof HTMLElement && "removing" in node.dataset) node = node[step];
      return node;
    };
    const neighbour = staying("nextElementSibling") ?? staying("previousElementSibling");
    const target = neighbour?.querySelector<HTMLElement>("[data-swipe-more]");
    window.setTimeout(() => {
      const active = document.activeElement;
      if (active && active !== document.body && !row.contains(active)) return;
      target?.focus({ preventScroll: true });
    }, 0);
  };

  // Register for the list's press-outside check, and track the row's width for the thresholds.
  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    rows.set(id, row);
    width.current = row.offsetWidth;
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(([entry]) => entry && (width.current = entry.contentRect.width));
    observer?.observe(row);
    return () => {
      observer?.disconnect();
      rows.delete(id);
      window.clearTimeout(restoreTimer.current);
    };
  }, [id, rows]);

  // The list's open row changed from elsewhere (another row, a press outside, Escape, or the caller): follow it.
  const openSide = open?.row === id ? open.side : null;
  useEffect(() => {
    if (leaving.current || drag.current?.locked === "x") return;
    const target = openSide === "leading" ? openWidth("leading") : openSide === "trailing" ? -openWidth("trailing") : 0;
    // The row sent itself there (a drag or a tap), so it is already on its way.
    if (target === sentTo.current) return;
    sentTo.current = target;
    travel.current?.stop();
    if (target === 0) stretchTo(0);
    if (reduce) x.jump(target);
    else travel.current = animate(x, target, target === 0 ? springs.glide : springs.snap);
  }, [openSide]);

  // Undo brought the item back while it was still leaving: slide it home as the height reopens.
  useEffect(() => {
    if (!present || !leaving.current) return;
    leaving.current = false;
    window.clearTimeout(restoreTimer.current);
    if (rowRef.current) delete rowRef.current.dataset.removing;
    settle(0);
  }, [present]);

  const menu: DropdownMenuEntry[] = [
    ...leading.map((action, index) => ({ action, side: "leading" as const, index })),
    ...trailing.map((action, index) => ({ action, side: "trailing" as const, index })),
  ].map(({ action, side, index }) => ({
    id: `${side}-${action.id}`,
    label: action.label,
    icon: action.icon,
    tone: action.tone === "danger" ? ("danger" as const) : ("neutral" as const),
    disabled: action.disabled,
    onSelect: () => {
      if (!action.keepRow) focusNeighbour();
      commit(side, index);
    },
  }));

  const collapse = reduce
    ? { opacity: 0, transition: { duration: 0 } }
    : { height: 0, opacity: 0, transition: { height: { ...springs.glide, delay: 0.12 }, opacity: { duration: durations.instant, delay: 0.34 } } };

  return (
    <motion.li
      {...rest}
      ref={useMergedRefs(rowRef, ref)}
      data-dragging={dragging || undefined}
      initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
      animate={{ height: "auto", opacity: 1 }}
      exit={collapse}
      transition={reduce ? { duration: 0 } : { height: springs.glide, opacity: { duration: durations.base } }}
      // Clip, not hidden: the action layers sit past the edges, and scrollIntoView can scroll a hidden overflow.
      className={`relative isolate overflow-clip ${disabled ? "opacity-60" : ""} ${className}`}
    >
      {(["leading", "trailing"] as const).map((side) =>
        actionsOf(side).map((action, index) => {
          const count = actionsOf(side).length;
          const rank = side === "leading" ? count - 1 - index : index;
          const coverRank = covering?.side === side ? (side === "leading" ? count - 1 - covering.index : covering.index) : null;
          return <ActionLayer key={`${side}-${action.id}`} action={action} side={side} rank={rank} count={count} coverRank={coverRank} x={x} cover={cover} onPress={() => commit(side, index)} />;
        }),
      )}
      <motion.div
        style={{ x }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onClickCapture={onClickCapture}
        // pan-y: the row owns the sideways swipe, the page keeps its vertical scroll through it.
        className={`relative z-10 flex min-h-16 touch-pan-y select-none items-center gap-2 bg-panel py-3 pl-4 pr-2 [-webkit-touch-callout:none] after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:left-4 after:h-px after:bg-line ${
          disabled ? "" : dragging ? "cursor-grabbing" : "pointer-fine:cursor-grab"
        }`}
      >
        <div className="min-w-0 flex-1">{children}</div>
        {menu.length > 0 && (
          <DropdownMenu
            items={menu}
            align="end"
            disabled={disabled}
            aria-label={fillLabel(text.menu, { label })}
            trigger={
              <IconButton
                aria-label={fillLabel(text.more, { label })}
                data-swipe-more=""
                size="sm"
                disabled={disabled}
                className={dragging ? "pointer-events-none" : ""}
              >
                <MoreHorizontal strokeWidth={1.75} />
              </IconButton>
            }
          />
        )}
      </motion.div>
    </motion.li>
  );
}

interface LayerProps {
  action: SwipeActionsAction;
  side: SwipeActionsSide;
  rank: number;
  count: number;
  coverRank: number | null;
  x: MotionValue<number>;
  cover: MotionValue<number>;
  onPress: () => void;
}

/**
 * One revealed action. Rank 0 sits against the content and the highest rank at the row's outer edge. Every layer
 * spans the whole row and slides in by transform only, so the actions share the revealed space evenly, widen together
 * past their resting width, and the covering action can stretch across the row.
 */
function ActionLayer({ action, side, rank, count, coverRank, x, cover, onPress }: LayerProps) {
  const direction = side === "leading" ? 1 : -1;
  const share = useTransform(x, (value) => Math.max(0, value * direction) / count);
  // Distance from the row's outer edge to this layer's inner edge.
  const inset = useTransform([x, cover], ([value = 0, progress = 0]: number[]) => {
    const revealed = Math.max(0, value * direction);
    const base = ((count - rank) * revealed) / count;
    if (coverRank === rank) return base + progress * (revealed - base);
    if (coverRank !== null && rank > coverRank) return base * (1 - progress);
    return base;
  });
  const shift = useTransform(inset, (value) => direction * value);
  // The glyph rides the centre of its share, then hugs the content edge while this action covers the row.
  const glyphX = useTransform([share, cover], ([s = 0, progress = 0]: number[]) =>
    -direction * (coverRank === rank ? s / 2 + progress * (ACTION / 2 - s / 2) : s / 2),
  );
  const reveal = (from: number, span: number) =>
    ([s = 0, progress = 0]: number[]) => {
      const own = clamp((s - ACTION * from) / (ACTION * span), 0, 1);
      if (coverRank === rank) return Math.max(own, progress);
      return coverRank === null ? own : own * (1 - progress);
    };
  const iconReveal = useTransform([share, cover], reveal(0.25, 0.55));
  const labelReveal = useTransform([share, cover], reveal(0.72, 0.24));
  const iconScale = useTransform(iconReveal, (value) => 0.6 + 0.4 * value);
  // The menu button is the accessible path, so this copy stays out of the tab order and the accessibility tree.
  return (
    <motion.button
      type="button"
      tabIndex={-1}
      aria-hidden="true"
      disabled={action.disabled}
      onClick={onPress}
      style={{ x: shift, zIndex: rank + 1 }}
      className={`absolute inset-y-0 w-full cursor-pointer outline-none disabled:cursor-not-allowed ${side === "trailing" ? "left-full" : "right-full"} ${TONES[action.tone ?? "neutral"]}`}
    >
      <motion.span style={{ x: glyphX }} className={`absolute inset-y-0 w-0 ${side === "trailing" ? "left-0" : "right-0"}`}>
        <span className="absolute inset-y-0 -left-[38px] flex w-[76px] flex-col items-center justify-center gap-0.5">
          <motion.span style={{ opacity: iconReveal, scale: iconScale }} className="grid place-items-center [&_svg]:size-5">
            {action.icon}
          </motion.span>
          <motion.span style={{ opacity: labelReveal }} className="whitespace-nowrap text-caption font-medium leading-4">
            {action.label}
          </motion.span>
        </span>
      </motion.span>
    </motion.button>
  );
}
