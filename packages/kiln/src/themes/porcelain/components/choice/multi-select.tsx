/*!
 * Kiln · Porcelain · Multi-select
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/multi-select/multi-select.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/multi-select/ @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: tokens and utilities instead of a CSS module, Floating UI for placement and dismissal, and Kiln's
 * field look (Input's sizes, label, hint and error). From Arc: the picks as chips with a "+N" for the rest, the clear
 * button and the check on each option. From beUI: a remove button on each chip and a search field. Added: select all,
 * clear, a maximum count with a spoken note when it is reached, groups, and the shared form helpers (posting, reset,
 * required). Without a search field the list itself takes focus and the arrow keys. Every word is in `labels`.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useId, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, CircleAlert, Search, X } from "lucide-react";
import {
  FloatingFocusManager,
  FloatingPortal,
  autoUpdate,
  flip,
  offset,
  shift,
  size as fitSize,
  useClick,
  useFloating,
  useInteractions,
  useFloatingNodeId,
} from "@floating-ui/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { claimEscape, useLayerHost } from "../../../../core/layer.js";
import { useLayerDismiss } from "../../../../core/layer-dismiss.js";
import { useLayerFocus } from "../../../../core/layer-container.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { FormValue, useFormReset } from "../../../../core/form-fields.js";
import { fillLabel } from "../../../../core/controls.js";
import { flattenOptions, isOptionGroup, sectionOptions } from "../../../../core/menus.js";
import { useControllableState } from "../../../../core/state.js";
import { Button } from "../actions/button.js";
import { IconButton } from "../actions/icon-button.js";

export type MultiSelectSize = "sm" | "md" | "lg" | "xl";

export interface MultiSelectOption {
  /** What the field holds and posts, e.g. "design". */
  value: string;
  /** What people read, e.g. "Design". The search matches it. */
  label: string;
  /** A muted second line in the list, e.g. "4 people". */
  description?: string;
  /** A 16 px icon before the label in the list. */
  icon?: ReactNode;
  /** Extra words the search matches, e.g. ["ux", "ui"]. */
  keywords?: string[];
  /** Shown dimmed and can't be picked. */
  disabled?: boolean;
}

export interface MultiSelectGroup {
  /** A heading that also names the group, e.g. "Engineering". */
  label: string;
  /** The group's options. */
  options: MultiSelectOption[];
}

/** Every word Multi-select writes itself. `{count}`, `{max}`, `{label}`, `{labels}` and `{query}` are filled in. */
export const multiSelectLabels = {
  placeholder: "Choose…",
  search: "Search…",
  noMatches: "No matches for “{query}”",
  summary: "{count} selected: {labels}",
  remove: "Remove {label}",
  clearAll: "Clear all",
  selectAll: "Select all",
  clear: "Clear",
  countOfMax: "{count} of {max}",
  count: "{count} selected",
  limit: "Limit reached: you can pick up to {max}.",
  oneResult: "{count} result",
  results: "{count} results",
};

export type MultiSelectLabels = typeof multiSelectLabels;

type NativeButton = Omit<ComponentProps<"button">, "value" | "defaultValue" | "onChange" | "children" | "type">;

export interface MultiSelectProps extends NativeButton {
  /** Options, or groups of options under a heading. */
  options: (MultiSelectOption | MultiSelectGroup)[];
  /** Controlled picks, in the order they were made, e.g. ["design", "research"]. */
  value?: string[];
  /** Starting picks when uncontrolled. */
  defaultValue?: string[];
  /** Called with every change, e.g. setTeams. */
  onValueChange?: (value: string[]) => void;
  /** Controlled open state of the panel. */
  open?: boolean;
  /** Starting open state when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the panel opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Text above the field that names it, e.g. "Teams". Without one, pass aria-label. */
  label?: ReactNode;
  /** Helper text under the field, e.g. "Everyone in these teams gets access". An error message takes its place. */
  hint?: ReactNode;
  /** Error message under the field, e.g. "Pick at least one team". Setting it turns the field red. */
  error?: ReactNode;
  /** Shown while nothing is picked, e.g. "Choose teams". Default `labels.placeholder`. */
  placeholder?: string;
  /** Height and text size, matching Input. */
  size?: MultiSelectSize;
  /** The most that can be picked, e.g. 3. The other options turn off once it is reached. */
  max?: number;
  /** How many chips show before "+N" stands for the rest. */
  maxChips?: number;
  /** A search field at the top of the panel. */
  searchable?: boolean;
  /** The search field's placeholder, which also names it. Default `labels.search`. */
  searchPlaceholder?: string;
  /** Shown when the search matches nothing; gets the typed text. Default `labels.noMatches`. */
  emptyText?: (query: string) => ReactNode;
  /** "Select all" and "Clear" at the bottom of the panel. */
  bulkActions?: boolean;
  /** Posts every pick under this name, e.g. "teams". A disabled field posts nothing. */
  name?: string;
  /** Stops the form from being sent until something is picked. */
  required?: boolean;
  /** Words to replace, e.g. `{ selectAll: "Alle auswählen" }`. */
  labels?: Partial<MultiSelectLabels>;
  /** The list's height in px before it scrolls. */
  listMaxHeight?: number;
  /** Class for the wrapper that holds the label, the field and the message. */
  className?: string;
}

const SIZES: Record<MultiSelectSize, { field: string; text: string; chip: string }> = {
  sm: { field: "min-h-8 gap-1.5 rounded-control-sm ps-1 pe-2", text: "text-label leading-5", chip: "h-6 rounded-[max(0px,calc(var(--kiln-radius-control-sm)-0.25rem))]" },
  md: { field: "min-h-9 gap-1.5 rounded-control ps-1.5 pe-2.5", text: "text-body leading-5", chip: "h-6 rounded-[max(0px,calc(var(--kiln-radius-control)-0.375rem))]" },
  lg: { field: "min-h-10 gap-2 rounded-control ps-1.5 pe-2.5", text: "text-body-lg leading-[22px]", chip: "h-7 rounded-[max(0px,calc(var(--kiln-radius-control)-0.375rem))]" },
  xl: { field: "min-h-12 gap-2 rounded-control ps-2 pe-3", text: "text-lead leading-6", chip: "h-8 rounded-[max(0px,calc(var(--kiln-radius-control)-0.5rem))]" },
};

const matches = (o: MultiSelectOption, q: string) => [o.label, o.description, ...(o.keywords ?? [])].some((t) => t?.toLowerCase().includes(q));

/** The box beside each option, drawn like Kiln's Checkbox (the option itself is what screen readers hear). */
function Check({ on, reduce }: { on: boolean; reduce: boolean }) {
  return (
    <span
      aria-hidden
      className={`grid size-4 shrink-0 place-items-center rounded-key transition-[background-color,box-shadow] duration-150 ${
        on ? "bg-signal text-white" : "bg-panel shadow-[inset_0_0_0_1px_var(--kiln-ink-faint)]"
      }`}
    >
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className="size-3">
        <motion.path d="M2.75 8.25 6.25 11.75 13.25 4.5" initial={false} animate={{ pathLength: on ? 1 : 0, opacity: on ? 1 : 0 }} transition={reduce ? { duration: 0 } : { duration: 0.2, ease: [0.22, 1, 0.36, 1] }} />
      </svg>
    </span>
  );
}

/**
 * A field for picking several options from a list. Picks show as chips with a remove button each, and "+N" for
 * the rest. The panel has a search field, select all and clear, and an optional maximum. ↑ ↓ move through the list
 * from the search field, Enter toggles, Escape closes. For one pick, use Select. Other button props go to the field's
 * button; className goes to the wrapper.
 */
export function MultiSelect({
  options,
  value,
  defaultValue = [],
  onValueChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  label,
  hint,
  error,
  placeholder,
  size = "md",
  max,
  maxChips = 2,
  searchable = true,
  searchPlaceholder,
  emptyText,
  bulkActions = true,
  name,
  form,
  required = false,
  labels,
  listMaxHeight = 280,
  disabled = false,
  id,
  ref,
  "aria-label": ariaLabel,
  "aria-describedby": describedBy,
  className = "",
  ...rest
}: MultiSelectProps) {
  const fieldSkin = useSkin("field", "control");
  const menuSkin = useSkin("menu", "float");
  const uid = useId();
  const triggerId = id ?? `${uid}-trigger`;
  const labelId = `${uid}-label`;
  const valueId = `${uid}-value`;
  const panelId = `${uid}-panel`;
  const listId = `${uid}-list`;
  const msgId = `${uid}-message`;
  const optionId = (i: number) => `${uid}-option-${i}`;
  const reduce = useReduceMotion();
  const text = { ...multiSelectLabels, ...labels };
  const placeholderText = placeholder ?? text.placeholder;
  const searchText = searchPlaceholder ?? text.search;

  const [picks, setPicks, setOwnPicks] = useControllableState(value, defaultValue, onValueChange);
  const [isOpen, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
  const open = !disabled && isOpen;
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(-1);
  const [notice, setNotice] = useState("");
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const host = useLayerHost(triggerRef, open);
  useFormReset(triggerRef, () => setOwnPicks(defaultValue));
  const mayFocus = useLayerFocus(open);

  const all = flattenOptions(options);
  const labelOf = (v: string) => all.find((o) => o.value === v)?.label ?? v;
  const picked = new Set(picks);
  const full = max !== undefined && picks.length >= max;
  const q = query.trim().toLowerCase();
  const visible = q
    ? options.flatMap((e): (MultiSelectOption | MultiSelectGroup)[] => {
        if (!isOptionGroup(e)) return matches(e, q) ? [e] : [];
        // A group's heading matches too: "eng" finds everyone under Engineering.
        if (e.label.toLowerCase().includes(q)) return [e];
        const kept = e.options.filter((o) => matches(o, q));
        return kept.length ? [{ ...e, options: kept }] : [];
      })
    : options;
  const flat = flattenOptions(visible);
  const sections = sectionOptions(visible);
  const blocked = (o: MultiSelectOption) => Boolean(o.disabled) || (full && !picked.has(o.value));

  const setOpenState = (next: boolean) => {
    if (next) {
      setQuery("");
      setActive(-1);
    }
    setNotice("");
    setOpen(next);
  };

  // A node in the tree of the layer around it (core/layer-tree.tsx), so a popover holding this one counts it as inside.
  const layerNode = useFloatingNodeId();

  const { refs, floatingStyles, context, placement } = useFloating<HTMLButtonElement>({
    nodeId: layerNode,
    open,
    onOpenChange: (next, event, reason) => {
      claimEscape(event, reason);
      setOpenState(next);
    },
    placement: "bottom-start",
    strategy: "fixed",
    middleware: [
      offset(8),
      flip({ padding: 8 }),
      shift({ padding: 8 }),
      fitSize({
        padding: 8,
        apply({ rects, availableHeight, availableWidth, elements }) {
          elements.floating.style.width = `${Math.min(availableWidth, Math.max(rects.reference.width, 260))}px`;
          elements.floating.style.maxHeight = `${availableHeight}px`;
        },
      }),
    ],
    whileElementsMounted: autoUpdate,
  });
  const click = useClick(context);
  const dismiss = useLayerDismiss(context);
  const { getReferenceProps, getFloatingProps } = useInteractions([click, dismiss]);

  const commit = (next: string[]) => {
    setPicks(next);
    if (max !== undefined && next.length >= max && next.length > picks.length) setNotice(fillLabel(text.limit, { max }));
    else setNotice("");
  };
  const toggle = (o: MultiSelectOption) => {
    if (o.disabled) return;
    if (picked.has(o.value)) commit(picks.filter((v) => v !== o.value));
    else if (!full) commit([...picks, o.value]);
  };
  const remove = (v: string) => {
    commit(picks.filter((p) => p !== v));
    // The chip and its button are gone: focus goes back to the field.
    triggerRef.current?.focus();
  };
  const selectAll = () => {
    const add = flat.filter((o) => !o.disabled && !picked.has(o.value)).map((o) => o.value);
    commit([...picks, ...add].slice(0, max ?? Infinity));
  };
  const clearAll = () => commit([]);

  const step = (from: number, dir: 1 | -1) => {
    for (let i = from + dir; i >= 0 && i < flat.length; i += dir) if (!flat[i].disabled) return i;
    return from;
  };
  // Focus stays on the input or listbox, so the browser won't scroll the active descendant for us.
  const moveTo = (next: number) => {
    setActive(next);
    const list = listRef.current;
    if (!list || next < 0) return;
    if (next === 0) list.scrollTop = 0;
    else list.querySelectorAll<HTMLElement>('[role="option"]')[next]?.scrollIntoView({ block: "nearest" });
  };
  // The keys of the list, read from the search field or, without one, from the list itself. Home and End and Space
  // belong to the text in a search field.
  const onListKeys = (e: KeyboardEvent<HTMLElement>, inList: boolean) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const down = e.key === "ArrowDown";
      moveTo(step(active < 0 && !down ? flat.length : active, down ? 1 : -1));
    } else if (inList && (e.key === "Home" || e.key === "End")) {
      e.preventDefault();
      moveTo(e.key === "Home" ? step(-1, 1) : step(flat.length, -1));
    } else if (e.key === "Enter" || (inList && e.key === " ")) {
      e.preventDefault();
      if (active >= 0 && flat[active] && !blocked(flat[active])) toggle(flat[active]);
    }
  };
  const onSearchKey = (e: KeyboardEvent<HTMLInputElement>) => onListKeys(e, false);
  // Tab leaves the panel as if it sat right after the field: forward from its last stop moves on from the field, back
  // from its first stop lands on the field. Either way it closes.
  const onPanelKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab" || !panelRef.current) return;
    const stops = [...panelRef.current.querySelectorAll<HTMLElement>("input, button:not(:disabled)")];
    const at = stops.indexOf(document.activeElement as HTMLElement);
    if (e.shiftKey && at === 0) {
      e.preventDefault();
      triggerRef.current?.focus();
      setOpenState(false);
    } else if (!e.shiftKey && at === stops.length - 1) {
      triggerRef.current?.focus();
      setOpenState(false);
    }
  };

  const invalid = Boolean(error);
  const message = error || hint;
  const s = SIZES[size];
  const edge = invalid ? "shadow-[0_0_0_1px_var(--kiln-critical)]" : "shadow-control";
  const ring = invalid ? "focus-visible:ring-critical" : "focus-visible:ring-signal";
  const shown = picks.slice(0, maxChips);
  const more = picks.length - shown.length;
  const summary = picks.length === 0 ? placeholderText : fillLabel(text.summary, { count: picks.length, labels: picks.map(labelOf).join(", ") });
  const activeId = open && active >= 0 && flat[active] ? optionId(active) : undefined;

  const setTriggerRef = useMergedRefs(triggerRef, refs.setReference, ref);

  return (
    <div className={`flex w-full flex-col ${className}`}>
      {label && (
        <label id={labelId} htmlFor={triggerId} className={`mb-1.5 w-fit font-medium text-ink ${size === "sm" ? "text-label leading-5" : "text-body leading-5"}`}>
          {label}
        </label>
      )}

      <div {...fieldSkin?.host} className={`relative flex items-center bg-panel transition-[background-color,box-shadow] duration-150 ${s.field} ${edge} ${disabled ? "cursor-not-allowed opacity-50" : "hover:bg-inset"}`}>
        {fieldSkin?.layer}
        {/* The whole field is the button; the chips and their remove buttons sit on top of it. */}
        <button
          {...getReferenceProps(rest)}
          ref={setTriggerRef}
          id={triggerId}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={open ? panelId : undefined}
          aria-labelledby={label ? `${labelId} ${valueId}` : undefined}
          aria-label={label ? undefined : ariaLabel}
          aria-invalid={invalid || undefined}
          aria-required={required || undefined}
          aria-describedby={[label ? undefined : valueId, describedBy, message ? msgId : undefined].filter(Boolean).join(" ") || undefined}
          disabled={disabled}
          form={form}
          data-state={open ? "open" : "closed"}
          className={`absolute inset-0 rounded-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-page ${ring} ${disabled ? "cursor-not-allowed" : "cursor-pointer"}`}
        >
          <span id={valueId} className="sr-only">
            {summary}
          </span>
        </button>

        <div className="pointer-events-none relative flex min-w-0 flex-1 items-center gap-1 overflow-hidden py-1">
          {picks.length === 0 && <span className={`truncate px-1.5 text-ink-faint ${s.text}`}>{placeholderText}</span>}
          <AnimatePresence initial={false} mode="popLayout">
            {shown.map((v) => (
              <motion.span
                key={v}
                layout={!reduce}
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.85, transition: { duration: 0.12 } }}
                transition={springs.snap}
                className={`inline-flex min-w-0 max-w-40 shrink items-center gap-0.5 bg-tint ps-2 pe-0.5 text-label leading-5 text-ink ${s.chip}`}
              >
                <span className="truncate" aria-hidden>
                  {labelOf(v)}
                </span>
                {!disabled && (
                  <button
                    type="button"
                    aria-label={fillLabel(text.remove, { label: labelOf(v) })}
                    onClick={() => remove(v)}
                    // A 28 px target around a 20 px mark.
                    className="pointer-events-auto relative grid size-5 shrink-0 place-items-center rounded-full text-ink-muted outline-none transition-colors after:absolute after:-inset-1 hover:bg-ink/[0.08] hover:text-ink focus-visible:ring-2 focus-visible:ring-signal dark:focus-visible:ring-signal-ink"
                  >
                    <X aria-hidden size={12} strokeWidth={2} />
                  </button>
                )}
              </motion.span>
            ))}
          </AnimatePresence>
          {more > 0 && (
            <span aria-hidden dir="ltr" className={`inline-flex shrink-0 items-center bg-tint px-2 text-label font-medium leading-5 tabular-nums text-ink-muted ${s.chip}`}>
              +{more}
            </span>
          )}
        </div>

        <AnimatePresence initial={false}>
          {invalid && (
            <motion.span
              key="error"
              aria-hidden
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
              transition={springs.snap}
              className="pointer-events-none relative flex shrink-0 text-critical"
            >
              <CircleAlert size={size === "sm" || size === "md" ? 16 : 20} strokeWidth={1.5} />
            </motion.span>
          )}
        </AnimatePresence>
        {picks.length > 0 && !disabled && (
          <IconButton
            aria-label={text.clearAll}
            size="xs"
            onClick={() => {
              commit([]);
              triggerRef.current?.focus();
            }}
            className="relative"
          >
            <X />
          </IconButton>
        )}
        <motion.span aria-hidden initial={false} animate={{ rotate: open ? 180 : 0 }} transition={reduce ? { duration: 0 } : springs.snap} className="pointer-events-none relative flex shrink-0 text-ink-faint">
          <ChevronDown size={size === "sm" ? 16 : 18} strokeWidth={1.5} />
        </motion.span>
      </div>

      <AnimatePresence>
        {open && (
          <FloatingPortal key="panel" root={host.root} preserveTabOrder={false}>
            <FloatingFocusManager context={context} modal={false} guards={false} initialFocus={searchable ? searchRef : listRef} returnFocus disabled={!mayFocus}>
              <div ref={refs.setFloating} style={floatingStyles} {...getFloatingProps()} className={`z-50 flex ${host.dark ? "dark" : ""}`}>
                <motion.div
                  {...menuSkin?.host}
                  ref={panelRef}
                  id={panelId}
                  role="dialog"
                  aria-labelledby={label ? labelId : undefined}
                  aria-label={label ? undefined : ariaLabel}
                  onKeyDown={onPanelKey}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: -4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.97, y: -4, transition: { duration: 0.12 } }}
                  transition={springs.snap}
                  className="flex max-h-[inherit] w-full origin-top flex-col overflow-hidden rounded-menu bg-float shadow-floating"
                >
                  {menuSkin?.layer}
                  {searchable && (
                    <div className="mx-2 flex h-10 shrink-0 items-center gap-2 border-b border-line px-2">
                      <Search aria-hidden size={16} strokeWidth={1.75} className="shrink-0 text-ink-muted" />
                      <input
                        ref={searchRef}
                        type="text"
                        role="combobox"
                        aria-label={searchText.replace(/…$/, "")}
                        aria-autocomplete="list"
                        aria-expanded
                        aria-controls={listId}
                        aria-activedescendant={activeId}
                        autoComplete="off"
                        spellCheck={false}
                        placeholder={searchText}
                        value={query}
                        onChange={(e) => {
                          setQuery(e.target.value);
                          setActive(-1);
                          if (listRef.current) listRef.current.scrollTop = 0;
                        }}
                        onKeyDown={onSearchKey}
                        className="h-full min-w-0 flex-1 bg-transparent text-body leading-5 text-ink outline-none placeholder:text-ink-faint"
                      />
                    </div>
                  )}
                  <div
                    ref={listRef}
                    id={listId}
                    role="listbox"
                    aria-multiselectable="true"
                    // Without a search field the list holds focus and the keys, with the highlighted option named.
                    tabIndex={searchable ? undefined : 0}
                    aria-activedescendant={searchable ? undefined : activeId}
                    onKeyDown={searchable ? undefined : (e) => onListKeys(e, true)}
                    onFocus={searchable ? undefined : () => active < 0 && setActive(step(-1, 1))}
                    aria-labelledby={label ? labelId : undefined}
                    aria-label={label ? undefined : ariaLabel}
                    // The pointer picks without taking focus from the search field.
                    onMouseDown={(e) => e.preventDefault()}
                    style={{ maxHeight: listMaxHeight }}
                    className={`my-2 flex min-h-0 flex-col gap-0.5 overflow-y-auto overscroll-contain px-2 outline-none ${searchable ? "" : "focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal"} ${flat.length === 0 ? "hidden" : ""}`}
                  >
                    {sections.map((section, si) => {
                      const rows = section.options.map(({ option, index }) => {
                        const on = picked.has(option.value);
                        const off = blocked(option);
                        const hot = index === active;
                        return (
                          <div
                            key={option.value}
                            id={optionId(index)}
                            role="option"
                            aria-selected={on}
                            aria-disabled={off || undefined}
                            onPointerMove={() => !option.disabled && index !== active && setActive(index)}
                            onClick={() => !off && toggle(option)}
                            className={`flex min-h-9 shrink-0 select-none items-center gap-2 rounded-[max(0px,calc(var(--kiln-radius-menu)-0.5rem))] px-2 py-1.5 transition-colors ${off ? "opacity-50" : "cursor-pointer"} ${hot && !off ? "bg-ink/[0.06]" : ""}`}
                          >
                            <Check on={on} reduce={reduce} />
                            {option.icon && <span className="flex shrink-0 text-ink-muted [&_svg]:size-4">{option.icon}</span>}
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-body leading-5 text-ink">{option.label}</span>
                              {option.description && <span className="block text-label leading-[18px] text-ink-muted">{option.description}</span>}
                            </span>
                          </div>
                        );
                      });
                      return section.label ? (
                        <div key={`${section.label}-${si}`} role="group" aria-labelledby={`${uid}-group-${si}`} className={`flex shrink-0 flex-col gap-0.5 ${si > 0 ? "mt-1 border-t border-line pt-1" : ""}`}>
                          <div role="presentation" id={`${uid}-group-${si}`} className="px-2 pb-1 pt-1.5 text-caption font-medium leading-4 text-ink-muted">
                            {section.label}
                          </div>
                          {rows}
                        </div>
                      ) : (
                        rows
                      );
                    })}
                  </div>
                  {/* Outside the listbox, which may only hold options and groups. */}
                  {flat.length === 0 && <div className="px-3 py-6 text-center text-label leading-5 text-ink-muted">{emptyText ? emptyText(query) : fillLabel(text.noMatches, { query })}</div>}
                  {bulkActions && (
                    <div className="mx-2 flex shrink-0 items-center gap-1 border-t border-line py-1.5">
                      <Button size="xs" variant="ghost" onClick={selectAll} disabled={full || flat.every((o) => o.disabled || picked.has(o.value))}>
                        {text.selectAll}
                      </Button>
                      <Button size="xs" variant="ghost" onClick={clearAll} disabled={picks.length === 0}>
                        {text.clear}
                      </Button>
                      <span className="ms-auto pe-2 text-caption leading-4 tabular-nums text-ink-muted">
                        {max !== undefined ? fillLabel(text.countOfMax, { count: picks.length, max }) : fillLabel(text.count, { count: picks.length })}
                      </span>
                    </div>
                  )}
                </motion.div>
              </div>
            </FloatingFocusManager>
          </FloatingPortal>
        )}
      </AnimatePresence>
      {/* Always mounted, so the first message after a change is read out. */}
      <span className="sr-only" role="status" aria-live="polite">
        {notice || (open && q ? fillLabel(flat.length === 1 ? text.oneResult : text.results, { count: flat.length }) : "")}
      </span>

      <div className="relative">
        <FormValue name={name} value={picks} form={form} disabled={disabled} required={required} onMissing={() => triggerRef.current?.focus()} />
      </div>

      <AnimatePresence initial={false}>
        {message && (
          <motion.div
            key="message"
            initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={springs.snap}
            className="overflow-hidden"
          >
            <p key={invalid ? "error" : "hint"} id={msgId} role={invalid ? "alert" : undefined} className={`pt-1.5 ${open && placement.startsWith("bottom") ? "opacity-0" : ""} ${size === "sm" ? "text-caption leading-4" : "text-label leading-5"} ${invalid ? "text-critical-ink" : "text-ink-muted"}`}>
              {message}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
