/*!
 * Kiln · Porcelain · Combobox
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/choice/combobox.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 * Also: the "no matches" message follows the listbox instead of sitting inside it (accessibility fix). The list is
 * portalled and placed with Floating UI, as Select's is, so a Dialog or a scrolling box no longer clips it. Sizes match
 * Input; it posts, resets and can be required through the shared form helpers; every word is in `labels`.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useEffect, useId, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, CircleAlert } from "lucide-react";
import { FloatingPortal, autoUpdate, flip, offset, shift, size as fitSize, useFloating } from "@floating-ui/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { useLayerHost } from "../../../../core/layer.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { useControllableState } from "../../../../core/state.js";
import { FormValue, useFormReset } from "../../../../core/form-fields.js";
import { fillLabel } from "../../../../core/controls.js";

export interface ComboboxOption {
  value: string;
  label: string;
  /** A muted line under the label. */
  description?: string;
  /** Right-aligned text, such as a GMT offset, a count or a code. */
  meta?: string;
  /** Extra words that should match the search (abbreviations, other cities). */
  keywords?: string[];
  icon?: ReactNode;
  disabled?: boolean;
}

export interface ComboboxGroup {
  label: string;
  options: ComboboxOption[];
}

/** Every word Combobox writes itself. `{count}` and `{query}` are filled in. */
export const comboboxLabels = {
  placeholder: "Search",
  showOptions: "Show options",
  hideOptions: "Hide options",
  noMatches: "No matches for “{query}”",
  oneResult: "{count} result",
  results: "{count} results",
};

export type ComboboxLabels = typeof comboboxLabels;

export type ComboboxSize = "sm" | "md" | "lg" | "xl";

type NativeInput = Omit<ComponentProps<"input">, "value" | "defaultValue" | "onChange" | "size" | "type" | "children">;

export interface ComboboxProps extends NativeInput {
  /** Options, or groups of options with a heading. */
  options: (ComboboxOption | ComboboxGroup)[];
  /** Controlled value. */
  value?: string;
  /** Starting value when uncontrolled; a form reset goes back to it. */
  defaultValue?: string;
  /** Called with the picked option's value. */
  onValueChange?: (value: string) => void;
  /** Controlled open state of the list. */
  open?: boolean;
  /** Starting open state when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the list opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Text above the field that names it. Without one, pass aria-label. */
  label?: ReactNode;
  /** Helper text under the field. An error message takes its place. */
  hint?: ReactNode;
  /** Error message under the field. Setting it turns the field red. */
  error?: ReactNode;
  /** Shown while nothing is picked. Default `labels.placeholder`. */
  placeholder?: string;
  /** Glyph at the start of the field, 16 px. */
  icon?: ReactNode;
  /** Shown when nothing matches; gets the typed text. Default `labels.noMatches`. */
  emptyText?: (query: string) => ReactNode;
  /** Height and text size, matching Input and Select. */
  size?: ComboboxSize;
  /** Posts the picked value under this name. A disabled field posts nothing. */
  name?: string;
  /** Stops the form from being sent until something is picked. */
  required?: boolean;
  /** The list's max height in px before it scrolls. Default 300. */
  listMaxHeight?: number;
  /** Words to replace, e.g. `{ placeholder: "Suchen", results: "{count} Treffer" }`. */
  labels?: Partial<ComboboxLabels>;
  /** Wrapper class (label, field and message). */
  className?: string;
}

const SIZES: Record<ComboboxSize, { field: string; text: string; status: number }> = {
  sm: { field: "h-8 gap-2 rounded-control-sm ps-2.5 pe-2", text: "text-label leading-5", status: 16 },
  md: { field: "h-9 gap-2 rounded-control ps-3 pe-2.5", text: "text-body leading-5", status: 16 },
  lg: { field: "h-10 gap-2 rounded-control ps-3 pe-2.5", text: "text-body-lg leading-[22px]", status: 20 },
  xl: { field: "h-12 gap-2.5 rounded-control ps-3.5 pe-3", text: "text-lead leading-6", status: 20 },
};

const isGroup = (o: ComboboxOption | ComboboxGroup): o is ComboboxGroup => "options" in o;
const spring = springs.snap;

const matches = (o: ComboboxOption, q: string) =>
  [o.label, o.description, o.meta, ...(o.keywords ?? [])].some((t) => t?.toLowerCase().includes(q));

function Check({ reduce }: { reduce: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <motion.path d="M20 6 9 17l-5-5" initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.22, ease: "easeOut" }} />
    </svg>
  );
}

/** Bolds the typed text inside a label. */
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

/** A key that stays unique when two entries share a name. */
const keyAt = (ids: string[], i: number) => `${ids[i]}\u0000${ids.slice(0, i).filter((x) => x === ids[i]).length}`;

/**
 * A text field that filters a list of options as you type, for lists too long to scan: time zones, countries,
 * airports. ↑ ↓ PageUp PageDown move, Enter picks, Escape closes and then clears the search. Other input props go to
 * the text field; className goes to the wrapper.
 */
export function Combobox({
  options,
  value,
  defaultValue,
  onValueChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  label,
  hint,
  error,
  placeholder,
  icon,
  emptyText,
  size = "md",
  disabled = false,
  name,
  form,
  required,
  id,
  ref,
  listMaxHeight = 300,
  labels,
  className = "",
  "aria-label": ariaLabel,
  "aria-describedby": describedBy,
  onKeyDown: onKeyDownProp,
  onFocus,
  onClick,
  onBlur,
  ...rest
}: ComboboxProps) {
  const fieldSkin = useSkin("field", "control");
  const menuSkin = useSkin("menu", "float");
  const uid = useId();
  const inputId = id ?? `${uid}-input`;
  const listId = `${uid}-list`;
  const labelId = `${uid}-label`;
  const msgId = `${uid}-message`;
  const text = { ...comboboxLabels, ...labels };
  const s = SIZES[size];
  const reduce = !!useReduceMotion();
  const [current, setCurrent, setOwn] = useControllableState<string | undefined>(value, defaultValue, onValueChange as ((v: string | undefined) => void) | undefined);
  const [isOpen, setOpenState] = useControllableState(openProp, defaultOpen, onOpenChange);
  const open = !disabled && isOpen;
  // null until the person types: the field then shows the chosen label and the list shows everything.
  const [query, setQuery] = useState<string | null>(null);
  const [active, setActive] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  const setInputRef = useMergedRefs(input, ref);
  const list = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const host = useLayerHost(fieldRef, open);
  useFormReset(input, () => {
    setOwn(defaultValue);
    setQuery(null);
  });

  const { refs, floatingStyles, placement } = useFloating({
    open,
    placement: "bottom-start",
    strategy: "fixed",
    middleware: [
      offset(8),
      flip({ padding: 8 }),
      shift({ padding: 8 }),
      fitSize({
        padding: 8,
        apply({ rects, elements }) {
          elements.floating.style.width = `${Math.max(rects.reference.width, 240)}px`;
        },
      }),
    ],
    whileElementsMounted: autoUpdate,
  });
  const setField = useMergedRefs(fieldRef, refs.setReference);

  const all = options.flatMap((o) => (isGroup(o) ? o.options : [o]));
  const selected = all.find((o) => o.value === current);
  const q = (query ?? "").trim().toLowerCase();
  const visibleGroups = options
    .map((o) => (isGroup(o) ? { label: o.label, options: o.options.filter((x) => !q || matches(x, q)) } : { label: "", options: !q || matches(o, q) ? [o] : [] }))
    .filter((g) => g.options.length > 0);
  const flat = visibleGroups.flatMap((g) => g.options);
  const indexOf = new Map(flat.map((o, i) => [o, i] as const));
  const selectedIndex = flat.findIndex((o) => o.value === current);
  const firstIndex = flat.findIndex((o) => !o.disabled);
  const lastIndex = flat.findLastIndex((o) => !o.disabled);
  const highlighted = active >= 0 && active < flat.length ? active : q ? firstIndex : selectedIndex >= 0 ? selectedIndex : firstIndex;
  const optionId = (i: number) => `${uid}-option-${i}`;
  const invalid = Boolean(error);
  const message = error || hint;

  const setOpen = (next: boolean) => {
    if (next === open) return;
    setOpenState(next);
    if (!next) {
      setActive(-1);
      setQuery(null);
    }
  };
  const choose = (i: number) => {
    const o = flat[i];
    if (!o || o.disabled) return;
    setCurrent(o.value);
    setOpen(false);
    setQuery(null);
  };
  const step = (from: number, dir: 1 | -1) => {
    for (let i = from + dir; i >= 0 && i < flat.length; i += dir) if (!flat[i].disabled) return i;
    return from;
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    onKeyDownProp?.(e);
    if (e.defaultPrevented) return;
    // An IME is still composing (Enter picks a candidate, Escape drops it): the keys belong to it.
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    const k = e.key;
    if (k === "ArrowDown" || k === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setActive(e.altKey ? -1 : k === "ArrowUp" ? lastIndex : highlighted);
        return;
      }
      if (e.altKey && k === "ArrowUp") return setOpen(false);
      setActive(step(highlighted, k === "ArrowDown" ? 1 : -1));
    } else if ((k === "PageDown" || k === "PageUp") && open) {
      e.preventDefault();
      setActive(k === "PageDown" ? lastIndex : firstIndex);
    } else if (k === "Enter") {
      if (!open) return;
      e.preventDefault();
      choose(highlighted);
    } else if (k === "Escape") {
      if (open) {
        e.preventDefault();
        setOpen(false);
      } else if (query !== null) {
        e.preventDefault();
        setQuery(null);
      }
    } else if (k === "Tab") {
      setOpen(false);
    }
  };

  // Keep the highlighted option in view. On the first option, scroll to the top so its group heading shows too.
  // After opening, arrow keys scroll just enough.
  const wasOpen = useRef(false);
  useEffect(() => {
    const opening = open && !wasOpen.current;
    wasOpen.current = open;
    if (!open || highlighted < 0) return;
    const box = list.current;
    const el = document.getElementById(`${uid}-option-${highlighted}`);
    if (!opening || !box || !el) {
      if (highlighted === firstIndex && box) box.scrollTop = 0;
      else el?.scrollIntoView({ block: "nearest" });
      return;
    }
    if (box.scrollHeight <= box.clientHeight) return;
    // Right after opening, show only whole rows: the list starts on a row or group heading and ends on an option (its
    // height trimmed by less than a row), with the most rows that fit and the highlighted option nearest the middle.
    // offsetTop, not getBoundingClientRect: the list is still scaling in.
    const top = (n: HTMLElement) => n.offsetTop - box.offsetTop;
    const rows = [...box.querySelectorAll<HTMLElement>('[role="option"], [role="presentation"]')];
    const options = rows.filter((r) => r.getAttribute("role") === "option");
    const H = listMaxHeight;
    const mid = top(el) + el.offsetHeight / 2;
    const starts = highlighted === firstIndex ? [0] : rows.filter((r) => top(r) <= top(el) && top(r) + H >= top(el) + el.offsetHeight + 2).map((r) => Math.max(0, top(r) - 2));
    let best = { s: 0, fit: H, off: Infinity };
    for (const s0 of starts.length ? starts : [0]) {
      const last = options.filter((r) => top(r) + r.offsetHeight + 2 <= s0 + H).pop();
      const fit = last ? top(last) + last.offsetHeight + 2 - s0 : H;
      const off = Math.abs(mid - (s0 + fit / 2));
      if (fit > best.fit + 4 || best.off === Infinity || (Math.abs(fit - best.fit) <= 4 && off < best.off)) best = { s: s0, fit, off };
    }
    box.style.maxHeight = `${best.fit >= H * 0.6 ? best.fit : H}px`;
    box.scrollTop = best.s;
  }, [open, highlighted, firstIndex, uid, listMaxHeight]);

  // Typing reshapes the list, so give it its full height back.
  useEffect(() => {
    if (list.current) list.current.style.maxHeight = `${listMaxHeight}px`;
  }, [query, listMaxHeight]);

  const edge = invalid ? "shadow-[0_0_0_1px_var(--kiln-critical)]" : "shadow-control";
  const ring = `has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-offset-2 has-[input:focus-visible]:ring-offset-page ${
    invalid ? "has-[input:focus-visible]:ring-critical" : "has-[input:focus-visible]:ring-signal"
  }`;
  const pop = reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 };

  return (
    <div className={`flex w-full flex-col ${className}`}>
      {label && (
        <label id={labelId} htmlFor={inputId} className="mb-1.5 w-fit text-body font-medium leading-5 text-ink">
          {label}
        </label>
      )}

      <div className="relative">
        <div
          {...fieldSkin?.host}
          ref={setField}
          className={`flex items-center bg-panel ${s.field} transition-[background-color,box-shadow] duration-150 ${edge} ${ring} ${
            disabled ? "cursor-not-allowed opacity-50" : "cursor-text hover:not-focus-within:bg-inset"
          }`}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !disabled) {
              e.preventDefault();
              input.current?.focus();
              setOpen(!open);
            }
          }}
        >
          {fieldSkin?.layer}
          {(icon ?? selected?.icon) && <span className="pointer-events-none flex shrink-0 text-ink-muted [&_svg]:size-4">{icon ?? selected?.icon}</span>}
          <input
            {...rest}
            ref={setInputRef}
            id={inputId}
            type="text"
            role="combobox"
            autoComplete="off"
            spellCheck={false}
            aria-autocomplete="list"
            aria-expanded={open}
            aria-controls={listId}
            aria-activedescendant={open && highlighted >= 0 ? optionId(highlighted) : undefined}
            aria-label={label ? undefined : ariaLabel}
            aria-invalid={invalid || undefined}
            aria-describedby={[describedBy, message ? msgId : undefined].filter(Boolean).join(" ") || undefined}
            disabled={disabled}
            form={form}
            placeholder={selected ? selected.label : (placeholder ?? text.placeholder)}
            value={query ?? selected?.label ?? ""}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(-1);
              setOpen(true);
            }}
            onFocus={(e) => {
              onFocus?.(e);
              e.target.select();
            }}
            onClick={(e) => {
              onClick?.(e);
              if (!e.defaultPrevented) setOpen(true);
            }}
            onBlur={(e) => {
              onBlur?.(e);
              setOpen(false);
              setQuery(null);
              setActive(-1);
            }}
            onKeyDown={onKeyDown}
            className={`h-full min-w-0 flex-1 bg-transparent ${s.text} text-ink outline-none placeholder:text-ink-faint disabled:cursor-not-allowed`}
          />
          {selected?.meta && query === null && <span className="pointer-events-none shrink-0 text-label leading-5 text-ink-faint tabular-nums">{selected.meta}</span>}
          <AnimatePresence initial={false}>
            {invalid && (
              <motion.span key="error" aria-hidden initial={pop} animate={{ opacity: 1, scale: 1 }} exit={pop} transition={spring} className="flex shrink-0 text-critical">
                <CircleAlert size={s.status} strokeWidth={1.5} />
              </motion.span>
            )}
          </AnimatePresence>
          <button
            type="button"
            tabIndex={-1}
            aria-label={open ? text.hideOptions : text.showOptions}
            disabled={disabled}
            onMouseDown={(e) => {
              e.preventDefault();
              input.current?.focus();
              setOpen(!open);
            }}
            // A 24 px target around the 20 px chevron.
            className="-me-1.5 flex size-6 shrink-0 items-center justify-center rounded-full text-ink-faint"
          >
            <motion.span aria-hidden initial={false} animate={{ rotate: open ? 180 : 0 }} transition={reduce ? { duration: 0 } : spring} className="flex">
              <ChevronDown size={size === "sm" ? 16 : 18} strokeWidth={1.5} />
            </motion.span>
          </button>
        </div>

        <AnimatePresence>
          {open && (
            <FloatingPortal key="list" root={host.root} preserveTabOrder={false}>
            <div ref={refs.setFloating} style={floatingStyles} className={`z-50 ${host.dark ? "dark" : ""}`}>
            <motion.div
              {...menuSkin?.host}
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4, transition: { duration: 0.12 } }}
              transition={spring}
              // keeps focus in the field while the pointer picks an option
              onMouseDown={(e) => e.preventDefault()}
              className="w-full max-w-[calc(100vw-32px)] origin-top rounded-menu bg-panel p-2 shadow-floating dark:bg-float"
            >
              {menuSkin?.layer}
              <div
                ref={list}
                role="listbox"
                id={listId}
                aria-labelledby={label ? labelId : undefined}
                aria-label={label ? undefined : ariaLabel}
                style={{ maxHeight: listMaxHeight }}
                className="flex flex-col gap-0.5 overflow-y-auto"
              >
                {visibleGroups.map((g, gi) => {
                  const rows = g.options.map((o) => {
                    const i = indexOf.get(o) ?? -1;
                    const on = o.value === current;
                    const hot = i === highlighted;
                    // Found only through a keyword (an abbreviation, another city): show that keyword, so the match reads.
                    const keyword = q && ![o.label, o.description, o.meta].some((t) => t?.toLowerCase().includes(q)) ? o.keywords?.find((k) => k.toLowerCase().includes(q)) : undefined;
                    const detail = keyword ? (o.description ? `${o.description} · ${keyword}` : keyword) : o.description;
                    return (
                      <div
                        key={o.value}
                        id={optionId(i)}
                        role="option"
                        aria-selected={on}
                        aria-disabled={o.disabled || undefined}
                        onPointerMove={() => !o.disabled && i !== active && setActive(i)}
                        onClick={() => choose(i)}
                        className={`flex min-h-9 shrink-0 items-center gap-2 rounded-[max(0px,calc(var(--kiln-radius-menu)-0.5rem))] px-2 py-2 transition-colors ${o.disabled ? "opacity-50" : "cursor-pointer"} ${
                          on ? (hot ? "bg-ink/[0.07]" : "bg-ink/[0.045]") : hot && !o.disabled ? "bg-ink/[0.035]" : ""
                        }`}
                      >
                        {o.icon && <span className="flex shrink-0 text-ink-muted [&_svg]:size-4">{o.icon}</span>}
                        <span className="min-w-0 flex-1">
                          <span className={`block truncate text-body leading-5 text-ink ${on ? "font-medium" : ""}`}>
                            <Highlight text={o.label} query={q} />
                          </span>
                          {detail && (
                            <span className="block truncate text-label leading-[18px] text-ink-muted">
                              <Highlight text={detail} query={q} />
                            </span>
                          )}
                        </span>
                        {o.meta && (
                          <span className="shrink-0 text-label leading-5 text-ink-muted tabular-nums">
                            <Highlight text={o.meta} query={q} />
                          </span>
                        )}
                        {on && <span className="flex size-4 shrink-0 text-ink"><Check reduce={reduce} /></span>}
                      </div>
                    );
                  });
                  return g.label ? (
                    <div key={keyAt(visibleGroups.map((x) => x.label), gi)} role="group" aria-labelledby={`${uid}-group-${gi}`} className={`flex shrink-0 flex-col gap-0.5 ${gi > 0 ? "mt-1 border-t border-line pt-1" : ""}`}>
                      <div role="presentation" id={`${uid}-group-${gi}`} className="px-2 pb-1 pt-1.5 text-caption font-medium leading-4 text-ink-faint">
                        {g.label}
                      </div>
                      {rows}
                    </div>
                  ) : (
                    rows
                  );
                })}
              </div>
              {/* Kiln: outside the listbox, which may only hold options and groups. */}
              {flat.length === 0 && <div className="px-2.5 py-6 text-center text-label leading-5 text-ink-muted">{emptyText ? emptyText(query ?? "") : fillLabel(text.noMatches, { query: query ?? "" })}</div>}
            </motion.div>
            </div>
            </FloatingPortal>
          )}
        </AnimatePresence>
        {/* Always mounted, so the first count after a keystroke is read out. */}
        <span className="sr-only" aria-live="polite">
          {open && query !== null ? fillLabel(flat.length === 1 ? text.oneResult : text.results, { count: flat.length }) : ""}
        </span>
      </div>

      <div className="relative">
        <FormValue name={name} value={current ?? null} form={form} disabled={disabled} required={required} onMissing={() => input.current?.focus()} />
      </div>

      <AnimatePresence initial={false}>
        {message && (
          <motion.div
            key="message"
            initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={spring}
            className="overflow-hidden"
          >
            {/* Keyed so an error mounts fresh as an alert and is read out when it appears. */}
            <p key={invalid ? "error" : "hint"} id={msgId} role={invalid ? "alert" : undefined} className={`pt-1.5 text-label leading-5 ${open && placement.startsWith("bottom") ? "opacity-0" : ""} ${invalid ? "text-critical-ink" : "text-ink-muted"}`}>
              {message}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
