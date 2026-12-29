/*!
 * Kiln · Porcelain · Data grid
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/table/ (with the table-editable and
 * table-async variants) @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: Porcelain tokens and motion tokens; its own fixed-height windowing (core/sidebars-data.ts) in
 * place of @tanstack/react-virtual, with aria-rowcount and aria-rowindex so the rows not drawn still count; sorting
 * from core/tables.ts; Kiln's Checkbox, Icon button, Dropdown menu, Skeleton and Empty state; the hover handles that
 * floated over a row or column are a "…" menu in the header cell and a trailing row-actions column, which a keyboard
 * reaches too; a column is renamed from its menu; the body follows the WAI-ARIA grid pattern: one Tab stop, arrow keys
 * between cells, Enter, F2 or typing to edit, Escape to cancel; edits are drafts that save on Enter, blur or when their
 * row scrolls away, so a sorted column does not reshuffle mid-word and no text is lost; columns resize and reorder
 * from the keyboard as well; row and column callbacks name rows and columns by key, not by a sorted index.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { isValidElement, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { motion } from "motion/react";
import { ArrowDownToLine, ArrowLeft, ArrowLeftToLine, ArrowRight, ArrowRightToLine, ArrowUp, ArrowUpToLine, GripVertical, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { fillLabel } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { nextSort, sortRowsBy, sortWord, tableRowKey, type TableRowWithId, type TableSort } from "../../../../core/tables.js";
import { moveIndex, rowWindow } from "../../../../core/sidebars-data.js";
import { Checkbox } from "../choice/checkbox.js";
import { IconButton } from "../actions/icon-button.js";
import { DropdownMenu, type DropdownMenuEntry } from "../overlays/dropdown-menu.js";
import { Skeleton } from "../feedback/skeleton.js";
import { EmptyState } from "../feedback/empty-state.js";

export type DataGridAlign = "start" | "center" | "end";
export type DataGridInsertPosition = "before" | "after";
export type DataGridSort = TableSort;

export interface DataGridColumn<T> {
  /** Unique key; also the row property read for the cell and its sort value, e.g. "email". */
  key: string;
  /** The column's name in the header, e.g. "Email". */
  header: string;
  /** Your own cell, e.g. `(row) => <Badge>{row.plan}</Badge>`. Without it the cell shows `row[key]`. */
  cell?: (row: T, context: { index: number; selected: boolean }) => ReactNode;
  /** Lets the cells be edited: Enter, F2, a double click or typing opens a field that saves on Enter or blur (ignored with `cell`). */
  editable?: boolean;
  /** Lets the header sort the rows: ascending, descending, then off. */
  sortable?: boolean;
  /** The value to sort by when it differs from `row[key]`, e.g. `(row) => row.createdAt.getTime()`. */
  sortValue?: (row: T) => unknown;
  /** Text alignment; numbers read best at "end" (default "start"). */
  align?: DataGridAlign;
  /** Width in px, e.g. 160. Without one the column shares the space left over. */
  width?: number;
}

/** Every string the grid shows or announces. `{row}`, `{column}` and the rest are filled in. */
export const dataGridLabels = {
  empty: "No rows to show",
  error: "Couldn’t load the rows",
  selectAll: "Select all rows",
  selectRow: "Select row {row}",
  cell: "{column}, row {row}",
  placeholder: "Empty",
  columnActions: "{column} column actions",
  rowActions: "Row {row} actions",
  rowActionsHeader: "Row actions",
  reorder: "Move {column} column",
  rename: "Rename column",
  renameField: "Rename {column} column",
  resize: "Resize {column} column",
  moveLeft: "Move left",
  moveRight: "Move right",
  insertLeft: "Insert column left",
  insertRight: "Insert column right",
  deleteColumn: "Delete column",
  insertAbove: "Insert row above",
  insertBelow: "Insert row below",
  deleteRow: "Delete row",
  sorted: "Sorted by {column}, {direction}.",
  ascending: "ascending",
  descending: "descending",
  unsorted: "Sort cleared.",
  moved: "{column} moved to position {position} of {count}.",
  loading: "Loading more rows",
};

export type DataGridLabels = typeof dataGridLabels;

export interface DataGridProps<T> extends Omit<ComponentProps<"div">, "children" | "defaultValue"> {
  /** The rows, one object per row. For a long list pass them all: only the rows in view are drawn. */
  rows: T[];
  /** The columns, in their starting order. */
  columns: DataGridColumn<T>[];
  /**
   * A stable key per row, e.g. `(row) => row.sku`. Selection, edits and row actions use it. Rows with an `id` are keyed
   * by it; for any other rows it is required, as an index would hand a deleted row's selection to the next one.
   */
  rowKey?: (row: T, index: number) => string;
  /** Names the grid for screen readers, e.g. "Seed stock". */
  label: string;
  /** The sort, when you control it, e.g. `{ key: "name", direction: "asc" }`; null for none. */
  sort?: DataGridSort | null;
  /** The starting sort, uncontrolled. */
  defaultSort?: DataGridSort | null;
  /** Called with the next sort when a header is pressed. */
  onSortChange?: (sort: DataGridSort | null) => void;
  /** The rows arrive sorted (e.g. by your server): headers report the sort without reordering. */
  manualSort?: boolean;
  /** Adds a checkbox column, with select all in the header. */
  selectable?: boolean;
  /** Keys of the selected rows, when you control them. */
  selected?: string[];
  /** Keys of the rows selected at first, uncontrolled. */
  defaultSelected?: string[];
  /** Called with the selected keys when the selection changes. */
  onSelectedChange?: (keys: string[]) => void;
  /** Lets a header's edge resize its column, by drag or with the arrow keys. */
  resizable?: boolean;
  /** The narrowest a column can be resized to, in px (default 72). */
  minColumnWidth?: number;
  /** Called with the column key and its width in px once a resize ends. */
  onColumnResize?: (key: string, width: number) => void;
  /** Lets a header's grip reorder its column, by drag or with the left and right arrow keys. */
  reorderable?: boolean;
  /** Called with the column keys in their new order. */
  onColumnOrderChange?: (keys: string[]) => void;
  /** Called when an editable cell saves: the row's key, the column's key and the new text. */
  onCellEdit?: (rowKey: string, columnKey: string, value: string) => void;
  /** Adds Rename to the column menu; called with the column's key and its new name. */
  onColumnRename?: (columnKey: string, header: string) => void;
  /** Adds the insert rows to the column menu; called with the column it was opened from and the side. */
  onInsertColumn?: (columnKey: string, position: DataGridInsertPosition) => void;
  /** Adds Delete to the column menu. */
  onDeleteColumn?: (columnKey: string) => void;
  /** Adds a row menu with insert above and below; called with the row's key, the side and its index in `rows`. */
  onInsertRow?: (rowKey: string, position: DataGridInsertPosition, index: number) => void;
  /** Adds Delete to the row menu; called with the row's key and its index in `rows`. */
  onDeleteRow?: (rowKey: string, index: number) => void;
  /** Every row's height in px; the windowing needs it fixed (default 44). */
  rowHeight?: number;
  /** The grid's height in px, header included (default 440). */
  height?: number;
  /** Rows drawn beyond each edge of the view, so a fast scroll shows no gap (default 8). */
  overscan?: number;
  /** Called once when the view nears the bottom: load the next page here. */
  onEndReached?: () => void;
  /** Rows are on the way: shows skeleton rows (all of the view when there are none yet) and pauses `onEndReached`. */
  loading?: boolean;
  /** How many skeleton rows follow the rows while more load (default 3). */
  loadingRows?: number;
  /** Shown when there are no rows (default an Empty state). */
  empty?: ReactNode;
  /** The rows failed to load: true or a message shows an error, announced, in their place; or your own node, e.g. `<EmptyState variant="error">` with a retry. */
  error?: ReactNode;
  /** Replace any built-in string, e.g. for another language. */
  labels?: Partial<DataGridLabels>;
}

type NavColumn<T> = { kind: "select" } | { kind: "data"; column: DataGridColumn<T> } | { kind: "actions" };

const SELECT_WIDTH = 44;
const ACTIONS_WIDTH = 48;
const INPUT_WIDTH = 120;
const ALIGN: Record<DataGridAlign, string> = { start: "text-start", center: "text-center", end: "text-end" };
const JUSTIFY: Record<DataGridAlign, string> = { start: "justify-start", center: "justify-center", end: "justify-end" };
const FOCUSABLE = "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";
const RING = "outline-none focus-visible:ring-2 focus-visible:ring-signal";
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/** `row[key]`, for rows that are plain objects. */
function read<T>(row: T, key: string): unknown {
  return row && typeof row === "object" ? (row as Record<string, unknown>)[key] : undefined;
}

/** A cell's value as the text its field edits. */
const asText = (value: unknown) => (value === null || value === undefined ? "" : String(value));

/** Keeps the user's column order across new `columns`: known keys stay put, new ones land where `columns` puts them. */
function mergeOrder(order: string[], keys: string[]): string[] {
  const kept = order.filter((key) => keys.includes(key));
  keys.forEach((key, index) => {
    if (kept.includes(key)) return;
    const before = keys.slice(0, index).reverse().find((each) => kept.includes(each));
    kept.splice(before === undefined ? 0 : kept.indexOf(before) + 1, 0, key);
  });
  return kept;
}

export function DataGrid<T extends TableRowWithId>(props: DataGridProps<T>): ReactNode;
export function DataGrid<T>(props: DataGridProps<T> & { rowKey: (row: T, index: number) => string }): ReactNode;
/**
 * A spreadsheet-like table for long or growing data. Only the rows in view are drawn, so thousands stay fast, and it
 * can load more at the bottom. Cells, column names, widths and order can be edited, and rows and columns added or
 * removed. The body is one Tab stop: arrow keys move between cells, Enter or typing edits, Escape cancels. Data table
 * is lighter for a page of records you read and select.
 */
export function DataGrid<T>({
  rows,
  columns,
  rowKey,
  label,
  sort: sortProp,
  defaultSort = null,
  onSortChange,
  manualSort = false,
  selectable = false,
  selected: selectedProp,
  defaultSelected = [],
  onSelectedChange,
  resizable = false,
  minColumnWidth = 72,
  onColumnResize,
  reorderable = false,
  onColumnOrderChange,
  onCellEdit,
  onColumnRename,
  onInsertColumn,
  onDeleteColumn,
  onInsertRow,
  onDeleteRow,
  rowHeight = 44,
  height = 440,
  overscan = 8,
  onEndReached,
  loading = false,
  loadingRows = 3,
  empty,
  error,
  labels,
  className = "",
  ...rest
}: DataGridProps<T>) {
  const cardSkin = useSkin("card", "raised");
  const text = { ...dataGridLabels, ...labels };
  const reduce = useReduceMotion();
  const id = useId();
  const scroller = useRef<HTMLDivElement>(null);
  const heads = useRef(new Map<string, HTMLTableCellElement>());
  const [scrollTop, setScrollTop] = useState(0);
  const [viewport, setViewport] = useState(0);
  const [sort, setSort] = useControllableState<DataGridSort | null>(sortProp, defaultSort, onSortChange);
  const [selected, setSelected] = useControllableState(selectedProp, defaultSelected, onSelectedChange);
  const [widths, setWidths] = useState<Record<string, number>>({});
  const [order, setOrder] = useState(() => columns.map((c) => c.key));
  const [renaming, setRenaming] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ key: string; drop: number } | null>(null);
  const [announcement, setAnnouncement] = useState("");
  // The cell that holds the grid's one Tab stop, by its place on screen, and the cell being edited, by keys.
  const [active, setActive] = useState({ row: 0, col: 0 });
  const [editing, setEditing] = useState<{ row: string; column: string; draft: string | null } | null>(null);

  const keys = columns.map((c) => c.key);
  const orderKeys = mergeOrder(order, keys);
  if (orderKeys.join("\u0000") !== order.join("\u0000")) setOrder(orderKeys);
  const shown = orderKeys.map((key) => columns.find((c) => c.key === key)!);

  const keyed = useMemo(() => rows.map((row, index) => ({ row, index, key: tableRowKey(row, index, rowKey) })), [rows, rowKey]);
  const sorted = useMemo(() => {
    const column = sort ? columns.find((c) => c.key === sort.key) : undefined;
    if (manualSort || !sort || !column) return keyed;
    return sortRowsBy(keyed, (entry) => (column.sortValue ? column.sortValue(entry.row) : read(entry.row, column.key)), sort.direction);
  }, [columns, keyed, manualSort, sort]);
  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const allSelected = keyed.length > 0 && keyed.every((entry) => selectedSet.has(entry.key));
  const someSelected = keyed.some((entry) => selectedSet.has(entry.key));

  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const measure = () => setViewport(el.clientHeight);
    measure();
    const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(measure);
    observer?.observe(el);
    return () => observer?.disconnect();
  }, []);

  const hasRowMenu = Boolean(onInsertRow || onDeleteRow);
  const hasColumnMenu = Boolean(onColumnRename || onInsertColumn || onDeleteColumn || reorderable);
  const navColumns: NavColumn<T>[] = [...(selectable ? [{ kind: "select" as const }] : []), ...shown.map((column) => ({ kind: "data" as const, column })), ...(hasRowMenu ? [{ kind: "actions" as const }] : [])];

  // The header row is sticky at the top of the scroller, so the body's view starts below it.
  const view = Math.max(rowHeight, (viewport || height) - rowHeight);
  const win = rowWindow({ scrollTop, viewport: view, rowHeight, count: sorted.length, overscan });
  const lastRow = sorted.length - 1;
  // The Tab stop stays on the last cell used while its row is drawn; scrolled away, it moves to the first row in view.
  const tabRow = active.row >= win.start && active.row < win.end && active.row <= lastRow ? active.row : clamp(Math.floor(scrollTop / rowHeight), 0, Math.max(0, lastRow));
  const tabCol = clamp(active.col, 0, navColumns.length - 1);
  const tabIndexOf = (row: number, col: number) => (row === tabRow && col === tabCol ? 0 : -1);
  const isRtl = () => (scroller.current ? getComputedStyle(scroller.current).direction === "rtl" : false);

  // Near the bottom, ask once for more; the ask re-arms when a load finishes or new rows arrive.
  const asked = useRef(false);
  useEffect(() => {
    if (!loading) asked.current = false;
  }, [loading, rows.length]);
  const onScroll = () => {
    const el = scroller.current;
    if (!el) return;
    // A focused cell about to scroll out of the drawn rows hands focus to the scroller, so it is not dropped on the page.
    const focused = (document.activeElement as HTMLElement | null)?.closest?.("[data-cell]");
    if (focused && el.contains(focused)) {
      const row = Number(focused.getAttribute("data-cell")!.split(":")[0]);
      const next = rowWindow({ scrollTop: el.scrollTop, viewport: view, rowHeight, count: sorted.length, overscan });
      if (row < next.start || row >= next.end) el.focus({ preventScroll: true });
    }
    setScrollTop(el.scrollTop);
    if (!onEndReached || loading || asked.current) return;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < rowHeight * 4) {
      asked.current = true;
      onEndReached();
    }
  };

  const span = shown.length + (selectable ? 1 : 0) + (hasRowMenu ? 1 : 0) + 1;
  const widthOf = (column: DataGridColumn<T>) => widths[column.key] ?? column.width;
  const minWidth = shown.reduce((sum, column) => sum + (widthOf(column) ?? (column.editable || onColumnRename ? Math.max(minColumnWidth, INPUT_WIDTH) : minColumnWidth)), (selectable ? SELECT_WIDTH : 0) + (hasRowMenu ? ACTIONS_WIDTH : 0));

  const toggleSort = (column: DataGridColumn<T>) => {
    const next = nextSort(sort, column.key);
    setSort(next);
    setAnnouncement(next ? fillLabel(text.sorted, { column: column.header, direction: next.direction === "asc" ? text.ascending : text.descending }) : text.unsorted);
  };

  const moveColumn = (key: string, to: number) => {
    const from = orderKeys.indexOf(key);
    const target = Math.max(0, Math.min(orderKeys.length - 1, to));
    if (from < 0 || from === target) return;
    const next = moveIndex(orderKeys, from, target);
    setOrder(next);
    onColumnOrderChange?.(next);
    const column = columns.find((c) => c.key === key);
    setAnnouncement(fillLabel(text.moved, { column: column?.header ?? key, position: target + 1, count: next.length }));
  };

  /* Reordering by pointer: the grip follows the pointer across the header, and a line shows where it will land. */
  const dropAt = (clientX: number) => {
    const rtl = isRtl();
    let drop = orderKeys.length;
    for (let i = 0; i < orderKeys.length; i++) {
      const box = heads.current.get(orderKeys[i]!)?.getBoundingClientRect();
      const middle = box ? box.left + box.width / 2 : 0;
      if (box && (rtl ? clientX > middle : clientX < middle)) {
        drop = i;
        break;
      }
    }
    return drop;
  };
  const gripDown = (event: PointerEvent<HTMLButtonElement>, key: string) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setDrag({ key, drop: orderKeys.indexOf(key) });
  };
  const gripMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (!drag) return;
    const drop = dropAt(event.clientX);
    if (drop !== drag.drop) setDrag({ ...drag, drop });
  };
  const gripUp = () => {
    if (!drag) return;
    const from = orderKeys.indexOf(drag.key);
    moveColumn(drag.key, drag.drop > from ? drag.drop - 1 : drag.drop);
    setDrag(null);
  };

  /* Resizing: a drag on the header's edge, or the arrow keys on it. Right to left, the edge and the keys mirror. */
  const resizing = useRef<{ key: string; x: number; width: number; rtl: boolean } | null>(null);
  const setWidth = (key: string, width: number) => setWidths((now) => ({ ...now, [key]: Math.max(minColumnWidth, Math.round(width)) }));
  const resizeDown = (event: PointerEvent<HTMLDivElement>, key: string) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    resizing.current = { key, x: event.clientX, width: heads.current.get(key)?.offsetWidth || widths[key] || minColumnWidth, rtl: isRtl() };
  };
  const resizeMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = resizing.current;
    if (start) setWidth(start.key, start.width + (event.clientX - start.x) * (start.rtl ? -1 : 1));
  };
  const resizeUp = () => {
    const start = resizing.current;
    resizing.current = null;
    if (start) onColumnResize?.(start.key, widths[start.key] ?? start.width);
  };
  const resizeKey = (event: KeyboardEvent<HTMLDivElement>, column: DataGridColumn<T>) => {
    const now = widths[column.key] ?? (heads.current.get(column.key)?.offsetWidth || column.width || minColumnWidth);
    const step = event.shiftKey ? 48 : 16;
    const wider = isRtl() ? "ArrowLeft" : "ArrowRight";
    const narrower = isRtl() ? "ArrowRight" : "ArrowLeft";
    const next = event.key === narrower ? now - step : event.key === wider ? now + step : event.key === "Home" ? minColumnWidth : null;
    if (next === null) return;
    event.preventDefault();
    const width = Math.max(minColumnWidth, Math.round(next));
    setWidth(column.key, width);
    onColumnResize?.(column.key, width);
  };

  /* Moving the Tab stop: rows outside the view scroll in first, then the cell takes focus. */
  const focusCell = (row: number, col: number) => {
    const el = scroller.current;
    if (!el || sorted.length === 0) return;
    const r = clamp(row, 0, lastRow);
    const c = clamp(col, 0, navColumns.length - 1);
    setActive({ row: r, col: c });
    const top = r * rowHeight;
    let target = el.scrollTop;
    if (top < el.scrollTop) target = top;
    else if (top + rowHeight > el.scrollTop + view) target = top + rowHeight - view;
    const find = () => el.querySelector<HTMLElement>(`[data-cell="${r}:${c}"]`);
    const now = find();
    if (now && target === el.scrollTop) {
      now.focus();
      return;
    }
    el.scrollTop = target;
    setScrollTop(el.scrollTop);
    requestAnimationFrame(() => requestAnimationFrame(() => find()?.focus()));
  };

  const startEdit = (row: string, column: string, draft: string | null) => setEditing({ row, column, draft });

  // The grid's keys, read before the cell's own: arrows move, Enter, F2 or a character edits. Only the focused cell
  // itself counts, so a field being edited, or a control inside your own cell, keeps its keys.
  const onGridKeyDown = (event: KeyboardEvent<HTMLTableSectionElement>) => {
    const target = event.target as HTMLElement;
    const at = target.getAttribute("data-cell");
    if (!at || event.altKey) return;
    const [row = 0, col = 0] = at.split(":").map(Number);
    const rtl = isRtl();
    const page = Math.max(1, Math.floor(view / rowHeight) - 1);
    const jump = event.ctrlKey || event.metaKey;
    let to: [number, number] | null = null;
    if (event.key === "Home") to = [jump ? 0 : row, 0];
    else if (event.key === "End") to = [jump ? lastRow : row, navColumns.length - 1];
    else if (!jump) {
      if (event.key === "ArrowDown") to = [row + 1, col];
      else if (event.key === "ArrowUp") to = [row - 1, col];
      else if (event.key === "ArrowRight") to = [row, col + (rtl ? -1 : 1)];
      else if (event.key === "ArrowLeft") to = [row, col + (rtl ? 1 : -1)];
      else if (event.key === "PageDown") to = [row + page, col];
      else if (event.key === "PageUp") to = [row - page, col];
    }
    if (to) {
      // Stopped here, so a row menu's trigger does not open on the down arrow.
      event.preventDefault();
      event.stopPropagation();
      focusCell(to[0], to[1]);
      return;
    }
    const nav = navColumns[col];
    const entry = sorted[row];
    if (nav?.kind !== "data" || !entry) return;
    if (nav.column.editable && !nav.column.cell) {
      const typed = event.key.length === 1 && !jump;
      if (event.key !== "Enter" && event.key !== "F2" && event.key !== "Backspace" && event.key !== "Delete" && !typed) return;
      event.preventDefault();
      startEdit(entry.key, nav.column.key, typed ? event.key : event.key === "Backspace" || event.key === "Delete" ? "" : null);
    } else if (event.key === "Enter") {
      // A cell of your own with a control in it: Enter steps inside.
      const inner = target.querySelector<HTMLElement>(FOCUSABLE);
      if (!inner) return;
      event.preventDefault();
      inner.focus();
    }
  };

  const onGridFocus = (event: { target: EventTarget }) => {
    const at = (event.target as HTMLElement).closest?.("[data-cell]")?.getAttribute("data-cell");
    if (!at) return;
    const [row = 0, col = 0] = at.split(":").map(Number);
    if (row !== active.row || col !== active.col) setActive({ row, col });
  };

  const columnEntries = (column: DataGridColumn<T>, index: number): DropdownMenuEntry[] => {
    const entries: DropdownMenuEntry[] = [];
    if (onColumnRename) entries.push({ id: "rename", label: text.rename, icon: <Pencil />, onSelect: () => setRenaming(column.key) });
    if (reorderable) {
      if (entries.length) entries.push({ type: "separator", id: "s-move" });
      entries.push({ id: "left", label: text.moveLeft, icon: <ArrowLeft className="rtl:-scale-x-100" />, disabled: index === 0, onSelect: () => moveColumn(column.key, index - 1) });
      entries.push({ id: "right", label: text.moveRight, icon: <ArrowRight className="rtl:-scale-x-100" />, disabled: index === shown.length - 1, onSelect: () => moveColumn(column.key, index + 1) });
    }
    if (onInsertColumn) {
      if (entries.length) entries.push({ type: "separator", id: "s-insert" });
      entries.push({ id: "insert-left", label: text.insertLeft, icon: <ArrowLeftToLine className="rtl:-scale-x-100" />, onSelect: () => onInsertColumn(column.key, "before") });
      entries.push({ id: "insert-right", label: text.insertRight, icon: <ArrowRightToLine className="rtl:-scale-x-100" />, onSelect: () => onInsertColumn(column.key, "after") });
    }
    if (onDeleteColumn) {
      if (entries.length) entries.push({ type: "separator", id: "s-delete" });
      entries.push({ id: "delete", label: text.deleteColumn, icon: <Trash2 />, tone: "danger", onSelect: () => onDeleteColumn(column.key) });
    }
    return entries;
  };

  const rowEntries = (key: string, index: number): DropdownMenuEntry[] => [
    ...(onInsertRow
      ? [
          { id: "above", label: text.insertAbove, icon: <ArrowUpToLine />, onSelect: () => onInsertRow(key, "before", index) },
          { id: "below", label: text.insertBelow, icon: <ArrowDownToLine />, onSelect: () => onInsertRow(key, "after", index) },
        ]
      : []),
    ...(onInsertRow && onDeleteRow ? [{ type: "separator" as const, id: "s-delete" }] : []),
    ...(onDeleteRow ? [{ id: "delete", label: text.deleteRow, icon: <Trash2 />, tone: "danger" as const, onSelect: () => onDeleteRow(key, index) }] : []),
  ];

  const skeletonRow = (r: number) => (
    <tr key={`skeleton-${r}`} aria-hidden style={{ height: rowHeight }}>
      {selectable && <td className="border-b border-line-soft" />}
      {shown.map((column, i) => (
        <td key={column.key} className="border-b border-line-soft px-3">
          <Skeleton width={column.align === "end" ? "40%" : ["70%", "55%", "62%", "48%"][(r + i) % 4]} height={10} delay={r * 0.08} className={column.align === "end" ? "ms-auto" : ""} />
        </td>
      ))}
      {hasRowMenu && <td className="border-b border-line-soft" />}
      <td className="border-b border-line-soft" />
    </tr>
  );

  const head = "sticky top-0 z-10 border-b border-line bg-panel p-0 text-caption font-medium leading-4 text-ink-muted";

  return (
    <div {...cardSkin?.host} {...rest} className={`relative min-w-0 overflow-hidden rounded-panel bg-panel text-ink shadow-resting ${className}`}>
      {cardSkin?.layer}
      <div
        ref={scroller}
        role="region"
        aria-labelledby={`${id}-caption`}
        // With rows, the grid's own cell is the Tab stop; the scroller only takes focus that a scrolled-away cell gives up.
        tabIndex={sorted.length ? -1 : 0}
        onScroll={onScroll}
        style={{ height }}
        className="relative overflow-auto overscroll-contain rounded-panel outline-none [overflow-anchor:none] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal"
      >
        <table
          role="grid"
          aria-rowcount={sorted.length + 1}
          aria-multiselectable={selectable || undefined}
          aria-busy={loading || undefined}
          style={{ tableLayout: "fixed", minWidth: `max(100%, ${Math.round(minWidth)}px)` }}
          className={`border-separate border-spacing-0 text-start text-label leading-5 ${shown.every((c) => widthOf(c) !== undefined) ? "w-max" : "w-full"}`}
        >
          <caption id={`${id}-caption`} className="sr-only">
            {label}
          </caption>
          <colgroup>
            {selectable && <col style={{ width: SELECT_WIDTH }} />}
            {shown.map((column) => (
              <col key={column.key} style={widthOf(column) !== undefined ? { width: widthOf(column) } : undefined} />
            ))}
            {hasRowMenu && <col style={{ width: ACTIONS_WIDTH }} />}
            {/* When every column has a width, a filler column takes the space left over so they keep it; otherwise the
                columns without one share that space. */}
            <col style={shown.every((c) => widthOf(c) !== undefined) ? undefined : { width: 0 }} />
          </colgroup>
          <thead>
            <tr aria-rowindex={1} style={{ height: rowHeight }}>
              {selectable && (
                <th scope="col" className={head}>
                  <div className="flex items-center justify-center">
                    <Checkbox size="sm" checked={allSelected ? true : someSelected ? "mixed" : false} onCheckedChange={(on) => setSelected(on ? keyed.map((entry) => entry.key) : [])} aria-label={text.selectAll} disabled={!keyed.length} />
                  </div>
                </th>
              )}
              {shown.map((column, index) => {
                const active = sort?.key === column.key ? sort.direction : null;
                const align = column.align ?? "start";
                const dragging = drag?.key === column.key;
                const last = index === shown.length - 1;
                return (
                  <th
                    key={column.key}
                    ref={(node) => {
                      if (node) heads.current.set(column.key, node);
                      else heads.current.delete(column.key);
                    }}
                    scope="col"
                    aria-sort={active ? sortWord(active) : undefined}
                    data-drop={drag && drag.drop === index ? "before" : drag && last && drag.drop === shown.length ? "after" : undefined}
                    // Each header sits above the next, so a resize handle can reach across the edge into it.
                    style={{ zIndex: 11 + shown.length - index }}
                    className={`${head} group/head before:pointer-events-none before:absolute before:inset-y-1 before:start-0 before:w-0.5 before:rounded-full before:bg-signal before:opacity-0 data-[drop=before]:before:opacity-100 after:pointer-events-none after:absolute after:inset-y-1 after:end-0 after:w-0.5 after:rounded-full after:bg-signal after:opacity-0 data-[drop=after]:after:opacity-100`}
                  >
                    <motion.div
                      animate={{ opacity: dragging ? 0.5 : 1, scale: dragging && !reduce ? 1.03 : 1 }}
                      transition={reduce ? { duration: 0 } : springs.snap}
                      className={`flex h-full min-w-0 items-center gap-0.5 ps-1.5 ${resizable ? (last ? "pe-6" : "pe-3") : "pe-1.5"} ${JUSTIFY[align]}`}
                      style={{ height: rowHeight }}
                    >
                      {reorderable && (
                        <button
                          type="button"
                          aria-label={fillLabel(text.reorder, { column: column.header })}
                          aria-keyshortcuts="ArrowLeft ArrowRight"
                          onPointerDown={(event) => gripDown(event, column.key)}
                          onPointerMove={gripMove}
                          onPointerUp={gripUp}
                          onPointerCancel={() => setDrag(null)}
                          onKeyDown={(event) => {
                            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                            event.preventDefault();
                            const earlier = isRtl() ? "ArrowRight" : "ArrowLeft";
                            moveColumn(column.key, index + (event.key === earlier ? -1 : 1));
                            requestAnimationFrame(() => heads.current.get(column.key)?.querySelector<HTMLElement>("[data-grip]")?.focus());
                          }}
                          data-grip=""
                          className={`grid h-7 w-6 shrink-0 cursor-grab touch-none place-items-center rounded-control-xs text-ink-faint transition-colors hover:text-ink active:cursor-grabbing ${RING}`}
                        >
                          <GripVertical size={14} strokeWidth={1.75} />
                        </button>
                      )}
                      {renaming === column.key ? (
                        <DataGridRename
                          header={column.header}
                          label={fillLabel(text.renameField, { column: column.header })}
                          onDone={(value) => {
                            setRenaming(null);
                            if (value !== null && value.trim() && value.trim() !== column.header) onColumnRename?.(column.key, value.trim());
                            requestAnimationFrame(() => heads.current.get(column.key)?.querySelector<HTMLElement>("[data-head]")?.focus());
                          }}
                        />
                      ) : column.sortable ? (
                        <button
                          type="button"
                          data-head=""
                          onClick={() => toggleSort(column)}
                          className={`group/sort inline-flex h-7 min-w-0 items-center gap-1 rounded-control-xs px-1.5 font-medium transition-colors hover:bg-tint hover:text-ink ${active ? "text-ink" : ""} ${align === "end" ? "flex-row-reverse" : ""} ${RING}`}
                        >
                          <span className="truncate">{column.header}</span>
                          {/* The arrow shows on an unsorted column only while it is hovered or focused. */}
                          <span
                            aria-hidden
                            className={`grid size-3.5 shrink-0 place-items-center transition-opacity ${active ? "opacity-100" : "opacity-0 group-hover/sort:opacity-50 group-focus-visible/sort:opacity-50"}`}
                          >
                            <motion.span initial={false} animate={{ rotate: active === "desc" ? 180 : 0 }} transition={reduce ? { duration: 0 } : springs.snap} className="grid place-items-center">
                              <ArrowUp size={13} strokeWidth={2} />
                            </motion.span>
                          </span>
                        </button>
                      ) : (
                        <span data-head="" tabIndex={-1} className={`min-w-0 truncate px-1.5 outline-none ${ALIGN[align]}`}>
                          {column.header}
                        </span>
                      )}
                      {hasColumnMenu && renaming !== column.key && (
                        <DropdownMenu
                          align="end"
                          aria-label={fillLabel(text.columnActions, { column: column.header })}
                          items={columnEntries(column, index)}
                          trigger={
                            <IconButton
                              aria-label={fillLabel(text.columnActions, { column: column.header })}
                              size="xs"
                              variant="ghost"
                              className={`ms-auto opacity-0 transition-opacity focus-visible:opacity-100 group-hover/head:opacity-100 data-[state=open]:opacity-100 [@media(hover:none)]:opacity-100`}
                            >
                              <MoreHorizontal />
                            </IconButton>
                          }
                        />
                      )}
                    </motion.div>
                    {/* 24 px wide, centred on the edge and reaching into the next header, which this one sits above.
                        The last column keeps it inside, so it does not widen the scroll. */}
                    {resizable && (
                      <div
                        role="separator"
                        aria-orientation="vertical"
                        aria-label={fillLabel(text.resize, { column: column.header })}
                        aria-valuenow={Math.round(widths[column.key] ?? column.width ?? minColumnWidth)}
                        aria-valuemin={minColumnWidth}
                        tabIndex={0}
                        onPointerDown={(event) => resizeDown(event, column.key)}
                        onPointerMove={resizeMove}
                        onPointerUp={resizeUp}
                        onPointerCancel={resizeUp}
                        onKeyDown={(event) => resizeKey(event, column)}
                        onDoubleClick={() =>
                          setWidths((now) => {
                            const { [column.key]: _gone, ...others } = now;
                            return others;
                          })
                        }
                        data-resize=""
                        className={`absolute inset-y-0 z-10 w-6 cursor-col-resize touch-none outline-none after:absolute after:inset-y-1.5 after:w-px after:rounded-full after:bg-line after:transition-colors hover:after:w-0.5 hover:after:bg-signal focus-visible:after:w-0.5 focus-visible:after:bg-signal ${
                          last ? "end-0 after:end-0" : "-end-3 after:start-[11px]"
                        }`}
                      />
                    )}
                  </th>
                );
              })}
              {hasRowMenu && (
                <th scope="col" className={head}>
                  <span className="sr-only">{text.rowActionsHeader}</span>
                </th>
              )}
              <td aria-hidden className={head} />
            </tr>
          </thead>
          <tbody onKeyDownCapture={onGridKeyDown} onFocus={onGridFocus}>
            {error ? (
              <tr>
                <td colSpan={span} className="px-4 py-10">
                  <div className="flex justify-center">
                    {isValidElement(error) ? error : <EmptyState variant="error" size="sm" title={typeof error === "string" ? error : text.error} />}
                  </div>
                </td>
              </tr>
            ) : sorted.length === 0 ? (
              loading ? (
                Array.from({ length: Math.max(1, Math.ceil(view / rowHeight)) }, (_, r) => skeletonRow(r))
              ) : (
                <tr>
                  <td colSpan={span} className="px-4 py-10">
                    <div className="flex justify-center">{empty ?? <EmptyState variant="no-results" size="sm" title={text.empty} />}</div>
                  </td>
                </tr>
              )
            ) : (
              <>
                {win.before > 0 && (
                  <tr aria-hidden style={{ height: win.before }}>
                    <td colSpan={span} className="p-0" />
                  </tr>
                )}
                {sorted.slice(win.start, win.end).map((entry, offset) => {
                  const index = win.start + offset;
                  const isSelected = selectedSet.has(entry.key);
                  return (
                    <tr
                      key={entry.key}
                      aria-rowindex={index + 2}
                      aria-selected={selectable ? isSelected : undefined}
                      style={{ height: rowHeight }}
                      className={`transition-colors ${isSelected ? "bg-signal-wash" : "hover:bg-inset"}`}
                    >
                      {navColumns.map((nav, col) => {
                        const cellId = `${index}:${col}`;
                        if (nav.kind === "select")
                          return (
                            <td key="select" role="gridcell" className="border-b border-line-soft">
                              <div className="flex items-center justify-center">
                                <Checkbox
                                  size="sm"
                                  data-cell={cellId}
                                  tabIndex={tabIndexOf(index, col)}
                                  checked={isSelected}
                                  onCheckedChange={(on) => setSelected(on ? [...selected, entry.key] : selected.filter((key) => key !== entry.key))}
                                  aria-label={fillLabel(text.selectRow, { row: index + 1 })}
                                />
                              </div>
                            </td>
                          );
                        if (nav.kind === "actions")
                          return (
                            <td key="actions" role="gridcell" className="border-b border-line-soft text-center">
                              <DropdownMenu
                                align="end"
                                aria-label={fillLabel(text.rowActions, { row: index + 1 })}
                                items={rowEntries(entry.key, entry.index)}
                                trigger={
                                  <IconButton aria-label={fillLabel(text.rowActions, { row: index + 1 })} size="xs" variant="ghost" data-cell={cellId} tabIndex={tabIndexOf(index, col)}>
                                    <MoreHorizontal />
                                  </IconButton>
                                }
                              />
                            </td>
                          );
                        const column = nav.column;
                        const align = column.align ?? "start";
                        const value = read(entry.row, column.key);
                        const editable = Boolean(column.editable && !column.cell);
                        const isEditing = editable && editing?.row === entry.key && editing.column === column.key;
                        return (
                          <td
                            key={column.key}
                            role="gridcell"
                            data-cell={cellId}
                            tabIndex={tabIndexOf(index, col)}
                            onDoubleClick={editable && !isEditing ? () => startEdit(entry.key, column.key, null) : undefined}
                            className={`truncate border-b border-line-soft px-3 outline-none focus:ring-2 focus:ring-inset focus:ring-signal ${editable && !isEditing ? "cursor-text hover:bg-tint" : ""} ${ALIGN[align]}`}
                          >
                            {isEditing ? (
                              <DataGridEditor
                                initial={editing.draft ?? asText(value)}
                                label={fillLabel(text.cell, { column: column.header, row: index + 1 })}
                                placeholder={text.placeholder}
                                align={align}
                                onDone={(draft, step, refocus) => {
                                  setEditing((now) => (now?.row === entry.key && now.column === column.key ? null : now));
                                  if (draft !== null && draft !== asText(value)) onCellEdit?.(entry.key, column.key, draft);
                                  if (refocus) focusCell(index + step, col);
                                }}
                              />
                            ) : column.cell ? (
                              column.cell(entry.row, { index: entry.index, selected: isSelected })
                            ) : value === null || value === undefined || value === "" ? (
                              <span className="text-ink-faint">–</span>
                            ) : (
                              String(value)
                            )}
                          </td>
                        );
                      })}
                      <td aria-hidden className="border-b border-line-soft" />
                    </tr>
                  );
                })}
                {win.after > 0 && (
                  <tr aria-hidden style={{ height: win.after }}>
                    <td colSpan={span} className="p-0" />
                  </tr>
                )}
                {loading && Array.from({ length: loadingRows }, (_, r) => skeletonRow(r))}
              </>
            )}
          </tbody>
        </table>
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {loading ? text.loading : announcement}
      </span>
    </div>
  );
}

/**
 * A cell being edited: a draft that saves on Enter, blur, or when its row scrolls out of view and the field goes away,
 * and rolls back on Escape. Enter and the up and down arrows save and move down or up the column.
 */
function DataGridEditor({ initial, label, placeholder, align, onDone }: { initial: string; label: string; placeholder: string; align: DataGridAlign; onDone: (draft: string | null, step: number, refocus: boolean) => void }) {
  const [draft, setDraft] = useState(initial);
  const input = useRef<HTMLInputElement>(null);
  const state = useRef({ draft: initial, done: false, mounted: false, onDone });
  state.current.draft = draft;
  state.current.onDone = onDone;
  const finish = (next: string | null, step: number, refocus: boolean) => {
    const now = state.current;
    if (now.done) return;
    now.done = true;
    now.onDone(next, step, refocus);
  };
  useLayoutEffect(() => {
    const el = input.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    el.setSelectionRange(el.value.length, el.value.length);
  }, []);
  useEffect(() => {
    const now = state.current;
    now.mounted = true;
    return () => {
      now.mounted = false;
      // Gone for good (not React's test remount): save the draft rather than lose it.
      queueMicrotask(() => {
        if (!now.mounted && !now.done) {
          now.done = true;
          now.onDone(now.draft, 0, false);
        }
      });
    };
  }, []);
  return (
    <input
      ref={input}
      value={draft}
      aria-label={label}
      placeholder={placeholder}
      size={1}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => finish(draft, 0, false)}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          // Escape here cancels the edit only; a dialog around the grid stays open.
          event.preventDefault();
          event.stopPropagation();
          finish(null, 0, true);
        } else if (event.key === "Enter" || event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault();
          finish(draft, event.key === "ArrowUp" || (event.key === "Enter" && event.shiftKey) ? -1 : 1, true);
        }
      }}
      className={`-mx-2 h-8 w-[calc(100%+1rem)] min-w-0 appearance-none rounded-control-xs border-0 bg-panel px-2 text-label text-ink outline-none ring-2 ring-signal placeholder:text-ink-faint dark:bg-inset ${ALIGN[align]}`}
    />
  );
}

/** The header's rename field: Enter or blur saves, Escape cancels. */
function DataGridRename({ header, label, onDone }: { header: string; label: string; onDone: (value: string | null) => void }) {
  const [value, setValue] = useState(header);
  const input = useRef<HTMLInputElement>(null);
  const done = useRef(false);
  // A frame later, so the column menu that opened it has handed focus back first.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      input.current?.focus();
      input.current?.select();
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  const finish = (next: string | null) => {
    if (done.current) return;
    done.current = true;
    onDone(next);
  };
  return (
    <input
      ref={input}
      value={value}
      aria-label={label}
      size={1}
      onChange={(event) => setValue(event.target.value)}
      onBlur={() => finish(value)}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          finish(value);
        } else if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          finish(null);
        }
      }}
      className="h-7 min-w-0 flex-1 rounded-control-xs border border-line bg-panel px-1.5 text-caption font-medium text-ink outline-none focus:ring-2 focus:ring-signal dark:bg-inset"
    />
  );
}
