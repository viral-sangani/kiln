/*!
 * Kiln · Porcelain · Morphing search
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/morphing-search-chips.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/morphing-search.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: one component for both: the chips bar's inline combobox, whose panel springs out of the bar,
 * with Morphing search's result rows (`results` and `onSelect`, icons and descriptions, matched on keywords) and its
 * single-key shortcut. Porcelain surfaces instead of glass; the shared state and press-outside helpers; Escape is
 * claimed one step at a time (a marked chip, then the text, then the panel); Kiln's motion tokens and reduced-motion
 * hook, with instant exits. Also: a caller's ref and onBlur are kept, chips post through the shared form value (nothing
 * while disabled), and every word is in `labels`.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { AnimatePresence, motion, type Transition } from "motion/react";
import { Clock, LoaderCircle, Search, X } from "lucide-react";
import { fillLabel } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { isEditableTarget, usePressOutside } from "../../../../core/gestures.js";
import { Kbd } from "../data-display/kbd.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { FormValue } from "../../../../core/form-fields.js";

export interface MorphingSearchResult {
  /** Unique key, e.g. "settings-billing". */
  id: string;
  /** The row's main text, matched by the search, e.g. "Billing". */
  title: string;
  /** Smaller text under the title, also matched, e.g. "Invoices and payment methods". */
  description?: string;
  /** Extra words that match but are not shown, e.g. ["card", "plan"]. */
  keywords?: string[];
  /** A 16 px glyph before the title, e.g. `<CreditCard />`. */
  icon?: ReactNode;
  /** Runs when this result is picked, before the search's `onSelect`. */
  onSelect?: () => void;
}

type NativeDiv = Omit<ComponentProps<"div">, "children" | "onSelect" | "defaultValue" | "results">;

/** Every word the search shows or says. `{value}` and `{max}` are filled in. */
export interface MorphingSearchLabels {
  /** "Search": the field's placeholder. */
  placeholder: string;
  /** "No results": shown when picking finds nothing. */
  empty: string;
  /** "Results": the results list and its heading. */
  results: string;
  /** "Suggestions": the suggestions list and its heading. */
  suggestions: string;
  /** "Recent": the recent searches' heading. */
  recent: string;
  /** "Clear": clears the recent searches. */
  clear: string;
  /** "Cleared recent searches": announced. */
  cleared: string;
  /** "Arrow keys move through the results; Enter opens one.": the field's description when picking results. */
  hintResults: string;
  /** "Enter adds a filter. Backspace at the start of the field selects the last filter, and again removes it. Delete removes the highlighted recent search." */
  hintFilters: string;
  /** "Up to {max} filters": shown when no more filters fit. */
  full: string;
  /** "Added filter {value}": announced. */
  added: string;
  /** "Removed filter {value}": announced. */
  removed: string;
  /** "Remove filter {value}": a chip's remove button. */
  removeChip: string;
  /** "Removed {value} from recent searches": announced. */
  removedRecent: string;
  /** "Recent searches": the list of recent searches. */
  recentSearches: string;
  /** "Searching…": shown while results load. */
  searching: string;
}

export const morphingSearchLabels: MorphingSearchLabels = {
  placeholder: "Search",
  empty: "No results",
  results: "Results",
  suggestions: "Suggestions",
  recent: "Recent",
  clear: "Clear",
  cleared: "Cleared recent searches",
  hintResults: "Arrow keys move through the results; Enter opens one.",
  hintFilters: "Enter adds a filter. Backspace at the start of the field selects the last filter, and again removes it. Delete removes the highlighted recent search.",
  full: "Up to {max} filters",
  added: "Added filter {value}",
  removed: "Removed filter {value}",
  removeChip: "Remove filter {value}",
  removedRecent: "Removed {value} from recent searches",
  recentSearches: "Recent searches",
  searching: "Searching…",
};

export interface MorphingSearchProps extends NativeDiv {
  /** Results to pick from, like a quick switcher: picking one calls `onSelect`. Leave out to build filter chips from `suggestions`. */
  results?: MorphingSearchResult[];
  /** Called with the picked result, after its own `onSelect`. */
  onSelect?: (result: MorphingSearchResult) => void;
  /** Terms offered while typing in filter mode; Enter turns the highlighted one (or the typed text) into a chip. */
  suggestions?: string[];
  /** The filter chips in the bar, when you control them. */
  chips?: string[];
  /** The chips at first when uncontrolled. Default none. */
  defaultChips?: string[];
  /** Called with the whole list when a chip is added or removed. */
  onChipsChange?: (chips: string[]) => void;
  /** The most chips allowed at once, e.g. 5. */
  maxChips?: number;
  /** Recent searches, newest first, shown while the field is empty in filter mode. */
  recents?: string[];
  /** The recent searches at first when uncontrolled. */
  defaultRecents?: string[];
  /** Called with the whole list when a recent search is added or removed. */
  onRecentsChange?: (recents: string[]) => void;
  /** Keeps uncontrolled recents in localStorage under this key, e.g. "orders-search". */
  storageKey?: string;
  /** How many recent searches to keep. Default 5. */
  maxRecents?: number;
  /** The text in the field, when you control it. */
  query?: string;
  /** The text at first when uncontrolled. */
  defaultQuery?: string;
  /** Called with the text as it changes, e.g. to fetch suggestions. */
  onQueryChange?: (query: string) => void;
  /** Whether the panel shows, when you control it. */
  open?: boolean;
  /** Whether the panel shows at first when uncontrolled. */
  defaultOpen?: boolean;
  /** Called with true when the panel opens and false when it closes. */
  onOpenChange?: (open: boolean) => void;
  /** Shows a spinner row while results or suggestions load. */
  loading?: boolean;
  /** Shown when nothing matches in results mode. Default "No results". */
  emptyMessage?: ReactNode;
  /** Which way the panel grows: below the bar, above it, or above unless there is no room. Default "bottom". */
  side?: "top" | "bottom" | "auto";
  /** A single key that focuses the field from anywhere outside a text field, e.g. "/". Shown as a key cap at rest. */
  shortcut?: string;
  /** Hint text in the empty field. Default "Search". */
  placeholder?: string;
  /** Names the field. Default: the placeholder. */
  label?: string;
  /** Greys the bar out and ignores input. */
  disabled?: boolean;
  /** Posts each chip with a form under this name, e.g. "tag". */
  name?: string;
  /** Controls at the end of the bar, e.g. a filter button. */
  actions?: ReactNode;
  /** The id of the form the chips post with, when the search sits outside it. */
  form?: string;
  /** Replace any word, e.g. for another language. */
  labels?: Partial<MorphingSearchLabels>;
}

type Row =
  | { kind: "result"; id: string; label: string; result: MorphingSearchResult }
  | { kind: "query" | "recent" | "suggestion"; id: string; label: string };

// The panel's surface grows out of the bar with a soft overshoot, and folds back faster than it grew.
const MORPH_IN: Transition = { type: "spring", stiffness: 380, damping: 28, mass: 0.8, opacity: { duration: 0.1 } };
const MORPH_OUT: Transition = { type: "spring", stiffness: 520, damping: 40, mass: 0.6, opacity: { duration: 0.12, delay: 0.1 } };
/** The pill the panel starts from and returns to, tucked halfway behind the bar's edge. */
const SEED = { width: 112, height: 40 };
const TUCK = 28;
/** Room the panel wants above the bar before "auto" sends it below. */
const ROOM = 320;
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal";

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const contains = (text: string, query: string) => text.toLowerCase().includes(query.toLowerCase());

function Highlight({ text, query }: { text: string; query: string }) {
  const at = query ? text.toLowerCase().indexOf(query.toLowerCase()) : -1;
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <span className="font-semibold">{text.slice(at, at + query.length)}</span>
      {text.slice(at + query.length)}
    </>
  );
}

/**
 * A search bar that hugs its placeholder at rest, stretches when focused, and grows a panel of results out of its
 * edge. Pick a result, or build filter chips from suggestions and recent searches.
 */
export function MorphingSearch({
  results,
  onSelect,
  suggestions = [],
  chips: chipsProp,
  defaultChips = [],
  onChipsChange,
  maxChips,
  recents: recentsProp,
  defaultRecents = [],
  onRecentsChange,
  storageKey,
  maxRecents = 5,
  query: queryProp,
  defaultQuery = "",
  onQueryChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  loading = false,
  emptyMessage,
  side = "bottom",
  shortcut,
  placeholder,
  label,
  disabled = false,
  name,
  actions,
  form,
  labels,
  ref,
  onBlur,
  className = "",
  ...rest
}: MorphingSearchProps) {
  const fieldSkin = useSkin("field", "control");
  const menuSkin = useSkin("menu", "float");
  const words = { ...morphingSearchLabels, ...labels };
  const hintText = placeholder ?? words.placeholder;
  const reduce = useReduceMotion();
  const id = useId();
  const listId = `${id}-list`;
  const hintId = `${id}-hint`;
  const picking = results !== undefined;
  const [chips, setChips] = useControllableState(chipsProp, defaultChips, onChipsChange);
  const [query, setQuery] = useControllableState(queryProp, defaultQuery, onQueryChange);
  const [recents, setRecentsState, setRecentsQuietly] = useControllableState(recentsProp, defaultRecents, onRecentsChange);
  const [openState, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
  const open = openState && !disabled;
  const [cursor, setCursor] = useState({ key: "", index: 0 });
  const [marked, setMarked] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState({ text: "", count: 0 });
  const [placed, setPlaced] = useState<"top" | "bottom">(side === "top" ? "top" : "bottom");
  const [panelSize, setPanelSize] = useState({ width: 0, height: 0 });
  const root = useRef<HTMLDivElement>(null);
  const rootRefs = useMergedRefs(root, ref);
  const input = useRef<HTMLInputElement>(null);
  const chipRow = useRef<HTMLDivElement>(null);
  const mark = marked !== null && chips.includes(marked) ? marked : null;
  const announce = useCallback((text: string) => setAnnouncement((was) => ({ text, count: was.count + 1 })), []);

  // Recents persist only when the component owns them.
  const persist = storageKey && recentsProp === undefined ? storageKey : null;
  useEffect(() => {
    if (!persist) return;
    try {
      const stored: unknown = JSON.parse(window.localStorage.getItem(persist) ?? "null");
      if (Array.isArray(stored)) setRecentsQuietly(stored.filter((t): t is string => typeof t === "string").slice(0, maxRecents));
    } catch {
      // Storage can be blocked or hold something else; recents simply start empty.
    }
  }, [persist, maxRecents, setRecentsQuietly]);
  const setRecents = (next: string[]) => {
    setRecentsState(next);
    if (!persist) return;
    try {
      window.localStorage.setItem(persist, JSON.stringify(next));
    } catch {
      // A full or blocked store keeps this session's recents in memory only.
    }
  };

  const trimmed = query.trim();
  const rows = useMemo<Row[]>(() => {
    if (picking) {
      return (results ?? [])
        .filter((r) => !trimmed || contains([r.title, r.description ?? "", ...(r.keywords ?? [])].join(" "), trimmed))
        .map((r) => ({ kind: "result", id: r.id, label: r.title, result: r }));
    }
    if (!trimmed) return recents.map((term) => ({ kind: "recent", id: `recent:${term}`, label: term }));
    const seen = new Set([trimmed.toLowerCase(), ...chips.map((c) => c.toLowerCase())]);
    const matches: Row[] = [];
    for (const [kind, pool] of [["recent", recents], ["suggestion", suggestions]] as const) {
      for (const term of pool) {
        if (seen.has(term.toLowerCase()) || !contains(term, trimmed)) continue;
        seen.add(term.toLowerCase());
        matches.push({ kind, id: `${kind}:${term}`, label: term });
      }
    }
    return [{ kind: "query", id: `query:${trimmed}`, label: trimmed }, ...matches.slice(0, 6)];
  }, [picking, results, trimmed, recents, suggestions, chips]);

  // The highlight starts at the top for every new query.
  const activeIndex = rows.length === 0 ? -1 : cursor.key === trimmed ? Math.min(cursor.index, rows.length - 1) : 0;
  const moveTo = (index: number) => setCursor({ key: trimmed, index });
  const active = rows[activeIndex];
  const hasList = rows.length > 0;
  const hasPanel = hasList || loading || (picking && trimmed !== "");
  const panelOpen = open && hasPanel;
  const activeOption = panelOpen && active ? `${id}-option-${activeIndex}` : undefined;

  useEffect(() => {
    if (activeOption) document.getElementById(activeOption)?.scrollIntoView({ block: "nearest" });
  }, [activeOption]);

  // "auto" picks a side as the panel opens and keeps it until it closes.
  useLayoutEffect(() => {
    if (!panelOpen) return;
    if (side !== "auto") return setPlaced(side);
    const rect = root.current?.getBoundingClientRect();
    if (!rect) return;
    setPlaced(rect.top < ROOM && window.innerHeight - rect.bottom > rect.top ? "bottom" : "top");
  }, [panelOpen, side]);

  usePressOutside(open, root, () => setOpen(false));

  // The shortcut focuses the field from anywhere outside a text field.
  useEffect(() => {
    if (!shortcut || disabled) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return;
      if (event.key.toLowerCase() !== shortcut.toLowerCase() || isEditableTarget(event.target)) return;
      event.preventDefault();
      input.current?.focus();
      setOpen(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shortcut, disabled, setOpen]);

  // A chip added past the visible edge of a crowded row scrolls into view.
  const chipCount = useRef(chips.length);
  useEffect(() => {
    const row = chipRow.current;
    const added = chips.length > chipCount.current;
    chipCount.current = chips.length;
    if (row && added && row.scrollWidth > row.clientWidth) row.scrollTo({ left: row.scrollWidth, behavior: reduce ? "auto" : "smooth" });
  }, [chips.length, reduce]);

  const panelObserver = useRef<ResizeObserver | null>(null);
  const measurePanel = useCallback((node: HTMLDivElement | null) => {
    panelObserver.current?.disconnect();
    panelObserver.current = null;
    if (!node) return;
    const read = () => setPanelSize({ width: node.offsetWidth, height: node.offsetHeight });
    read();
    if (typeof ResizeObserver === "undefined") return;
    panelObserver.current = new ResizeObserver(read);
    panelObserver.current.observe(node);
  }, []);

  const full = maxChips !== undefined && chips.length >= maxChips;
  const addChip = (term: string) => {
    const value = term.trim();
    if (!value) return;
    const exists = chips.some((chip) => same(chip, value));
    if (!exists && full) return announce(fillLabel(words.full, { max: maxChips ?? 0 }));
    if (!exists) {
      setChips([...chips, value]);
      announce(fillLabel(words.added, { value }));
    }
    setRecents([value, ...recents.filter((r) => !same(r, value))].slice(0, maxRecents));
    setQuery("");
  };
  const removeChip = (term: string) => {
    setChips(chips.filter((chip) => chip !== term));
    announce(fillLabel(words.removed, { value: term }));
    input.current?.focus();
  };
  const removeRecent = (term: string) => {
    setRecents(recents.filter((r) => r !== term));
    announce(fillLabel(words.removedRecent, { value: term }));
  };
  const pick = (row: Row) => {
    if (row.kind === "result") {
      row.result.onSelect?.();
      onSelect?.(row.result);
      setQuery("");
      setOpen(false);
      return;
    }
    addChip(row.label);
  };
  const stepMark = (direction: 1 | -1) => {
    const at = mark === null ? chips.length : chips.indexOf(mark);
    const next = at + direction;
    setMarked(next >= chips.length ? null : (chips[Math.max(next, 0)] ?? null));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // An input method is composing: Enter and the arrows belong to it.
    if (event.nativeEvent.isComposing) return;
    const field = event.currentTarget;
    const atStart = field.selectionStart === 0 && field.selectionEnd === 0;
    if (mark !== null) {
      if (event.key === "Backspace" || event.key === "Delete") {
        event.preventDefault();
        setMarked(null);
        return removeChip(mark);
      }
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        return stepMark(event.key === "ArrowLeft" ? -1 : 1);
      }
      if (event.key === "Escape") {
        event.preventDefault();
        return setMarked(null);
      }
      setMarked(null);
    }
    if (event.key === "Escape") {
      // One step per press: the text first, then the panel. With nothing to undo the key is left alone.
      if (query !== "") {
        event.preventDefault();
        setQuery("");
      } else if (open) {
        event.preventDefault();
        setOpen(false);
      }
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) return setOpen(true);
      if (rows.length) moveTo((activeIndex + (event.key === "ArrowDown" ? 1 : -1) + rows.length) % rows.length);
      return;
    }
    if (event.key === "Home" && panelOpen && hasList && event.ctrlKey) {
      event.preventDefault();
      return moveTo(0);
    }
    if (event.key === "Enter") {
      if (!panelOpen || !active) return;
      event.preventDefault();
      return pick(active);
    }
    if (event.key === "Delete" && panelOpen && active?.kind === "recent") {
      event.preventDefault();
      return removeRecent(active.label);
    }
    if (!picking && event.key === "Backspace" && atStart && chips.length > 0) {
      // Mark first, remove on the second press, so one stray key never loses a filter.
      event.preventDefault();
      const last = chips[chips.length - 1]!;
      setMarked(last);
      return announce(`${last} selected. Press Backspace again to remove it.`);
    }
    if (!picking && event.key === "ArrowLeft" && atStart && chips.length > 0) {
      event.preventDefault();
      stepMark(-1);
    }
  };

  // A press on the bar that is not one of its controls lands in the field.
  const focusField = (event: ReactPointerEvent) => {
    if (disabled || (event.target as Element).closest("button, input, a")) return;
    event.preventDefault();
    input.current?.focus();
    setOpen(true);
  };

  const layout = reduce ? { duration: 0 } : springs.glide;
  const below = placed === "bottom";
  const seed = { ...SEED, y: below ? -TUCK : TUCK };
  const hint = picking ? words.hintResults : words.hintFilters;
  const heading = picking ? words.results : trimmed ? words.suggestions : words.recent;

  return (
    <div
      {...rest}
      ref={rootRefs}
      onBlur={(event) => {
        onBlur?.(event);
        if (root.current?.contains(event.relatedTarget as Node | null)) return;
        setMarked(null);
        setOpen(false);
      }}
      className={`relative flex h-12 w-full max-w-xl justify-center ${disabled ? "opacity-50" : ""} ${className}`}
    >
      <AnimatePresence>
        {panelOpen && (
          <motion.div key="panel" className={`absolute inset-x-0 z-10 ${below ? "top-full mt-2" : "bottom-full mb-2"}`} exit={{ opacity: 1, transition: { duration: reduce ? 0 : 0.3 } }}>
            {/* The surface starts as a small pill at the bar's edge and springs out to the size of what it holds.
                Width and height animate rather than scale, so the corners stay true. */}
            <motion.div
              {...menuSkin?.host}
              aria-hidden
              initial={reduce ? { opacity: 0 } : { ...seed, opacity: 0 }}
              animate={{ width: panelSize.width || "100%", height: panelSize.height || "auto", y: 0, opacity: 1 }}
              exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { ...seed, opacity: 0, transition: MORPH_OUT }}
              transition={reduce ? { duration: 0 } : MORPH_IN}
              style={{ x: "-50%" }}
              className={`absolute left-1/2 rounded-panel-lg bg-float shadow-floating ${below ? "top-0" : "bottom-0"}`}
            >{menuSkin?.layer}</motion.div>
            {/* The content waits for the shape and leaves before it goes. */}
            <motion.div
              ref={measurePanel}
              initial={{ opacity: 0, y: reduce ? 0 : below ? -6 : 6 }}
              animate={{ opacity: 1, y: 0, transition: reduce ? { duration: 0 } : { duration: 0.18, ease: easings.out, delay: 0.12 } }}
              exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.08 } }}
              className="relative p-2"
            >
              <div className="flex h-8 items-center justify-between px-3">
                <span className="text-caption font-medium text-ink-muted">{heading}</span>
                {!picking && !trimmed && recents.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setRecents([]);
                      announce(words.cleared);
                      input.current?.focus();
                    }}
                    className={`rounded-full px-2 py-1 text-caption text-ink-muted transition-colors hover:text-ink ${ring}`}
                  >
                    {words.clear}
                  </button>
                )}
              </div>
              {hasList && (
                <div id={listId} role="listbox" aria-label={picking ? words.results : trimmed ? words.suggestions : words.recentSearches} aria-busy={loading || undefined} className="max-h-[min(20rem,45vh)] overflow-y-auto overscroll-contain">
                  {rows.map((row, index) => {
                    const selected = index === activeIndex;
                    const result = row.kind === "result" ? row.result : null;
                    return (
                      // Driven from the field (arrows, Enter); options never take focus, as aria-activedescendant expects.
                      <div
                        key={row.id}
                        id={`${id}-option-${index}`}
                        role="option"
                        aria-selected={selected}
                        onPointerDown={(event) => event.preventDefault()}
                        onPointerMove={() => !selected && moveTo(index)}
                        onClick={() => pick(row)}
                        className={`relative flex cursor-pointer items-center gap-3 rounded-control px-3 text-body text-ink ${result?.description ? "min-h-12 py-1.5" : "h-10"}`}
                      >
                        {selected && <motion.span layoutId={`${id}-active`} transition={layout} className="absolute inset-0 rounded-control bg-tint" />}
                        <span className="relative grid size-4 shrink-0 place-items-center text-ink-muted [&_svg]:size-4">
                          {result ? (result.icon ?? <Search />) : row.kind === "recent" ? <Clock /> : <Search />}
                        </span>
                        <span className="relative min-w-0 flex-1">
                          <span className="block truncate">{row.kind === "query" ? row.label : <Highlight text={row.label} query={trimmed} />}</span>
                          {result?.description && <span className="block truncate text-caption text-ink-muted">{result.description}</span>}
                        </span>
                        {row.kind === "recent" && (
                          // Pointer shortcut only: an option cannot hold a second control, so Delete does it from the keyboard.
                          <span
                            aria-hidden
                            onClick={(event) => {
                              event.stopPropagation();
                              removeRecent(row.label);
                            }}
                            className="relative grid size-7 shrink-0 place-items-center rounded-full text-ink-muted transition-colors hover:bg-ink/10 hover:text-ink"
                          >
                            <X className="size-3.5" />
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
              {picking && !hasList && !loading && <p className="px-3 pb-3 pt-1 text-body text-ink-muted">{emptyMessage ?? words.empty}</p>}
              {loading && (
                <div className="flex h-10 items-center gap-3 px-3 text-body text-ink-muted">
                  <LoaderCircle aria-hidden className="size-4 motion-safe:animate-spin" />
                  {words.searching}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        {...fieldSkin?.host}
        layout
        transition={layout}
        onPointerDown={focusField}
        className={`relative z-20 flex h-12 min-w-0 items-center gap-2 rounded-full bg-panel ps-4 shadow-control ${actions ? "pe-1.5" : "pe-4"} ${disabled ? "cursor-not-allowed" : "cursor-text"} ${open ? "w-full" : "w-fit max-w-full"}`}
      >
        {fieldSkin?.layer}
        <Search aria-hidden className="size-5 shrink-0 text-ink-muted" />
        {!picking && (
          <div
            ref={chipRow}
            className={`relative flex min-w-0 items-center gap-1.5 overflow-x-auto [scrollbar-width:none] ${chips.length > 0 ? "-mx-1.5 px-1.5" : ""}`}
          >
            <AnimatePresence initial={false} mode="popLayout">
              {chips.map((chip) => (
                <motion.span
                  key={chip}
                  layout={reduce ? false : "position"}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6, filter: "blur(4px)" }}
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                  exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.6, filter: "blur(4px)", transition: { duration: durations.fast, ease: easings.out } }}
                  transition={reduce ? { duration: 0 } : { ...springs.snap, opacity: { duration: 0.16 }, filter: { duration: 0.2 } }}
                  style={{ transformOrigin: "left center" }}
                  className={`flex h-8 shrink-0 items-center gap-0.5 rounded-full ps-3 pe-0.5 text-label text-ink transition-[background-color,box-shadow] duration-150 ${
                    mark === chip ? "bg-signal-wash shadow-[inset_0_0_0_2px_var(--kiln-signal)]" : "bg-tint"
                  }`}
                >
                  <span className="max-w-40 truncate" title={chip}>
                    {chip}
                  </span>
                  <button
                    type="button"
                    disabled={disabled}
                    aria-label={fillLabel(words.removeChip, { value: chip })}
                    onClick={() => removeChip(chip)}
                    className={`grid size-7 shrink-0 place-items-center rounded-full text-ink-muted transition-colors hover:bg-ink/10 hover:text-ink disabled:pointer-events-none ${ring}`}
                  >
                    <X aria-hidden className="size-3.5" />
                  </button>
                </motion.span>
              ))}
            </AnimatePresence>
          </div>
        )}
        <motion.input
          ref={input}
          layout={reduce ? false : "position"}
          transition={layout}
          type="text"
          role="combobox"
          aria-label={label ?? hintText}
          aria-expanded={panelOpen}
          aria-controls={panelOpen && hasList ? listId : undefined}
          aria-autocomplete="list"
          aria-activedescendant={activeOption}
          aria-describedby={hintId}
          aria-keyshortcuts={shortcut ? shortcut.toUpperCase() : undefined}
          autoComplete="off"
          spellCheck={false}
          enterKeyHint={picking ? "go" : "search"}
          disabled={disabled}
          value={query}
          placeholder={hintText}
          onChange={(event) => {
            setQuery(event.target.value);
            if (!open) setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onKeyDown={onKeyDown}
          // At rest the field is as wide as its placeholder, so the bar hugs it.
          style={open ? undefined : { width: `${Math.max(hintText.length, 6) + 2}ch` }}
          className={`h-9 min-w-24 bg-transparent text-body-lg text-ink outline-none placeholder:text-ink-faint disabled:cursor-not-allowed ${open ? "flex-1" : ""}`}
        />
        {shortcut && !open && !query && (
          <Kbd aria-hidden className="shrink-0">
            {shortcut.toUpperCase()}
          </Kbd>
        )}
        {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
      </motion.div>

      <FormValue name={name} form={form} value={chips} disabled={disabled} />
      <span id={hintId} className="sr-only">
        {hint}
      </span>
      <span aria-live="polite" className="sr-only">
        {announcement.text}
        {/* An invisible change, so the same message twice is still announced. */}
        {announcement.count % 2 ? " " : ""}
      </span>
    </div>
  );
}
