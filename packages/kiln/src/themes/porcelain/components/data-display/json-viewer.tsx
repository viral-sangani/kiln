/*!
 * Kiln · Porcelain · JSON viewer
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/json-viewer/json-viewer.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: token utilities instead of the CSS module; values coloured with Kiln's code tokens; Kiln's Input,
 * IconButton and CopyButton; `ref` as a prop; springs from Kiln's motion tokens. Fixed: copying no longer recurses
 * forever (Arc's clipboard helper called itself); the copy buttons moved out of the tree rows into the path bar, so
 * no control sits inside a treeitem; matches use the accent pair, which is AA in both modes.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, LayoutGroup, motion, type Transition } from "motion/react";
import { ChevronDown, ChevronRight, ChevronUp, ChevronsDownUp, ChevronsUpDown, Search } from "lucide-react";
import { fillLabel } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { CopyButton } from "../actions/copy-button.js";
import { IconButton } from "../actions/icon-button.js";
import { Input } from "../text-entry/input.js";

export type JsonViewerValueType = "object" | "array" | "string" | "number" | "boolean" | "null" | "other";

/** What was copied, for `onCopy`. */
export interface JsonViewerCopyDetail {
  kind: "value" | "path";
  /** The row's path, e.g. `root.items[2].sku`. */
  path: string;
  /** The text that went to the clipboard. */
  text: string;
}

/** The current row, for `onActiveChange`. */
export interface JsonViewerActiveDetail {
  path: string;
  value: unknown;
  type: JsonViewerValueType;
}

export interface JsonViewerProps extends Omit<ComponentProps<"div">, "children" | "onCopy" | "onSelect"> {
  /** Any parsed JSON value, e.g. the body of an API response. */
  data: unknown;
  /** The root's name in paths, as in `response.items[0].id`. */
  rootName?: string;
  /** Levels open at first when `defaultExpanded` is not set: 1 opens the root, 2 its children too. */
  defaultExpandDepth?: number;
  /** Paths of the open objects and arrays, e.g. `["root", "root.items"]`. */
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: (paths: string[]) => void;
  /** Shows the search field, which finds keys and values and opens the branches that hold them. */
  searchable?: boolean;
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  /** Children shown at a time in a long array or object; a "Show more" row reveals the next page. */
  pageSize?: number;
  /** Shows Copy value and Copy path for the current row, and turns on ⌘C / Ctrl+C (with Shift for the path). */
  copyable?: boolean;
  /** Called after a value or path is copied. */
  onCopy?: (detail: JsonViewerCopyDetail) => void;
  /** Called when another row becomes the current one. */
  onActiveChange?: (detail: JsonViewerActiveDetail) => void;
  /** Shows the current row's path, type and copy buttons under the tree. */
  showPath?: boolean;
  /** The tree's height before it scrolls (px or a CSS length). */
  maxHeight?: number | string;
  /** Names the tree for screen readers, e.g. "Order response". */
  label?: string;
  /** Formats counts, e.g. "de-DE". */
  locale?: string;
  /** Every word the viewer writes; `{count}`, `{path}`, `{name}` and the like are filled in. */
  labels?: Partial<typeof jsonViewerLabels>;
  className?: string;
}

/** The viewer's own words, in English. */
export const jsonViewerLabels = {
  search: "Search {label}",
  searchPlaceholder: "Search keys and values",
  match: "Match {index} of {count}",
  noMatches: "No matches",
  previousMatch: "Previous match",
  nextMatch: "Next match",
  expandAll: "Expand all",
  collapseAll: "Collapse all",
  item: "{count} item",
  items: "{count} items",
  key: "{count} key",
  keys: "{count} keys",
  showMore: "Show {count} more",
  hidden: "{count} hidden",
  copyValueButton: "Value",
  copyPathButton: "Path",
  copyValue: "Copy value of {path}",
  copyPath: "Copy path {path}",
  copiedValue: "Copied the value of {path}",
  copiedPath: "Copied the path {path}",
  copyFailed: "Couldn't copy. Use the copy buttons under the tree.",
};

type Row = {
  id: string;
  kind: "node" | "more";
  level: number;
  name: string | number | null;
  value: unknown;
  type: JsonViewerValueType;
  count: number;
  open: boolean;
  parent: string | null;
  posinset: number;
  setsize: number;
  /** "more" rows: how many children are still hidden. */
  hidden?: number;
};

const ROW = 28;
const IDENT = /^[A-Za-z_$][\w$]*$/;

function typeOf(value: unknown): JsonViewerValueType {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  switch (typeof value) {
    case "object":
      return "object";
    case "string":
      return "string";
    case "number":
    case "bigint":
      return "number";
    case "boolean":
      return "boolean";
    default:
      return "other";
  }
}
const isBranch = (type: JsonViewerValueType) => type === "object" || type === "array";
function entries(value: unknown): [string | number, unknown][] {
  if (Array.isArray(value)) return value.map((item, i) => [i, item]);
  if (value && typeof value === "object") return Object.entries(value as Record<string, unknown>);
  return [];
}

/** The path to a child: `parent.key`, `parent[3]`, or `parent["odd key"]`. */
export function jsonViewerPath(parent: string, key: string | number): string {
  return typeof key === "number" ? `${parent}[${key}]` : IDENT.test(key) ? `${parent}.${key}` : `${parent}[${JSON.stringify(key)}]`;
}
const within = (ancestor: string, id: string) => id === ancestor || id.startsWith(`${ancestor}.`) || id.startsWith(`${ancestor}[`);

function primitiveText(value: unknown, type: JsonViewerValueType) {
  if (type === "string") return value as string;
  if (type === "null") return "null";
  return String(value);
}
/** Strings copy bare, objects and arrays as indented JSON, everything else as written. */
function copyText(value: unknown, type: JsonViewerValueType) {
  if (isBranch(type)) return JSON.stringify(value, (_, v) => (typeof v === "bigint" ? v.toString() : v), 2);
  return primitiveText(value, type);
}

/** Every object and array path, for Expand all. */
function allBranches(data: unknown, rootName: string) {
  const out: string[] = [];
  const visit = (value: unknown, id: string) => {
    if (!isBranch(typeOf(value))) return;
    out.push(id);
    for (const [key, child] of entries(value)) visit(child, jsonViewerPath(id, key));
  };
  visit(data, rootName);
  return out;
}

/** The object and array paths down to `depth` levels: 1 is the root alone. */
export function jsonViewerBranches(data: unknown, rootName: string, depth: number): string[] {
  const out: string[] = [];
  const visit = (value: unknown, id: string, level: number) => {
    if (level >= depth || !isBranch(typeOf(value))) return;
    out.push(id);
    for (const [key, child] of entries(value)) visit(child, jsonViewerPath(id, key), level + 1);
  };
  visit(data, rootName, 0);
  return out;
}

type SearchResult = { matches: string[]; ancestors: Set<string>; needed: Map<string, number> };
/** Keys and values that contain the query, the branches that hold them, and how far each page must reach to show them. */
function searchJson(data: unknown, rootName: string, needle: string): SearchResult {
  const matches: string[] = [];
  const ancestors = new Set<string>();
  const needed = new Map<string, number>();
  const frames: [string, number][] = [];
  const visit = (value: unknown, id: string, name: string | number | null) => {
    if (matches.length >= 2000) return;
    const type = typeOf(value);
    const keyHit = typeof name === "string" && name.toLowerCase().includes(needle);
    const valueHit = !isBranch(type) && primitiveText(value, type).toLowerCase().includes(needle);
    if (keyHit || valueHit) {
      matches.push(id);
      for (const [frame, at] of frames) {
        ancestors.add(frame);
        needed.set(frame, Math.max(needed.get(frame) ?? 0, at + 1));
      }
    }
    if (!isBranch(type)) return;
    entries(value).forEach(([key, child], at) => {
      frames.push([id, at]);
      visit(child, jsonViewerPath(id, key), key);
      frames.pop();
    });
  };
  visit(data, rootName, null);
  return { matches, ancestors, needed };
}

function Highlight({ text, needle, current }: { text: string; needle: string; current: boolean }) {
  if (!needle) return <>{text}</>;
  const lower = text.toLowerCase();
  const parts: ReactNode[] = [];
  let from = 0;
  let at = lower.indexOf(needle);
  while (at !== -1) {
    if (at > from) parts.push(text.slice(from, at));
    parts.push(
      <mark key={at} className={`rounded-micro bg-signal-wash text-signal-ink ${current ? "font-semibold ring-1 ring-signal" : ""}`}>
        {text.slice(at, at + needle.length)}
      </mark>,
    );
    from = at + needle.length;
    at = lower.indexOf(needle, from);
  }
  if (from < text.length) parts.push(text.slice(from));
  return <>{parts}</>;
}

const VALUE_TONE: Record<JsonViewerValueType, string> = {
  string: "text-code-string",
  number: "text-ink tabular-nums",
  boolean: "text-code-keyword",
  null: "text-code-keyword",
  other: "text-ink-faint",
  object: "",
  array: "",
};

export function JsonViewer({
  data,
  rootName = "root",
  defaultExpandDepth = 1,
  expanded: expandedProp,
  defaultExpanded,
  onExpandedChange,
  searchable = true,
  query: queryProp,
  defaultQuery = "",
  onQueryChange,
  pageSize = 50,
  copyable = true,
  onCopy,
  onActiveChange,
  showPath = true,
  maxHeight = 420,
  label = "JSON",
  locale = "en-US",
  labels,
  className = "",
  ...rest
}: JsonViewerProps) {
  const cardSkin = useSkin("card", "raised");
  const reduce = useReduceMotion();
  const uid = useId();
  const text = { ...jsonViewerLabels, ...labels };
  const nf = new Intl.NumberFormat(locale);
  const countLabel = (row: { type: JsonViewerValueType; count: number }) =>
    fillLabel(row.type === "array" ? (row.count === 1 ? text.item : text.items) : row.count === 1 ? text.key : text.keys, { count: nf.format(row.count) });
  const treeRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const rowRefs = useRef(new Map<string, HTMLDivElement>());

  /* Open branches. */
  const [ownExpanded, setOwnExpanded] = useState<string[]>(() => defaultExpanded ?? jsonViewerBranches(data, rootName, defaultExpandDepth));
  const expandedList = expandedProp ?? ownExpanded;
  const base = useMemo(() => new Set(expandedList), [expandedList]);
  const setExpanded = (next: Set<string>) => {
    const list = [...next];
    if (expandedProp === undefined) setOwnExpanded(list);
    onExpandedChange?.(list);
  };

  /* Search. Branches holding a match open by themselves; closing one while searching holds until the query changes. */
  const [ownQuery, setOwnQuery] = useState(defaultQuery);
  const query = queryProp ?? ownQuery;
  const needle = query.trim().toLowerCase();
  const setQuery = (next: string) => {
    if (queryProp === undefined) setOwnQuery(next);
    onQueryChange?.(next);
  };
  const search = useMemo<SearchResult | null>(() => (needle ? searchJson(data, rootName, needle) : null), [data, needle, rootName]);
  const [closedWhileSearching, setClosedWhileSearching] = useState<{ needle: string; ids: Set<string> }>({ needle: "", ids: new Set() });
  const closed = closedWhileSearching.needle === needle ? closedWhileSearching.ids : null;
  const [matchIndex, setMatchIndex] = useState(0);
  const matchCount = search?.matches.length ?? 0;
  const matchSet = useMemo(() => new Set(search?.matches ?? []), [search]);
  const currentMatch = search && matchCount ? search.matches[Math.min(matchIndex, matchCount - 1)] : null;

  const isOpen = useCallback((id: string) => (search?.ancestors.has(id) ? !closed?.has(id) : base.has(id)), [base, closed, search]);

  /* Pages for long branches. */
  const [pages, setPages] = useState<Record<string, number>>({});
  const limitOf = useCallback((id: string) => Math.max((pages[id] ?? 1) * pageSize, search?.needed.get(id) ?? 0), [pageSize, pages, search]);

  /* The visible rows, flat, each with its level, so nested branches, pages and Expand all share one motion. */
  const rows = useMemo(() => {
    const out: Row[] = [];
    const visit = (value: unknown, id: string, name: string | number | null, level: number, parent: string | null, posinset: number, setsize: number) => {
      const type = typeOf(value);
      const list = isBranch(type) ? entries(value) : [];
      const open = isBranch(type) && isOpen(id);
      out.push({ id, kind: "node", level, name, value, type, count: list.length, open, parent, posinset, setsize });
      if (!open) return;
      const shown = list.slice(0, limitOf(id));
      const more = list.length - shown.length;
      const size = shown.length + (more > 0 ? 1 : 0);
      shown.forEach(([key, child], i) => visit(child, jsonViewerPath(id, key), key, level + 1, id, i + 1, size));
      if (more > 0) out.push({ id: `${id}::more`, kind: "more", level: level + 1, name: null, value: null, type: "other", count: 0, open: false, parent: id, posinset: size, setsize: size, hidden: more });
    };
    visit(data, rootName, null, 1, null, 1, 1);
    return out;
  }, [data, isOpen, limitOf, rootName]);

  /* The current row. When it folds away, the nearest visible branch that holds it takes over. */
  const [activeRaw, setActiveRaw] = useState(rootName);
  const active = useMemo(() => {
    if (rows.some((r) => r.id === activeRaw)) return activeRaw;
    let best = rootName;
    for (const r of rows) if (r.kind === "node" && within(r.id, activeRaw) && r.id.length > best.length) best = r.id;
    return best;
  }, [activeRaw, rootName, rows]);
  const activeIndex = Math.max(0, rows.findIndex((r) => r.id === active));
  const activeRow = rows[activeIndex];
  const folded = active !== activeRaw;

  const onActiveRef = useRef(onActiveChange);
  useEffect(() => {
    onActiveRef.current = onActiveChange;
  }, [onActiveChange]);
  const reported = useRef<string | null>(null);
  useEffect(() => {
    if (!activeRow || activeRow.kind !== "node" || reported.current === activeRow.id) return;
    const first = reported.current === null;
    reported.current = activeRow.id;
    if (!first) onActiveRef.current?.({ path: activeRow.id, value: activeRow.value, type: activeRow.type });
  }, [activeRow]);

  /* Moving the current row: focus it (from the keyboard) and keep it in view. */
  const pendingFocus = useRef(false);
  const pendingReveal = useRef<"nearest" | "center" | null>(null);
  const [navigation, setNavigation] = useState(0);
  useEffect(() => {
    const el = rowRefs.current.get(active);
    if (pendingFocus.current) {
      pendingFocus.current = false;
      el?.focus({ preventScroll: true });
    }
    if (pendingReveal.current) {
      const tree = treeRef.current;
      if (tree) {
        const top = activeIndex * ROW + 6;
        const view = tree.clientHeight;
        let target = tree.scrollTop;
        if (pendingReveal.current === "center") target = top - view / 2 + ROW / 2;
        else if (top < tree.scrollTop + 4) target = top - 6;
        else if (top + ROW > tree.scrollTop + view - 4) target = top + ROW - view + 6;
        target = Math.max(0, target);
        if (Math.abs(target - tree.scrollTop) >= 1) tree.scrollTo({ top: target, behavior: reduce ? "auto" : "smooth" });
      }
      pendingReveal.current = null;
    }
  }, [active, activeIndex, navigation, reduce]);

  const moveTo = (id: string, focus = true, how: "nearest" | "center" = "nearest") => {
    pendingFocus.current = focus;
    pendingReveal.current = how;
    setActiveRaw(id);
    setNavigation((n) => n + 1);
  };

  const toggle = (id: string, next?: boolean) => {
    const open = isOpen(id);
    const want = next ?? !open;
    if (want === open) return;
    if (search?.ancestors.has(id)) {
      const ids = new Set(closed ?? []);
      if (want) ids.delete(id);
      else ids.add(id);
      setClosedWhileSearching({ needle, ids });
      if (want && !base.has(id)) setExpanded(new Set(base).add(id));
      return;
    }
    const nextSet = new Set(base);
    if (want) nextSet.add(id);
    else nextSet.delete(id);
    setExpanded(nextSet);
  };

  const expandAll = () => {
    setExpanded(new Set(allBranches(data, rootName)));
    setClosedWhileSearching({ needle, ids: new Set() });
    moveTo(active, false);
  };
  const collapseAll = () => {
    setExpanded(new Set(isBranch(typeOf(data)) ? [rootName] : []));
    setClosedWhileSearching({ needle, ids: new Set([...(search?.ancestors ?? [])].filter((id) => id !== rootName)) });
    setPages({});
    moveTo(rootName, false);
  };
  const showMore = (parent: string) => setPages((p) => ({ ...p, [parent]: Math.ceil(limitOf(parent) / pageSize) + 1 }));

  /* Copy. */
  const [said, setSaid] = useState("");
  const say = (line: string) => setSaid((prev) => line + (prev.endsWith(" ") ? "" : " "));
  const copyKeyboard = async (row: Row, kind: "value" | "path") => {
    const copied = kind === "path" ? row.id : copyText(row.value, row.type);
    try {
      await navigator.clipboard.writeText(copied);
      say(fillLabel(kind === "path" ? text.copiedPath : text.copiedValue, { path: row.id }));
      onCopy?.({ kind, path: row.id, text: copied });
    } catch {
      say(text.copyFailed);
    }
  };

  /* Search navigation. */
  const stepMatch = (step: number) => {
    if (!search || !matchCount) return;
    const next = (((Math.min(matchIndex, matchCount - 1) + step) % matchCount) + matchCount) % matchCount;
    setMatchIndex(next);
    moveTo(search.matches[next], false, "center");
  };
  const onQuery = (next: string) => {
    setQuery(next);
    setMatchIndex(0);
    const trimmed = next.trim().toLowerCase();
    if (trimmed) {
      const first = searchJson(data, rootName, trimmed).matches[0];
      if (first) moveTo(first, false, "center");
    } else if (needle) moveTo(activeRaw, false);
  };
  const onSearchKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      stepMatch(e.shiftKey ? -1 : 1);
    } else if (e.key === "Escape" && query) {
      e.preventDefault();
      e.stopPropagation();
      onQuery("");
    } else if (e.key === "ArrowDown" && !e.altKey) {
      e.preventDefault();
      moveTo(active, true);
    }
  };

  /* The tree keys from the WAI-ARIA tree pattern, plus ⌘C / Ctrl+C to copy and / to search. */
  const onTreeKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const row = rows[activeIndex];
    if (!row || e.altKey) return;
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key.toLowerCase() === "c") {
      if (copyable && row.kind === "node" && !window.getSelection()?.toString()) {
        e.preventDefault();
        void copyKeyboard(row, e.shiftKey ? "path" : "value");
      }
      return;
    }
    if (mod) return;
    const go = (at: number) => {
      e.preventDefault();
      const target = rows[Math.max(0, Math.min(rows.length - 1, at))];
      if (target) moveTo(target.id);
    };
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const key = rtl && e.key === "ArrowLeft" ? "ArrowRight" : rtl && e.key === "ArrowRight" ? "ArrowLeft" : e.key;
    switch (key) {
      case "ArrowDown":
        return go(activeIndex + 1);
      case "ArrowUp":
        return go(activeIndex - 1);
      case "Home":
        return go(0);
      case "End":
        return go(rows.length - 1);
      case "ArrowRight":
        e.preventDefault();
        if (row.kind === "node" && isBranch(row.type)) {
          if (!row.open) toggle(row.id, true);
          else if (row.count) go(activeIndex + 1);
        }
        return;
      case "ArrowLeft":
        e.preventDefault();
        if (row.kind === "node" && row.open) toggle(row.id, false);
        else if (row.parent) moveTo(row.parent);
        return;
      case "Enter":
      case " ":
        e.preventDefault();
        if (row.kind === "more") showMore(row.parent ?? rootName);
        else if (isBranch(row.type)) toggle(row.id);
        return;
      case "/":
        if (!searchable) return;
        e.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
        return;
    }
  };

  const bulk = rows.length > 400;
  const rowTransition: Transition = reduce || bulk ? { duration: 0 } : { height: springs.glide, opacity: { duration: 0.15 } };

  const describe = (row: Row) => {
    if (row.kind === "more") return `${fillLabel(text.showMore, { count: nf.format(Math.min(pageSize, row.hidden ?? 0)) })}, ${fillLabel(text.hidden, { count: nf.format(row.hidden ?? 0) })}`;
    const name = row.name === null ? rootName : String(row.name);
    return isBranch(row.type) ? `${name}, ${row.type}, ${countLabel(row)}` : `${name}: ${primitiveText(row.value, row.type)}`;
  };

  const pathRow = activeRow?.kind === "node" ? activeRow : rows.find((r) => r.id === activeRow?.parent);
  const toolButton = "text-ink-muted";

  return (
    <div {...cardSkin?.host} {...rest} className={`@container flex min-w-0 flex-col rounded-panel bg-panel text-ink shadow-resting ${className}`}>
      {cardSkin?.layer}
      <div className="flex items-center gap-1 border-b border-line p-1.5">
        {searchable ? (
          <Input
            ref={searchRef}
            type="text"
            role="searchbox"
            enterKeyHint="search"
            clearable
            size="sm"
            variant="filled"
            value={query}
            onValueChange={onQuery}
            onKeyDown={onSearchKeyDown}
            placeholder={text.searchPlaceholder}
            aria-label={fillLabel(text.search, { label })}
            aria-controls={`${uid}-tree`}
            spellCheck={false}
            autoComplete="off"
            leadingIcon={<Search aria-hidden strokeWidth={1.75} />}
            trailing={
              needle ? (
                <span className="flex shrink-0 items-center">
                  <span aria-live="polite" className="min-w-[3.5ch] px-1 text-end text-caption tabular-nums text-ink-muted">
                    <span aria-hidden>{matchCount ? `${Math.min(matchIndex, matchCount - 1) + 1}/${matchCount}` : "0/0"}</span>
                    <span className="sr-only">{matchCount ? fillLabel(text.match, { index: Math.min(matchIndex, matchCount - 1) + 1, count: matchCount }) : text.noMatches}</span>
                  </span>
                  <IconButton size="xs" shape="square" aria-label={text.previousMatch} disabled={!matchCount} onClick={() => stepMatch(-1)} className={toolButton}>
                    <ChevronUp aria-hidden strokeWidth={1.75} />
                  </IconButton>
                  <IconButton size="xs" shape="square" aria-label={text.nextMatch} disabled={!matchCount} onClick={() => stepMatch(1)} className={toolButton}>
                    <ChevronDown aria-hidden strokeWidth={1.75} />
                  </IconButton>
                </span>
              ) : undefined
            }
            className="min-w-0 flex-1"
          />
        ) : (
          <span className="flex-1" />
        )}
        <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-line" />
        <IconButton size="xs" shape="square" aria-label={text.expandAll} title={text.expandAll} onClick={expandAll} className={toolButton}>
          <ChevronsUpDown aria-hidden strokeWidth={1.75} />
        </IconButton>
        <IconButton size="xs" shape="square" aria-label={text.collapseAll} title={text.collapseAll} onClick={collapseAll} className={toolButton}>
          <ChevronsDownUp aria-hidden strokeWidth={1.75} />
        </IconButton>
      </div>

      <LayoutGroup id={uid}>
        <motion.div
          ref={treeRef}
          layoutScroll
          id={`${uid}-tree`}
          role="tree"
          // JSON is code: it reads left to right on every page.
          dir="ltr"
          aria-label={label}
          onKeyDown={onTreeKeyDown}
          style={{ maxHeight }}
          className="relative overflow-auto overscroll-contain p-1.5 font-mono text-label leading-5 [overflow-anchor:none]"
        >
          <AnimatePresence initial={false}>
            {rows.map((row) => {
              const isActive = row.id === active;
              const branch = isBranch(row.type);
              const mark = search && row.kind === "node" && matchSet.has(row.id) ? needle : "";
              const isCurrentMatch = row.id === currentMatch;
              return (
                <motion.div
                  key={row.id}
                  ref={(node: HTMLDivElement | null) => {
                    if (node) rowRefs.current.set(row.id, node);
                    else rowRefs.current.delete(row.id);
                  }}
                  role="treeitem"
                  tabIndex={isActive ? 0 : -1}
                  aria-level={row.level}
                  aria-posinset={row.posinset}
                  aria-setsize={row.setsize}
                  aria-expanded={row.kind === "node" && branch ? row.open : undefined}
                  aria-selected={isActive}
                  aria-label={describe(row)}
                  data-active={isActive || undefined}
                  initial={reduce ? { opacity: 0, height: ROW } : { height: 0, opacity: 0, overflow: "hidden" }}
                  animate={{ height: ROW, opacity: 1, transitionEnd: { overflow: "visible" } }}
                  exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { height: 0, opacity: 0, overflow: "hidden" }}
                  transition={rowTransition}
                  onFocus={(e) => {
                    if (e.target === e.currentTarget && row.id !== active) setActiveRaw(row.id);
                  }}
                  onClick={() => {
                    if (row.kind === "more") showMore(row.parent ?? rootName);
                    else if (branch) toggle(row.id);
                    moveTo(row.id);
                  }}
                  className="group/row relative cursor-pointer rounded-control-xs outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal"
                >
                  {isActive ? (
                    <motion.span layoutId="json-active" aria-hidden className="absolute inset-0 rounded-control-xs bg-inset" transition={reduce || folded ? { duration: 0 } : springs.glide} />
                  ) : (
                    <span aria-hidden className="absolute inset-0 rounded-control-xs opacity-0 transition-opacity group-hover/row:bg-inset group-hover/row:opacity-100" />
                  )}
                  <span aria-hidden className="relative flex h-7 min-w-0 items-center gap-1.5 whitespace-nowrap pe-2" style={{ paddingInlineStart: 4 + (row.level - 1) * 16 }}>
                    {row.kind === "more" ? (
                      <span className="flex items-baseline gap-2.5 ps-5 font-sans">
                        <span className="font-medium text-ink">{fillLabel(text.showMore, { count: nf.format(Math.min(pageSize, row.hidden ?? 0)) })}</span>
                        <span className="text-caption tabular-nums text-ink-muted">{fillLabel(text.hidden, { count: nf.format(row.hidden ?? 0) })}</span>
                      </span>
                    ) : (
                      <>
                        <span className={`grid size-3.5 shrink-0 place-items-center ${isActive ? "text-ink" : "text-ink-muted"}`}>
                          {branch && (
                            <motion.span className="grid place-items-center" initial={false} animate={{ rotate: row.open ? 90 : 0 }} transition={reduce ? { duration: 0 } : springs.snap}>
                              <ChevronRight size={14} strokeWidth={1.75} />
                            </motion.span>
                          )}
                        </span>
                        <span className={`shrink-0 truncate ${typeof row.name === "number" ? "max-w-[45%] tabular-nums text-ink-faint" : "max-w-[45%] text-ink-muted"}`}>
                          {row.name === null ? rootName : typeof row.name === "number" ? row.name : <Highlight text={row.name} needle={mark} current={isCurrentMatch} />}
                        </span>
                        {!(row.name === null && branch) && <span className="-ms-1.5 shrink-0 text-ink-faint">:</span>}
                        {branch ? (
                          <span className="flex min-w-0 items-baseline gap-2 overflow-hidden">
                            {!row.open && (
                              <span className="min-w-0 truncate text-ink-faint">
                                {row.type === "array"
                                  ? "[…]"
                                  : `{ ${entries(row.value)
                                      .slice(0, 3)
                                      .map(([key]) => key)
                                      .join(", ")}${row.count > 3 ? ", …" : ""} }`}
                              </span>
                            )}
                            <span className="shrink-0 font-sans text-caption tabular-nums text-ink-muted">{countLabel(row)}</span>
                          </span>
                        ) : (
                          <span className={`min-w-0 truncate ${VALUE_TONE[row.type]}`}>
                            {row.type === "string" ? (
                              <>
                                &quot;
                                <Highlight text={row.value as string} needle={mark} current={isCurrentMatch} />
                                &quot;
                              </>
                            ) : (
                              <Highlight text={primitiveText(row.value, row.type)} needle={mark} current={isCurrentMatch} />
                            )}
                          </span>
                        )}
                      </>
                    )}
                  </span>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>
      </LayoutGroup>

      {showPath && pathRow && (
        <div className="flex min-w-0 items-center gap-2 border-t border-line py-1.5 ps-4 pe-1.5">
          <code className="min-w-0 flex-1 truncate font-mono text-caption leading-4 text-ink-muted" title={pathRow.id}>
            {pathRow.id}
          </code>
          <span className="shrink-0 text-caption leading-4 text-ink-faint @max-[26rem]:hidden">{isBranch(pathRow.type) ? `${pathRow.type}, ${countLabel(pathRow)}` : pathRow.type}</span>
          {copyable && (
            <span className="flex shrink-0 items-center gap-0.5">
              <CopyButton
                size="sm"
                label={text.copyValueButton}
                aria-label={fillLabel(text.copyValue, { path: pathRow.id })}
                value={copyText(pathRow.value, pathRow.type)}
                onCopy={(text) => onCopy?.({ kind: "value", path: pathRow.id, text })}
              />
              <CopyButton size="sm" label={text.copyPathButton} aria-label={fillLabel(text.copyPath, { path: pathRow.id })} value={pathRow.id} onCopy={(text) => onCopy?.({ kind: "path", path: pathRow.id, text })} />
            </span>
          )}
        </div>
      )}
      <span role="status" aria-live="polite" className="sr-only">
        {said}
      </span>
    </div>
  );
}
