/*!
 * Kiln · Porcelain · Command palette
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/command-palette/command-palette.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/command-palette.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: Arc's search ranking, highlight and list in a native modal <dialog> (src/core/modal.ts), with
 * beUI's global shortcut, Recent group and key hints. Token utilities instead of CSS modules, Kiln's API (a trigger or
 * a controlled `open`, `recent` / `defaultRecent` / `onRecentChange`, `onSelect` per item), nested pages, and Kbd for
 * shortcuts. Fixes: options are not buttons (a listbox holds only options and groups, and DOM focus stays in the
 * field), the empty message sits outside the listbox, and disabled commands are skipped by the arrow keys.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, animate, motion, useIsPresent, useMotionValue, type ValueAnimationTransition } from "motion/react";
import { ChevronRight, Search, X } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useModal, useModalState, type ModalTrigger } from "../../../../core/modal.js";
import { Kbd } from "../data-display/kbd.js";
import { fillLabel } from "../../../../core/controls.js";

export interface CommandPaletteItem {
  /** Unique across the palette, nested pages included. Recent stores it. */
  id: string;
  /** The command's title, which the search matches first, e.g. "Duplicate project". */
  label: string;
  /** A short line after the title, e.g. "Make a copy with its settings". Search matches it at word starts. */
  description?: string;
  /** The heading it is listed under, e.g. "Projects". Items without one go under "Commands". */
  group?: string;
  /** Other words that find it, e.g. ["copy", "clone"]. */
  keywords?: string[];
  /** A 16 px icon before the title, e.g. `<Copy />`. */
  icon?: ReactNode;
  /** The keys of its shortcut, e.g. ["⌘", "D"]. The palette only shows them; your app handles the keys. */
  shortcut?: string[];
  /** Listed but can't be chosen; the arrow keys skip it. */
  disabled?: boolean;
  /** Runs when it is chosen. */
  onSelect?: () => void;
  /** Choosing it opens a page of these commands instead, e.g. the themes under "Change theme". Backspace goes back. */
  items?: CommandPaletteItem[];
}

export interface CommandPaletteProps {
  /** The commands, in the order they show while the search is empty. */
  items: CommandPaletteItem[];
  /** A button that opens it, e.g. `<Button shortcut={["⌘", "K"]}>Search</Button>`. */
  trigger?: ModalTrigger;
  /** Controlled open state. */
  open?: boolean;
  /** Open on first render, uncontrolled. */
  defaultOpen?: boolean;
  /** Called with true when the trigger or the shortcut opens it, and with false when it closes. */
  onOpenChange?: (open: boolean) => void;
  /** The letter that opens and closes it from anywhere with ⌘ or Ctrl, e.g. "k". False turns the shortcut off. */
  shortcut?: string | false;
  /** Runs after an item's own `onSelect`, with the item, e.g. to log usage. */
  onSelect?: (item: CommandPaletteItem) => void;
  /** Close once a command is chosen. Turn it off for a palette that runs several in a row. */
  closeOnSelect?: boolean;
  /** The search field's hint, which also names it, e.g. "Search commands". */
  placeholder?: string;
  /** Shown when nothing matches. */
  emptyMessage?: string;
  /** Recently chosen ids, newest first, listed under Recent while the search is empty. */
  recent?: string[];
  /** Recent ids to start with, uncontrolled. */
  defaultRecent?: string[];
  /** Called with the new list after a command is chosen. Store it to keep Recent across visits. */
  onRecentChange?: (recent: string[]) => void;
  /** How many commands Recent keeps. */
  recentLimit?: number;
  /** The Recent group's heading. */
  recentLabel?: string;
  /** Names the palette for screen readers. */
  "aria-label"?: string;
  /** The other words it writes itself, e.g. { close: "Fermer", results: (n) => `${n} résultats` }. */
  labels?: Partial<CommandPaletteLabels>;
  /** Classes for the panel. */
  className?: string;
}

/** The words Command palette writes itself, besides `placeholder`, `emptyMessage` and `recentLabel`. */
export interface CommandPaletteLabels {
  /** Names the button that empties the search. */
  clear: string;
  /** Names the close button. */
  close: string;
  /** The heading for items without a group, and the list's name at the top level. */
  commands: string;
  /** The search field's hint inside a page of commands, e.g. (page) => `Search ${page}`. */
  searchIn: (page: string) => string;
  /** Read out as the matches change, e.g. (n) => `${n} results`. */
  results: (count: number) => string;
  /** The heading when nothing matches the search; `{message}` is `emptyMessage`: "{message} for “{query}”". */
  noMatchesFor: string;
  /** Under that heading: "Try a different word, or clear the search." */
  tryAgain: string;
  /** The close button's key hint, where there is a keyboard: "Esc". */
  escape: string;
  // The key hints along the bottom
  /** After the arrow keys: "to move". */
  hintMove: string;
  /** After Return: "to choose". */
  hintChoose: string;
  /** After Backspace, inside a page: "to go back". */
  hintBack: string;
  /** The Escape key: "esc". */
  hintEscape: string;
  /** After Escape: "to close". */
  hintClose: string;
}

const LABELS: CommandPaletteLabels = {
  clear: "Clear search",
  close: "Close",
  commands: "Commands",
  searchIn: (page) => `Search ${page}`,
  results: (count) => `${count} ${count === 1 ? "result" : "results"}`,
  noMatchesFor: "{message} for “{query}”",
  tryAgain: "Try a different word, or clear the search.",
  escape: "Esc",
  hintMove: "to move",
  hintChoose: "to choose",
  hintBack: "to go back",
  hintEscape: "esc",
  hintClose: "to close",
};

/* Search ranking, from Arc ----------------------------------------------------------------------------- */

type Range = [start: number, end: number];
interface Ranked {
  item: CommandPaletteItem;
  score: number;
  ranges: Range[];
  order: number;
}

/** The first index where `word` starts a word of `text`, or -1. */
function wordStart(text: string, word: string) {
  for (let at = text.indexOf(word); at !== -1; at = text.indexOf(word, at + 1)) if (at === 0 || !/[\p{L}\p{N}]/u.test(text.charAt(at - 1))) return at;
  return -1;
}
/** Letters typed in order, starting at a word, within a short span: "dup pr" finds "Duplicate project", "shpr" finds "Share project". */
function subsequence(text: string, word: string): Range[] | null {
  if (word.length < 2) return null;
  for (let start = text.indexOf(word.charAt(0)); start !== -1; start = text.indexOf(word.charAt(0), start + 1)) {
    if (start > 0 && /[\p{L}\p{N}]/u.test(text.charAt(start - 1))) continue;
    const ranges: Range[] = [[start, start + 1]];
    let at = start;
    for (let i = 1; i < word.length && at !== -1; i++) {
      at = text.indexOf(word.charAt(i), at + 1);
      if (at === -1) break;
      const last = ranges[ranges.length - 1];
      if (last && last[1] === at) last[1] = at + 1;
      else ranges.push([at, at + 1]);
    }
    if (at !== -1 && at - start < word.length * 3) return ranges;
  }
  return null;
}
/** Scores one search word: the label counts most and a prefix ranks first. Descriptions and keywords match only at a
 *  word start, so "test" never finds "latest". */
function scoreWord(item: CommandPaletteItem, label: string, word: string): { score: number; ranges: Range[] } | null {
  const inLabel = wordStart(label, word);
  if (inLabel === 0) return { score: 100, ranges: [[0, word.length]] };
  if (inLabel > 0) return { score: 80, ranges: [[inLabel, inLabel + word.length]] };
  const inside = word.length >= 3 ? label.indexOf(word) : -1;
  if (inside > 0) return { score: 50, ranges: [[inside, inside + word.length]] };
  if (item.keywords?.some((keyword) => wordStart(keyword.toLowerCase(), word) !== -1)) return { score: 40, ranges: [] };
  if (item.description && wordStart(item.description.toLowerCase(), word) !== -1) return { score: 25, ranges: [] };
  const loose = subsequence(label, word);
  return loose ? { score: 10, ranges: loose } : null;
}
/** Every word of the query has to match somewhere; the best matches come first, ties keep the order they were given in. */
function rank(items: CommandPaletteItem[], query: string): Ranked[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return items.map((item, order) => ({ item, score: 0, ranges: [], order }));
  const ranked: Ranked[] = [];
  items.forEach((item, order) => {
    const label = item.label.toLowerCase();
    let score = 0;
    const ranges: Range[] = [];
    for (const word of words) {
      const match = scoreWord(item, label, word);
      if (!match) return;
      score += match.score;
      ranges.push(...match.ranges);
    }
    ranked.push({ item, score, ranges, order });
  });
  return ranked.sort((a, b) => b.score - a.score || a.order - b.order);
}
/** The label with its matched letters in medium weight. */
function Highlighted({ text, ranges }: { text: string; ranges: Range[] }) {
  if (!ranges.length) return <>{text}</>;
  const marked = new Array<boolean>(text.length).fill(false);
  for (const [start, end] of ranges) for (let i = start; i < end; i++) marked[i] = true;
  const parts: ReactNode[] = [];
  for (let i = 0; i < text.length; ) {
    let end = i;
    while (end < text.length && marked[end] === marked[i]) end++;
    parts.push(
      marked[i] ? (
        <mark key={i} className="bg-transparent font-semibold text-ink">
          {text.slice(i, end)}
        </mark>
      ) : (
        text.slice(i, end)
      ),
    );
    i = end;
  }
  return <>{parts}</>;
}

/** Every item by id, nested pages included, so Recent can list a command from any page. */
function index(items: CommandPaletteItem[], into = new Map<string, CommandPaletteItem>()) {
  for (const item of items) {
    into.set(item.id, item);
    if (item.items) index(item.items, into);
  }
  return into;
}

/* The palette ------------------------------------------------------------------------------------------ */

export function CommandPalette({
  items,
  trigger,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  shortcut = "k",
  onSelect,
  closeOnSelect = true,
  placeholder = "Search commands",
  emptyMessage = "No results",
  recent: recentProp,
  defaultRecent = [],
  onRecentChange,
  recentLimit = 5,
  recentLabel = "Recent",
  "aria-label": ariaLabel = "Command palette",
  labels,
  className = "",
}: CommandPaletteProps) {
  const modal = useModalState({ open: openProp, defaultOpen, onOpenChange, trigger });
  const { open, setOpen } = modal;
  const close = useCallback(() => setOpen(false), [setOpen]);
  const [ownRecent, setOwnRecent] = useState(defaultRecent);
  const recent = recentProp ?? ownRecent;
  const setRecent = (next: string[]) => {
    if (recentProp === undefined) setOwnRecent(next);
    onRecentChange?.(next);
  };

  // ⌘K / Ctrl K opens it from anywhere on the page, and closes it again.
  useEffect(() => {
    if (!shortcut) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || !(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== shortcut.toLowerCase()) return;
      e.preventDefault();
      setOpen(!open);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [shortcut, open, setOpen]);

  return (
    <>
      {modal.trigger}
      {modal.host.root &&
        createPortal(
          <AnimatePresence>
            {open && (
              <PaletteFrame
                key="palette"
                id={modal.id}
                dark={modal.host.dark}
                items={items}
                recent={recent}
                onChoose={(item) => {
                  setRecent([item.id, ...recent.filter((r) => r !== item.id)].slice(0, Math.max(recentLimit, 0)));
                  item.onSelect?.();
                  onSelect?.(item);
                  if (closeOnSelect) close();
                }}
                closeOnSelect={closeOnSelect}
                placeholder={placeholder}
                emptyMessage={emptyMessage}
                recentLimit={recentLimit}
                recentLabel={recentLabel}
                ariaLabel={ariaLabel}
                labels={{ ...LABELS, ...labels }}
                className={className}
                close={close}
                returnFocus={modal.opener}
              />
            )}
          </AnimatePresence>,
          modal.host.root,
        )}
    </>
  );
}

interface FrameProps {
  id: string;
  dark: boolean;
  items: CommandPaletteItem[];
  recent: string[];
  onChoose: (item: CommandPaletteItem) => void;
  closeOnSelect: boolean;
  placeholder: string;
  emptyMessage: string;
  recentLimit: number;
  recentLabel: string;
  ariaLabel: string;
  labels: CommandPaletteLabels;
  className: string;
  close: () => void;
  returnFocus: () => HTMLElement | null;
}

interface Group {
  label: string;
  rows: { item: CommandPaletteItem; index: number; ranges: Range[] }[];
}

function PaletteFrame({ id, dark, items, recent, onChoose, closeOnSelect, placeholder, emptyMessage, recentLimit, recentLabel, ariaLabel, labels, className, close, returnFocus }: FrameProps) {
  const dialogSkin = useSkin("dialog", "panel");
  const present = useIsPresent();
  const reduce = useReduceMotion();
  const uid = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const pressedBackdrop = useRef(false);
  const lastPointer = useRef({ x: -1, y: -1 });
  const [query, setQuery] = useState("");
  const [pages, setPages] = useState<CommandPaletteItem[]>([]);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [listHeight, setListHeight] = useState<number | "auto">("auto");
  const highlightShown = useRef(false);
  const highlightY = useMotionValue(0);
  const highlightHeight = useMotionValue(0);
  const highlightOpacity = useMotionValue(0);

  const modal = useModal(dialog, { active: present, onEscape: close, initialFocus: () => inputRef.current, returnFocus });

  const page = pages[pages.length - 1];
  const pageItems = page?.items ?? items;
  const byId = useMemo(() => index(items), [items]);

  // Groups follow their best match, and the list reads top to bottom in that order, so the arrow keys walk what you
  // see. With an empty search on the first page, Recent comes first and its commands leave their own groups.
  const { groups, flat } = useMemo(() => {
    const recentItems = !page && !query.trim() ? recent.map((r) => byId.get(r)).filter((item): item is CommandPaletteItem => !!item).slice(0, recentLimit) : [];
    const listed = new Set(recentItems);
    const map = new Map<string, Ranked[]>();
    if (recentItems.length) map.set(recentLabel, recentItems.map((item, order) => ({ item, score: 0, ranges: [], order })));
    for (const entry of rank(pageItems, query)) {
      if (listed.has(entry.item)) continue;
      const group = entry.item.group ?? labels.commands;
      map.set(group, [...(map.get(group) ?? []), entry]);
    }
    const all: CommandPaletteItem[] = [];
    const out: Group[] = [...map.entries()].map(([label, entries]) => ({ label, rows: entries.map(({ item, ranges }) => ({ item, ranges, index: all.push(item) - 1 })) }));
    return { groups: out, flat: all };
  }, [byId, page, pageItems, query, recent, recentLabel, recentLimit, labels.commands]);

  const firstEnabled = flat.findIndex((item) => !item.disabled);
  // An icon column only when some command brings an icon, so a list without them has no dead gap.
  const hasIcons = flat.some((item) => item.icon);
  // The first command is active until the pointer or the arrow keys pick another, so Enter always has a target.
  const active = flat.length && firstEnabled >= 0 ? Math.min(activeIndex ?? firstEnabled, flat.length - 1) : -1;
  const optionId = (i: number) => `${uid}-option-${i}`;
  const activeId = active >= 0 ? optionId(active) : undefined;

  // The results frame follows the height of the list (or the empty message), so filtering closes or opens the gap
  // instead of snapping.
  useLayoutEffect(() => {
    const results = resultsRef.current;
    if (!results || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => setListHeight(Math.round(entry?.borderBoxSize?.[0]?.blockSize ?? results.offsetHeight)));
    observer.observe(results);
    return () => observer.disconnect();
  }, []);

  // One highlight follows the active command on a spring, for the pointer and the arrow keys alike.
  useLayoutEffect(() => {
    const node = activeId ? document.getElementById(activeId) : null;
    if (!node) {
      highlightShown.current = false;
      animate(highlightOpacity, 0, { duration: reduce ? 0 : durations.instant });
      return;
    }
    const move: ValueAnimationTransition<number> = !highlightShown.current || reduce ? { duration: 0 } : springs.snap;
    // Rows sit inside positioned groups, so their offset is summed up to the list.
    let y = 0;
    for (let el: HTMLElement | null = node; el && el !== listRef.current; el = el.offsetParent as HTMLElement | null) y += el.offsetTop;
    animate(highlightY, y, move);
    animate(highlightHeight, node.offsetHeight, move);
    animate(highlightOpacity, 1, { duration: reduce ? 0 : durations.instant });
    highlightShown.current = true;
  }, [activeId, flat, reduce, highlightY, highlightHeight, highlightOpacity]);

  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: "nearest" });
  }, [activeId]);

  const reset = () => {
    setQuery("");
    setActiveIndex(null);
  };
  const choose = (item: CommandPaletteItem) => {
    if (item.disabled) return;
    if (item.items) {
      setPages([...pages, item]);
      reset();
      inputRef.current?.focus();
      return;
    }
    onChoose(item);
    if (!closeOnSelect) {
      setPages([]);
      reset();
    }
  };
  /** The next command that can be chosen, from `from` in `step` direction, staying put at the ends. */
  const step = (from: number, dir: 1 | -1) => {
    for (let i = from + dir; i >= 0 && i < flat.length; i += dir) if (!flat[i]?.disabled) return i;
    return from;
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    // An IME is composing: Enter picks a candidate and Escape drops it.
    if (event.nativeEvent.isComposing) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (flat.length) setActiveIndex(step(active, event.key === "ArrowDown" ? 1 : -1));
    } else if (event.key === "Enter") {
      const target = flat[active];
      if (!target) return;
      event.preventDefault();
      choose(target);
    } else if (event.key === "Escape") {
      // Back out one step at a time: the page, then the search, then the palette (left to the modal).
      if (pages.length) {
        event.preventDefault();
        setPages(pages.slice(0, -1));
        reset();
      } else if (query) {
        event.preventDefault();
        reset();
      }
    } else if (event.key === "Backspace" && !query && pages.length) {
      event.preventDefault();
      setPages(pages.slice(0, -1));
      setActiveIndex(null);
    }
  };

  const pointerMove = (i: number) => (event: ReactPointerEvent<HTMLDivElement>) => {
    // Ignore the synthetic moves browsers send while the list scrolls under a still pointer.
    if (event.clientX === lastPointer.current.x && event.clientY === lastPointer.current.y) return;
    lastPointer.current = { x: event.clientX, y: event.clientY };
    if (i !== active && !flat[i]?.disabled) setActiveIndex(i);
  };

  const fadeIn = { duration: reduce ? durations.instant : durations.base, ease: easings.out };
  const fadeOut = { duration: reduce ? 0 : durations.fast, ease: easings.out };
  const from = reduce ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.98 };
  const enter = reduce ? fadeIn : { default: springs.glide, opacity: { duration: durations.fast, ease: easings.out } };
  const trimmed = query.trim();
  const listId = `${uid}-list`;
  const searchLabel = page ? labels.searchIn(page.label) : placeholder;

  return (
    <dialog
      ref={dialog}
      id={id}
      aria-modal="true"
      aria-label={ariaLabel}
      tabIndex={-1}
      data-closing={present ? undefined : ""}
      onKeyDown={modal.onKeyDown}
      className={`fixed inset-0 m-0 size-full max-h-none max-w-none overflow-visible [container-type:size] border-0 bg-transparent p-0 text-ink outline-none backdrop:bg-transparent data-[closing]:pointer-events-none ${dark ? "dark" : ""}`}
    >
      <motion.div
        aria-hidden
        className="absolute inset-0 bg-scrim backdrop-blur-xs"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: fadeOut }}
        transition={fadeIn}
      />
      <div
        className="absolute inset-0 flex items-start justify-center px-3 pt-[12cqh] sm:px-6"
        onPointerDown={(e) => (pressedBackdrop.current = e.target === e.currentTarget)}
        onClick={(e) => {
          if (pressedBackdrop.current && e.target === e.currentTarget) close();
          pressedBackdrop.current = false;
        }}
      >
        <motion.div
          {...dialogSkin?.host}
          onUpdate={dialogSkin?.moved && (() => dialog.current && dialogSkin.moved?.(dialog.current))}
          initial={from}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduce ? { opacity: 0, transition: fadeOut } : { opacity: 0, y: 4, scale: 0.98, transition: fadeOut }}
          transition={enter}
          className={`flex max-h-[76cqh] w-full max-w-xl origin-top flex-col overflow-hidden rounded-panel-lg bg-panel text-start text-body leading-5 text-ink shadow-floating dark:bg-float ${className}`}
        >
          {dialogSkin?.layer}
          <div className="flex min-h-14 shrink-0 items-center gap-2.5 border-b border-line-soft px-4">
            <Search aria-hidden size={18} strokeWidth={1.75} className="shrink-0 text-ink-muted" />
            {page && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-chip bg-tint px-2 py-0.5 text-label font-medium text-ink">
                {page.label}
                <ChevronRight aria-hidden size={14} className="text-ink-muted rtl:-scale-x-100" />
              </span>
            )}
            <input
              ref={inputRef}
              role="combobox"
              aria-label={searchLabel}
              aria-autocomplete="list"
              aria-expanded="true"
              aria-controls={listId}
              aria-activedescendant={activeId}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveIndex(null);
              }}
              onKeyDown={onKeyDown}
              placeholder={searchLabel}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              // 16 px on phones, so iOS does not zoom the page when the field takes focus.
              className="h-12 min-w-0 flex-1 bg-transparent text-lead text-ink outline-none placeholder:text-ink-faint sm:text-body-lg"
            />
            {query && (
              <button
                type="button"
                aria-label={labels.clear}
                onClick={() => {
                  reset();
                  inputRef.current?.focus();
                }}
                className="grid size-7 shrink-0 place-items-center rounded-full text-ink-muted outline-none transition-colors hover:bg-tint hover:text-ink focus-visible:ring-2 focus-visible:ring-signal"
              >
                <X aria-hidden size={16} />
              </button>
            )}
            <button
              type="button"
              aria-label={labels.close}
              onClick={close}
              // A key hint where there is a keyboard; on phones a word, so it never sits as a second X beside Clear.
              className="grid h-7 min-w-7 shrink-0 place-items-center rounded-chip px-1.5 font-medium outline-none transition-colors hover:bg-tint hover:text-ink focus-visible:ring-2 focus-visible:ring-signal max-sm:-me-1.5 max-sm:text-body max-sm:text-ink sm:border sm:border-line-soft sm:text-caption sm:text-ink-muted"
            >
              <span aria-hidden className="max-sm:hidden">
                {labels.escape}
              </span>
              <span className="sm:hidden">{labels.close}</span>
            </button>
          </div>
          <motion.div className="min-h-0 overflow-hidden" initial={false} animate={{ height: listHeight }} transition={reduce ? { duration: 0 } : springs.glide}>
            <div ref={resultsRef}>
            <div
              ref={listRef}
              id={listId}
              role="listbox"
              aria-label={page ? page.label : labels.commands}
              // Focus stays in the search field: a press on a command must not move it to the dialog.
              onMouseDown={(e) => e.preventDefault()}
              className={`relative max-h-[min(22rem,calc(76cqh-7rem))] overflow-y-auto overscroll-contain ${flat.length ? "p-2" : ""}`}
            >
              <motion.span aria-hidden className="pointer-events-none absolute inset-x-2 top-0 rounded-control-sm bg-ink/[0.06]" style={{ y: highlightY, height: highlightHeight, opacity: highlightOpacity }} />
              {groups.map((group, g) => (
                <div key={group.label} role="group" aria-label={group.label} className={`relative ${g > 0 ? "mt-1.5" : ""}`}>
                  <div aria-hidden className="px-2.5 pb-1 pt-2 text-caption font-medium leading-4 text-ink-muted">
                    {group.label}
                  </div>
                  {group.rows.map(({ item, index: i, ranges }) => (
                    <div
                      key={item.id}
                      id={optionId(i)}
                      role="option"
                      aria-selected={i === active}
                      aria-disabled={item.disabled || undefined}
                      onClick={() => choose(item)}
                      onPointerMove={pointerMove(i)}
                      className={`relative flex h-10 items-center gap-2.5 rounded-control-sm px-2.5 ${item.disabled ? "opacity-[0.45]" : "cursor-pointer"}`}
                    >
                      {hasIcons && (
                        <span aria-hidden className={`grid size-4 shrink-0 place-items-center transition-colors duration-150 [&_svg]:size-4 ${i === active ? "text-ink" : "text-ink-muted"}`}>
                          {item.icon}
                        </span>
                      )}
                      <span className="flex min-w-0 flex-1 items-baseline gap-2">
                        <span className="max-w-full shrink-0 truncate text-body text-ink">
                          <Highlighted text={item.label} ranges={ranges} />
                        </span>
                        {item.description && <span className="min-w-0 truncate text-caption text-ink-muted">{item.description}</span>}
                      </span>
                      {item.items && <ChevronRight aria-hidden size={16} className="shrink-0 text-ink-muted rtl:-scale-x-100" />}
                      {item.shortcut && item.shortcut.length > 0 && (
                        <span className="ms-auto flex shrink-0 gap-1 max-sm:hidden">
                          {item.shortcut.map((k, n) => (
                            <Kbd key={`${k}-${n}`}>{k}</Kbd>
                          ))}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              ))}
            </div>
            {/* Outside the listbox, which may only hold options and groups. */}
            {flat.length === 0 && (
              <div className="grid justify-items-center gap-1 px-4 pb-8 pt-7 text-center">
                <Search aria-hidden size={20} className="mb-1.5 text-ink-faint" />
                <p className="max-w-full truncate text-body font-medium text-ink">{trimmed ? fillLabel(labels.noMatchesFor, { message: emptyMessage, query: trimmed }) : emptyMessage}</p>
                {trimmed && <p className="text-caption text-ink-muted">{labels.tryAgain}</p>}
              </div>
            )}
            </div>
          </motion.div>
          <div className="flex shrink-0 items-center gap-4 border-t border-line-soft px-4 py-2.5 text-caption leading-4 text-ink-muted max-sm:hidden" aria-hidden>
            <span className="inline-flex items-center gap-1.5">
              <Kbd>↑</Kbd>
              <Kbd>↓</Kbd>
              {labels.hintMove}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Kbd>↵</Kbd>
              {labels.hintChoose}
            </span>
            {pages.length > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <Kbd>⌫</Kbd>
                {labels.hintBack}
              </span>
            )}
            <span className="ms-auto inline-flex items-center gap-1.5">
              <Kbd>{labels.hintEscape}</Kbd>
              {labels.hintClose}
            </span>
          </div>
          <span role="status" aria-live="polite" className="sr-only">
            {trimmed ? (flat.length ? labels.results(flat.length) : emptyMessage) : ""}
          </span>
        </motion.div>
      </div>
    </dialog>
  );
}
