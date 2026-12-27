/*!
 * Kiln · Porcelain · Data table
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/sortable-data-table/sortable-data-table.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: token utilities instead of the CSS module; Kiln's API (a column model shared with Tree table,
 * controlled or uncontrolled sort and selection, density, a sticky header, loading and empty states, rows that
 * activate, a footer slot); Kiln's Checkbox, Skeleton and EmptyState. Fixed: the scroll region is labelled and takes
 * focus while it scrolls (Arc issue #37); aria-sort sits on the sorted column only; selection on other pages is kept.
 */
"use client";

import { isValidElement, useCallback, useId, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { motion } from "motion/react";
import { ArrowUp, ChevronsUpDown } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { nextSort, sortRowsBy, sortWord, tableRowKey, useScrollOverflow, type TableRowWithId } from "../../../../core/tables.js";
import { useControllableState } from "../../../../core/state.js";
import { Checkbox } from "../choice/checkbox.js";
import { EmptyState } from "../feedback/empty-state.js";
import { Skeleton } from "../feedback/skeleton.js";

export type DataTableAlign = "start" | "center" | "end";
export type DataTableDensity = "comfortable" | "compact";
export type DataTableVariant = "card" | "plain";
export type DataTableSortDirection = "asc" | "desc";

/** The sort on one column. */
export interface DataTableSort {
  /** The column's key, e.g. "amount". */
  key: string;
  direction: DataTableSortDirection;
}

/** What a cell renderer gets besides its row. */
export interface DataTableCellContext {
  /** The row's place in the sorted rows, from 0. */
  index: number;
  /** The row is selected. */
  selected: boolean;
}

/** One column. Tree table takes the same model, with its own cell context. */
export interface DataTableColumn<T, C = DataTableCellContext> {
  /** The field the column reads, and its id, e.g. "amount". */
  key: string;
  /** Header text, e.g. "Amount". It also names the column's cells for screen readers. */
  header: string;
  /** Draws a cell, e.g. `(row) => <Badge tone="success">{row.status}</Badge>`. Defaults to the value at `key`. */
  cell?: (row: T, context: C) => ReactNode;
  /** Cell alignment. Numeric columns default to "end". */
  align?: DataTableAlign;
  /** Width in px, or a CSS length such as "30%". Tree table also takes a grid track, e.g. "minmax(0, 2fr)". */
  width?: number | string;
  /** The header sorts the rows: ascending, then descending, then back to the original order. */
  sortable?: boolean;
  /** Numbers: right-aligned with tabular figures, and compared as numbers. */
  numeric?: boolean;
  /** What sorting compares, e.g. `(row) => row.dueDate`. Defaults to the value at `key`. */
  sortValue?: (row: T) => unknown;
  /** Plain text for search, CSV and the row's checkbox name, e.g. `(row) => row.owner.name`. Defaults to the value at `key`. */
  text?: (row: T) => string;
  /** Hides the header text visually (screen readers still get it), e.g. for a column of row actions. */
  hideHeader?: boolean;
  /** Hides the whole column while the table is narrower than this many px, e.g. 640. */
  hideBelow?: number;
}

/** Every string the table shows or announces. `{column}`, `{count}` and the rest are filled in. */
export const dataTableLabels = {
  selectAll: "Select all rows",
  selectRow: "Select {row}",
  sorted: "Sorted by {column}, {direction}",
  ascending: "ascending",
  descending: "descending",
  unsorted: "Sort cleared",
  selected: "{count} of {total} selected",
  cleared: "Selection cleared",
  loading: "Loading {label}",
  empty: "No rows to show",
  error: "Couldn’t load the rows",
};

export type DataTableLabels = typeof dataTableLabels;

const fill = (template: string, values: Record<string, string | number>) => template.replace(/\{(\w+)\}/g, (match, key: string) => String(values[key] ?? match));

export interface DataTableProps<T> extends Omit<ComponentProps<"div">, "children"> {
  /** The rows, in their natural order. */
  rows: T[];
  /** The columns, left to right. The first one names each row. */
  columns: DataTableColumn<T>[];
  /**
   * Each row's stable id: a field name, or a function such as `(row) => row.sku`. Rows with an `id` are keyed by it; for
   * any other rows it is required, or ticking one row would tick them all.
   */
  rowKey?: keyof T | ((row: T) => string);
  /** Names the table and its scroll region for screen readers, e.g. "Invoices". */
  label: string;
  /** The sort, e.g. `{ key: "amount", direction: "desc" }`, or null for the rows' own order. */
  sort?: DataTableSort | null;
  defaultSort?: DataTableSort | null;
  onSortChange?: (sort: DataTableSort | null) => void;
  /** The rows arrive sorted (by your server, or before you slice a page): the table shows the sort but keeps their order. */
  manualSort?: boolean;
  /** Adds a checkbox column with select all. Shift-click a box to select a range. */
  selectable?: boolean;
  /** Ids of the selected rows. Ids not on the current page are kept. */
  selected?: string[];
  defaultSelected?: string[];
  onSelectedChange?: (ids: string[]) => void;
  /** Called when a row is clicked, or its first cell gets Enter or Space. Makes each row's first cell a button. */
  onRowActivate?: (row: T) => void;
  /** Comfortable rows are 48 px; compact 36 px. */
  density?: DataTableDensity;
  /** Card draws the table on its own panel; plain draws no frame, for a table inside a card or block. */
  variant?: DataTableVariant;
  /** Caps the height (px or a CSS length); the body scrolls under the sticky header. */
  maxHeight?: number | string;
  /** The narrowest the table gets before it scrolls sideways, in px. */
  minWidth?: number;
  /** Shows placeholder rows while the rows load. */
  loading?: boolean;
  /** How many placeholder rows to show. */
  loadingRows?: number;
  /** Shown when there are no rows, e.g. `<EmptyState variant="no-results" title="No invoices match" />`. */
  empty?: ReactNode;
  /** The rows failed to load: true or a message shows an error, announced, in their place; or your own node, e.g. `<EmptyState variant="error">` with a retry. */
  error?: ReactNode;
  /** Under the table, e.g. a `<Pagination>`. */
  footer?: ReactNode;
  /** BCP 47 locale for numbers the table formats itself, e.g. "de-DE". */
  locale?: string;
  /** Replace any built-in string, e.g. for another language. */
  labels?: Partial<DataTableLabels>;
  className?: string;
}

const ALIGN: Record<DataTableAlign, string> = { start: "text-start", center: "text-center", end: "text-end" };
const JUSTIFY: Record<DataTableAlign, string> = { start: "justify-start", center: "justify-center", end: "justify-end" };
const DENSITY: Record<DataTableDensity, { row: string; head: string }> = {
  comfortable: { row: "h-12", head: "h-10" },
  compact: { row: "h-9", head: "h-9" },
};
const INTERACTIVE = "a, button, input, label, select, textarea, summary, [role='button'], [role='checkbox'], [role='link'], [contenteditable='true']";
// Skeleton bars of varied widths read like text and match on the server and the client.
const BARS = ["62%", "48%", "74%", "55%", "68%", "44%"];

/** The value at a column's key, read off any row shape. */
export function dataTableValue<T>(row: T, key: string): unknown {
  return (row as Record<string, unknown> | null)?.[key];
}

/** A cell as plain text, for search and CSV: the column's `text`, else its value at `key`. */
export function dataTableCellText<T, C>(column: DataTableColumn<T, C>, row: T): string {
  if (column.text) return column.text(row);
  const value = dataTableValue(row, column.key);
  return value === null || value === undefined ? "" : value instanceof Date ? value.toISOString() : String(value);
}

/** Sorts rows the way the table does, e.g. to sort every row before you slice out one page for `manualSort`. */
export function sortDataTableRows<T, C>(rows: readonly T[], columns: readonly DataTableColumn<T, C>[], sort: DataTableSort | null | undefined): T[] {
  const column = sort ? columns.find((c) => c.key === sort.key) : undefined;
  if (!sort || !column) return [...rows];
  return sortRowsBy(rows, (row) => (column.sortValue ? column.sortValue(row) : dataTableValue(row, column.key)), sort.direction);
}

/** The arrow beside a sortable header: a faint double arrow on hover, then up or down once the column sorts. */
function SortGlyph({ direction, reduce }: { direction: DataTableSortDirection | null; reduce: boolean }) {
  return (
    <span aria-hidden className="relative grid size-4 shrink-0 place-items-center">
      <ChevronsUpDown size={14} strokeWidth={1.75} className={`absolute text-ink-faint transition-opacity ${direction ? "opacity-0" : "opacity-0 group-hover/sort:opacity-100 group-focus-visible/sort:opacity-100"}`} />
      <motion.span
        className="absolute grid place-items-center text-ink"
        initial={false}
        animate={{ opacity: direction ? 1 : 0, rotate: direction === "desc" ? 180 : 0, scale: direction || reduce ? 1 : 0.6 }}
        transition={reduce ? { duration: 0 } : springs.snap}
      >
        <ArrowUp size={14} strokeWidth={2} />
      </motion.span>
    </span>
  );
}

export function DataTable<T extends TableRowWithId>(props: DataTableProps<T>): ReactNode;
export function DataTable<T>(props: DataTableProps<T> & { rowKey: keyof T | ((row: T) => string) }): ReactNode;
/** A table of records to read, sort and select: one page at a time, with a sticky header and a footer for paging. */
export function DataTable<T>({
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
  onRowActivate,
  density = "comfortable",
  variant = "card",
  maxHeight,
  minWidth = 560,
  loading = false,
  loadingRows = 5,
  empty,
  error,
  footer,
  locale = "en-US",
  labels,
  className = "",
  ref,
  ...rest
}: DataTableProps<T>) {
  const text = { ...dataTableLabels, ...labels };
  const uid = useId();
  const captionId = `${uid}-caption`;
  const reduce = useReduceMotion();
  const scroller = useRef<HTMLDivElement>(null);
  const overflows = useScrollOverflow(scroller);
  // Which sides still have columns out of view; a soft fade marks each, so a narrow table shows that it scrolls.
  const [edges, setEdges] = useState({ start: false, end: false, stuck: 0 });
  const measureEdges = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    const left = Math.abs(el.scrollLeft); // negative in right-to-left layouts
    const start = left > 1;
    const end = el.scrollWidth - el.clientWidth - left > 1;
    // The first column stays put while the rest scrolls sideways; the start shadow sits on its edge.
    const pinned = el.querySelector<HTMLElement>("thead th[data-pinned-last]");
    let stuck = 0;
    if (pinned) {
      const box = el.getBoundingClientRect();
      const cell = pinned.getBoundingClientRect();
      stuck = Math.round(getComputedStyle(el).direction === "rtl" ? box.right - cell.left : cell.right - box.left);
    }
    setEdges((prev) => (prev.start === start && prev.end === end && prev.stuck === stuck ? prev : { start, end, stuck }));
  }, []);
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measureEdges);
    observer.observe(el);
    return () => observer.disconnect();
  }, [measureEdges]);
  const anchor = useRef<string | null>(null);
  const shift = useRef(false);
  const [width, setWidth] = useState(0);
  useLayoutEffect(measureEdges, [measureEdges, overflows, rows, width]);
  const [said, setSaid] = useState("");
  const [sort, setSort] = useControllableState<DataTableSort | null>(sortProp, defaultSort, onSortChange);
  const [selectedList, setSelectedList] = useControllableState<string[]>(selectedProp, defaultSelected, onSelectedChange);
  const selection = useMemo(() => new Set(selectedList), [selectedList]);
  const nf = useMemo(() => new Intl.NumberFormat(locale), [locale]);

  // Columns with `hideBelow` drop out on a narrow table. Until the width is known (or in a test DOM) all show.
  const root = useRef<HTMLDivElement | null>(null);
  const responsive = columns.some((c) => c.hideBelow);
  useLayoutEffect(() => {
    const node = root.current;
    if (!node || !responsive || typeof ResizeObserver === "undefined") return;
    setWidth(node.offsetWidth);
    const observer = new ResizeObserver(() => setWidth(node.offsetWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, [responsive]);
  const setRoot = (node: HTMLDivElement | null) => {
    root.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  };
  const shown = columns.filter((c) => !c.hideBelow || !width || width >= c.hideBelow);

  const sorted = useMemo(() => (manualSort ? rows : sortDataTableRows(rows, columns, sort)), [rows, columns, sort, manualSort]);
  // Keyed by each row's place in `rows`, so a row without a key of its own keeps it when the sort changes.
  const keyMap = useMemo(() => new Map(rows.map((row, index) => [row, tableRowKey(row, index, rowKey)])), [rows, rowKey]);
  const keys = sorted.map((row, index) => keyMap.get(row) ?? `#${index}`);
  const keySet = new Set(keys);
  const order = keys.join("\u0000");
  const onPage = keys.filter((k) => selection.has(k)).length;
  const allOn = keys.length > 0 && onPage === keys.length;

  const say = (line: string) => setSaid((prev) => line + (prev.endsWith(" ") ? "" : " "));

  const sortBy = (column: DataTableColumn<T>) => {
    const next = nextSort(sort, column.key);
    setSort(next);
    say(next ? fill(text.sorted, { column: column.header, direction: next.direction === "asc" ? text.ascending : text.descending }) : text.unsorted);
  };

  // Rows on other pages keep their selection; this page's rows follow `on`.
  const commit = (on: Set<string>) => {
    const next = [...selectedList.filter((k) => !keySet.has(k)), ...keys.filter((k) => on.has(k))];
    setSelectedList(next);
    const count = keys.filter((k) => on.has(k)).length;
    say(count ? fill(text.selected, { count: nf.format(count), total: nf.format(keys.length) }) : text.cleared);
  };
  const toggleRow = (key: string, extend: boolean) => {
    const on = new Set(selection);
    const checked = !selection.has(key);
    const from = extend && anchor.current ? keys.indexOf(anchor.current) : -1;
    const to = keys.indexOf(key);
    for (const k of from < 0 ? [key] : keys.slice(Math.min(from, to), Math.max(from, to) + 1)) {
      if (checked) on.add(k);
      else on.delete(k);
    }
    anchor.current = key;
    commit(on);
  };
  const toggleAll = () => commit(allOn ? new Set() : new Set(keys));

  const onRowClick = (e: MouseEvent<HTMLTableRowElement>, row: T, key: string) => {
    // Controls inside the row keep their own clicks, and a drag that selects text is not a click.
    if ((e.target as HTMLElement).closest(INTERACTIVE) || window.getSelection()?.toString()) return;
    if (onRowActivate) onRowActivate(row);
    else if (selectable) {
      toggleRow(key, e.shiftKey);
      (e.currentTarget.querySelector("input[type='checkbox']") as HTMLInputElement | null)?.focus({ preventScroll: true });
    }
  };

  // Arrows walk the header controls (left and right) and each column of row controls (up and down).
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (e.key === "Escape" && selectable && onPage > 0 && target.closest("[data-nav]")) {
      e.preventDefault();
      e.stopPropagation();
      commit(new Set());
      return;
    }
    const nav = target.dataset.nav;
    if (!nav || e.altKey || e.ctrlKey || e.metaKey) return;
    const list = (name: string) => Array.from(e.currentTarget.querySelectorAll<HTMLElement>(`[data-nav="${name}"]`));
    const items = list(nav);
    const at = items.indexOf(target);
    let next: HTMLElement | undefined;
    // Right to left, the row runs the other way and so do the horizontal arrows.
    const forward = getComputedStyle(e.currentTarget).direction === "rtl" ? "ArrowLeft" : "ArrowRight";
    if (nav === "head") {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") next = items[at + (e.key === forward ? 1 : -1)];
      else if (e.key === "Home") next = items[0];
      else if (e.key === "End") next = items[items.length - 1];
      else if (e.key === "ArrowDown") next = list(target.dataset.below ?? "")[0];
    } else {
      if (e.key === "ArrowDown") next = items[at + 1];
      else if (e.key === "ArrowUp") next = at === 0 ? list("head").find((h) => h.dataset.below === nav) : items[at - 1];
      else if (e.key === "Home") next = items[0];
      else if (e.key === "End") next = items[items.length - 1];
      else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        const row = target.closest("tr");
        const inRow = Array.from(row?.querySelectorAll<HTMLElement>("[data-nav]") ?? []);
        next = inRow[inRow.indexOf(target) + (e.key === forward ? 1 : -1)];
      }
    }
    if (!next) return;
    e.preventDefault();
    next.focus();
  };

  const d = DENSITY[density];
  const alignOf = (c: DataTableColumn<T>): DataTableAlign => c.align ?? (c.numeric ? "end" : "start");
  const span = shown.length + (selectable ? 1 : 0);
  const frame = variant === "card" ? "rounded-panel bg-panel shadow-resting" : "";
  // The scroll region and its edge fades share the card's top corners (all four without a footer).
  const round = variant === "card" ? (footer ? "rounded-t-panel" : "rounded-panel") : "";
  const ringOffset = "focus-visible:ring-offset-2 focus-visible:ring-offset-panel";
  const cellPad = (i: number) => (i === 0 && selectable ? "ps-2 pe-4" : "px-4");
  const firstSortable = shown.findIndex((c) => c.sortable);

  const renderValue = (column: DataTableColumn<T>, row: T, index: number, isSelected: boolean): ReactNode => {
    if (column.cell) return column.cell(row, { index, selected: isSelected });
    const value = dataTableValue(row, column.key);
    if (value === null || value === undefined || value === "") return <span className="text-ink-faint">–</span>;
    if (typeof value === "number") return nf.format(value);
    if (value instanceof Date) return value.toLocaleDateString(locale);
    return String(value);
  };

  return (
    <div
      ref={setRoot}
      {...rest}
      onKeyDown={(e) => {
        onKeyDown(e);
        rest.onKeyDown?.(e);
      }}
      className={`@container relative min-w-0 text-ink ${frame} ${className}`}
    >
      <div className={`relative overflow-hidden ${round}`}>
        {/* The region is named by the caption and takes focus only while it scrolls, so keyboard users can scroll it. */}
        <div
          ref={scroller}
          onScroll={measureEdges}
          role="region"
          aria-labelledby={captionId}
          tabIndex={overflows ? 0 : undefined}
          style={{ maxHeight }}
          className={`relative overflow-auto overscroll-x-contain outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal ${round}`}
        >
          <table aria-busy={loading || undefined} style={{ minWidth }} className="w-full border-separate border-spacing-0 text-start text-label leading-5">
            <caption id={captionId} className="sr-only">
              {label}
            </caption>
            <colgroup>
              {selectable && <col style={{ width: 44 }} />}
              {shown.map((c) => (
                <col key={c.key} style={{ width: c.width }} />
              ))}
            </colgroup>
            <thead>
              <tr>
                {selectable && (
                  <th scope="col" className={`sticky start-0 top-0 z-20 border-b border-line bg-panel ps-4 ${d.head}`}>
                    <Checkbox
                      size="sm"
                      aria-label={text.selectAll}
                      data-nav="head"
                      data-below="select"
                      checked={allOn ? true : onPage > 0 ? "mixed" : false}
                      disabled={loading || keys.length === 0}
                      onCheckedChange={toggleAll}
                      className="align-middle"
                    />
                  </th>
                )}
                {shown.map((c, i) => {
                  const active = sort?.key === c.key ? sort.direction : null;
                  const align = alignOf(c);
                  return (
                    <th
                      key={c.key}
                      scope="col"
                      aria-sort={active ? sortWord(active) : undefined}
                      data-pinned-last={i === 0 ? "" : undefined}
                      style={i === 0 ? { insetInlineStart: selectable ? 44 : 0 } : undefined}
                      className={`sticky top-0 ${i === 0 ? "z-20" : "z-10"} whitespace-nowrap border-b border-line bg-panel text-caption font-medium leading-4 ${active ? "text-ink" : "text-ink-muted"} ${ALIGN[align]} ${d.head} ${
                        c.sortable ? (i === 0 && selectable ? "ps-0 pe-2" : "px-2") : cellPad(i)
                      }`}
                    >
                      {c.sortable ? (
                        <button
                          type="button"
                          data-nav="head"
                          data-below={i === firstSortable && onRowActivate && !selectable ? "open" : undefined}
                          onClick={() => sortBy(c)}
                          className={`group/sort inline-flex h-7 max-w-full items-center gap-1.5 rounded-control-xs px-2 font-medium outline-none transition-colors hover:bg-tint hover:text-ink focus-visible:ring-2 focus-visible:ring-signal ${ringOffset} ${
                            align === "end" ? "flex-row-reverse" : ""
                          } ${c.hideHeader ? "sr-only" : ""}`}
                        >
                          <span className="truncate">{c.header}</span>
                          <SortGlyph direction={active} reduce={reduce} />
                        </button>
                      ) : (
                        <span className={c.hideHeader ? "sr-only" : ""}>{c.header}</span>
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: Math.max(1, loadingRows) }, (_, r) => (
                  <tr key={`loading-${r}`} aria-hidden>
                    {selectable && <td className={`border-b border-line ps-4 ${d.row}`} />}
                    {shown.map((c, i) => (
                      <td key={c.key} className={`border-b border-line ${cellPad(i)} ${d.row}`}>
                        <Skeleton width={alignOf(c) === "end" ? "48%" : BARS[(r + i) % BARS.length]} height={10} delay={r * 0.08} className={alignOf(c) === "end" ? "ms-auto" : ""} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : error ? (
                <tr>
                  <td colSpan={span} className="px-4 py-10">
                    <div className="flex justify-center">
                      {isValidElement(error) ? error : <EmptyState variant="error" size="sm" title={typeof error === "string" ? error : text.error} />}
                    </div>
                  </td>
                </tr>
              ) : sorted.length === 0 ? (
                <tr>
                  <td colSpan={span} className="px-4 py-10">
                    <div className="flex justify-center">{empty ?? <EmptyState variant="no-results" size="sm" title={text.empty} />}</div>
                  </td>
                </tr>
              ) : (
                sorted.map((row, index) => {
                  const key = keys[index];
                  const isSelected = selectable && selection.has(key);
                  const last = index === sorted.length - 1;
                  const line = last && !footer ? "" : "border-b border-line";
                  const clickable = Boolean(onRowActivate) || selectable;
                  return (
                    <motion.tr
                      key={key}
                      layout={reduce ? false : "position"}
                      layoutDependency={order}
                      transition={springs.glide}
                      data-selected={isSelected || undefined}
                      onClick={(e) => onRowClick(e, row, key)}
                      onMouseDown={(e) => {
                        // Shift-click picks a range; keep the browser from selecting text across the rows.
                        if (selectable && e.shiftKey) e.preventDefault();
                      }}
                      className={`transition-colors ${isSelected ? "bg-signal-wash" : `bg-panel ${clickable ? "hover:bg-inset" : ""}`} ${clickable ? "cursor-pointer" : ""}`}
                    >
                      {selectable && (
                        <td className={`sticky start-0 z-[1] bg-inherit ${line} ps-4 ${d.row}`}>
                          <Checkbox
                            size="sm"
                            aria-label={fill(text.selectRow, { row: dataTableCellText(columns[0], row) || key })}
                            data-nav="select"
                            checked={isSelected}
                            onClick={(e) => {
                              shift.current = e.shiftKey;
                            }}
                            onCheckedChange={() => {
                              toggleRow(key, shift.current);
                              shift.current = false;
                            }}
                            className="align-middle"
                          />
                        </td>
                      )}
                      {shown.map((c, i) => {
                        const align = alignOf(c);
                        const content = renderValue(c, row, index, isSelected);
                        const cls = `${line} ${cellPad(i)} ${d.row} ${ALIGN[align]} ${c.numeric ? "whitespace-nowrap tabular-nums" : "[overflow-wrap:anywhere]"} ${
                          i === 0 ? "font-medium text-ink" : "text-ink"
                        }`;
                        if (i > 0) return <td key={c.key} className={cls}>{content}</td>;
                        return (
                          <th key={c.key} scope="row" style={{ insetInlineStart: selectable ? 44 : 0 }} className={`sticky z-[1] bg-inherit ${cls}`}>
                            {onRowActivate ? (
                              <button
                                type="button"
                                data-nav="open"
                                onClick={() => onRowActivate(row)}
                                className={`-mx-1.5 inline-flex max-w-[calc(100%+12px)] items-center gap-2 rounded-control-xs px-1.5 py-1 text-start font-medium outline-none focus-visible:ring-2 focus-visible:ring-signal ${ringOffset} ${JUSTIFY[align]}`}
                              >
                                {content}
                              </button>
                            ) : (
                              content
                            )}
                          </th>
                        );
                      })}
                    </motion.tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <span
          aria-hidden
          style={{ insetInlineStart: edges.stuck }}
          className={`pointer-events-none absolute inset-y-0 w-8 bg-linear-to-r from-panel to-transparent transition-opacity duration-200 rtl:bg-linear-to-l ${edges.start ? "opacity-100" : "opacity-0"}`}
        />
        <span
          aria-hidden
          className={`pointer-events-none absolute inset-y-0 end-0 w-8 bg-linear-to-l from-panel to-transparent transition-opacity duration-200 rtl:bg-linear-to-r ${edges.end ? "opacity-100" : "opacity-0"}`}
        />
      </div>
      {footer && <div className="border-t border-line px-4 py-3">{footer}</div>}
      <span role="status" aria-live="polite" className="sr-only">
        {loading ? fill(text.loading, { label }) : said}
      </span>
    </div>
  );
}
