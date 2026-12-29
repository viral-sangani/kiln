/*!
 * Kiln · Porcelain · Search input
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/text-entry/search-input.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from UI Stacks, components/text-entry/expanding-search.tsx @ 71248f2 (`collapsible`: the round button that opens
 * into a field, and the result count).
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 * Also: the Recent rows' remove control is pointer-only (accessibility fix, see the comment there); the field is the
 * browser's own unless `value` is passed, so forms, autofill and form libraries reach it; every word is in `labels`.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type ComponentProps, type FocusEvent, type KeyboardEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Clock, LoaderCircle, Search, X } from "lucide-react";
import { fillLabel } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { setNativeValue, useNativeValue } from "../../../../core/form-fields.js";

const noSubscribe = () => () => {};
/** Apple keyboards show ⌘; others show Ctrl. The server renders ⌘ and the client corrects it after hydration. */
function useIsMac() {
  return useSyncExternalStore(
    noSubscribe,
    () => /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent),
    () => true
  );
}

export type SearchInputSize = "sm" | "md" | "lg";
/** outline: a white field with a hairline. filled: a grey well (on white cards). ghost: a bare glyph until it opens. */
export type SearchInputVariant = "outline" | "filled" | "ghost";

/** Every word the search shows or says. `{name}` is filled in. */
export interface SearchInputLabels {
  /** "Search": names the field when there is no `aria-label`. */
  search: string;
  /** "Search": the field's placeholder. */
  placeholder: string;
  /** "Clear search" */
  clear: string;
  /** "Close search" */
  close: string;
  /** "Recent": the recent searches' heading. */
  recent: string;
  /** "Removed {name} from recent searches": announced. */
  removed: string;
  /** "Remove {name}": a recent search's remove button. */
  removeTitle: string;
  /** "Use the arrow keys to move, Enter to search, and Delete to remove a search." */
  instructions: string;
  /** "Escape closes the search." */
  escapeHint: string;
  /** "No results", "1 result", "12 results": the result count, in the field and read out once typing pauses. */
  results: (count: number, format: (n: number) => string) => string;
  /** "Ctrl": the shortcut's key cap away from Apple devices. */
  keyControl: string;
}

export const searchInputLabels: SearchInputLabels = {
  search: "Search",
  placeholder: "Search",
  clear: "Clear search",
  close: "Close search",
  recent: "Recent",
  removed: "Removed {name} from recent searches",
  removeTitle: "Remove {name}",
  instructions: "Use the arrow keys to move, Enter to search, and Delete to remove a search.",
  escapeHint: "Escape closes the search.",
  results: (count, format) => (count === 0 ? "No results" : `${format(count)} ${count === 1 ? "result" : "results"}`),
  keyControl: "Ctrl",
};

export interface SearchInputProps extends Omit<ComponentProps<"input">, "size" | "value" | "defaultValue" | "type" | "prefix"> {
  /** The query, when you control it. Without it the field is the browser's own, as a plain input is. */
  value?: string;
  /** The query it starts with, e.g. a saved filter. */
  defaultValue?: string;
  /** Every keystroke, a clear and a picked recent search, e.g. `setQuery`. */
  onValueChange?: (value: string) => void;
  /** Enter, or a pick from Recent, with the trimmed query. The query is added to the top of Recent. */
  onSearch?: (query: string) => void;
  /** Past searches, newest first, when you keep them, e.g. from local storage. */
  recent?: string[];
  /** Past searches it starts with, e.g. `["chain wear", "tubeless"]`. Without any, there is no Recent list. */
  defaultRecent?: string[];
  /** Called with the new list when a search is added or removed. */
  onRecentChange?: (recent: string[]) => void;
  /** How many searches Recent keeps (5). */
  maxRecent?: number;
  /** Swaps the search glyph for a spinner while results load. */
  loading?: boolean;
  /** How many matches the query has: shown in the field while there is text, and read out once typing pauses. */
  results?: number;
  /** The letter that focuses the field with ⌘ or Ctrl (k). False turns the shortcut and its keycap off. */
  shortcut?: string | false;
  /** 32, 36 or 40 px tall, as Input. */
  size?: SearchInputSize;
  /** The field's surface. Ghost suits a toolbar with `collapsible`. */
  variant?: SearchInputVariant;
  /** Waits as a round button and opens into the field where it stands; closing clears the text and folds it. */
  collapsible?: boolean;
  /** With `collapsible`: whether it is open, when you control it. */
  open?: boolean;
  /** With `collapsible`: open at first. */
  defaultOpen?: boolean;
  /** With `collapsible`: called when it opens or folds. */
  onOpenChange?: (open: boolean) => void;
  /** With `collapsible`: the open field's width in px (280). It never grows past its container. */
  width?: number;
  /** With `collapsible`: the edge that stays put. start grows toward the end; end grows toward the start (a toolbar's end). */
  side?: "start" | "end";
  /** Formats the result count, e.g. "de-DE" for 1.240. Default "en-US". */
  locale?: string;
  /** Replace any word, e.g. for another language. */
  labels?: Partial<SearchInputLabels>;
  /** Class for the wrapper that holds the field and the Recent list. */
  className?: string;
}

const spring = springs.snap;
const grow = { type: "spring", stiffness: 420, damping: 36 } as const;

const SIZES: Record<SearchInputSize, { h: number; field: string; pad: string; text: string; icon: number; kbd: string; button: string }> = {
  sm: { h: 32, field: "gap-2 rounded-control-sm", pad: "ps-2.5 pe-1.5", text: "text-label leading-5", icon: 16, kbd: "h-5 text-caption", button: "size-6" },
  md: { h: 36, field: "gap-2 rounded-control", pad: "ps-3 pe-2", text: "text-body leading-5", icon: 16, kbd: "h-5 text-caption", button: "size-6" },
  lg: { h: 40, field: "gap-2 rounded-control", pad: "ps-3 pe-2", text: "text-body-lg leading-[22px]", icon: 20, kbd: "h-6 text-caption", button: "size-7" },
};

// Open and collapsible, the pill takes a 1.5 px grey edge, so a live search reads apart from the folded button.
const OPEN_EDGE = "shadow-[0_0_0_1.5px_var(--kiln-ink-faint)]";
const LOOKS: Record<SearchInputVariant, { rest: string; open: string }> = {
  outline: { rest: "bg-panel shadow-control", open: `bg-panel ${OPEN_EDGE}` },
  filled: { rest: "bg-inset shadow-control", open: `bg-inset ${OPEN_EDGE}` },
  ghost: { rest: "bg-transparent", open: `bg-inset ${OPEN_EDGE}` },
};

/** Bolds the typed text inside a recent search. */
function Highlight({ text, query }: { text: string; query: string }) {
  const at = query ? text.toLowerCase().indexOf(query) : -1;
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark className="bg-transparent font-medium text-ink">{text.slice(at, at + query.length)}</mark>
      {text.slice(at + query.length)}
    </>
  );
}

/**
 * A search field with a ⌘K shortcut, a spinner while results load, an optional result count and a list of recent
 * searches. With `collapsible` it waits as a round button and opens into the field where it stands.
 */
export function SearchInput({
  value,
  defaultValue = "",
  onValueChange,
  onSearch,
  recent,
  defaultRecent = [],
  onRecentChange,
  maxRecent = 5,
  loading = false,
  results,
  shortcut = "k",
  size = "md",
  variant = "outline",
  collapsible = false,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  width = 280,
  side = "start",
  locale = "en-US",
  labels,
  placeholder,
  disabled = false,
  ref,
  id,
  "aria-label": ariaLabel,
  onChange,
  onKeyDown: onKeyDownProp,
  onFocus,
  onBlur,
  onClick,
  className = "",
  ...rest
}: SearchInputProps) {
  const fieldSkin = useSkin("field", variant === "ghost" ? "plain" : "control");
  const menuSkin = useSkin("menu", "float");
  const text = { ...searchInputLabels, ...labels };
  const uid = useId();
  const inputId = id ?? `${uid}-input`;
  const listId = `${uid}-list`;
  const reduce = useReduceMotion();
  const mac = useIsMac();
  const s = SIZES[size];
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const refs = useMergedRefs(input, ref);
  const query = useNativeValue(input, value, defaultValue);
  const [ownRecent, setOwnRecent] = useState(defaultRecent);
  const list = recent ?? ownRecent;
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  // A plain search is always open; a collapsible one folds.
  const expanded = !collapsible || (openProp ?? ownOpen);
  const [listOpen, setListOpenRaw] = useState(false);
  const [active, setActive] = useState(-1);
  const [focused, setFocused] = useState(false);
  const [said, setSaid] = useState("");
  // Set while the component writes the text itself (a clear, a picked search), so the write doesn't reopen the list.
  const quiet = useRef(false);
  // Set when focus should land on the round button once the field has folded (close button, Escape).
  const backToButton = useRef(false);

  const q = query.trim().toLowerCase();
  // While typing, Recent narrows to the searches that contain the text (and hides an exact repeat).
  const rows = list.filter((r) => !q || (r.toLowerCase().includes(q) && r.toLowerCase() !== q)).slice(0, maxRecent);
  const showList = expanded && listOpen && rows.length > 0 && !disabled;
  const hot = active >= 0 && active < rows.length ? active : -1;

  const setListOpen = (next: boolean) => {
    setListOpenRaw(next);
    if (!next) setActive(-1);
  };
  const setExpanded = (next: boolean) => {
    if (!collapsible || next === expanded) return;
    if (openProp === undefined) setOwnOpen(next);
    onOpenChange?.(next);
  };
  /** Writes the text as typing would, so onChange and a form library hear it, without reopening the list. */
  const setQuery = (next: string) => {
    const el = input.current;
    if (!el || el.value === next) return;
    quiet.current = true;
    setNativeValue(el, next);
    quiet.current = false;
  };
  const setRecent = (next: string[]) => {
    if (recent === undefined) setOwnRecent(next);
    onRecentChange?.(next);
  };

  const submit = (picked: string) => {
    const t = picked.trim();
    if (!t) return;
    if (t !== query) setQuery(t);
    setRecent([t, ...list.filter((r) => r.toLowerCase() !== t.toLowerCase())].slice(0, Math.max(maxRecent, list.length)));
    onSearch?.(t);
    setListOpen(false);
  };
  const remove = (r: string) => {
    const i = rows.indexOf(r);
    setRecent(list.filter((x) => x !== r));
    setSaid(fillLabel(text.removed, { name: r }));
    // the highlight stays on the row that slides into its place
    if (hot >= 0) setActive(Math.min(i, rows.length - 2));
    input.current?.focus();
  };
  const clear = () => {
    setQuery("");
    setActive(-1);
    setListOpenRaw(true);
    input.current?.focus();
  };
  // Opening focuses the field in the same event, so touch keyboards come up.
  const openAndFocus = () => {
    if (disabled) return;
    setExpanded(true);
    input.current?.focus({ preventScroll: true });
  };
  // Close button and Escape on a collapsible search: clear the query, fold, and hand focus back to the round button.
  const fold = () => {
    setQuery("");
    setListOpen(false);
    backToButton.current = true;
    setExpanded(false);
  };

  // Folding while focus is inside (close, Escape, or `open` turned off from outside) moves focus to the button.
  useEffect(() => {
    if (expanded) return;
    if (backToButton.current || root.current?.contains(document.activeElement)) opener.current?.focus({ preventScroll: true });
    backToButton.current = false;
  }, [expanded]);

  // ⌘K / Ctrl K focuses the field from anywhere on the page.
  const latestOpen = useRef(openAndFocus);
  useEffect(() => {
    latestOpen.current = openAndFocus;
  });
  useEffect(() => {
    if (!shortcut || disabled) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.defaultPrevented) return; // something else, such as a command palette, took the keys
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === shortcut.toLowerCase()) {
        if (!root.current?.getClientRects().length) return; // not on screen
        e.preventDefault();
        latestOpen.current();
        input.current?.select();
        setListOpenRaw(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shortcut, disabled]);

  // The count is read out once typing pauses, not on every key, and only while focus is in the search.
  const trimmed = query.trim();
  const count = new Intl.NumberFormat(locale);
  const resultsText = results === undefined ? "" : text.results(results, (n) => count.format(n));
  const [counted, setCounted] = useState("");
  useEffect(() => {
    setCounted(""); // eslint-disable-line react-hooks/set-state-in-effect -- empties the live region so the next count is announced
    if (!expanded || !trimmed || !resultsText) return;
    const t = window.setTimeout(() => {
      if (root.current?.contains(document.activeElement)) setCounted(resultsText);
    }, 600);
    return () => window.clearTimeout(t);
  }, [expanded, trimmed, resultsText]);

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    onKeyDownProp?.(e);
    if (e.defaultPrevented) return;
    // An IME is still composing (Enter picks a candidate, Escape drops it): the keys belong to it.
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    const k = e.key;
    if ((k === "ArrowDown" || k === "ArrowUp") && rows.length) {
      e.preventDefault();
      if (!showList) {
        setListOpenRaw(true);
        setActive(k === "ArrowUp" ? rows.length - 1 : 0);
        return;
      }
      const n = rows.length;
      setActive(hot < 0 ? (k === "ArrowDown" ? 0 : n - 1) : (hot + (k === "ArrowDown" ? 1 : -1) + n) % n);
    } else if (k === "Enter") {
      e.preventDefault();
      submit(hot >= 0 ? rows[hot] : query);
    } else if (k === "Escape") {
      // First Escape closes the list; then a plain search clears its text and lets go, a collapsible one folds.
      if (showList) {
        e.preventDefault();
        setListOpen(false);
      } else if (collapsible) {
        e.preventDefault();
        fold();
      } else if (query) {
        e.preventDefault();
        setQuery("");
      } else input.current?.blur();
    } else if (k === "Delete" && hot >= 0 && (e.shiftKey || input.current?.selectionStart === query.length)) {
      // Delete at the end of the text (or Shift Delete) removes the highlighted recent search
      e.preventDefault();
      remove(rows[hot]);
    } else if (k === "Tab") setListOpen(false);
  };
  // Escape on the close button folds too.
  const onRootKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!collapsible || !expanded || e.key !== "Escape" || e.defaultPrevented || e.target === input.current) return;
    e.preventDefault();
    fold();
  };
  // An empty collapsible search folds when focus leaves it (moving to the close button keeps it open).
  const onRootBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (!collapsible || !expanded || input.current?.value) return;
    if (root.current?.contains(e.relatedTarget as Node | null)) return;
    setExpanded(false);
  };

  const pop = reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 };
  const showKbd = Boolean(shortcut) && expanded && !query && !focused && !disabled;
  const showCount = expanded && Boolean(trimmed) && results !== undefined;
  const keyName = shortcut ? shortcut.toUpperCase() : "";
  const look = LOOKS[variant];
  const round = collapsible ? "rounded-full" : s.field.split(" ").find((c) => c.startsWith("rounded")) ?? "";
  const ring = "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-signal has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-page";

  return (
    <div
      ref={root}
      role="search"
      aria-busy={loading || undefined}
      onKeyDown={onRootKeyDown}
      onBlur={onRootBlur}
      className={`relative ${collapsible ? `flex min-w-0 ${side === "end" ? "justify-end" : "justify-start"}` : "w-full"} ${className}`}
      style={collapsible ? { height: s.h } : undefined}
    >
      <motion.div
        initial={false}
        animate={collapsible ? { width: expanded ? width : s.h } : undefined}
        transition={reduce ? { duration: 0 } : grow}
        style={collapsible ? { width: expanded ? width : s.h } : undefined}
        className={`relative ${collapsible ? "h-full max-w-full shrink-0" : "w-full"}`}
      >
        <div
          {...fieldSkin?.host}
          onMouseDown={(e) => {
            if (disabled || !expanded || e.target === input.current || (e.target as HTMLElement).closest("button")) return;
            e.preventDefault();
            input.current?.focus();
          }}
          style={collapsible ? { paddingInlineStart: (s.h - s.icon) / 2 } : { height: s.h }}
          className={`relative flex items-center overflow-hidden transition-[background-color,box-shadow,scale] duration-150 ${ring} ${s.field} ${round} ${collapsible ? "h-full pe-1" : s.pad} ${
            expanded && collapsible ? look.open : look.rest
          } ${disabled ? "cursor-not-allowed opacity-50" : expanded ? "cursor-text hover:not-focus-within:bg-inset" : reduce ? "" : "has-[>button:active]:scale-[0.94]"}`}
        >
          {fieldSkin?.layer}
          <span aria-hidden className={`relative grid shrink-0 place-items-center ${expanded && collapsible ? "text-ink-faint" : variant === "ghost" ? "text-ink-muted" : collapsible ? "text-ink" : "text-ink-muted"}`}>
            <AnimatePresence initial={false} mode="popLayout">
              {loading ? (
                <motion.span key="loading" initial={pop} animate={{ opacity: 1, scale: 1 }} exit={pop} transition={spring} className="flex">
                  <LoaderCircle size={s.icon} strokeWidth={1.75} className="motion-safe:animate-spin" />
                </motion.span>
              ) : (
                <motion.span key="search" initial={pop} animate={{ opacity: 1, scale: 1 }} exit={pop} transition={spring} className="flex">
                  <Search size={s.icon} strokeWidth={1.5} />
                </motion.span>
              )}
            </AnimatePresence>
          </span>
          <input
            ref={refs}
            id={inputId}
            type="text"
            role="combobox"
            enterKeyHint="search"
            autoComplete="off"
            spellCheck={false}
            aria-label={ariaLabel ?? text.search}
            aria-autocomplete="list"
            aria-expanded={showList}
            aria-controls={listId}
            aria-activedescendant={showList && hot >= 0 ? `${uid}-option-${hot}` : undefined}
            aria-keyshortcuts={shortcut ? `${mac ? "Meta" : "Control"}+${keyName}` : undefined}
            aria-describedby={collapsible ? `${uid}-hint` : undefined}
            aria-hidden={expanded ? undefined : true}
            tabIndex={expanded ? undefined : -1}
            disabled={disabled}
            placeholder={placeholder ?? text.placeholder}
            {...rest}
            value={value}
            defaultValue={value === undefined ? defaultValue : undefined}
            onChange={(e) => {
              if (!quiet.current) {
                setActive(-1);
                setListOpenRaw(true);
              }
              onChange?.(e);
              onValueChange?.(e.target.value);
            }}
            onFocus={(e) => {
              setFocused(true);
              if (collapsible && !expanded) setExpanded(true);
              setListOpenRaw(true);
              onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              setListOpen(false);
              onBlur?.(e);
            }}
            onClick={(e) => {
              setListOpenRaw(true);
              onClick?.(e);
            }}
            onKeyDown={onKeyDown}
            className={`h-full min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-ink-faint disabled:cursor-not-allowed ${expanded ? "" : "pointer-events-none opacity-0"} ${s.text}`}
          />
          <AnimatePresence initial={false} mode="popLayout">
            {showCount && (
              <motion.span
                key="count"
                aria-hidden
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.12 }}
                className="shrink-0 whitespace-nowrap text-caption leading-4 text-ink-faint tabular-nums"
              >
                {resultsText}
              </motion.span>
            )}
            {collapsible && expanded ? (
              <motion.button
                key="close"
                type="button"
                aria-label={text.close}
                initial={pop}
                animate={{ opacity: 1, scale: 1 }}
                exit={pop}
                transition={spring}
                onMouseDown={(e) => e.preventDefault()}
                onClick={fold}
                className={`relative grid shrink-0 place-items-center rounded-full text-ink-muted outline-none transition-colors before:absolute before:-inset-1 before:rounded-full hover:bg-ink/[0.06] hover:text-ink focus-visible:bg-ink/[0.08] focus-visible:text-ink ${s.button}`}
              >
                <X size={16} strokeWidth={1.5} aria-hidden />
              </motion.button>
            ) : query && !disabled && expanded ? (
              <motion.button
                key="clear"
                type="button"
                tabIndex={-1}
                aria-label={text.clear}
                initial={pop}
                animate={{ opacity: 1, scale: 1 }}
                exit={pop}
                transition={spring}
                onMouseDown={(e) => e.preventDefault()}
                onClick={clear}
                className={`relative grid shrink-0 place-items-center rounded-full text-ink-faint transition-colors before:absolute before:-inset-1 before:rounded-full hover:bg-tint hover:text-ink ${s.button}`}
              >
                <X size={16} strokeWidth={1.5} />
              </motion.button>
            ) : showKbd ? (
              <motion.kbd
                key="kbd"
                aria-hidden
                initial={pop}
                animate={{ opacity: 1, scale: 1 }}
                exit={pop}
                transition={spring}
                className={`pointer-events-none inline-flex shrink-0 items-center gap-0.5 rounded-chip bg-tint px-1.5 font-sans font-medium leading-4 text-ink-muted ${s.kbd}`}
              >
                {mac ? <span className="text-label leading-4">⌘</span> : <span>{text.keyControl}</span>}
                <span>{keyName}</span>
              </motion.kbd>
            ) : null}
          </AnimatePresence>
          {!expanded && (
            <button
              ref={opener}
              type="button"
              aria-label={ariaLabel ?? text.search}
              aria-keyshortcuts={shortcut ? `${mac ? "Meta" : "Control"}+${keyName}` : undefined}
              disabled={disabled}
              onClick={openAndFocus}
              className="absolute inset-0 rounded-full outline-none before:absolute before:inset-0 before:rounded-full before:bg-ink before:opacity-0 before:transition-opacity enabled:hover:before:opacity-[0.04] enabled:active:before:opacity-[0.08] disabled:cursor-not-allowed"
            />
          )}
        </div>

        <AnimatePresence>
          {showList && (
            <motion.div
              {...menuSkin?.host}
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4, transition: { duration: 0.12 } }}
              transition={spring}
              // keeps focus in the field while the pointer picks a search
              onMouseDown={(e) => e.preventDefault()}
              className="absolute inset-x-0 top-[calc(100%+8px)] z-30 min-w-56 origin-top rounded-menu bg-panel p-2 shadow-resting dark:shadow-hairline"
            >
              {menuSkin?.layer}
              <div id={`${uid}-heading`} className="px-2 pb-1 pt-1.5 text-caption font-medium leading-4 text-ink-faint">
                {text.recent}
              </div>
              <ul role="listbox" id={listId} aria-labelledby={`${uid}-heading`} className="flex flex-col gap-0.5">
                <AnimatePresence initial={false}>
                  {rows.map((r, i) => (
                    <motion.li
                      key={r}
                      id={`${uid}-option-${i}`}
                      role="option"
                      aria-selected={i === hot}
                      layout={reduce ? false : "position"}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={reduce ? { opacity: 0 } : { opacity: 0, transition: { duration: 0.14 } }}
                      transition={spring}
                      onPointerMove={() => i !== hot && setActive(i)}
                      onClick={() => submit(r)}
                      className={`group/row flex h-9 cursor-pointer items-center gap-2 rounded-[max(0px,calc(var(--kiln-radius-menu)-0.5rem))] ps-2 pe-1 transition-colors ${i === hot ? "bg-ink/5" : ""}`}
                    >
                      <Clock aria-hidden size={16} strokeWidth={1.5} className="shrink-0 text-ink-faint" />
                      <span className="min-w-0 flex-1 truncate text-body leading-5 text-ink-muted">
                        <Highlight text={r} query={q} />
                      </span>
                      {/* Kiln: pointer-only, since a button inside role="option" is nested-interactive. Keyboard users press Delete. */}
                      <span
                        aria-hidden
                        title={fillLabel(text.removeTitle, { name: r })}
                        onClick={(e) => {
                          e.stopPropagation();
                          remove(r);
                        }}
                        className={`grid size-7 shrink-0 place-items-center rounded-full text-ink-faint transition-[opacity,background-color,color] hover:bg-tint hover:text-ink [@media(hover:none)]:opacity-100 ${
                          i === hot ? "opacity-100" : "opacity-0 group-hover/row:opacity-100"
                        }`}
                      >
                        <X size={16} strokeWidth={1.5} />
                      </span>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
              <p className="sr-only">{text.instructions}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
      {collapsible && (
        <span id={`${uid}-hint`} className="sr-only">
          {text.escapeHint}
        </span>
      )}
      <span aria-live="polite" className="sr-only">
        {said}
      </span>
      <span role="status" aria-live="polite" className="sr-only">
        {counted}
      </span>
    </div>
  );
}
