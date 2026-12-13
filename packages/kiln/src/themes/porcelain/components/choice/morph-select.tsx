/*!
 * Kiln · Porcelain · Morph select
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/morph-select/morph-select.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/select-morph.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: tokens and utilities instead of a CSS module, Kiln's springs, and the value and open pairs of
 * Select (useControllableState), with `options`, `listMaxHeight` and a hidden input named like Select's. Options
 * cascade in as the surface opens (beUI's stagger). Escape is claimed only when it closes the list, so a dialog around
 * it stays open. The "no matches" line and the highlight sit beside the listbox, not in it (a listbox holds only
 * options and groups). The clear button is a 28 px target. Sizes sm and md.
 */
"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type CSSProperties, type FocusEvent, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useMotionValue, type Transition, type Variants } from "motion/react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { flattenOptions, sectionOptions } from "../../../../core/menus.js";
import { useControllableState } from "../../../../core/state.js";

export interface MorphSelectOption {
  /** What the field holds and posts, e.g. "europe-berlin". */
  value: string;
  /** What people read, e.g. "Berlin". Typeahead and search match it. */
  label: string;
  /** A 16 px icon or a 20 px avatar before the label, in the list and in the trigger. */
  icon?: ReactNode;
  /** A short trailing detail in tabular figures, e.g. "UTC+1" or "12". */
  meta?: string;
  /** More words that find this option when searching, e.g. "germany cet". */
  keywords?: string;
  /** Shown dimmed and skipped by the keys. */
  disabled?: boolean;
}

export interface MorphSelectGroup {
  /** A heading that also names the group, e.g. "Europe". */
  label: string;
  /** The group's options. */
  options: MorphSelectOption[];
}

export type MorphSelectSize = "sm" | "md";

export interface MorphSelectProps extends Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "children"> {
  /** Names the field, shown above it and read as the trigger's and the list's name, e.g. "Time zone". */
  label: string;
  /** Keep the label for screen readers only, e.g. in a toolbar where the value says enough. */
  hideLabel?: boolean;
  /** Options, or groups of options under a heading. */
  options: (MorphSelectOption | MorphSelectGroup)[];
  /** Controlled value; "" shows the placeholder. */
  value?: string;
  /** Starting value when uncontrolled, e.g. "utc". */
  defaultValue?: string;
  /** Called with the picked value and its option, e.g. (zone) => setZone(zone). */
  onValueChange?: (value: string, option: MorphSelectOption) => void;
  /** Controlled open state of the list. */
  open?: boolean;
  /** Starting open state when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the list opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Shown while nothing is picked, e.g. "Pick a zone". */
  placeholder?: string;
  /** A search field takes the trigger's place while open. "auto" turns it on above eight options. */
  searchable?: boolean | "auto";
  /** The search field's placeholder. Defaults to the picked option's label. */
  searchPlaceholder?: string;
  /** The open surface's width in px, e.g. 300. It is never narrower than the trigger. */
  panelWidth?: number;
  /** The list's height in px before it scrolls. */
  listMaxHeight?: number;
  /** Which edge stays put while the surface grows: "end" for a field at the right of a toolbar. */
  align?: "start" | "end";
  /** Trigger height: 32 px (sm) or 36 px (md). */
  size?: MorphSelectSize;
  /** Adds a hidden input so the value posts with a form, e.g. "timezone". */
  name?: string;
  /** Marks the field as required for screen readers. Check the value yourself before submitting. */
  required?: boolean;
  /** Dims the field and stops it opening. */
  disabled?: boolean;
}

type Change = { key: number; value: string; dir: number; fly: { x: number; y: number } | null };

// The trigger's padding: the list's 6 px inset plus an option's own padding lands a lifted label exactly where the
// trigger shows it.
const SIZES: Record<MorphSelectSize, { h: string; trigger: string; option: string; text: string }> = {
  sm: { h: "h-8", trigger: "pl-3 pr-9", option: "pl-1.5 pr-2", text: "text-label leading-5" },
  md: { h: "h-9", trigger: "pl-3.5 pr-9", option: "pl-2 pr-2.5", text: "text-body leading-5" },
};
const TYPEAHEAD_RESET = 600;
const PAGE = 8;
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-float";

// The surface grows on the glide spring and folds back a touch quicker; narrowing never overshoots, so a label
// never ellipsizes mid-spring.
const GROW: Transition = springs.glide;
const SHRINK: Transition = { type: "spring", stiffness: 520, damping: 46 };
const FLY: Transition = { type: "spring", stiffness: 520, damping: 40 };

/** A value that changes rolls with the list: a later option rises from below, an earlier one drops from above. */
const valueVariants: Variants = {
  enter: (c: Change) => (c.fly ? { opacity: 1, x: c.fly.x, y: c.fly.y, filter: "blur(0px)" } : { opacity: 0, x: 0, y: `${c.dir * 0.5}em`, filter: "blur(2px)" }),
  rest: { opacity: 1, x: 0, y: 0, filter: "blur(0px)" },
  exit: (c: Change) => ({ opacity: 0, x: 0, y: c.fly ? "-0.3em" : `${c.dir * -0.45}em`, filter: "blur(1px)", transition: { duration: 0.12, ease: easings.inOut } }),
};
const valueFade: Variants = { enter: { opacity: 0 }, rest: { opacity: 1, x: 0, y: 0, filter: "blur(0px)" }, exit: { opacity: 0, transition: { duration: 0 } } };
// beUI's cascade: the options drop in one after another as the surface opens.
const listVariants: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.03, delayChildren: 0.05 } } };
const rowVariants: Variants = {
  hidden: { opacity: 0, y: -4, transition: { duration: 0.08 } },
  show: { opacity: 1, y: 0, transition: { duration: durations.base, ease: easings.out } },
};

const matches = (option: MorphSelectOption, needle: string) => `${option.label} ${option.meta ?? ""} ${option.keywords ?? ""}`.toLowerCase().includes(needle);

/** The closed trigger's width, rounded up: half a pixel short is enough to ellipsize the label. */
function triggerWidth(node: HTMLElement) {
  const exact = node.getBoundingClientRect().width;
  const rounded = node.offsetWidth;
  // Under a scaled ancestor the rect is scaled too, so fall back to the layout width with a pixel of slack.
  return Math.abs(exact - rounded) <= 0.5 ? Math.ceil(exact - 0.01) : rounded + 1;
}

/**
 * A select whose trigger is the list: opening grows the trigger itself into the options surface, a highlight glides
 * between options, and the picked label lifts out of the list and settles into the trigger as it springs to its new
 * width. Groups, typeahead, search for long lists (with a result count read out) and the full listbox keyboard model:
 * ↑ ↓ Home End Page Up/Down, Enter or Space to pick, Escape to close. It grows in place over what follows, so leave it
 * room. For a full-width form field use Select; for free typing, Combobox.
 */
export function MorphSelect({
  label,
  hideLabel = false,
  options,
  value,
  defaultValue = "",
  onValueChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  placeholder = "Select",
  searchable = "auto",
  searchPlaceholder,
  panelWidth = 272,
  listMaxHeight = 296,
  align = "start",
  size = "md",
  name,
  required = false,
  disabled = false,
  className = "",
  style,
  onBlur,
  ...rest
}: MorphSelectProps) {
  const reduce = useReduceMotion();
  const uid = useId();
  const labelId = `${uid}-label`;
  const listId = `${uid}-list`;
  const optionId = (index: number) => `${uid}-option-${index}`;
  const s = SIZES[size];

  const rootRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  const lidRef = useRef<HTMLDivElement>(null);
  const faceRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const slotRef = useRef<HTMLSpanElement>(null);
  const optionRefs = useRef(new Map<string, HTMLElement>());

  const sections = useMemo(() => sectionOptions(options), [options]);
  const all = useMemo(() => flattenOptions(options), [options]);
  const indexOf = useMemo(() => new Map(all.map((option, index) => [option.value, index])), [all]);
  const canSearch = searchable === "auto" ? all.length > 8 : searchable;

  const [selected, setSelected] = useControllableState(value, defaultValue);
  const selectedOption = selected ? all.find((option) => option.value === selected) : undefined;
  const [isOpen, setOpenState] = useControllableState(openProp, defaultOpen, onOpenChange);
  const open = isOpen && !disabled;

  const [query, setQuery] = useState("");
  const [active, setActive] = useState<string | null>(null);
  const [change, setChange] = useState<Change>({ key: 0, value: "", dir: 1, fly: null });
  const [announcement, setAnnouncement] = useState("");

  const needle = query.trim().toLowerCase();
  const visibleSections = useMemo(
    () =>
      needle
        ? sections.map((section) => ({ ...section, options: section.options.filter(({ option }) => matches(option, needle)) })).filter((section) => section.options.length)
        : sections,
    [needle, sections],
  );
  const enabled = useMemo(() => visibleSections.flatMap((section) => section.options.map((row) => row.option)).filter((option) => !option.disabled), [visibleSections]);
  const current = active !== null && enabled.some((option) => option.value === active) ? active : (enabled.find((o) => o.value === selected)?.value ?? enabled[0]?.value ?? null);
  const resultCount = visibleSections.reduce((sum, section) => sum + section.options.length, 0);

  /* The shape: one surface whose width and height spring between the trigger and the open list. */
  const anchorW = useMotionValue<number | string>("auto");
  const shapeW = useMotionValue<number | string>("100%");
  const shapeH = useMotionValue<number | string>("100%");
  const sizes = useRef({ trigger: 0, lid: 0, listW: 0, listH: 0 });
  const live = useRef({ open: false, reduce: false, measured: false });
  useLayoutEffect(() => {
    live.current.reduce = reduce;
  }, [reduce]);
  const [ready, setReady] = useState(false);

  const place = useCallback(
    (animated: boolean) => {
      const { trigger, lid, listW, listH } = sizes.current;
      if (!trigger || !lid) return;
      const isOpen = live.current.open;
      const next = isOpen ? { w: Math.max(trigger, listW), h: lid + listH } : { w: trigger, h: lid };
      if (!animated || live.current.reduce || !live.current.measured) {
        anchorW.jump(trigger);
        shapeW.jump(next.w);
        shapeH.jump(next.h);
        live.current.measured = true;
        return;
      }
      const lastW = typeof shapeW.get() === "number" ? (shapeW.get() as number) : next.w;
      const lastH = typeof shapeH.get() === "number" ? (shapeH.get() as number) : next.h;
      const lastAnchor = typeof anchorW.get() === "number" ? (anchorW.get() as number) : trigger;
      const grow = next.w * next.h >= lastW * lastH;
      animate(anchorW, trigger, trigger < lastAnchor ? SHRINK : GROW);
      animate(shapeW, next.w, isOpen ? (grow ? GROW : SHRINK) : next.w < lastW ? SHRINK : GROW);
      animate(shapeH, next.h, grow ? GROW : SHRINK);
    },
    [anchorW, shapeH, shapeW],
  );

  const read = useCallback(() => {
    const measure = measureRef.current;
    const face = faceRef.current;
    const lid = lidRef.current;
    if (!measure || !face || !lid) return null;
    rootRef.current?.style.setProperty("--morph-select-trigger", `${triggerWidth(measure)}px`);
    return { trigger: triggerWidth(measure), lid: lid.offsetHeight, listW: face.offsetWidth, listH: face.offsetHeight };
  }, []);

  useLayoutEffect(() => {
    const measure = measureRef.current;
    const face = faceRef.current;
    if (!measure || !face) return;
    const update = () => {
      const next = read();
      if (!next) return;
      const was = sizes.current;
      const changed = next.trigger !== was.trigger || next.lid !== was.lid || (live.current.open && (next.listW !== was.listW || next.listH !== was.listH));
      sizes.current = next;
      if (changed) place(live.current.measured);
    };
    update();
    setReady(true);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(measure);
    observer.observe(face);
    return () => observer.disconnect();
  }, [place, read]);

  useLayoutEffect(() => {
    if (live.current.open === open) return;
    live.current.open = open;
    // A pick changes the label and closes in the same commit, so both faces are read fresh before the shape moves.
    const next = read();
    if (next) sizes.current = next;
    place(true);
  }, [open, place, read]);

  /* The highlight glides between options on its own spring and fades when nothing is active. */
  const hy = useMotionValue(0);
  const hh = useMotionValue(0);
  const ho = useMotionValue(0);
  const scrollIntent = useRef(false);
  useLayoutEffect(() => {
    const node = open && current !== null ? optionRefs.current.get(current) : undefined;
    if (!node) {
      animate(ho, 0, { duration: reduce || !open ? 0 : 0.12 });
      return;
    }
    const top = node.offsetTop;
    const height = node.offsetHeight;
    if (ho.get() < 0.05 || reduce) {
      hy.jump(top);
      hh.jump(height);
    } else {
      animate(hy, top, springs.snap);
      animate(hh, height, springs.snap);
    }
    animate(ho, 1, { duration: reduce ? 0 : 0.12, ease: easings.out });
    const scroller = scrollRef.current;
    if (scroller && scrollIntent.current) {
      scrollIntent.current = false;
      const pad = 6;
      if (top < scroller.scrollTop + pad) scroller.scrollTop = top - pad;
      else if (top + height > scroller.scrollTop + scroller.clientHeight - pad) scroller.scrollTop = top + height - scroller.clientHeight + pad;
    }
  }, [current, hh, ho, hy, open, reduce, visibleSections]);

  /* Focus lands in the lid: the search field when there is one, otherwise the trigger, which keeps the active option. */
  const pendingFocus = useRef<"trigger" | "input" | null>(null);
  useLayoutEffect(() => {
    const target = pendingFocus.current;
    pendingFocus.current = null;
    if (target === "input") inputRef.current?.focus({ preventScroll: true });
    if (target === "trigger") triggerRef.current?.focus({ preventScroll: true });
  }, [open]);

  const typeahead = useRef({ buffer: "", at: 0 });
  /** Space opens and picks on key down; the click a button fires on the matching key up must not undo it. */
  const suppressClick = useRef(false);

  const openList = (focus?: string | null, seed = "") => {
    if (disabled || open) return;
    setQuery(seed);
    setActive(focus !== undefined ? focus : selected || null);
    scrollIntent.current = true;
    pendingFocus.current = canSearch ? "input" : "trigger";
    setAnnouncement("");
    setOpenState(true);
  };

  const close = useCallback(
    (restoreFocus: boolean) => {
      typeahead.current.buffer = "";
      if (restoreFocus) pendingFocus.current = "trigger";
      setOpenState(false);
    },
    [setOpenState],
  );

  const commit = (option: MorphSelectOption | undefined, source?: HTMLElement | null) => {
    if (!option || option.disabled) return;
    if (option.value !== selected) {
      let fly: Change["fly"] = null;
      const slot = slotRef.current;
      const part = source?.querySelector<HTMLElement>("[data-part='value']");
      if (!reduce && part && slot) {
        const from = part.getBoundingClientRect();
        const to = slot.getBoundingClientRect();
        fly = { x: from.left - to.left, y: from.top + from.height / 2 - (to.top + to.height / 2) };
      }
      const from = selected ? (indexOf.get(selected) ?? -1) : -1;
      const to = indexOf.get(option.value) ?? 0;
      setChange((last) => ({ key: last.key + 1, value: option.value, dir: from < 0 ? 1 : Math.sign(to - from) || 1, fly }));
      setSelected(option.value);
      onValueChange?.(option.value, option);
    }
    close(true);
  };

  const typeTo = (char: string) => {
    const now = performance.now();
    const state = typeahead.current;
    state.buffer = now - state.at > TYPEAHEAD_RESET ? char : state.buffer + char;
    state.at = now;
    const buffer = state.buffer.toLowerCase();
    const repeated = buffer.split("").every((letter) => letter === buffer[0]);
    const search = repeated ? buffer[0]! : buffer;
    const pool = all.filter((option) => !option.disabled);
    const from = open ? current : selected;
    const at = pool.findIndex((option) => option.value === from);
    const offset = repeated || buffer.length === 1 ? 1 : 0;
    const ordered = [...pool.slice(at + offset), ...pool.slice(0, at + offset)];
    return ordered.find((option) => option.label.toLowerCase().startsWith(search));
  };

  const move = (to: string | null | undefined) => {
    if (to === undefined || to === null) return;
    scrollIntent.current = true;
    setActive(to);
  };

  const onKey = (event: KeyboardEvent<HTMLElement>, fromInput: boolean) => {
    const { key } = event;
    if (key === " " && !fromInput) suppressClick.current = true;
    const printable = key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey;
    const typing = performance.now() - typeahead.current.at < TYPEAHEAD_RESET && typeahead.current.buffer.length > 0;

    if (!open) {
      if (key === "ArrowDown" || key === "ArrowUp" || key === "Enter" || (key === " " && !typing)) {
        event.preventDefault();
        openList();
        return;
      }
      if (key === "Home" || key === "End") {
        event.preventDefault();
        const pool = all.filter((option) => !option.disabled);
        openList((key === "Home" ? pool[0] : pool[pool.length - 1])?.value ?? null);
        return;
      }
      if (printable) {
        event.preventDefault();
        if (canSearch) openList(undefined, key);
        else openList(typeTo(key)?.value ?? (selected || null));
      }
      return;
    }

    const at = enabled.findIndex((option) => option.value === current);
    const caretKeys = fromInput && query.length > 0;
    const pick = () => commit(enabled[at], optionRefs.current.get(current ?? ""));
    switch (key) {
      case "ArrowDown":
        event.preventDefault();
        move(enabled[Math.min(enabled.length - 1, at + 1)]?.value);
        return;
      case "ArrowUp":
        event.preventDefault();
        if (event.altKey) return pick();
        move(enabled[Math.max(0, at - 1)]?.value);
        return;
      case "PageDown":
        event.preventDefault();
        move(enabled[Math.min(enabled.length - 1, at + PAGE)]?.value);
        return;
      case "PageUp":
        event.preventDefault();
        move(enabled[Math.max(0, at - PAGE)]?.value);
        return;
      case "Home":
        if (caretKeys) return;
        event.preventDefault();
        move(enabled[0]?.value);
        return;
      case "End":
        if (caretKeys) return;
        event.preventDefault();
        move(enabled[enabled.length - 1]?.value);
        return;
      case "Enter":
        event.preventDefault();
        pick();
        return;
      case "Escape":
        // Used up here, so a dialog around the field stays open.
        event.preventDefault();
        close(true);
        return;
      case "Tab":
        close(false);
        return;
    }
    if (fromInput) return;
    if (key === " " && !typing) {
      event.preventDefault();
      pick();
      return;
    }
    if (printable) {
      event.preventDefault();
      move(typeTo(key)?.value);
    }
  };

  // A press outside, or focus leaving the field, folds the list back into the trigger.
  useEffect(() => {
    if (!open) return;
    const down = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) close(false);
    };
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [close, open]);

  const onRootBlur = (event: FocusEvent<HTMLDivElement>) => {
    onBlur?.(event);
    const next = event.relatedTarget as Node | null;
    if (open && next && !event.currentTarget.contains(next)) close(false);
  };

  const onQuery = (next: string) => {
    setQuery(next);
    setActive(null);
    scrollIntent.current = true;
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    const text = next.trim().toLowerCase();
    const count = text ? all.filter((option) => matches(option, text)).length : all.length;
    setAnnouncement(text ? (count ? `${count} ${count === 1 ? "option" : "options"}` : "No matches") : "");
  };

  const renderValue = (option: MorphSelectOption | undefined) =>
    option ? (
      <>
        {option.icon && (
          <span aria-hidden className="grid size-5 shrink-0 place-items-center text-ink-muted [&>img]:size-5 [&>img]:rounded-full [&>img]:object-cover [&>svg]:size-4">
            {option.icon}
          </span>
        )}
        <span className="min-w-0 truncate">{option.label}</span>
      </>
    ) : (
      <span className="font-normal text-ink-faint">{placeholder}</span>
    );

  const showSearch = open && canSearch;
  const layerKey = selected || "\u0000empty";
  const layerChange: Change = change.value === selected ? change : { ...change, fly: null };
  const valueTransition: Transition = reduce
    ? { duration: 0.12 }
    : layerChange.fly
      ? { x: FLY, y: FLY, opacity: { duration: 0 } }
      : { y: springs.snap, opacity: { duration: durations.base, ease: easings.out }, filter: { duration: durations.base, ease: easings.out } };
  const triggerClass = `flex items-center gap-2 whitespace-nowrap font-medium ${s.h} ${s.trigger} ${s.text}`;
  const rootStyle = { "--morph-select-panel": `${panelWidth}px`, ...style } as CSSProperties;
  const activeId = open && current !== null ? optionId(indexOf.get(current) ?? 0) : undefined;

  return (
    <div
      {...rest}
      ref={rootRef}
      style={rootStyle}
      onBlur={onRootBlur}
      data-state={open ? "open" : "closed"}
      className={`relative inline-grid min-w-0 max-w-full gap-1.5 ${align === "end" ? "justify-items-end" : "justify-items-start"} ${open ? "z-30" : ""} ${className}`}
    >
      <span id={labelId} className={hideLabel ? "sr-only" : "text-body font-medium leading-5 text-ink"}>
        {label}
      </span>

      {/* Holds the closed trigger's place; the surface floats over it and grows past it when open. */}
      <motion.div className={`relative max-w-full ${s.h}`} style={{ width: anchorW }}>
        {/* Sizes the closed trigger: the picked label with the trigger's own padding, so the width spring has a target
            before anything moves. It sits in flow until the first measurement, so the first paint has the right size. */}
        <span
          ref={measureRef}
          aria-hidden
          className={`${triggerClass} pointer-events-none invisible w-max max-w-[min(20rem,calc(100vw-2rem))] ${ready ? `absolute top-0 ${align === "end" ? "right-0" : "left-0"}` : "static"}`}
        >
          {renderValue(selectedOption)}
        </span>

        <motion.div
          className={`absolute top-0 overflow-clip transition-[background-color,box-shadow,border-radius] duration-200 ${align === "end" ? "right-0" : "left-0"} ${
            open
              ? "rounded-menu bg-float shadow-floating"
              : // The ring shows on the closed field; open, the surface itself shows where focus is.
                `rounded-control bg-panel shadow-control has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-signal has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-page ${disabled ? "opacity-50" : "hover:bg-inset"}`
          }`}
          style={{ width: shapeW, height: shapeH }}
        >
          {/* The lid is the trigger row: it stays at the top in both states and above the list, so a lifted label
              passes over it. */}
          <div ref={lidRef} className={`absolute inset-x-0 top-0 z-[1] ${s.h}`}>
            <button
              ref={triggerRef}
              type="button"
              role="combobox"
              aria-labelledby={labelId}
              aria-haspopup="listbox"
              aria-expanded={open}
              aria-controls={listId}
              aria-required={required || undefined}
              aria-activedescendant={!canSearch ? activeId : undefined}
              disabled={disabled}
              inert={showSearch || undefined}
              tabIndex={showSearch ? -1 : 0}
              onClick={() => {
                if (suppressClick.current) {
                  suppressClick.current = false;
                  return;
                }
                if (open) close(true);
                else openList();
              }}
              onKeyDown={(event) => onKey(event, false)}
              onKeyUp={(event) => {
                if (event.key === " ") window.setTimeout(() => (suppressClick.current = false));
              }}
              className={`absolute inset-0 w-full cursor-pointer bg-transparent text-left text-ink outline-none disabled:cursor-not-allowed ${triggerClass}`}
            >
              <span ref={slotRef} className={`relative block h-full min-w-0 flex-1 transition-opacity duration-100 ${showSearch ? "opacity-0" : ""}`}>
                <AnimatePresence initial={false} custom={layerChange}>
                  <motion.span
                    key={layerKey}
                    custom={layerChange}
                    variants={reduce ? valueFade : valueVariants}
                    initial="enter"
                    animate="rest"
                    exit="exit"
                    transition={valueTransition}
                    className="absolute inset-0 flex min-w-0 items-center gap-2"
                  >
                    {renderValue(selectedOption)}
                  </motion.span>
                </AnimatePresence>
              </span>
            </button>

            {canSearch && (
              <motion.div
                inert={!showSearch || undefined}
                initial={false}
                animate={showSearch ? { opacity: 1, filter: "blur(0px)" } : { opacity: 0, filter: reduce ? "blur(0px)" : "blur(1px)" }}
                transition={showSearch ? { duration: 0.18, ease: easings.out, delay: reduce ? 0 : 0.04 } : { duration: reduce ? 0 : 0.1 }}
                className={`absolute inset-0 flex items-center gap-2 pr-0.5 ${size === "sm" ? "pl-3" : "pl-3.5"} ${showSearch ? "" : "pointer-events-none"}`}
              >
                <Search size={16} strokeWidth={1.5} aria-hidden className="shrink-0 text-ink-faint" />
                <input
                  ref={inputRef}
                  type="text"
                  role="combobox"
                  aria-label={`Search ${label.toLowerCase()}`}
                  aria-expanded={open}
                  aria-controls={listId}
                  aria-autocomplete="list"
                  aria-activedescendant={activeId}
                  placeholder={searchPlaceholder ?? selectedOption?.label ?? "Search"}
                  value={query}
                  autoComplete="off"
                  spellCheck={false}
                  onChange={(event) => onQuery(event.target.value)}
                  onKeyDown={(event) => onKey(event, true)}
                  className={`h-full min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-ink-faint ${s.text}`}
                />
                <AnimatePresence initial={false}>
                  {query && (
                    <motion.button
                      key="clear"
                      type="button"
                      aria-label="Clear search"
                      onPointerDown={(event) => event.preventDefault()}
                      onClick={() => {
                        onQuery("");
                        inputRef.current?.focus();
                      }}
                      initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.6, transition: { duration: 0.1 } }}
                      transition={reduce ? { duration: 0 } : springs.snap}
                      className={`grid size-7 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-ink/[0.06] hover:text-ink ${ring}`}
                    >
                      <X size={14} strokeWidth={1.75} aria-hidden />
                    </motion.button>
                  )}
                </AnimatePresence>
                {/* Sits over the shared chevron, so the chevron closes the list in both lid states. */}
                <button
                  type="button"
                  aria-label={`Close ${label.toLowerCase()}`}
                  onClick={() => close(true)}
                  className={`size-8 shrink-0 rounded-full hover:bg-ink/[0.06] ${ring}`}
                />
              </motion.div>
            )}

            <motion.span
              aria-hidden
              initial={false}
              animate={{ rotate: open ? 180 : 0 }}
              transition={reduce ? { duration: 0 } : springs.snap}
              className="pointer-events-none absolute right-3 top-1/2 -mt-2 grid size-4 place-items-center text-ink-faint"
            >
              <ChevronDown size={16} strokeWidth={1.5} />
            </motion.span>
          </div>

          {/* The list hangs under the lid at its own width, so it measures the same whatever size the surface is
              mid-spring. */}
          <motion.div
            ref={faceRef}
            inert={!open || undefined}
            aria-hidden={!open || undefined}
            initial={false}
            animate={open ? { opacity: 1, y: 0 } : { opacity: 0, y: reduce ? 0 : -6 }}
            transition={open ? { y: GROW, opacity: { duration: durations.base, ease: easings.out, delay: reduce ? 0 : 0.04 } } : { duration: reduce ? 0 : 0.1 }}
            className={`absolute px-1.5 pb-1.5 ${align === "end" ? "right-0" : "left-0"} ${open ? "" : "pointer-events-none"}`}
            style={{ top: size === "sm" ? 32 : 36, width: "max(var(--morph-select-trigger, 0px), min(var(--morph-select-panel), calc(100vw - 2rem)))" }}
          >
            <div aria-hidden className="mx-2 h-px bg-line" />
            <div ref={scrollRef} className="overflow-y-auto overscroll-contain pt-1.5" style={{ maxHeight: listMaxHeight }}>
              <div className="relative">
                <motion.span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 rounded-control-sm bg-ink/[0.05]" style={{ y: hy, height: hh, opacity: ho }} />
                <motion.div
                  id={listId}
                  role="listbox"
                  aria-labelledby={labelId}
                  initial={false}
                  animate={open ? "show" : "hidden"}
                  variants={reduce ? undefined : listVariants}
                  className="flex flex-col gap-0.5"
                >
                  {visibleSections.map((section, si) => {
                    const rows = section.options.map(({ option, index }) => {
                      const on = option.value === selected;
                      return (
                        <motion.div
                          key={option.value}
                          id={optionId(index)}
                          role="option"
                          aria-selected={on}
                          aria-disabled={option.disabled || undefined}
                          variants={reduce ? undefined : rowVariants}
                          ref={(node: HTMLDivElement | null) => {
                            if (node) optionRefs.current.set(option.value, node);
                            else optionRefs.current.delete(option.value);
                          }}
                          onPointerMove={(event) => {
                            if (event.pointerType === "mouse" && !option.disabled && option.value !== current) setActive(option.value);
                          }}
                          onPointerDown={(event) => event.preventDefault()}
                          onClick={(event) => commit(option, event.currentTarget)}
                          className={`relative flex min-h-9 select-none items-center gap-2 rounded-control-sm ${s.option} ${s.text} ${
                            option.disabled ? "cursor-not-allowed text-ink-faint opacity-60" : `cursor-pointer ${on || option.value === current ? "text-ink" : "text-ink-muted"}`
                          }`}
                        >
                          <span data-part="value" className="flex min-w-0 flex-1 items-center gap-2 font-medium">
                            {renderValue(option)}
                          </span>
                          {option.meta && <span className="shrink-0 text-caption leading-4 tabular-nums text-ink-muted">{option.meta}</span>}
                          <motion.span
                            aria-hidden
                            initial={false}
                            animate={on ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.6 }}
                            transition={reduce ? { duration: 0 } : springs.snap}
                            className="grid size-4 shrink-0 place-items-center text-ink"
                          >
                            <Check size={16} strokeWidth={1.75} />
                          </motion.span>
                        </motion.div>
                      );
                    });
                    return section.label ? (
                      <div key={`${section.label}-${si}`} role="group" aria-labelledby={`${uid}-group-${si}`} className={`flex flex-col gap-0.5 ${si > 0 ? "mt-1" : ""}`}>
                        <div role="presentation" id={`${uid}-group-${si}`} className={`pb-1 pt-2 text-caption font-medium leading-4 text-ink-faint ${size === "sm" ? "px-1.5" : "px-2"}`}>
                          {section.label}
                        </div>
                        {rows}
                      </div>
                    ) : (
                      rows
                    );
                  })}
                </motion.div>
                {resultCount === 0 && <p className={`pb-3 pt-2 text-label leading-5 text-ink-muted ${size === "sm" ? "px-1.5" : "px-2"}`}>No matches for “{query.trim()}”</p>}
              </div>
            </div>
          </motion.div>
        </motion.div>
      </motion.div>

      {name && <input type="hidden" name={name} value={selected} disabled={disabled} />}
      <span className="sr-only" role="status" aria-live="polite">
        {announcement}
      </span>
    </div>
  );
}
