"use client";

/*
 * Kiln core · tables. Original Kiln work, shared by Porcelain's Data table, Tree table, Filter toolbar and the Records
 * table block: one way to compare and sort cell values, a value / defaultValue / onValueChange pair as one piece of
 * state, the check that makes a scroll region keyboard-focusable only while it scrolls, row keys, and CSV text.
 */

import { useLayoutEffect, useState, type RefObject } from "react";

/** Which way a column sorts. */
export type TableSortDirection = "asc" | "desc";

/** A row with an `id` of its own. Tables key such rows by it; any other rows must pass `rowKey`. */
export interface TableRowWithId {
  id: string | number;
}

/**
 * A row's key: `rowKey` when given (a field name or a function), else its `id`. Rows with neither fall back to their
 * index, which the types rule out, because an index moves when a row before it is removed and takes the selection with it.
 */
export function tableRowKey<T>(row: T, index: number, rowKey?: keyof T | ((row: T, index: number) => string)): string {
  if (typeof rowKey === "function") return rowKey(row, index);
  const value = row && typeof row === "object" ? (row as Record<PropertyKey, unknown>)[(rowKey ?? "id") as PropertyKey] : undefined;
  return value === null || value === undefined ? `#${index}` : String(value);
}

/** A sort on one column. Each table re-exports this shape under its own name. */
export interface TableSort {
  key: string;
  direction: TableSortDirection;
}

const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

/** No value to sort or show: null, undefined, an empty string or NaN. */
export function isEmptyCell(value: unknown): boolean {
  return value === null || value === undefined || value === "" || (typeof value === "number" && Number.isNaN(value));
}

/** Compares two cell values: numbers, dates and booleans by size, text naturally ("Item 2" before "Item 10"). */
export function compareCells(a: unknown, b: unknown): number {
  const x = a instanceof Date ? a.getTime() : a;
  const y = b instanceof Date ? b.getTime() : b;
  if (typeof x === "number" && typeof y === "number") return x - y;
  if (typeof x === "bigint" && typeof y === "bigint") return x < y ? -1 : x > y ? 1 : 0;
  if (typeof x === "boolean" && typeof y === "boolean") return Number(x) - Number(y);
  return collator.compare(String(x), String(y));
}

/** A stable sort on one value per row. Empty values sink to the bottom whichever way it runs. */
export function sortRowsBy<T>(rows: readonly T[], value: (row: T) => unknown, direction: TableSortDirection): T[] {
  return rows
    .map((row, index) => ({ row, index, value: value(row) }))
    .sort((a, b) => {
      const emptyA = isEmptyCell(a.value);
      const emptyB = isEmptyCell(b.value);
      if (emptyA || emptyB) return emptyA === emptyB ? a.index - b.index : emptyA ? 1 : -1;
      const result = compareCells(a.value, b.value);
      return (direction === "asc" ? result : -result) || a.index - b.index;
    })
    .map((entry) => entry.row);
}

/** What a header press does: a new column sorts ascending, then descending, then the sort clears. */
export function nextSort(current: TableSort | null | undefined, key: string): TableSort | null {
  if (!current || current.key !== key) return { key, direction: "asc" };
  return current.direction === "asc" ? { key, direction: "desc" } : null;
}

/** "ascending" or "descending", for aria-sort and announcements. */
export const sortWord = (direction: TableSortDirection) => (direction === "asc" ? "ascending" : "descending");

/**
 * True while the element's content is wider or taller than its box. A region that scrolls must be reachable from the
 * keyboard (WCAG 2.1.1), so it takes `tabIndex={0}` only then, and stays out of the Tab order when everything fits.
 */
export function useScrollOverflow(ref: RefObject<HTMLElement | null>): boolean {
  const [overflows, setOverflows] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setOverflows(el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    return () => observer.disconnect();
  }, [ref]);
  return overflows;
}

/**
 * One CSV field, quoted when it holds a comma, a quote, a line break or edge spaces. Text that a spreadsheet would run
 * as a formula (it starts with =, +, -, @, a tab or a carriage return and is not a plain number) gets a leading `'`,
 * as OWASP advises against CSV injection.
 */
export function csvField(text: string): string {
  const safe = /^[=+\-@\t\r]/.test(text) && !/^[+-]?\d[\d,]*(\.\d+)?$/.test(text) ? `'${text}` : text;
  return /[",\r\n]|^\s|\s$/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** CSV text from rows of fields (the header row first), with CRLF line ends as RFC 4180 asks. */
export function toCsv(rows: readonly (readonly string[])[]): string {
  return rows.map((row) => row.map(csvField).join(",")).join("\r\n");
}
