/*!
 * Kiln · Porcelain · Select
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/select/select.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/select.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: tokens and utilities instead of a CSS module, and the WAI-ARIA select-only combobox on Floating UI
 * instead of Radix. Focus never leaves the button (the list uses aria-activedescendant), so nothing hands focus back
 * after the list closes: a field clicked right after picking keeps its focus (fixes Arc issue #34). Options take an
 * icon, a description and a disabled state, and come in groups, with Kiln's check on the chosen one. The field
 * matches Input: sizes, label, hint, error, and the shared form helpers (posting, reset, required).
 * `opening="morph"` is the former Morph select, ported from Arc, registry/components/morph-select/morph-select.tsx
 * @ 8302b52, and beUI, components/motion/select-morph.tsx @ 76c1804 (same licences as above). Changed for Kiln: tokens
 * instead of a CSS module, Kiln's springs, options that cascade in as the surface opens (beUI's stagger), Escape claimed
 * only when it closes the list, the "no matches" line and the highlight beside the listbox rather than in it, and
 * Select's props, sizes, words and form helpers.
 */
"use client";

import { SkinFrame, useSkin } from "../../../../core/skin.js";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { AnimatePresence, animate, motion, useMotionValue, type Transition, type Variants } from "motion/react";
import { Check as CheckIcon, ChevronDown, CircleAlert, Search, X } from "lucide-react";
import {
  FloatingPortal,
  autoUpdate,
  flip,
  offset,
  shift,
  size as fitSize,
  useFloating,
  useInteractions,
  useListNavigation,
  useTypeahead,
  useFloatingNodeId,
} from "@floating-ui/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { claimEscape, inLayerScope, useLayerHost } from "../../../../core/layer.js";
import { useLayerDismiss } from "../../../../core/layer-dismiss.js";
import { flattenOptions, sectionOptions } from "../../../../core/menus.js";
import { useControllableState } from "../../../../core/state.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { FormValue, useFormReset } from "../../../../core/form-fields.js";
import { fillLabel } from "../../../../core/controls.js";

export type SelectSize = "sm" | "md" | "lg" | "xl";

export interface SelectOption {
  /** What the field holds and posts, e.g. "eu-west". */
  value: string;
  /** What people read, e.g. "Europe (Ireland)". Typeahead matches it. */
  label: string;
  /** A muted second line in the list, e.g. "Lowest latency for EU users". */
  description?: string;
  /** A 16 px icon before the label, in the list and in the field; with `opening="morph"`, also a 20 px avatar. */
  icon?: ReactNode;
  /** With `opening="morph"`: a short trailing detail in tabular figures, e.g. "UTC+1" or "12". */
  meta?: string;
  /** With `opening="morph"` and search: more words that find this option, e.g. "germany cet". */
  keywords?: string;
  /** Shown dimmed and skipped. */
  disabled?: boolean;
}

export interface SelectGroup {
  /** A heading that also names the group, e.g. "Americas". */
  label: string;
  /** The group's options. */
  options: SelectOption[];
}

type NativeButton = Omit<ComponentProps<"button">, "value" | "defaultValue" | "onChange" | "children" | "type">;

export interface SelectProps extends NativeButton {
  /** Options, or groups of options under a heading. */
  options: (SelectOption | SelectGroup)[];
  /** Controlled value; "" shows the placeholder. */
  value?: string;
  /** Starting value when uncontrolled. */
  defaultValue?: string;
  /** Called with the picked value and its option, e.g. `(region) => setRegion(region)`. */
  onValueChange?: (value: string, option: SelectOption) => void;
  /** Controlled open state of the list. */
  open?: boolean;
  /** Starting open state when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the list opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /**
   * How the list opens. "popover" (default): a list drops below the field, over the page, for forms. "morph": the
   * field itself grows into the list, in place, and the picked label settles back into it; for toolbars and compact
   * settings, sized to its value instead of its row. It grows over what follows, so leave it room; inside a dialog,
   * drawer or any box that scrolls or clips, use "popover", as the growing field can't leave its box.
   */
  opening?: "popover" | "morph";
  /** Text above the field that names it, e.g. "Region". Without one, pass aria-label. */
  label?: ReactNode;
  /** Keep the label for screen readers only, e.g. in a toolbar where the value says enough. */
  hideLabel?: boolean;
  /** Helper text under the field, e.g. "You can change this later". An error message takes its place. */
  hint?: ReactNode;
  /** Error message under the field, e.g. "Pick a region". Setting it turns the field red. */
  error?: ReactNode;
  /** Shown while nothing is picked, e.g. "Choose a region". Default `labels.placeholder`. */
  placeholder?: string;
  /** Height and text size, matching Input. */
  size?: SelectSize;
  /** Posts the picked value under this name, e.g. "region". A disabled field posts nothing. */
  name?: string;
  /** Stops the form from being sent until something is picked. */
  required?: boolean;
  /** The list's height in px before it scrolls. */
  listMaxHeight?: number;
  /** With `opening="morph"`: a search field takes the trigger's place while open. "auto" (default) turns it on above eight options. */
  searchable?: boolean | "auto";
  /** With `opening="morph"`: the search field's placeholder. Defaults to the picked option's label. */
  searchPlaceholder?: string;
  /** With `opening="morph"`: the open surface's width in px, e.g. 300. It is never narrower than the field. Default 272. */
  panelWidth?: number;
  /** With `opening="morph"`: which edge stays put while it grows; "end" for a field at the end of a toolbar. */
  align?: "start" | "end";
  /** Words to replace, e.g. `{ placeholder: "Wählen…", noMatches: "Nichts für „{query}“" }`. */
  labels?: Partial<SelectLabels>;
  /** Class for the wrapper that holds the label, the field and the message. */
  className?: string;
}

/** Every word Select writes or reads out. `{label}`, `{query}` and `{count}` are filled in; the search words are for `opening="morph"`. */
export const selectLabels = {
  placeholder: "Choose…",
  search: "Search {label}",
  searchPlaceholder: "Search",
  clearSearch: "Clear search",
  close: "Close {label}",
  noMatches: "No matches for “{query}”",
  noResults: "No matches",
  oneResult: "1 option",
  results: "{count} options",
};
export type SelectLabels = typeof selectLabels;

const SIZES: Record<SelectSize, { field: string; text: string }> = {
  sm: { field: "h-8 gap-2 rounded-control-sm ps-2.5 pe-2", text: "text-label leading-5" },
  md: { field: "h-9 gap-2 rounded-control ps-3 pe-2.5", text: "text-body leading-5" },
  lg: { field: "h-10 gap-2 rounded-control ps-3 pe-2.5", text: "text-body-lg leading-[22px]" },
  xl: { field: "h-12 gap-2.5 rounded-control ps-3.5 pe-3", text: "text-lead leading-6" },
};

function Check({ reduce }: { reduce: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <motion.path d="M20 6 9 17l-5-5" initial={{ pathLength: reduce ? 1 : 0 }} animate={{ pathLength: 1 }} transition={reduce ? { duration: 0 } : { duration: 0.2, ease: "easeOut" }} />
    </svg>
  );
}

/**
 * A button that opens a list of options and shows the one picked, like a native select (the WAI-ARIA select-only
 * combobox). ↑ ↓ Home End and typing a name move through the list; Enter, Space or Tab picks; Escape closes. With
 * `opening="morph"` the field grows into the list in place, with a gliding highlight and search for long lists. For a
 * long list people type into, use Combobox; for several picks, Multi-select. Other button props and the ref go to the
 * field's button; className goes to the wrapper.
 */
export function Select(props: SelectProps) {
  return props.opening === "morph" ? <MorphSelect {...props} /> : <PopoverSelect {...props} />;
}

/** The list drops below the field, in a portal. */
function PopoverSelect({
  options,
  value,
  defaultValue = "",
  onValueChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  label,
  hint,
  error,
  placeholder,
  size = "md",
  name,
  form,
  required = false,
  listMaxHeight = 336,
  disabled = false,
  id,
  ref,
  hideLabel = false,
  labels,
  opening: _opening,
  searchable: _searchable,
  searchPlaceholder: _searchPlaceholder,
  panelWidth: _panelWidth,
  align: _align,
  "aria-describedby": describedBy,
  onKeyDown,
  onKeyUp,
  onPointerDown,
  onClick,
  onBlur,
  className = "",
  ...rest
}: SelectProps) {
  const menuSkin = useSkin("menu", "float");
  const fieldSkin = useSkin("field", "control");
  const uid = useId();
  const triggerId = id ?? `${uid}-trigger`;
  const labelId = `${uid}-label`;
  const listId = `${uid}-list`;
  const msgId = `${uid}-message`;
  const optionId = (i: number) => `${uid}-option-${i}`;
  const reduce = useReduceMotion();

  const words = { ...selectLabels, ...labels };
  const [current, setCurrent, setOwn] = useControllableState(value, defaultValue);
  const [isOpen, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
  const open = !disabled && isOpen;
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  // Typing on the closed field opens the list on the match, not on the current value.
  const [typed, setTyped] = useState<number | null>(null);

  const flat = flattenOptions(options);
  const sections = sectionOptions(options);
  const selectedIndex = flat.findIndex((o) => o.value === current);
  const selected = selectedIndex >= 0 ? flat[selectedIndex] : undefined;
  const disabledIndices = flat.flatMap((o, i) => (o.disabled ? [i] : []));

  const elementsRef = useRef<Array<HTMLElement | null>>([]);
  // Labels come from the options, not the rendered rows, so typing works while the list is closed.
  const labelsRef = useRef<Array<string | null>>([]);
  labelsRef.current = flat.map((o) => (o.disabled ? null : o.label));
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const host = useLayerHost(triggerRef, open);
  useFormReset(triggerRef, () => setOwn(defaultValue));
  /** A click that follows a press we already handled (mouse down, Enter, Space) must not toggle the list again. */
  const skipClick = useRef(false);
  /** A name is being typed, so Space belongs to it ("New Y…"). */
  const typing = useRef(false);

  const setOpenState = (next: boolean) => {
    if (!next) setTyped(null);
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
        apply({ rects, availableWidth, availableHeight, elements }) {
          // Keep both edges aligned with the trigger. Only compact triggers need extra width for the options.
          elements.floating.style.width = `${Math.min(availableWidth, Math.max(rects.reference.width, 200))}px`;
          elements.floating.style.maxHeight = `${Math.min(availableHeight, listMaxHeight)}px`;
        },
      }),
    ],
    whileElementsMounted: autoUpdate,
  });

  const nav = useListNavigation(context, {
    listRef: elementsRef,
    activeIndex,
    selectedIndex: typed ?? (selectedIndex >= 0 ? selectedIndex : null),
    onNavigate: setActiveIndex,
    virtual: true,
    loop: false,
    disabledIndices,
  });
  const typeahead = useTypeahead(context, {
    listRef: labelsRef,
    activeIndex,
    selectedIndex: selectedIndex >= 0 ? selectedIndex : null,
    onTypingChange: (on) => {
      typing.current = on;
    },
    onMatch: (i) => {
      if (open) setActiveIndex(i);
      else {
        setTyped(i);
        setOpenState(true);
      }
    },
  });
  const dismiss = useLayerDismiss(context);
  const { getReferenceProps, getFloatingProps, getItemProps } = useInteractions([nav, typeahead, dismiss]);
  // The list keeps its own ARIA (on the listbox inside); the positioned box around it takes none.
  const { "aria-orientation": _orientation, "aria-activedescendant": _descendant, ...floatingProps } = getFloatingProps();

  const pick = (i: number) => {
    const option = flat[i];
    if (!option || option.disabled) return;
    if (option.value !== current) {
      setCurrent(option.value);
      onValueChange?.(option.value, option);
    }
    setOpenState(false);
  };

  const invalid = Boolean(error);
  const message = error || hint;
  const s = SIZES[size];
  const edge = invalid ? "shadow-[0_0_0_1px_var(--kiln-critical)]" : "shadow-control";
  const ring = invalid ? "focus-visible:ring-critical" : "focus-visible:ring-signal";
  const activeId = open && activeIndex !== null && flat[activeIndex] ? optionId(activeIndex) : undefined;

  const setTriggerRef = useMergedRefs(triggerRef, refs.setReference, ref);

  return (
    <div className={`flex w-full flex-col ${className}`}>
      {label && (
        <label
          id={labelId}
          htmlFor={triggerId}
          // A label click focuses the field without opening it, as it does for a native select.
          onClick={(e: MouseEvent) => {
            e.preventDefault();
            triggerRef.current?.focus();
          }}
          className={hideLabel ? "sr-only" : `mb-1.5 w-fit font-medium text-ink ${size === "sm" ? "text-label leading-5" : "text-body leading-5"}`}
        >
          {label}
        </label>
      )}

      <button
        {...fieldSkin?.host}
        {...getReferenceProps({
          ...rest,
          onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => {
            onKeyDown?.(e);
            if (e.defaultPrevented) return;
            skipClick.current = false;
            // Space continues a name being typed ("New Y…") instead of picking.
            if (e.key === " " && typing.current) return;
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              skipClick.current = true;
              if (open) {
                if (activeIndex !== null) pick(activeIndex);
                else setOpenState(false);
              } else setOpenState(true);
            } else if (e.key === "Tab" && open) {
              // WAI-ARIA select-only combobox: Tab keeps the highlighted option and moves on.
              if (activeIndex !== null) pick(activeIndex);
              else setOpenState(false);
            }
          },
          onKeyUp: (e: KeyboardEvent<HTMLButtonElement>) => {
            onKeyUp?.(e);
            // A browser that still clicks on Space key up has done so by now.
            if (e.key === " " || e.key === "Enter") {
              if (e.key === " ") e.preventDefault();
              setTimeout(() => {
                skipClick.current = false;
              });
            }
          },
          onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
            onPointerDown?.(e);
            skipClick.current = false;
            // A mouse opens on press, like a native select. Touch and pens open on the tap (click).
            if (e.defaultPrevented || e.pointerType !== "mouse" || e.button !== 0) return;
            skipClick.current = true;
            setOpenState(!open);
            // Safari doesn't focus a button it clicks, and the keys work from the field.
            const field = e.currentTarget;
            requestAnimationFrame(() => {
              if (document.activeElement !== field) field.focus({ preventScroll: true });
            });
          },
          onClick: (e: MouseEvent<HTMLButtonElement>) => {
            onClick?.(e);
            if (skipClick.current) {
              skipClick.current = false;
              return;
            }
            // A tap, or a click from assistive technology.
            if (!e.defaultPrevented) setOpenState(!open);
          },
          onBlur: (e: FocusEvent<HTMLButtonElement>) => {
            onBlur?.(e);
            // In a layer container, focus going out to the page leaves the list open, as a press there does.
            if (inLayerScope(e.currentTarget, e.relatedTarget)) setOpenState(false);
          },
        })}
        ref={setTriggerRef}
        id={triggerId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={activeId}
        aria-labelledby={label ? labelId : undefined}
        aria-invalid={invalid || undefined}
        aria-required={required || undefined}
        aria-describedby={[describedBy, message ? msgId : undefined].filter(Boolean).join(" ") || undefined}
        disabled={disabled}
        form={form}
        data-state={open ? "open" : "closed"}
        className={`flex w-full items-center bg-panel text-start outline-none transition-[background-color,box-shadow] duration-150 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-page ${s.field} ${edge} ${ring} ${
          disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:bg-inset"
        }`}
      >
        {fieldSkin?.layer}
        {selected?.icon && <span className="flex shrink-0 text-ink-muted [&_svg]:size-4">{selected.icon}</span>}
        <span className={`min-w-0 flex-1 truncate ${s.text} ${selected ? "text-ink" : "text-ink-faint"}`}>{selected ? selected.label : (placeholder ?? words.placeholder)}</span>
        <AnimatePresence initial={false}>
          {invalid && (
            <motion.span
              key="error"
              aria-hidden
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
              transition={springs.snap}
              className="flex shrink-0 text-critical"
            >
              <CircleAlert size={size === "sm" || size === "md" ? 16 : 20} strokeWidth={1.5} />
            </motion.span>
          )}
        </AnimatePresence>
        <motion.span aria-hidden initial={false} animate={{ rotate: open ? 180 : 0 }} transition={reduce ? { duration: 0 } : springs.snap} className="flex shrink-0 text-ink-faint">
          <ChevronDown size={size === "sm" ? 16 : 18} strokeWidth={1.5} />
        </motion.span>
      </button>

      <AnimatePresence>
        {open && (
          <FloatingPortal key="list" root={host.root} preserveTabOrder={false}>
            <div
              ref={refs.setFloating}
              style={floatingStyles}
              {...floatingProps}
              className={`z-50 flex ${host.dark ? "dark" : ""}`}
              // The pointer picks without taking focus from the field.
              onMouseDown={(e) => e.preventDefault()}
            >
              <SkinFrame skin={menuSkin} className="w-full min-w-0 max-h-[inherit] rounded-menu bg-float shadow-floating">
                <motion.div
                  id={listId}
                  role="listbox"
                  aria-labelledby={label ? labelId : undefined}
                  aria-label={label ? undefined : rest["aria-label"]}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: -4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.97, y: -4, transition: { duration: 0.12 } }}
                  transition={springs.snap}
                  className={`flex max-h-[inherit] w-full origin-top flex-col gap-0.5 overflow-y-auto overscroll-contain rounded-menu p-2 ${menuSkin ? "" : "bg-float shadow-floating"}`}
                >
                  {sections.map((section, si) => {
                    const rows = section.options.map(({ option, index }) => {
                      const on = index === selectedIndex;
                      const hot = index === activeIndex && !option.disabled;
                      return (
                        <div
                          key={option.value}
                          {...getItemProps({
                            ref: (node: HTMLDivElement | null) => {
                              elementsRef.current[index] = node;
                            },
                            onClick: () => pick(index),
                          })}
                          id={optionId(index)}
                          role="option"
                          aria-selected={on}
                          aria-disabled={option.disabled || undefined}
                          className={`flex min-h-9 shrink-0 select-none items-center gap-2 rounded-[max(0px,calc(var(--kiln-radius-menu)-0.5rem))] px-2 py-1.5 transition-colors ${option.disabled ? "opacity-50" : "cursor-pointer"} ${
                            on ? (hot ? "bg-ink/[0.07]" : "bg-ink/[0.045]") : hot ? "bg-ink/[0.035]" : ""
                          }`}
                        >
                          {option.icon && <span className="flex shrink-0 text-ink-muted [&_svg]:size-4">{option.icon}</span>}
                          <span className="min-w-0 flex-1">
                            <span className={`block truncate text-body leading-5 text-ink ${on ? "font-medium" : ""}`}>{option.label}</span>
                            {option.description && <span className="block text-label leading-[18px] text-ink-muted">{option.description}</span>}
                          </span>
                          {on && <span className="flex size-4 shrink-0 text-ink"><Check reduce={reduce} /></span>}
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
                </motion.div>
              </SkinFrame>
            </div>
          </FloatingPortal>
        )}
      </AnimatePresence>

      <div className="relative">
        <FormValue name={name} value={current} form={form} disabled={disabled} required={required} onMissing={() => triggerRef.current?.focus()} />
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
            {/* Keyed so an error mounts fresh as an alert and is read out when it appears. */}
            <p key={invalid ? "error" : "hint"} id={msgId} role={invalid ? "alert" : undefined} className={`pt-1.5 ${open && placement.startsWith("bottom") ? "opacity-0" : ""} ${size === "sm" ? "text-caption leading-4" : "text-label leading-5"} ${invalid ? "text-critical-ink" : "text-ink-muted"}`}>
              {message}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

type Change = { key: number; value: string; dir: number; fly: { x: number; y: number } | null };

// The trigger's padding: the list's 6 px inset plus an option's own padding lands a lifted label exactly where the
// trigger shows it.
const MORPH_SIZES: Record<SelectSize, { h: string; px: number; trigger: string; search: string; option: string; inset: string; text: string }> = {
  sm: { h: "h-8", px: 32, trigger: "ps-3 pe-9", search: "ps-3", option: "ps-1.5 pe-2", inset: "px-1.5", text: "text-label leading-5" },
  md: { h: "h-9", px: 36, trigger: "ps-3.5 pe-9", search: "ps-3.5", option: "ps-2 pe-2.5", inset: "px-2", text: "text-body leading-5" },
  lg: { h: "h-10", px: 40, trigger: "ps-3.5 pe-9", search: "ps-3.5", option: "ps-2 pe-2.5", inset: "px-2", text: "text-body-lg leading-[22px]" },
  xl: { h: "h-12", px: 48, trigger: "ps-4 pe-10", search: "ps-4", option: "ps-2.5 pe-3", inset: "px-2.5", text: "text-lead leading-6" },
};
const TYPEAHEAD_RESET = 600;
const PAGE = 8;
const morphRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-float";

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

const matches = (option: SelectOption, needle: string) => `${option.label} ${option.meta ?? ""} ${option.keywords ?? ""}`.toLowerCase().includes(needle);

/** The closed trigger's width, rounded up: half a pixel short is enough to ellipsize the label. */
function triggerWidth(node: HTMLElement) {
  const exact = node.getBoundingClientRect().width;
  const rounded = node.offsetWidth;
  // Under a scaled ancestor the rect is scaled too, so fall back to the layout width with a pixel of slack.
  return Math.abs(exact - rounded) <= 0.5 ? Math.ceil(exact - 0.01) : rounded + 1;
}

/** The field grows into the list, in place: the former Morph select. */
function MorphSelect({
  label,
  hideLabel = false,
  options,
  value,
  defaultValue = "",
  onValueChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  placeholder,
  hint,
  error,
  labels,
  form,
  id,
  ref,
  "aria-label": ariaLabel,
  "aria-describedby": describedBy,
  opening: _opening,
  searchable = "auto",
  searchPlaceholder,
  panelWidth = 272,
  listMaxHeight = 300,
  align = "start",
  size = "md",
  name,
  required = false,
  disabled = false,
  className = "",
  onBlur,
  onKeyDown,
  ...rest
}: SelectProps) {
  const fieldSkin = useSkin("field", "control");
  const reduce = useReduceMotion();
  const words = { ...selectLabels, ...labels };
  const named = typeof label === "string" ? label : (ariaLabel ?? "");
  const uid = useId();
  const labelId = `${uid}-label`;
  const listId = `${uid}-list`;
  const msgId = `${uid}-message`;
  const optionId = (index: number) => `${uid}-option-${index}`;
  const s = MORPH_SIZES[size];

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

  const [selected, setSelected, setOwn] = useControllableState(value, defaultValue);
  useFormReset(triggerRef, () => setOwn(defaultValue));
  const setTriggerRef = useMergedRefs(triggerRef, ref);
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

  const commit = (option: SelectOption | undefined, source?: HTMLElement | null) => {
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
    const down = (event: globalThis.PointerEvent) => {
      const root = rootRef.current;
      if (!root?.contains(event.target as Node) && inLayerScope(root, event.target)) close(false);
    };
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [close, open]);

  const onRootBlur = (event: FocusEvent<HTMLDivElement>) => {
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
    setAnnouncement(text ? (count ? (count === 1 ? words.oneResult : fillLabel(words.results, { count })) : words.noResults) : "");
  };

  const renderValue = (option: SelectOption | undefined) =>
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
      <span className="font-normal text-ink-faint">{placeholder ?? words.placeholder}</span>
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
  const rootStyle = { "--morph-select-panel": `${panelWidth}px` } as CSSProperties;
  const invalid = Boolean(error);
  const message = error || hint;
  const activeId = open && current !== null ? optionId(indexOf.get(current) ?? 0) : undefined;

  return (
    <div
      ref={rootRef}
      style={rootStyle}
      onBlur={onRootBlur}
      data-state={open ? "open" : "closed"}
      className={`relative inline-grid min-w-0 max-w-full gap-1.5 ${align === "end" ? "justify-items-end" : "justify-items-start"} ${open ? "z-30" : ""} ${className}`}
    >
      {label && (
        <span id={labelId} className={hideLabel ? "sr-only" : `font-medium text-ink ${size === "sm" ? "text-label leading-5" : "text-body leading-5"}`}>
          {label}
        </span>
      )}

      {/* Holds the closed trigger's place; the surface floats over it and grows past it when open. */}
      <motion.div className={`relative max-w-full ${s.h}`} style={{ width: anchorW }}>
        {/* Sizes the closed trigger: the picked label with the trigger's own padding, so the width spring has a target
            before anything moves. It sits in flow until the first measurement, so the first paint has the right size. */}
        <span
          ref={measureRef}
          aria-hidden
          className={`${triggerClass} pointer-events-none invisible w-max max-w-[min(20rem,calc(100vw-2rem))] ${ready ? `absolute top-0 ${align === "end" ? "end-0" : "start-0"}` : "static"}`}
        >
          {renderValue(selectedOption)}
        </span>

        <motion.div
          {...fieldSkin?.host}
          className={`absolute top-0 overflow-clip transition-[background-color,box-shadow,border-radius] duration-200 ${align === "end" ? "end-0" : "start-0"} ${
            open
              ? "rounded-menu bg-float shadow-floating"
              : // The ring shows on the closed field; open, the surface itself shows where focus is.
                `rounded-control bg-panel ${invalid ? "shadow-[0_0_0_1px_var(--kiln-critical)]" : "shadow-control"} has-[:focus-visible]:ring-2 ${invalid ? "has-[:focus-visible]:ring-critical" : "has-[:focus-visible]:ring-signal"} has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-page ${disabled ? "opacity-50" : "hover:bg-inset"}`
          }`}
          style={{ width: shapeW, height: shapeH }}
        >
          {fieldSkin?.layer}
          {/* The lid is the trigger row: it stays at the top in both states and above the list, so a lifted label
              passes over it. */}
          <div ref={lidRef} className={`absolute inset-x-0 top-0 z-[1] ${s.h}`}>
            <button
              {...rest}
              ref={setTriggerRef}
              id={id}
              type="button"
              role="combobox"
              aria-labelledby={label ? labelId : undefined}
              aria-label={label ? undefined : ariaLabel}
              aria-invalid={invalid || undefined}
              aria-describedby={[describedBy, message ? msgId : undefined].filter(Boolean).join(" ") || undefined}
              form={form}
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
              onKeyDown={(event) => {
                onKeyDown?.(event);
                if (!event.defaultPrevented) onKey(event, false);
              }}
              onBlur={(event) => onBlur?.(event)}
              onKeyUp={(event) => {
                if (event.key === " ") window.setTimeout(() => (suppressClick.current = false));
              }}
              className={`absolute inset-0 w-full cursor-pointer bg-transparent text-start text-ink outline-none disabled:cursor-not-allowed ${triggerClass}`}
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
                className={`absolute inset-0 flex items-center gap-2 pe-0.5 ${s.search} ${showSearch ? "" : "pointer-events-none"}`}
              >
                <Search size={16} strokeWidth={1.5} aria-hidden className="shrink-0 text-ink-faint" />
                <input
                  ref={inputRef}
                  type="text"
                  role="combobox"
                  aria-label={fillLabel(words.search, { label: named.toLowerCase() }).trim()}
                  aria-expanded={open}
                  aria-controls={listId}
                  aria-autocomplete="list"
                  aria-activedescendant={activeId}
                  placeholder={searchPlaceholder ?? selectedOption?.label ?? words.searchPlaceholder}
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
                      aria-label={words.clearSearch}
                      onPointerDown={(event) => event.preventDefault()}
                      onClick={() => {
                        onQuery("");
                        inputRef.current?.focus();
                      }}
                      initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.6, transition: { duration: 0.1 } }}
                      transition={reduce ? { duration: 0 } : springs.snap}
                      className={`grid size-7 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-ink/[0.06] hover:text-ink ${morphRing}`}
                    >
                      <X size={14} strokeWidth={1.75} aria-hidden />
                    </motion.button>
                  )}
                </AnimatePresence>
                {/* Sits over the shared chevron, so the chevron closes the list in both lid states. */}
                <button
                  type="button"
                  aria-label={fillLabel(words.close, { label: named.toLowerCase() }).trim()}
                  onClick={() => close(true)}
                  className={`size-8 shrink-0 rounded-full hover:bg-ink/[0.06] ${morphRing}`}
                />
              </motion.div>
            )}

            <motion.span
              aria-hidden
              initial={false}
              animate={{ rotate: open ? 180 : 0 }}
              transition={reduce ? { duration: 0 } : springs.snap}
              className="pointer-events-none absolute end-3 top-1/2 -mt-2 grid size-4 place-items-center text-ink-faint"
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
            className={`absolute px-1.5 pb-1.5 ${align === "end" ? "end-0" : "start-0"} ${open ? "" : "pointer-events-none"}`}
            style={{ top: s.px, width: "max(var(--morph-select-trigger, 0px), min(var(--morph-select-panel), calc(100vw - 2rem)))" }}
          >
            <div aria-hidden className="mx-2 h-px bg-line" />
            <div ref={scrollRef} className="overflow-y-auto overscroll-contain pt-1.5" style={{ maxHeight: listMaxHeight }}>
              <div className="relative">
                <motion.span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 rounded-control-sm bg-ink/[0.05]" style={{ y: hy, height: hh, opacity: ho }} />
                <motion.div
                  id={listId}
                  role="listbox"
                  aria-labelledby={label ? labelId : undefined}
                  aria-label={label ? undefined : ariaLabel}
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
                            <CheckIcon size={16} strokeWidth={1.75} />
                          </motion.span>
                        </motion.div>
                      );
                    });
                    return section.label ? (
                      <div key={`${section.label}-${si}`} role="group" aria-labelledby={`${uid}-group-${si}`} className={`flex flex-col gap-0.5 ${si > 0 ? "mt-1" : ""}`}>
                        <div role="presentation" id={`${uid}-group-${si}`} className={`pb-1 pt-2 text-caption font-medium leading-4 text-ink-faint ${s.inset}`}>
                          {section.label}
                        </div>
                        {rows}
                      </div>
                    ) : (
                      rows
                    );
                  })}
                </motion.div>
                {resultCount === 0 && <p className={`pb-3 pt-2 text-label leading-5 text-ink-muted ${s.inset}`}>{fillLabel(words.noMatches, { query: query.trim() })}</p>}
              </div>
            </div>
          </motion.div>
        </motion.div>
      </motion.div>

      {message && (
        <p id={msgId} role={invalid ? "alert" : undefined} className={`${size === "sm" ? "text-caption leading-4" : "text-label leading-5"} ${invalid ? "text-critical-ink" : "text-ink-muted"}`}>
          {message}
        </p>
      )}
      <div className="relative w-full">
        <FormValue name={name} value={selected} form={form} disabled={disabled} required={required} onMissing={() => triggerRef.current?.focus()} />
      </div>
      <span className="sr-only" role="status" aria-live="polite">
        {announcement}
      </span>
    </div>
  );
}
