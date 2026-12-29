/*!
 * Kiln · Porcelain · Date range picker
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/date-range-picker/date-range-picker.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/date-range-picker/use-date-range-picker.ts @ 76c1804 (presets and ranges that can't span unavailable days). Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: tokens and utilities instead of CSS modules; Kiln's API (a `{ from, to }` value pair, an open pair,
 * label, hint and error, `name`); the panel is placed by Floating UI and mounts where useLayerHost says instead of
 * growing out of the trigger, so it works inside a dialog; the months are Kiln's Calendar in range mode; Apply and
 * Cancel, or instant selection with `confirm={false}`; presets outside min/max are disabled; shared motion tokens and
 * reduced-motion hook.
 */
"use client";

import { SkinFrame, useSkin } from "../../../../core/skin.js";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { FloatingFocusManager, FloatingPortal } from "@floating-ui/react";
import { CalendarRange as CalendarRangeIcon } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { usePickerLayer, useToday } from "../../../../core/date-time.js";
import { useControllableState } from "../../../../core/state.js";
import { FormValue, useFormReset } from "../../../../core/form-fields.js";
import {
  addDays,
  addMonths,
  compareDays,
  formatDate,
  formatDayRange,
  isSameDay,
  monthsBetween,
  rangeHasBlockedDay,
  rangeLength,
  startOfMonth,
  toISODate,
} from "../../../../core/dates.js";
import { Button } from "../actions/button.js";
import { Calendar, calendarLabels, type CalendarLabels, type CalendarRange, type CalendarWeekday } from "./calendar.js";
import { fillLabel } from "../../../../core/controls.js";
import { DatePickerField, datePickerPanelMotion, type DatePickerSize } from "./date-picker.js";

/** An inclusive range of whole days, `from` on or before `to`. */
export interface DateRangePickerValue {
  from: Date;
  to: Date;
}

/** A shortcut in the presets list. `range` gets the viewer's today (local midnight). */
export interface DateRangePickerPreset {
  label: string;
  range: (today: Date) => DateRangePickerValue;
}

/** The presets a report filter usually wants: Today, Yesterday, Last 7 and 30 days, This and Last month, This quarter, Year to date. */
export const dateRangePickerPresets: DateRangePickerPreset[] = [
  { label: "Today", range: (t) => ({ from: t, to: t }) },
  { label: "Yesterday", range: (t) => ({ from: addDays(t, -1), to: addDays(t, -1) }) },
  { label: "Last 7 days", range: (t) => ({ from: addDays(t, -6), to: t }) },
  { label: "Last 30 days", range: (t) => ({ from: addDays(t, -29), to: t }) },
  { label: "This month", range: (t) => ({ from: startOfMonth(t), to: t }) },
  { label: "Last month", range: (t) => ({ from: addMonths(startOfMonth(t), -1), to: addDays(startOfMonth(t), -1) }) },
  { label: "This quarter", range: (t) => ({ from: new Date(t.getFullYear(), Math.floor(t.getMonth() / 3) * 3, 1), to: t }) },
  { label: "Year to date", range: (t) => ({ from: new Date(t.getFullYear(), 0, 1), to: t }) },
];

export interface DateRangePickerProps extends Omit<ComponentProps<"div">, "children" | "defaultValue" | "onChange" | "id" | "aria-label" | "placeholder"> {
  label?: ReactNode;
  /** Helper text under the field. An error message takes its place. */
  hint?: ReactNode;
  /** Error message under the field. Setting it turns the edge red and is announced. */
  error?: ReactNode;
  /** 32, 36, 40 or 48 px tall, matching Input. */
  size?: DatePickerSize;
  /** Turns the field off; a disabled field posts nothing. */
  disabled?: boolean;
  /** The trigger's id, which the label points at. */
  id?: string;
  /** Names the field when there is no label. */
  "aria-label"?: string;
  /** The applied range, or null for none. */
  value?: DateRangePickerValue | null;
  /** Starting range when uncontrolled; a form reset goes back to it. */
  defaultValue?: DateRangePickerValue | null;
  /** Called with the range once it is applied (or picked, with `confirm={false}`), and with null when cleared. */
  onValueChange?: (value: DateRangePickerValue | null) => void;
  /** Whether the panel is open, for controlled use. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Shortcuts beside the months, e.g. `[{ label: "Next 7 days", range: (t) => ({ from: t, to: addDays(t, 6) }) }]`. Default `dateRangePickerPresets`; `[]` hides them. */
  presets?: DateRangePickerPreset[];
  /** Apply and Cancel buttons under the months (default). With `false` a range applies as soon as its end (or a preset) is picked. */
  confirm?: boolean;
  /** Months side by side: 1, 2, or "auto" for two when the window is at least 768 px wide. Default "auto". */
  numberOfMonths?: 1 | 2 | "auto";
  /** Shown while no range is picked. Default `labels.placeholder`. */
  placeholder?: string;
  /** How the field writes the range, e.g. `{ month: "short", day: "numeric" }`. Default "Mar 3 – 9, 2026". */
  format?: Intl.DateTimeFormatOptions;
  /** The earliest day that can be picked. */
  min?: Date;
  /** The latest day that can be picked, e.g. `new Date()` for no future dates in a report. */
  max?: Date;
  /** Days that can't be picked, e.g. booked nights. A range can't span them. */
  isDateDisabled?: (date: Date) => boolean;
  /** The calendar's first column: 0 Sunday … 6 Saturday. Defaults to the locale's. */
  weekStartsOn?: CalendarWeekday;
  /** BCP 47 locale for the field, the months and the summary, e.g. "en-GB". Default "en-US". */
  locale?: string;
  /** Today, for the presets and the calendar's marker. Defaults to the viewer's clock. */
  today?: Date;
  /** Show a clear button while a range is applied. Default true. */
  clearable?: boolean;
  /** Posts the range under this name, as an ISO 8601 interval: "2026-03-03/2026-03-09". */
  name?: string;
  /** The id of the form to post with, when the field sits outside it. */
  form?: string;
  /** Stops the form from being sent until a range is applied. */
  required?: boolean;
  /** Words to replace: the field's, and the calendar's (see `calendarLabels`). Preset names come with `presets`. */
  labels?: Partial<DateRangePickerLabels & CalendarLabels>;
}

const DEFAULT_FORMAT: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" };

/** Every word Date range picker writes or reads out, besides its calendar's and its presets'. `{label}` and `{count}` are filled in. */
export const dateRangePickerLabels = {
  placeholder: "Pick dates",
  clear: "Clear dates",
  none: "none",
  name: "Date range",
  panel: "{label}, choose a range",
  presets: "Presets",
  nothingPicked: "No dates picked",
  pickStart: "Pick a start date",
  pickEnd: "Pick an end date",
  cancel: "Cancel",
  apply: "Apply",
};

export type DateRangePickerLabels = typeof dateRangePickerLabels;
const WIDE = "(min-width: 768px)";
const noSubscribe = () => () => {};
const subscribeWide = (notify: () => void) => {
  const mq = window.matchMedia?.(WIDE);
  mq?.addEventListener?.("change", notify);
  return () => mq?.removeEventListener?.("change", notify);
};

/** Whether the window has room for two months beside the presets. False on the server. */
function useWide(auto: boolean) {
  return useSyncExternalStore(auto ? subscribeWide : noSubscribe, () => (auto ? Boolean(window.matchMedia?.(WIDE).matches) : false), () => false);
}

export function DateRangePicker({
  value,
  defaultValue = null,
  onValueChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  presets = dateRangePickerPresets,
  confirm = true,
  numberOfMonths = "auto",
  label,
  hint,
  error,
  placeholder,
  size = "md",
  format = DEFAULT_FORMAT,
  min,
  max,
  isDateDisabled,
  weekStartsOn,
  locale = "en-US",
  today: todayProp,
  clearable = true,
  disabled = false,
  name,
  form,
  required,
  id,
  "aria-label": ariaLabel,
  labels,
  className = "",
  ...rest
}: DateRangePickerProps) {
  const menuSkin = useSkin("menu", "float");
  const words = { ...calendarLabels, ...dateRangePickerLabels, ...labels };
  const uid = useId();
  const panelId = `${uid}-panel`;
  const reduce = useReduceMotion();
  const today = useToday(todayProp);
  const wide = useWide(numberOfMonths === "auto");
  const count = numberOfMonths === "auto" ? (wide ? 2 : 1) : numberOfMonths;

  const [committed, emit, setOwn] = useControllableState<DateRangePickerValue | null>(value, defaultValue, onValueChange);
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = !disabled && (openProp ?? ownOpen);
  const trigger = useRef<HTMLButtonElement>(null);
  useFormReset(trigger, () => setOwn(defaultValue), form);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // What the panel shows until Apply: a copy of the value, changed by picks and presets.
  const [draft, setDraft] = useState<CalendarRange | null>(committed);
  const [railFocus, setRailFocus] = useState(-1);
  /** The first month on screen: the range's end lands in the last column. */
  const viewFor = (range: CalendarRange | null) => {
    const end = range?.to ?? range?.from ?? today ?? new Date();
    const first = addMonths(startOfMonth(end), -(count - 1));
    return range && count > 1 && monthsBetween(range.from, end) === 0 ? startOfMonth(range.from) : first;
  };
  const [view, setView] = useState<Date>(() => viewFor(committed));
  // Each opening starts again from the applied range.
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (open) {
      setDraft(committed);
      setView(viewFor(committed));
      setRailFocus(-1);
    }
  }

  const setOpen = (next: boolean) => {
    window.clearTimeout(timer.current);
    if (next === open) return;
    if (openProp === undefined) setOwnOpen(next);
    onOpenChange?.(next);
  };
  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) trigger.current?.focus({ preventScroll: true });
  };
  const layer = usePickerLayer({ open, onOpenChange: setOpen, trigger });

  const apply = (range: CalendarRange | null, delay = false) => {
    if (!range?.to) return;
    emit({ from: range.from, to: range.to });
    window.clearTimeout(timer.current);
    if (delay && !reduce) timer.current = window.setTimeout(() => close(true), 260);
    else close(true);
  };

  const onDraft = (next: CalendarRange | null) => {
    setDraft(next);
    if (!confirm && next?.to) apply(next, true);
  };

  const blocked = (d: Date) => Boolean((min && compareDays(d, min) < 0) || (max && compareDays(d, max) > 0) || isDateDisabled?.(d));
  const presetOff = (r: DateRangePickerValue) => blocked(r.from) || blocked(r.to) || Boolean(isDateDisabled && rangeHasBlockedDay(r.from, r.to, blocked));
  const presetRanges = today ? presets.map((p) => p.range(today)) : [];
  const active = draft?.to ? presetRanges.findIndex((r) => isSameDay(r.from, draft.from) && isSameDay(r.to, draft.to)) : -1;
  const choosePreset = (i: number) => {
    const r = presetRanges[i];
    if (!r || presetOff(r)) return;
    const next = { from: r.from, to: r.to };
    setDraft(next);
    setView(viewFor(next));
    if (!confirm) apply(next);
  };

  // The presets are one toolbar, one Tab stop: arrows move between them (down the column, or along the row on a phone).
  const usable = presets.map((_, i) => Boolean(presetRanges[i] && !presetOff(presetRanges[i]!)));
  const railStop = usable[railFocus] ? railFocus : usable[active] ? active : usable.indexOf(true);
  const onRailKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const keys = count > 1 ? ["ArrowUp", "ArrowDown"] : ["ArrowLeft", "ArrowRight"];
    if (!keys.includes(e.key) && e.key !== "Home" && e.key !== "End") return;
    const items = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>("button:not([disabled])"));
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    if (at < 0) return;
    e.preventDefault();
    const next = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : (at + (e.key === keys[1] ? 1 : -1) + items.length) % items.length;
    items[next]?.focus();
  };

  const onTriggerKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !open) {
      e.preventDefault();
      setOpen(true);
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      close(true);
    }
  };

  const text = committed ? formatDayRange(committed, locale, format) : "";

  const days = draft ? rangeLength(draft) : 0;
  const summary = !draft ? words.nothingPicked : draft.to ? formatDayRange({ from: draft.from, to: draft.to }, locale) : `${formatDate(draft.from, locale, DEFAULT_FORMAT)} – …`;
  const detail = !draft ? words.pickStart : draft.to ? fillLabel(days === 1 ? words.oneDay : words.days, { count: days }) : words.pickEnd;
  const panel = datePickerPanelMotion(reduce, layer.placement);
  const named = typeof label === "string" ? label : (ariaLabel ?? words.name);

  return (
    <DatePickerField
      {...rest}
      layer={layer}
      open={open}
      onToggle={() => (open ? close(false) : setOpen(true))}
      onTriggerKeyDown={onTriggerKeyDown}
      triggerRef={trigger}
      panelId={panelId}
      icon={<CalendarRangeIcon strokeWidth={1.75} />}
      text={text}
      placeholder={placeholder ?? words.placeholder}
      emptyLabel={words.none}
      label={label}
      hint={hint}
      error={error}
      size={size}
      disabled={disabled}
      onClear={
        clearable
          ? () => {
              emit(null);
              trigger.current?.focus();
            }
          : undefined
      }
      clearLabel={words.clear}
      id={id}
      aria-label={ariaLabel}
      className={className}
    >
      <FormValue
        name={name}
        value={committed ? `${toISODate(committed.from)}/${toISODate(committed.to)}` : null}
        form={form}
        disabled={disabled}
        required={required}
        onMissing={() => trigger.current?.focus()}
      />
      {layer.host.root && (
        <FloatingPortal root={layer.host.root}>
          <AnimatePresence>
            {open && (
              <FloatingFocusManager key="panel" context={layer.context} modal={false} initialFocus={-1} returnFocus={false}>
                <div
                  ref={layer.setFloating}
                  style={layer.floatingStyles}
                  {...layer.getFloatingProps({
                    onKeyDown: (e: KeyboardEvent<HTMLDivElement>) => {
                      // Escape cancels the draft. The key is cancelled, so a modal dialog around the picker stays open.
                      if (e.key !== "Escape" || e.defaultPrevented) return;
                      e.preventDefault();
                      close(true);
                    },
                  })}
                  className={`z-50 flex max-w-[calc(100vw-16px)] outline-none ${layer.host.dark ? "dark" : ""}`}
                >
                  <SkinFrame skin={menuSkin} className="min-w-0 max-h-[inherit] rounded-menu bg-panel shadow-floating dark:bg-float">
                    <motion.div
                      id={panelId}
                      role="dialog"
                      aria-label={fillLabel(words.panel, { label: named })}
                      initial={panel.initial}
                      animate={panel.animate}
                      exit={panel.exit}
                      style={panel.style}
                      className={`flex max-h-[inherit] min-w-0 flex-col overflow-y-auto overscroll-contain rounded-menu text-ink ${menuSkin ? "" : "bg-panel shadow-floating dark:bg-float"}`}
                    >
                      <div className={count > 1 ? "flex" : "flex min-w-0 flex-col"}>
                        {presets.length > 0 && (
                          <div
                            role="toolbar"
                            aria-label={words.presets}
                            aria-orientation={count > 1 ? "vertical" : "horizontal"}
                            onKeyDown={onRailKey}
                            className={
                              count > 1
                                ? "flex w-40 shrink-0 flex-col gap-0.5 border-e border-line p-2"
                                : "flex min-w-0 gap-1 overflow-x-auto overscroll-x-contain border-b border-line p-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                            }
                          >
                            {presets.map((p, i) => {
                              const on = i === active;
                              return (
                                <button
                                  key={p.label}
                                  type="button"
                                  aria-pressed={on}
                                  disabled={!usable[i]}
                                  tabIndex={i === railStop ? 0 : -1}
                                  onFocus={() => setRailFocus(i)}
                                  onClick={() => choosePreset(i)}
                                  className={`relative flex h-8 shrink-0 items-center whitespace-nowrap rounded-control-sm px-2.5 text-start text-label leading-5 outline-none transition-colors duration-150 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-signal disabled:cursor-not-allowed disabled:opacity-45 ${
                                    on ? "font-medium text-ink" : "text-ink-muted hover:bg-ink/[0.04] hover:text-ink"
                                  }`}
                                >
                                  {on && (
                                    <motion.span
                                      layoutId={`${uid}-preset`}
                                      aria-hidden
                                      transition={reduce ? { duration: 0 } : springs.glide}
                                      className="absolute inset-0 rounded-[inherit] bg-ink/[0.07]"
                                    />
                                  )}
                                  <span className="relative">{p.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                        <div className="flex justify-center p-3">
                          <Calendar
                            mode="range"
                            numberOfMonths={count}
                            value={draft}
                            onValueChange={onDraft}
                            month={view}
                            onMonthChange={setView}
                            min={min}
                            max={max}
                            isDateDisabled={isDateDisabled}
                            weekStartsOn={weekStartsOn}
                            locale={locale}
                            today={todayProp}
                            autoFocus={layer.mayFocus}
                            aria-label={named}
                            labels={words}
                          />
                        </div>
                      </div>
                      {confirm && (
                        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-line px-3 py-2.5">
                          <div className="min-w-0">
                            <p className="truncate text-label font-medium leading-5 tabular-nums text-ink">{summary}</p>
                            <p className="text-caption leading-4 tabular-nums text-ink-muted">{detail}</p>
                          </div>
                          <div className="ms-auto flex shrink-0 gap-2">
                            <Button size="sm" variant="ghost" onClick={() => close(true)}>
                              {words.cancel}
                            </Button>
                            <Button size="sm" variant="primary" disabled={!draft?.to} onClick={() => apply(draft)}>
                              {words.apply}
                            </Button>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  </SkinFrame>
                </div>
              </FloatingFocusManager>
            )}
          </AnimatePresence>
        </FloatingPortal>
      )}
    </DatePickerField>
  );
}
