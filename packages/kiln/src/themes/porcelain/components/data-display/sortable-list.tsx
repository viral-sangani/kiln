/*!
 * Kiln · Porcelain · Sortable list
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/data-display/sortable-list.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 */
"use client";

import { useId, useImperativeHandle, useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { AnimatePresence, Reorder, useDragControls } from "motion/react";
import { GripVertical, X } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";

export interface SortableListItem {
  id: string;
  label: ReactNode;
  /** A second, muted line under the label. */
  description?: ReactNode;
  /** An icon, avatar or thumbnail before the label. */
  leading?: ReactNode;
  /** A count, badge or value at the end of the row. */
  trailing?: ReactNode;
  /** Plain text for announcements when `label` is not a string. */
  textValue?: string;
}

/** Drive the list from code, the same way the keyboard does (lift, move, drop). Focus is left where it is. */
export interface SortableListActions {
  lift: (id: string) => void;
  /** Moves the lifted row by this many places (−1 is up). */
  move: (by: number) => void;
  drop: () => void;
  /** Puts the lifted row back where it started. */
  cancel: () => void;
}

export type SortableListSize = "sm" | "md";

/** Every string the list writes or announces. `{item}`, `{position}` and the rest are filled in. */
export const sortableListLabels = {
  list: "Sortable list",
  reorder: "Reorder {item}, position {position} of {count}",
  remove: "Remove {item}",
  hint: "Press Space to lift. Arrow keys move the row, Space drops it, Escape cancels.",
  position: "position {position} of {count}",
  lifted: "Lifted {item}, {position}. Arrow keys move it, Space drops it, Escape cancels.",
  dropped: "Dropped {item} at {position}.",
  cancelled: "Cancelled. {item} is back at {position}.",
  removed: "Removed {item}. {count} left.",
  dragging: "Dragging {item}.",
};

export type SortableListLabels = typeof sortableListLabels;

const fill = (template: string, values: Record<string, string | number>) => template.replace(/\{(\w+)\}/g, (match, key: string) => String(values[key] ?? match));

export interface SortableListProps extends Omit<ComponentProps<"div">, "children" | "defaultValue"> {
  items?: SortableListItem[];
  defaultItems?: SortableListItem[];
  /** Called with the new order after each move, and after a remove. */
  onItemsChange?: (items: SortableListItem[]) => void;
  /** Shows a round remove button on each row. */
  removable?: boolean;
  /** Called with the removed row, after `onItemsChange`. */
  onRemove?: (item: SortableListItem) => void;
  /** Shows each row's position (1, 2, 3…) before it. */
  numbered?: boolean;
  size?: SortableListSize;
  disabled?: boolean;
  /** Names the list for screen readers, e.g. "Sowing order". */
  "aria-label"?: string;
  /** Lift, move, drop and cancel from your own code, e.g. `const list = useRef<SortableListActions>(null)`. */
  actionsRef?: Ref<SortableListActions>;
  /** Replace any built-in string, e.g. for another language. */
  labels?: Partial<SortableListLabels>;
}

const spring = springs.glide;
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

const SIZES: Record<SortableListSize, { row: string; text: string; gap: string }> = {
  sm: { row: "min-h-11 gap-2 py-1.5 pl-1.5 pr-2", text: "text-label leading-5", gap: "gap-1.5" },
  md: { row: "min-h-[52px] gap-2.5 py-2 pl-2 pr-2.5", text: "text-body leading-5", gap: "gap-2" },
};

const textOf = (item: SortableListItem) => item.textValue ?? (typeof item.label === "string" ? item.label : item.id);

interface RowProps {
  item: SortableListItem;
  index: number;
  count: number;
  lifted: boolean;
  numbered: boolean;
  removable: boolean;
  disabled: boolean;
  size: SortableListSize;
  reduce: boolean;
  hintId: string;
  text: SortableListLabels;
  handleRef: (el: HTMLButtonElement | null) => void;
  onHandleKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => void;
  onHandleBlur: () => void;
  onDragStart: () => void;
  onDragEnd: () => void;
  onRemove: () => void;
  ref?: Ref<HTMLLIElement>;
}

/** One row. Its own drag controls let only the grip start a pointer drag, so the rest of the row stays clickable. */
function Row({
  item,
  index,
  count,
  lifted,
  numbered,
  removable,
  disabled,
  size,
  reduce,
  hintId,
  text,
  handleRef,
  onHandleKeyDown,
  onHandleBlur,
  onDragStart,
  onDragEnd,
  onRemove,
  ref,
}: RowProps) {
  const controls = useDragControls();
  const s = SIZES[size];
  const label = textOf(item);
  return (
    <Reorder.Item
      ref={ref}
      as="li"
      value={item.id}
      dragListener={false}
      dragControls={controls}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: lifted && !reduce ? 1.01 : 1 }}
      exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, transition: { duration: 0.16 } }}
      whileDrag={reduce ? undefined : { scale: 1.01 }}
      transition={reduce ? { duration: 0 } : spring}
      style={{ position: "relative", zIndex: lifted ? 2 : 0 }}
      className={`flex items-center rounded-control bg-panel transition-shadow duration-150 ${s.row} ${
        lifted ? "shadow-floating" : "shadow-control"
      }`}
    >
      <button
        ref={handleRef}
        type="button"
        disabled={disabled}
        aria-label={fill(text.reorder, { item: label, position: index + 1, count })}
        aria-describedby={hintId}
        aria-pressed={lifted}
        onKeyDown={onHandleKeyDown}
        onBlur={onHandleBlur}
        onPointerDown={(e) => {
          if (disabled || e.button !== 0) return;
          e.preventDefault();
          controls.start(e);
        }}
        className={`grid size-8 shrink-0 touch-none place-items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${ring} ${
          lifted ? "cursor-grabbing bg-tint text-ink" : "cursor-grab text-ink-faint hover:bg-tint hover:text-ink"
        }`}
      >
        <GripVertical size={size === "sm" ? 16 : 20} strokeWidth={1.5} aria-hidden />
      </button>
      {numbered && (
        <span aria-hidden className={`w-4 shrink-0 text-center tabular-nums text-ink-faint ${s.text}`}>
          {index + 1}
        </span>
      )}
      {item.leading && <span className="flex shrink-0 items-center text-ink-muted">{item.leading}</span>}
      <span className="min-w-0 flex-1">
        <span className={`block truncate font-medium text-ink ${s.text}`}>{item.label}</span>
        {item.description && <span className="block truncate text-caption leading-4 text-ink-muted">{item.description}</span>}
      </span>
      {item.trailing && <span className="flex shrink-0 items-center text-label leading-5 text-ink-muted tabular-nums">{item.trailing}</span>}
      {removable && (
        <button
          type="button"
          disabled={disabled}
          aria-label={fill(text.remove, { item: label })}
          onClick={onRemove}
          className={`-mr-1 grid size-8 shrink-0 place-items-center rounded-full text-ink-faint transition-colors hover:bg-tint hover:text-ink disabled:cursor-not-allowed disabled:opacity-50 ${ring}`}
        >
          <X size={16} strokeWidth={1.5} aria-hidden />
        </button>
      )}
    </Reorder.Item>
  );
}

export function SortableList({
  items,
  defaultItems = [],
  onItemsChange,
  removable = false,
  onRemove,
  numbered = false,
  size = "md",
  disabled = false,
  "aria-label": ariaLabel,
  actionsRef: imperative,
  labels,
  className = "",
  ...rest
}: SortableListProps) {
  const t = { ...sortableListLabels, ...labels };
  const uid = useId();
  const hintId = `${uid}-hint`;
  const reduce = useReduceMotion();
  const [own, setOwn] = useState(defaultItems);
  const list = items ?? own;

  // The keyboard-lifted row and the order it started from (Escape puts that back).
  const [lifted, setLifted] = useState<{ id: string; from: SortableListItem[] } | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const handles = useRef(new Map<string, HTMLButtonElement>());
  // A moved row can lose focus while React reorders the DOM; this brings it back without dropping.
  const refocus = useRef<string | null>(null);
  useLayoutEffect(() => {
    const id = refocus.current;
    if (!id) return;
    refocus.current = null;
    const el = handles.current.get(id);
    if (el && document.activeElement !== el) el.focus();
  });

  const commit = (next: SortableListItem[]) => {
    if (items === undefined) setOwn(next);
    onItemsChange?.(next);
  };

  const where = (id: string, order = list) => {
    const i = order.findIndex((x) => x.id === id);
    return fill(t.position, { position: i + 1, count: order.length });
  };

  const lift = (id: string) => {
    const item = list.find((x) => x.id === id);
    if (!item || disabled) return;
    setLifted({ id, from: list });
    setAnnouncement(fill(t.lifted, { item: textOf(item), position: where(id) }));
  };

  const moveTo = (to: number, keepFocus: boolean) => {
    if (!lifted) return;
    const from = list.findIndex((x) => x.id === lifted.id);
    const target = Math.max(0, Math.min(list.length - 1, to));
    if (from < 0 || target === from) return;
    const next = [...list];
    const [moved] = next.splice(from, 1);
    next.splice(target, 0, moved);
    if (keepFocus) refocus.current = lifted.id;
    commit(next);
    setAnnouncement(`${textOf(moved)}, ${where(moved.id, next)}.`);
  };

  const drop = () => {
    if (!lifted) return;
    const item = list.find((x) => x.id === lifted.id);
    setLifted(null);
    if (item) setAnnouncement(fill(t.dropped, { item: textOf(item), position: where(item.id) }));
  };

  const cancel = () => {
    if (!lifted) return;
    const item = list.find((x) => x.id === lifted.id);
    const back = lifted.from.filter((x) => list.some((y) => y.id === x.id));
    setLifted(null);
    commit(back);
    if (item) setAnnouncement(fill(t.cancelled, { item: textOf(item), position: where(item.id, back) }));
  };

  useImperativeHandle(imperative, () => ({
    lift,
    move: (by: number) => {
      const i = lifted ? list.findIndex((x) => x.id === lifted.id) : -1;
      if (i >= 0) moveTo(i + by, false);
    },
    drop,
    cancel,
  }));

  const remove = (item: SortableListItem) => {
    const i = list.findIndex((x) => x.id === item.id);
    const next = list.filter((x) => x.id !== item.id);
    if (lifted?.id === item.id) setLifted(null);
    commit(next);
    onRemove?.(item);
    setAnnouncement(fill(t.removed, { item: textOf(item), count: next.length }));
    // Focus moves to the row that took its place, else the one before.
    const neighbour = next[Math.min(i, next.length - 1)];
    if (neighbour) requestAnimationFrame(() => handles.current.get(neighbour.id)?.focus());
  };

  const onHandleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, item: SortableListItem, index: number) => {
    const isLifted = lifted?.id === item.id;
    const k = e.key;
    if (k === " " || k === "Enter") {
      e.preventDefault();
      if (isLifted) drop();
      else {
        if (lifted) drop();
        lift(item.id);
      }
    } else if (k === "Escape" && isLifted) {
      e.preventDefault();
      refocus.current = item.id;
      cancel();
    } else if (k === "ArrowUp" || k === "ArrowDown" || k === "Home" || k === "End") {
      e.preventDefault();
      const to = k === "Home" ? 0 : k === "End" ? list.length - 1 : index + (k === "ArrowUp" ? -1 : 1);
      if (isLifted) moveTo(to, true);
      else {
        // Not lifted: the arrows walk between the grips.
        const next = list[Math.max(0, Math.min(list.length - 1, to))];
        if (next) handles.current.get(next.id)?.focus();
      }
    }
  };

  return (
    <div {...rest} className={className}>
      <Reorder.Group
        as="ul"
        axis="y"
        values={list.map((x) => x.id)}
        onReorder={(ids: string[]) => {
          const byId = new Map(list.map((x) => [x.id, x]));
          commit(ids.map((id) => byId.get(id)).filter((x): x is SortableListItem => Boolean(x)));
        }}
        aria-label={ariaLabel ?? t.list}
        className={`flex flex-col ${SIZES[size].gap}`}
      >
        <AnimatePresence initial={false} mode="popLayout">
          {list.map((item, index) => (
            <Row
              key={item.id}
              item={item}
              index={index}
              count={list.length}
              lifted={lifted?.id === item.id || dragging === item.id}
              numbered={numbered}
              removable={removable}
              disabled={disabled}
              size={size}
              reduce={reduce}
              hintId={hintId}
              text={t}
              handleRef={(el) => {
                if (el) handles.current.set(item.id, el);
                else handles.current.delete(item.id);
              }}
              onHandleKeyDown={(e) => onHandleKeyDown(e, item, index)}
              onHandleBlur={() => {
                // Tabbing away drops the row where it is; a blur caused by the reorder itself does not.
                if (lifted?.id === item.id && refocus.current !== item.id) drop();
              }}
              onDragStart={() => {
                if (lifted) setLifted(null);
                setDragging(item.id);
                setAnnouncement(fill(t.dragging, { item: textOf(item) }));
              }}
              onDragEnd={() => {
                setDragging(null);
                setAnnouncement(fill(t.dropped, { item: textOf(item), position: where(item.id) }));
              }}
              onRemove={() => remove(item)}
            />
          ))}
        </AnimatePresence>
      </Reorder.Group>
      <span id={hintId} className="sr-only">
        {t.hint}
      </span>
      <span aria-live="assertive" className="sr-only">
        {announcement}
      </span>
    </div>
  );
}
