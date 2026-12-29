/*!
 * Kiln · Porcelain · Tree table
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/tree-table/tree-table.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: token utilities instead of the CSS module; Data table's column model and sort; Kiln's Checkbox,
 * IconButton and EmptyState; density and a card or plain frame; springs from Kiln's motion tokens. Children load up
 * front (Arc's lazy loading is left out). Fixed: select all is reachable with Tab, aria-sort sits on the sorted
 * column only, and the scroll region is labelled and takes focus while it scrolls.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { isValidElement, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUp, ChevronRight, ChevronsDownUp, ChevronsUpDown } from "lucide-react";
import { fillLabel } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { nextSort, sortRowsBy, sortWord, useScrollOverflow } from "../../../../core/tables.js";
import { useControllableState } from "../../../../core/state.js";
import { IconButton } from "../actions/icon-button.js";
import { Checkbox } from "../choice/checkbox.js";
import { EmptyState } from "../feedback/empty-state.js";
import { dataTableCellText, dataTableValue, type DataTableAlign, type DataTableColumn, type DataTableDensity, type DataTableSort, type DataTableVariant } from "./data-table.js";

/** One row, holding its fields in `data` and any rows nested under it. */
export interface TreeTableRow<T> {
  /** A stable id, unique across the whole tree, e.g. "src/app". */
  id: string;
  /** The row's fields, which the columns read. */
  data: T;
  /** Rows nested under this one. A row with children expands and collapses. */
  children?: TreeTableRow<T>[];
}

/** What a cell renderer gets besides the row's data. */
export interface TreeTableCellContext<T> {
  /** The row being drawn. */
  row: TreeTableRow<T>;
  /** 1 for top-level rows. */
  depth: number;
  /** The row is open. */
  expanded: boolean;
  /** The row is selected. */
  selected: boolean;
}

/** Data table's column model, with the tree's cell context. The first column holds the tree. */
export type TreeTableColumn<T> = DataTableColumn<T, TreeTableCellContext<T>>;

/** Every string the tree shows or announces. `{row}`, `{count}` and the rest are filled in. */
export const treeTableLabels = {
  selectAll: "Select all rows",
  selectRow: "Select {row}",
  selected: "{count} selected",
  allSelected: "All rows selected",
  cleared: "Selection cleared",
  expandAll: "Expand all rows",
  collapseAll: "Collapse all rows",
  expandedAll: "Expanded all rows",
  collapsedAll: "Collapsed all rows",
  sorted: "Sorted by {column}, {direction}",
  ascending: "ascending",
  descending: "descending",
  unsorted: "Sort cleared",
  empty: "Nothing to show",
  error: "Couldn’t load the rows",
};

export type TreeTableLabels = typeof treeTableLabels;

export interface TreeTableProps<T> extends Omit<ComponentProps<"div">, "children"> {
  /** The top-level rows; each may nest more under `children`. */
  rows: TreeTableRow<T>[];
  /** The columns, left to right. The first one holds the tree and names each row. */
  columns: TreeTableColumn<T>[];
  /** Names the tree grid for screen readers, e.g. "Project files". */
  label: string;
  /** Ids of the open rows. */
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: (ids: string[]) => void;
  /** Adds checkboxes. Checking a parent checks everything under it; a parent with some rows checked shows a dash. */
  selectable?: boolean;
  /** Ids of the selected rows, parents included once all their rows are. */
  selected?: string[];
  defaultSelected?: string[];
  onSelectedChange?: (ids: string[]) => void;
  /** The sort. Rows sort among their siblings, so the hierarchy stays intact. */
  sort?: DataTableSort | null;
  defaultSort?: DataTableSort | null;
  onSortChange?: (sort: DataTableSort | null) => void;
  /** Called when a row without children is clicked or gets Enter. Rows with children open and close instead. */
  onRowActivate?: (row: TreeTableRow<T>) => void;
  /** Comfortable rows are 44 px; compact 36 px. */
  density?: DataTableDensity;
  /** Card draws the tree on its own panel; plain draws no frame, for a tree inside a card or block. */
  variant?: DataTableVariant;
  /** Caps the height (px or a CSS length); the body scrolls under the sticky header. */
  maxHeight?: number | string;
  /** The narrowest the grid gets before it scrolls sideways, in px. */
  minWidth?: number;
  /** Lines down from each open row to its children. */
  guides?: boolean;
  /** Shown when there are no rows. */
  empty?: ReactNode;
  /** The rows failed to load: true or a message shows an error, announced, in their place; or your own node, e.g. `<EmptyState variant="error">` with a retry. */
  error?: ReactNode;
  /** BCP 47 locale for numbers the table formats itself. */
  locale?: string;
  /** Replace any built-in string, e.g. for another language. */
  labels?: Partial<TreeTableLabels>;
  className?: string;
}

type Line<T> = {
  row: TreeTableRow<T>;
  depth: number;
  parent: string | null;
  ancestors: string[];
  position: number;
  size: number;
  expandable: boolean;
  expanded: boolean;
};

const INDENT = 20;
const CHEVRON = 24;
const HEIGHT: Record<DataTableDensity, number> = { comfortable: 44, compact: 36 };
const JUSTIFY: Record<DataTableAlign, string> = { start: "justify-start text-start", center: "justify-center text-center", end: "justify-end text-end" };

const track = (width: number | string | undefined) => (width === undefined ? "minmax(0, 1fr)" : typeof width === "number" ? `${width}px` : width);

export function TreeTable<T>({
  rows,
  columns,
  label,
  expanded: expandedProp,
  defaultExpanded = [],
  onExpandedChange,
  selectable = false,
  selected: selectedProp,
  defaultSelected = [],
  onSelectedChange,
  sort: sortProp,
  defaultSort = null,
  onSortChange,
  onRowActivate,
  density = "comfortable",
  variant = "card",
  maxHeight,
  minWidth = 560,
  guides = true,
  empty,
  error,
  locale = "en-US",
  labels,
  className = "",
  ref,
  ...rest
}: TreeTableProps<T>) {
  const cardSkin = useSkin("card", variant === "card" ? "raised" : "plain");
  const text = { ...treeTableLabels, ...labels };
  const uid = useId();
  const labelId = `${uid}-label`;
  const reduce = useReduceMotion();
  const root = useRef<HTMLDivElement | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const overflows = useScrollOverflow(scroller);
  const rowEls = useRef(new Map<string, HTMLDivElement>());
  const [expandedList, setExpandedList] = useControllableState(expandedProp, defaultExpanded, onExpandedChange);
  const [selectedList, setSelectedList] = useControllableState(selectedProp, defaultSelected, onSelectedChange);
  const [sort, setSort] = useControllableState<DataTableSort | null>(sortProp, defaultSort, onSortChange);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [width, setWidth] = useState(0);
  const [said, setSaid] = useState("");
  const open = useMemo(() => new Set(expandedList), [expandedList]);
  const selected = useMemo(() => new Set(selectedList), [selectedList]);
  const nf = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const say = (line: string) => setSaid((prev) => line + (prev.endsWith(" ") ? "" : " "));
  const rowHeight = HEIGHT[density];

  const responsive = columns.some((c) => c.hideBelow);
  useLayoutEffect(() => {
    const node = root.current;
    if (!node || !responsive || typeof ResizeObserver === "undefined") return;
    setWidth(node.offsetWidth);
    const observer = new ResizeObserver(() => setWidth(node.offsetWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, [responsive]);
  const shown = columns.filter((c, i) => i === 0 || !c.hideBelow || !width || width >= c.hideBelow);
  const [treeColumn, ...restColumns] = shown;
  const template = [selectable ? "44px" : "", ...shown.map((c) => track(c.width))].filter(Boolean).join(" ");

  // Siblings sort inside their parent, so a sorted tree still reads top down.
  const sortColumn = sort ? columns.find((c) => c.key === sort.key) : undefined;
  const ordered = (list: TreeTableRow<T>[]) =>
    sort && sortColumn ? sortRowsBy(list, (r) => (sortColumn.sortValue ? sortColumn.sortValue(r.data) : dataTableValue(r.data, sortColumn.key)), sort.direction) : list;

  // Every row in view, top to bottom.
  const lines: Line<T>[] = [];
  const walk = (list: TreeTableRow<T>[], depth: number, parent: string | null, ancestors: string[]) => {
    const sorted = ordered(list);
    sorted.forEach((row, i) => {
      const expandable = !!row.children?.length;
      const isOpen = expandable && open.has(row.id);
      lines.push({ row, depth, parent, ancestors, position: i + 1, size: sorted.length, expandable, expanded: isOpen });
      if (isOpen) walk(row.children ?? [], depth + 1, row.id, [...ancestors, row.id]);
    });
  };
  walk(rows, 1, null, []);
  const byId = new Map(lines.map((l) => [l.row.id, l]));

  // The whole tree, for cascading checks and for focus that has to climb out of a closed branch.
  const index = useMemo(() => {
    const parent = new Map<string, string | null>();
    const children = new Map<string, string[]>();
    const all: string[] = [];
    const visit = (list: TreeTableRow<T>[], p: string | null) =>
      list.forEach((row) => {
        parent.set(row.id, p);
        all.push(row.id);
        if (row.children?.length) {
          children.set(row.id, row.children.map((c) => c.id));
          visit(row.children, row.id);
        }
      });
    visit(rows, null);
    return { parent, children, all };
  }, [rows]);

  // A parent is checked when all its rows are, and mixed when only some are.
  const mixed = useMemo(() => {
    const some = new Set<string>();
    const visit = (id: string): boolean => {
      let any = selected.has(id);
      for (const kid of index.children.get(id) ?? []) if (visit(kid)) any = true;
      if (any && !selected.has(id)) some.add(id);
      return any;
    };
    rows.forEach((row) => visit(row.id));
    return some;
  }, [index, rows, selected]);

  const normalize = (next: Set<string>) => {
    const settle = (id: string): boolean => {
      const kids = index.children.get(id);
      if (!kids) return next.has(id);
      const states = kids.map(settle);
      if (states.every(Boolean)) next.add(id);
      else next.delete(id);
      return next.has(id);
    };
    rows.forEach((row) => settle(row.id));
    return next;
  };
  const descendants = (id: string): string[] => (index.children.get(id) ?? []).flatMap((kid) => [kid, ...descendants(kid)]);
  const toggleSelect = (id: string) => {
    const on = !selected.has(id);
    const next = new Set(selected);
    for (const member of [id, ...descendants(id)]) {
      if (on) next.add(member);
      else next.delete(member);
    }
    const list = [...normalize(next)];
    setSelectedList(list);
    say(list.length ? fillLabel(text.selected, { count: nf.format(list.length) }) : text.cleared);
  };
  const allOn = rows.length > 0 && rows.every((row) => selected.has(row.id));
  const someOn = !allOn && index.all.some((id) => selected.has(id));
  const toggleAll = () => {
    setSelectedList(allOn ? [] : [...normalize(new Set(index.all))]);
    say(allOn ? text.cleared : text.allSelected);
  };

  const setOpen = (id: string, to: boolean) => {
    if (to === open.has(id)) return;
    setExpandedList(to ? [...expandedList, id] : expandedList.filter((x) => x !== id));
  };
  const expandable = index.all.filter((id) => index.children.has(id));
  const everyOpen = expandable.length > 0 && expandable.every((id) => open.has(id));
  const toggleEverything = () => {
    setExpandedList(everyOpen ? [] : [...new Set([...expandedList, ...expandable])]);
    say(everyOpen ? text.collapsedAll : text.expandedAll);
  };
  const sortBy = (column: TreeTableColumn<T>) => {
    const next = nextSort(sort, column.key);
    setSort(next);
    say(next ? fillLabel(text.sorted, { column: column.header, direction: next.direction === "asc" ? text.ascending : text.descending }) : text.unsorted);
  };

  // One row is in the Tab order: the last focused, else the nearest open ancestor of it, else the first.
  const current = focusId && byId.has(focusId) ? focusId : null;
  let fallback: string | null = null;
  if (focusId && !current) {
    let id: string | null | undefined = focusId;
    while (id && !byId.has(id)) id = index.parent.get(id);
    fallback = id ?? null;
  }
  const tabId = current ?? fallback ?? lines[0]?.row.id ?? null;
  // Focus inside a branch that closes climbs to the row that closed it.
  useEffect(() => {
    if (!fallback || !root.current?.contains(document.activeElement)) return;
    setFocusId(fallback);
    rowEls.current.get(fallback)?.focus({ preventScroll: true });
  }, [fallback]);

  const focusRow = (id: string | undefined) => {
    if (!id) return;
    setFocusId(id);
    const el = rowEls.current.get(id);
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: "nearest" });
  };

  const activate = (line: Line<T>) => {
    if (line.expandable) setOpen(line.row.id, !line.expanded);
    else onRowActivate?.(line.row);
  };

  // The treegrid keys from the WAI-ARIA pattern, with rows (not cells) taking focus.
  const onRowKey = (e: KeyboardEvent<HTMLDivElement>, line: Line<T>) => {
    if (e.target !== e.currentTarget || e.altKey) return;
    const at = lines.indexOf(line);
    const go = (to: number) => {
      e.preventDefault();
      focusRow(lines[Math.max(0, Math.min(lines.length - 1, to))]?.row.id);
    };
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "a" && selectable) {
      e.preventDefault();
      toggleAll();
      return;
    }
    if (e.metaKey || e.ctrlKey) return;
    // Right to left, the tree opens towards the left arrow.
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const key = rtl && e.key === "ArrowRight" ? "ArrowLeft" : rtl && e.key === "ArrowLeft" ? "ArrowRight" : e.key;
    switch (key) {
      case "ArrowDown":
        return go(at + 1);
      case "ArrowUp":
        return go(at - 1);
      case "Home":
        return go(0);
      case "End":
        return go(lines.length - 1);
      case "PageDown":
        return go(at + 10);
      case "PageUp":
        return go(at - 10);
      case "ArrowRight":
        e.preventDefault();
        if (line.expandable && !line.expanded) setOpen(line.row.id, true);
        else if (line.expanded) focusRow(lines[at + 1]?.parent === line.row.id ? lines[at + 1].row.id : undefined);
        return;
      case "ArrowLeft":
        e.preventDefault();
        if (line.expanded) setOpen(line.row.id, false);
        else if (line.parent) focusRow(line.parent);
        return;
      case "*": {
        // Opens every row at this level.
        e.preventDefault();
        const siblings = lines.filter((l) => l.parent === line.parent && l.expandable).map((l) => l.row.id);
        setExpandedList([...new Set([...expandedList, ...siblings])]);
        return;
      }
      case " ":
        if (!selectable) return;
        e.preventDefault();
        toggleSelect(line.row.id);
        return;
      case "Enter":
        e.preventDefault();
        activate(line);
        return;
    }
  };

  // The branch around the row under the pointer or focus darkens its guide, so a deep row shows where it belongs.
  const lit = hoverId ?? current;
  const litBranch = lit ? (byId.get(lit)?.expanded ? lit : byId.get(lit)?.parent) : null;
  const sortKey = sort ? `${sort.key}:${sort.direction}` : "none";
  const alignOf = (c: TreeTableColumn<T>): DataTableAlign => c.align ?? (c.numeric ? "end" : "start");
  const frame = variant === "card" ? "rounded-panel bg-panel shadow-resting" : "";
  const fade = reduce ? { duration: 0.12 } : { height: springs.glide, opacity: { duration: 0.18 } };

  const renderValue = (c: TreeTableColumn<T>, line: Line<T>, isSelected: boolean): ReactNode => {
    const context: TreeTableCellContext<T> = { row: line.row, depth: line.depth, expanded: line.expanded, selected: isSelected };
    if (c.cell) return c.cell(line.row.data, context);
    const value = dataTableValue(line.row.data, c.key);
    if (value === null || value === undefined || value === "") return <span className="text-ink-faint">–</span>;
    return typeof value === "number" ? nf.format(value) : String(value);
  };

  const header = (c: TreeTableColumn<T>, i: number) => {
    const active = sort?.key === c.key ? sort.direction : null;
    const align = alignOf(c);
    return (
      <div
        key={c.key}
        role="columnheader"
        aria-sort={active ? sortWord(active) : undefined}
        className={`flex h-10 min-w-0 items-center gap-1 text-caption font-medium leading-4 ${active ? "text-ink" : "text-ink-muted"} ${JUSTIFY[align]} ${i === 0 ? "ps-2 pe-3" : "px-2"}`}
      >
        {i === 0 &&
          (expandable.length > 0 ? (
            <IconButton size="xs" shape="square" aria-label={everyOpen ? text.collapseAll : text.expandAll} onClick={toggleEverything} className="-my-1 shrink-0">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={everyOpen ? "in" : "out"}
                  className="grid place-items-center"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.7, rotate: everyOpen ? -90 : 90 }}
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.7, rotate: everyOpen ? 90 : -90 }}
                  transition={reduce ? { duration: 0.1 } : springs.snap}
                >
                  {everyOpen ? <ChevronsDownUp aria-hidden strokeWidth={1.75} /> : <ChevronsUpDown aria-hidden strokeWidth={1.75} />}
                </motion.span>
              </AnimatePresence>
            </IconButton>
          ) : (
            <span aria-hidden className="w-7 shrink-0" />
          ))}
        {c.sortable ? (
          <button
            type="button"
            onClick={() => sortBy(c)}
            className={`group/sort inline-flex h-7 min-w-0 items-center gap-1.5 rounded-control-xs px-2 font-medium outline-none transition-colors hover:bg-tint hover:text-ink focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel ${
              align === "end" ? "flex-row-reverse" : ""
            } ${c.hideHeader ? "sr-only" : ""}`}
          >
            <span className="truncate">{c.header}</span>
            <span aria-hidden className="relative grid size-4 shrink-0 place-items-center">
              <ChevronsUpDown size={14} strokeWidth={1.75} className={`absolute text-ink-faint transition-opacity ${active ? "opacity-0" : "opacity-0 group-hover/sort:opacity-100 group-focus-visible/sort:opacity-100"}`} />
              <motion.span
                className="absolute grid place-items-center text-ink"
                initial={false}
                animate={{ opacity: active ? 1 : 0, rotate: active === "desc" ? 180 : 0 }}
                transition={reduce ? { duration: 0 } : springs.snap}
              >
                <ArrowUp size={14} strokeWidth={2} />
              </motion.span>
            </span>
          </button>
        ) : (
          <span className={`truncate px-2 ${c.hideHeader ? "sr-only" : ""}`}>{c.header}</span>
        )}
      </div>
    );
  };

  return (
    <div
      {...cardSkin?.host}
      ref={(node) => {
        root.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      }}
      {...rest}
      className={`relative min-w-0 text-ink ${frame} ${className}`}
    >
      {cardSkin?.layer}
      <span id={labelId} className="sr-only">
        {label}
      </span>
      <div
        ref={scroller}
        role="region"
        aria-labelledby={labelId}
        tabIndex={overflows ? 0 : undefined}
        style={{ maxHeight }}
        className={`relative overflow-auto overscroll-contain outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal ${variant === "card" ? "rounded-panel" : ""}`}
      >
        <div
          role="treegrid"
          aria-labelledby={labelId}
          aria-multiselectable={selectable || undefined}
          style={{ minWidth, "--tree-columns": template } as CSSProperties}
          className="flex flex-col pb-1.5 text-label leading-5"
        >
          <div role="row" className="sticky top-0 z-10 grid items-center border-b border-line bg-panel [grid-template-columns:var(--tree-columns)]">
            {selectable && (
              <div role="columnheader" className="flex h-10 items-center ps-4">
                <Checkbox size="sm" aria-label={text.selectAll} checked={allOn ? true : someOn ? "mixed" : false} disabled={rows.length === 0} onCheckedChange={toggleAll} />
              </div>
            )}
            {shown.map(header)}
          </div>

          {error ? (
            <div role="row" className="grid">
              <div role="gridcell" className="flex justify-center px-4 py-10">
                {isValidElement(error) ? error : <EmptyState variant="error" size="sm" title={typeof error === "string" ? error : text.error} />}
              </div>
            </div>
          ) : null}
          {!error && lines.length === 0 && (
            <div role="row" className="grid">
              <div role="gridcell" className="flex justify-center px-4 py-10">
                {empty ?? <EmptyState variant="no-results" size="sm" title={text.empty} />}
              </div>
            </div>
          )}

          <AnimatePresence initial={false}>
            {(error ? [] : lines).map((line) => {
              const id = line.row.id;
              const isSelected = selected.has(id);
              const checked = isSelected ? true : mixed.has(id) ? ("mixed" as const) : false;
              const name = dataTableCellText(columns[0], line.row.data) || id;
              return (
                <motion.div
                  key={id}
                  ref={(el: HTMLDivElement | null) => {
                    if (el) rowEls.current.set(id, el);
                    else rowEls.current.delete(id);
                  }}
                  role="row"
                  aria-level={line.depth}
                  aria-posinset={line.position}
                  aria-setsize={line.size}
                  aria-expanded={line.expandable ? line.expanded : undefined}
                  aria-selected={selectable ? isSelected : undefined}
                  tabIndex={tabId === id ? 0 : -1}
                  data-selected={isSelected || undefined}
                  initial={reduce ? { opacity: 0, height: rowHeight } : { height: 0, opacity: 0 }}
                  animate={{ height: rowHeight, opacity: 1 }}
                  exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { height: 0, opacity: 0 }}
                  transition={fade}
                  layout={reduce ? false : "position"}
                  layoutDependency={sortKey}
                  onFocus={(e) => {
                    if (e.target === e.currentTarget) setFocusId(id);
                  }}
                  onPointerEnter={() => setHoverId(id)}
                  onPointerLeave={() => setHoverId((h) => (h === id ? null : h))}
                  onClick={() => {
                    setFocusId(id);
                    activate(line);
                  }}
                  onKeyDown={(e) => onRowKey(e, line)}
                  className={`relative grid shrink-0 items-center overflow-hidden border-b border-line/70 outline-none transition-colors [grid-template-columns:var(--tree-columns)] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal ${
                    isSelected ? "bg-signal-wash" : "bg-panel hover:bg-inset"
                  } ${line.expandable || onRowActivate ? "cursor-pointer" : "cursor-default"}`}
                >
                  {selectable && (
                    <div role="gridcell" className="flex h-full items-center ps-4" onClick={(e) => e.stopPropagation()}>
                      <Checkbox size="sm" tabIndex={-1} aria-label={fillLabel(text.selectRow, { row: name })} checked={checked} onCheckedChange={() => toggleSelect(id)} />
                    </div>
                  )}
                  {treeColumn && (
                    <div role="gridcell" className={`relative flex h-full min-w-0 items-center gap-1 pe-3 font-medium ${JUSTIFY[alignOf(treeColumn)]}`} style={{ paddingInlineStart: 8 + (line.depth - 1) * INDENT }}>
                      {guides &&
                        line.ancestors.map((a, level) => (
                          <span
                            key={a}
                            aria-hidden
                            className={`pointer-events-none absolute inset-y-0 w-px transition-colors ${a === litBranch ? "bg-ink-faint" : "bg-line"}`}
                            style={{ insetInlineStart: 8 + level * INDENT + CHEVRON / 2 }}
                          />
                        ))}
                      {line.expandable ? (
                        <span
                          aria-hidden
                          onClick={(e) => {
                            e.stopPropagation();
                            setFocusId(id);
                            setOpen(id, !line.expanded);
                          }}
                          className={`grid size-6 shrink-0 place-items-center rounded-control-xs transition-colors hover:bg-tint rtl:-scale-x-100 ${line.expanded ? "text-ink" : "text-ink-muted"}`}
                        >
                          <motion.span className="grid place-items-center" initial={false} animate={{ rotate: line.expanded ? 90 : 0 }} transition={reduce ? { duration: 0 } : springs.snap}>
                            <ChevronRight size={16} strokeWidth={1.75} />
                          </motion.span>
                        </span>
                      ) : (
                        <span aria-hidden className="w-6 shrink-0" />
                      )}
                      <span className="flex min-w-0 flex-1 items-center gap-2 truncate whitespace-nowrap">{renderValue(treeColumn, line, isSelected)}</span>
                    </div>
                  )}
                  {restColumns.map((c) => (
                    <div
                      key={c.key}
                      role="gridcell"
                      className={`flex h-full min-w-0 items-center truncate whitespace-nowrap px-4 text-ink-muted ${JUSTIFY[alignOf(c)]} ${c.numeric ? "tabular-nums" : ""}`}
                    >
                      {renderValue(c, line, isSelected)}
                    </div>
                  ))}
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {said}
      </span>
    </div>
  );
}
