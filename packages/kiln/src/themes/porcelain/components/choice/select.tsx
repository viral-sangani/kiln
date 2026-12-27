/*!
 * Kiln · Porcelain · Select
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/select/select.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/select.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: tokens and utilities instead of a CSS module, and the WAI-ARIA select-only combobox on Floating UI
 * instead of Radix. Focus never leaves the button (the list uses aria-activedescendant), so nothing hands focus back
 * after the list closes: a field clicked right after picking keeps its focus (fixes Arc issue #34). Options take an
 * icon, a description and a disabled state, and come in groups, with Kiln's check on the chosen one. The field
 * matches Input: sizes, label, hint, error, and a hidden input for forms.
 */
"use client";

import { useId, useRef, useState, type ComponentProps, type FocusEvent, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, CircleAlert } from "lucide-react";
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
import { springs } from "../../../../core/motion.js";
import { claimEscape, inLayerScope, useLayerHost, useLayerDismiss } from "../../../../core/layer.js";
import { flattenOptions, sectionOptions } from "../../../../core/menus.js";
import { useControllableState } from "../../../../core/state.js";

export type SelectSize = "sm" | "md" | "lg" | "xl";

export interface SelectOption {
  /** What the field holds and posts, e.g. "eu-west". */
  value: string;
  /** What people read, e.g. "Europe (Ireland)". Typeahead matches it. */
  label: string;
  /** A muted second line in the list, e.g. "Lowest latency for EU users". */
  description?: string;
  /** A 16 px icon before the label, in the list and in the field. */
  icon?: ReactNode;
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
  /** Called with the picked value, e.g. setRegion. */
  onValueChange?: (value: string) => void;
  /** Controlled open state of the list. */
  open?: boolean;
  /** Starting open state when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the list opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Text above the field that names it, e.g. "Region". Without one, pass aria-label. */
  label?: ReactNode;
  /** Helper text under the field, e.g. "You can change this later". An error message takes its place. */
  hint?: ReactNode;
  /** Error message under the field, e.g. "Pick a region". Setting it turns the field red. */
  error?: ReactNode;
  /** Shown while nothing is picked, e.g. "Choose a region". */
  placeholder?: string;
  /** Height and text size, matching Input. */
  size?: SelectSize;
  /** Adds a hidden input so the value posts with a form, e.g. "region". */
  name?: string;
  /** Marks the field as required for screen readers. Check the value yourself before submitting. */
  required?: boolean;
  /** The list's height in px before it scrolls. */
  listMaxHeight?: number;
  /** Class for the wrapper that holds the label, the field and the message. */
  className?: string;
}

const SIZES: Record<SelectSize, { field: string; text: string }> = {
  sm: { field: "h-8 gap-2 rounded-control-sm pl-2.5 pr-2", text: "text-label leading-5" },
  md: { field: "h-9 gap-2 rounded-control pl-3 pr-2.5", text: "text-body leading-5" },
  lg: { field: "h-10 gap-2 rounded-control pl-3 pr-2.5", text: "text-body-lg leading-[22px]" },
  xl: { field: "h-12 gap-2.5 rounded-control pl-3.5 pr-3", text: "text-lead leading-6" },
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
 * combobox). ↑ ↓ Home End and typing a name move through the list; Enter, Space or Tab picks; Escape closes. For a
 * long list people search, use Combobox; for several picks, Multi-select. Other button props go to the field's button;
 * className goes to the wrapper.
 */
export function Select({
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
  placeholder = "Choose…",
  size = "md",
  name,
  required = false,
  listMaxHeight = 300,
  disabled = false,
  id,
  ref,
  "aria-describedby": describedBy,
  onKeyDown,
  onKeyUp,
  onPointerDown,
  onClick,
  onBlur,
  className = "",
  ...rest
}: SelectProps) {
  const uid = useId();
  const triggerId = id ?? `${uid}-trigger`;
  const labelId = `${uid}-label`;
  const listId = `${uid}-list`;
  const msgId = `${uid}-message`;
  const optionId = (i: number) => `${uid}-option-${i}`;
  const reduce = useReduceMotion();

  const [current, setCurrent] = useControllableState(value, defaultValue, onValueChange);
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

  const { refs, floatingStyles, context } = useFloating<HTMLButtonElement>({

    nodeId: layerNode,
    open,
    onOpenChange: (next, event, reason) => {
      claimEscape(event, reason);
      setOpenState(next);
    },
    placement: "bottom-start",
    strategy: "fixed",
    middleware: [
      offset(6),
      flip({ padding: 8 }),
      shift({ padding: 8 }),
      fitSize({
        padding: 8,
        apply({ rects, availableHeight, elements }) {
          elements.floating.style.minWidth = `${Math.max(rects.reference.width, 200)}px`;
          elements.floating.style.maxHeight = `${Math.max(120, Math.min(availableHeight, listMaxHeight))}px`;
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
    setCurrent(option.value);
    setOpenState(false);
  };

  const invalid = Boolean(error);
  const message = error || hint;
  const s = SIZES[size];
  const edge = invalid ? "shadow-[0_0_0_1px_var(--kiln-critical)]" : "shadow-control";
  const ring = invalid ? "focus-visible:ring-critical" : "focus-visible:ring-signal";
  const activeId = open && activeIndex !== null && flat[activeIndex] ? optionId(activeIndex) : undefined;

  const setTriggerRef = (node: HTMLButtonElement | null) => {
    triggerRef.current = node;
    refs.setReference(node);
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  };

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
          className={`mb-1.5 w-fit font-medium text-ink ${size === "sm" ? "text-label leading-5" : "text-body leading-5"}`}
        >
          {label}
        </label>
      )}

      <button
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
        data-state={open ? "open" : "closed"}
        className={`flex w-full items-center bg-panel text-left outline-none transition-[background-color,box-shadow] duration-150 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-page ${s.field} ${edge} ${ring} ${
          disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:bg-inset"
        }`}
      >
        {selected?.icon && <span className="flex shrink-0 text-ink-muted [&_svg]:size-4">{selected.icon}</span>}
        <span className={`min-w-0 flex-1 truncate ${s.text} ${selected ? "text-ink" : "text-ink-faint"}`}>{selected ? selected.label : placeholder}</span>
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
              <motion.div
                id={listId}
                role="listbox"
                aria-labelledby={label ? labelId : undefined}
                aria-label={label ? undefined : rest["aria-label"]}
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: -4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.97, y: -4, transition: { duration: 0.12 } }}
                transition={springs.snap}
                className="flex max-h-[inherit] w-full origin-top flex-col gap-0.5 overflow-y-auto overscroll-contain rounded-menu bg-float p-1.5 shadow-floating"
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
                        className={`flex min-h-9 shrink-0 select-none items-center gap-2.5 rounded-control-sm px-2.5 py-2 transition-colors ${option.disabled ? "opacity-50" : "cursor-pointer"} ${
                          on ? (hot ? "bg-ink/[0.07]" : "bg-ink/[0.045]") : hot ? "bg-ink/[0.035]" : ""
                        }`}
                      >
                        <span className="flex size-4 shrink-0 text-ink">{on && <Check reduce={reduce} />}</span>
                        {option.icon && <span className="flex shrink-0 text-ink-muted [&_svg]:size-4">{option.icon}</span>}
                        <span className="min-w-0 flex-1">
                          <span className={`block truncate text-body leading-5 text-ink ${on ? "font-medium" : ""}`}>{option.label}</span>
                          {option.description && <span className="block text-label leading-[18px] text-ink-muted">{option.description}</span>}
                        </span>
                      </div>
                    );
                  });
                  return section.label ? (
                    <div key={`${section.label}-${si}`} role="group" aria-labelledby={`${uid}-group-${si}`} className={`flex flex-col gap-0.5 ${si > 0 ? "mt-1 border-t border-line pt-1" : ""}`}>
                      <div role="presentation" id={`${uid}-group-${si}`} className="px-2.5 pb-1 pt-1.5 text-caption font-medium leading-4 text-ink-faint">
                        {section.label}
                      </div>
                      {rows}
                    </div>
                  ) : (
                    rows
                  );
                })}
              </motion.div>
            </div>
          </FloatingPortal>
        )}
      </AnimatePresence>

      {name && <input type="hidden" name={name} value={current} disabled={disabled} />}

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
            <p key={invalid ? "error" : "hint"} id={msgId} role={invalid ? "alert" : undefined} className={`pt-1.5 ${size === "sm" ? "text-caption leading-4" : "text-label leading-5"} ${invalid ? "text-critical-ink" : "text-ink-muted"}`}>
              {message}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
