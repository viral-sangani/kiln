/*!
 * Kiln · Porcelain · Time picker
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/time-picker/time-picker.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities instead of CSS modules; Kiln's API (value and open pairs with null for no
 * time, label, hint and error, a clear button, `name`, `min`, `max` and unavailable times); the list takes focus and
 * names its highlighted time through aria-activedescendant (Arc moved a highlight screen readers could not follow),
 * with Home, End, Page Up and Page Down and typing to jump; a second view with hour, minute and AM/PM columns and
 * Cancel and Set; times written by Intl in the locale's 12- or 24-hour clock; the panel is placed by Floating UI and
 * mounts where useLayerHost says, so it works inside a dialog; shared motion tokens and reduced-motion hook.
 */
"use client";

import { useId, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { AnimatePresence, motion } from "motion/react";
import { FloatingFocusManager, FloatingPortal } from "@floating-ui/react";
import { Check, Clock3 } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { usePickerLayer } from "../../../../core/date-time.js";
import { useControllableState } from "../../../../core/state.js";
import { FormValue, useFormReset } from "../../../../core/form-fields.js";
import { dayPeriodNames, formatTimeOfDay, localeHourCycle, minutesOfDay, timeOfDay, timeSlots } from "../../../../core/dates.js";
import { Button } from "../actions/button.js";
import { DatePickerField, datePickerPanelMotion, type DatePickerSize } from "./date-picker.js";

/** "list": one scrolling list of times. "columns": hour, minute and AM/PM columns. */
export type TimePickerView = "list" | "columns";
/** 12 for "4:30 PM", 24 for "16:30". */
export type TimePickerHourCycle = 12 | 24;

export interface TimePickerProps extends Omit<ComponentProps<"div">, "children" | "defaultValue" | "onChange" | "id" | "aria-label" | "placeholder"> {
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
  /** The picked time as 24-hour "HH:MM", e.g. "14:30", or null for none. */
  value?: string | null;
  /** Starting time when uncontrolled; a form reset goes back to it. */
  defaultValue?: string | null;
  /** Called with the picked time as "HH:MM", or null when it is cleared. */
  onValueChange?: (value: string | null) => void;
  /** Whether the panel is open, for controlled use. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** "list" (default): one list of times, picked with a press. "columns": hour, minute and AM/PM columns with Cancel and Set, for fine steps such as `step={5}`. */
  view?: TimePickerView;
  /** 12 ("4:30 PM") or 24 ("16:30"). Defaults to the locale's clock. */
  hourCycle?: TimePickerHourCycle;
  /** Minutes between times, e.g. 30 for half-hour slots. Default 15. In the columns view it should divide 60. */
  step?: number;
  /** The earliest time that can be picked, e.g. "09:00". */
  min?: string;
  /** The latest time that can be picked, e.g. "17:30". */
  max?: string;
  /** Times that can't be picked, e.g. booked slots: `(time) => booked.includes(time)`. Gets "HH:MM". */
  isTimeDisabled?: (time: string) => boolean;
  /** Shown while no time is picked. Default "Pick a time". */
  placeholder?: string;
  /** BCP 47 locale for the times and the AM/PM names, e.g. "en-GB". Default "en-US". */
  locale?: string;
  /** Show a clear button while a time is picked. Default true. */
  clearable?: boolean;
  /** Posts the time under this name, as "14:30", the way `<input type="time">` does. */
  name?: string;
  /** The id of the form to post with, when the field sits outside it. */
  form?: string;
  /** Stops the form from being sent until a time is picked. */
  required?: boolean;
}

/** Scrolls `list` so its option `[data-key="<key>"]` shows: centred the first time, then only as far as needed. */
function useKeepInList(list: RefObject<HTMLElement | null>, key: number | null) {
  const centred = useRef(false);
  useLayoutEffect(() => {
    const box = list.current;
    const el = key == null ? null : box?.querySelector<HTMLElement>(`[data-key="${key}"]`);
    if (!box || !el) return;
    const top = el.offsetTop;
    const bottom = top + el.offsetHeight;
    // Only the list scrolls, never the page.
    if (!centred.current) box.scrollTop = top - (box.clientHeight - el.offsetHeight) / 2;
    else if (top < box.scrollTop + 4) box.scrollTop = top - 4;
    else if (bottom > box.scrollTop + box.clientHeight - 4) box.scrollTop = bottom - box.clientHeight + 4;
    centred.current = true;
  }, [list, key]);
}

/** Letters and digits only, lower case: "9:30 AM" → "930am". */
const squash = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

interface TimeListProps {
  id: string;
  label: string;
  slots: number[];
  allowed: (t: number) => boolean;
  selected: number | null;
  name: (t: number) => string;
  every: number;
  onPick: (t: number) => void;
  motionProps: ReturnType<typeof datePickerPanelMotion>;
}

/** The list view: a listbox that holds focus and moves a highlight, which screen readers follow. */
function TimeList({ id, label, slots, allowed, selected, name, every, onPick, motionProps }: TimeListProps) {
  const uid = useId();
  const list = useRef<HTMLDivElement>(null);
  const enabled = slots.filter(allowed);
  const [active, setActive] = useState<number | null>(() => {
    if (!enabled.length) return null;
    // The picked time, or the time nearest to now, opens in the middle of the list.
    const now = new Date();
    const near = selected ?? now.getHours() * 60 + now.getMinutes();
    return enabled.find((t) => t >= near) ?? enabled[enabled.length - 1]!;
  });
  const typed = useRef({ text: "", at: 0 });
  useKeepInList(list, active);
  useLayoutEffect(() => list.current?.focus({ preventScroll: true }), []);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const at = active == null ? -1 : enabled.indexOf(active);
    const last = enabled.length - 1;
    const page = Math.max(1, Math.round(60 / every));
    let to: number | undefined;
    switch (e.key) {
      case "ArrowDown":
        to = enabled[at < 0 ? 0 : Math.min(last, at + 1)];
        break;
      case "ArrowUp":
        to = enabled[at < 0 ? last : Math.max(0, at - 1)];
        break;
      case "PageDown":
        to = enabled[Math.min(last, Math.max(0, at) + page)];
        break;
      case "PageUp":
        to = enabled[Math.max(0, at - page)];
        break;
      case "Home":
        to = enabled[0];
        break;
      case "End":
        to = enabled[last];
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        if (active != null) onPick(active);
        return;
      default: {
        // Typing jumps: "9" to the next 9 o'clock time, "930" to 9:30, "14" to 14:00.
        if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey || !squash(e.key)) return;
        const now = Date.now();
        const text = (now - typed.current.at < 800 ? typed.current.text : "") + squash(e.key);
        typed.current = { text, at: now };
        const from = Math.max(0, at) + (text.length === 1 ? 1 : 0);
        const order = [...enabled.slice(from), ...enabled.slice(0, from)];
        to = order.find((t) => squash(name(t)).startsWith(text) || squash(name(t)).replace(/^0/, "").startsWith(text));
        if (to === undefined) return;
      }
    }
    e.preventDefault();
    if (to !== undefined) setActive(to);
  };

  return (
    <motion.div
      ref={list}
      id={id}
      role="listbox"
      aria-label={label}
      aria-activedescendant={active == null ? undefined : `${uid}-${active}`}
      tabIndex={0}
      onKeyDown={onKeyDown}
      initial={motionProps.initial}
      animate={motionProps.animate}
      exit={motionProps.exit}
      style={motionProps.style}
      className="group relative min-h-0 max-h-72 overflow-y-auto overscroll-contain rounded-menu bg-panel p-1 text-ink shadow-floating outline-none dark:bg-float"
    >
      {slots.length === 0 && (
        <div role="option" aria-selected={false} aria-disabled className="px-2.5 py-2 text-label text-ink-muted">
          No times available
        </div>
      )}
      {slots.map((t) => {
        const on = t === selected;
        const off = !allowed(t);
        const hot = t === active;
        return (
          <div
            key={t}
            id={`${uid}-${t}`}
            role="option"
            data-key={t}
            aria-selected={on}
            aria-disabled={off || undefined}
            onPointerMove={() => !off && t !== active && setActive(t)}
            onClick={() => !off && onPick(t)}
            className={`flex h-9 items-center gap-2.5 rounded-control-sm pl-2 pr-3 text-body leading-5 tabular-nums transition-colors duration-75 ${
              off ? "cursor-not-allowed opacity-50" : "cursor-pointer"
            } ${hot ? "bg-ink/[0.06] group-focus-visible:outline-solid group-focus-visible:outline-2 group-focus-visible:-outline-offset-2 group-focus-visible:outline-signal" : ""}`}
          >
            <span aria-hidden className="flex size-4 shrink-0 text-ink">
              {on && <Check size={16} strokeWidth={2} />}
            </span>
            <span className={`whitespace-nowrap ${off ? "line-through" : ""} ${on ? "font-medium" : ""}`}>{name(t)}</span>
          </div>
        );
      })}
    </motion.div>
  );
}

interface TimeColumnProps<T extends number> {
  label: string;
  items: { key: T; text: string; disabled: boolean }[];
  selected: T | null;
  onSelect: (key: T) => void;
  onSubmit: () => void;
}

/** One column of the columns view: a listbox whose arrows change the selection. Left and Right move between columns. */
function TimeColumn<T extends number>({ label, items, selected, onSelect, onSubmit }: TimeColumnProps<T>) {
  const uid = useId();
  const list = useRef<HTMLDivElement>(null);
  const enabled = items.filter((i) => !i.disabled);
  useKeepInList(list, selected);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const at = enabled.findIndex((i) => i.key === selected);
    const last = enabled.length - 1;
    let to: { key: T } | undefined;
    if (e.key === "ArrowDown") to = enabled[at < 0 ? 0 : Math.min(last, at + 1)];
    else if (e.key === "ArrowUp") to = enabled[at < 0 ? last : Math.max(0, at - 1)];
    else if (e.key === "PageDown") to = enabled[Math.min(last, Math.max(0, at) + 5)];
    else if (e.key === "PageUp") to = enabled[Math.max(0, at - 5)];
    else if (e.key === "Home") to = enabled[0];
    else if (e.key === "End") to = enabled[last];
    else if (e.key === "Enter") {
      e.preventDefault();
      onSubmit();
      return;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      const columns = Array.from(e.currentTarget.parentElement?.querySelectorAll<HTMLElement>('[role="listbox"]') ?? []);
      const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
      const next = columns[columns.indexOf(e.currentTarget) + ((e.key === "ArrowRight") !== rtl ? 1 : -1)];
      e.preventDefault();
      next?.focus({ preventScroll: true });
      return;
    } else return;
    e.preventDefault();
    if (to) onSelect(to.key);
  };

  const cursor = selected ?? enabled[0]?.key ?? null;
  return (
    <div
      ref={list}
      role="listbox"
      aria-label={label}
      aria-activedescendant={cursor == null ? undefined : `${uid}-${cursor}`}
      tabIndex={0}
      onKeyDown={onKeyDown}
      className="group relative flex min-h-0 w-14 flex-col gap-0.5 overflow-y-auto overscroll-contain rounded-control-sm p-1 outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {items.map((i) => {
        const on = i.key === selected;
        return (
          <div
            key={i.key}
            id={`${uid}-${i.key}`}
            role="option"
            data-key={i.key}
            aria-selected={on}
            aria-disabled={i.disabled || undefined}
            onClick={() => !i.disabled && onSelect(i.key)}
            className={`grid h-8 shrink-0 place-items-center rounded-control-sm text-body leading-5 tabular-nums transition-colors duration-75 ${
              i.disabled ? "cursor-not-allowed text-ink-faint line-through opacity-60" : "cursor-pointer"
            } ${on ? "bg-signal-ink font-medium text-on-contrast" : i.disabled ? "" : "text-ink hover:bg-ink/[0.06]"} ${
              i.key === cursor ? "group-focus-visible:outline-solid group-focus-visible:outline-2 group-focus-visible:outline-offset-1 group-focus-visible:outline-signal" : ""
            }`}
          >
            {i.text}
          </div>
        );
      })}
    </div>
  );
}

interface TimeColumnsProps {
  label: string;
  selected: number | null;
  allowed: (t: number) => boolean;
  every: number;
  cycle: TimePickerHourCycle;
  locale: string;
  onSet: (t: number) => void;
  onCancel: () => void;
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** The columns view: hours, minutes and, on a 12-hour clock, AM and PM, then Cancel and Set. */
function TimeColumns({ label, selected, allowed, every, cycle, locale, onSet, onCancel }: TimeColumnsProps) {
  const body = useRef<HTMLDivElement>(null);
  const minutes = every < 60 ? range(Math.ceil(60 / every)).map((i) => i * every).filter((m) => m < 60) : [0];
  const hourOk = (h: number) => minutes.some((m) => allowed(h * 60 + m));
  const first = range(24).find(hourOk);
  const [draft, setDraft] = useState<number | null>(selected);
  const [ownHalf, setHalf] = useState<0 | 1>((selected ?? (first ?? 0) * 60) >= 720 ? 1 : 0);
  const half: 0 | 1 = draft == null ? ownHalf : draft >= 720 ? 1 : 0;
  const hour = draft == null ? null : Math.floor(draft / 60);
  const minute = draft == null ? null : draft % 60;
  const two = useMemo(() => new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false }), [locale]);
  const one = useMemo(() => new Intl.NumberFormat(locale, { useGrouping: false }), [locale]);
  const periods = dayPeriodNames(locale);
  useLayoutEffect(() => body.current?.querySelector<HTMLElement>('[role="listbox"]')?.focus({ preventScroll: true }), []);

  /** The allowed time closest to `t` among `options`. */
  const nearest = (t: number, options: number[]) => options.filter(allowed).sort((a, b) => Math.abs(a - t) - Math.abs(b - t))[0];
  const chooseHour = (h: number) => {
    const next = minute != null && allowed(h * 60 + minute) ? h * 60 + minute : nearest(h * 60 + (minute ?? 0), minutes.map((m) => h * 60 + m));
    if (next !== undefined) setDraft(next);
  };
  const chooseMinute = (m: number) => {
    const h = hour ?? range(24).find((x) => allowed(x * 60 + m));
    if (h !== undefined && allowed(h * 60 + m)) setDraft(h * 60 + m);
  };
  const chooseHalf = (p: 0 | 1) => {
    setHalf(p);
    if (draft == null) return;
    const want = draft + (p - half) * 720;
    const next = nearest(want, range(12).flatMap((h) => minutes.map((m) => (h + 12 * p) * 60 + m)));
    if (next !== undefined) setDraft(next);
  };

  const hours = cycle === 12 ? [12, ...range(12).slice(1)].map((h) => (h % 12) + 12 * half) : range(24);
  const hourItems = hours.map((h) => ({ key: h, text: cycle === 12 ? one.format(h % 12 || 12) : two.format(h), disabled: !hourOk(h) }));
  const minuteItems = minutes.map((m) => ({
    key: m,
    text: two.format(m),
    disabled: hour != null ? !allowed(hour * 60 + m) : !range(24).some((h) => allowed(h * 60 + m)),
  }));
  const halfItems = ([0, 1] as const).map((p) => ({ key: p, text: periods[p], disabled: !range(12).some((h) => hourOk(h + 12 * p)) }));
  const ready = draft != null && allowed(draft);
  const submit = () => ready && onSet(draft);

  return (
    <div className="flex min-h-0 flex-col">
      <div ref={body} className="flex min-h-0 max-h-60 justify-center gap-1 p-2">
        <TimeColumn label={`${label}, hours`} items={hourItems} selected={hour} onSelect={chooseHour} onSubmit={submit} />
        <TimeColumn label={`${label}, minutes`} items={minuteItems} selected={minute} onSelect={chooseMinute} onSubmit={submit} />
        {cycle === 12 && <TimeColumn label={`${label}, ${periods[0]} or ${periods[1]}`} items={halfItems} selected={draft == null ? null : half} onSelect={chooseHalf} onSubmit={submit} />}
      </div>
      <div className="flex shrink-0 justify-end gap-2 border-t border-line px-2 py-2">
        <Button size="sm" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button size="sm" variant="primary" disabled={!ready} onClick={submit}>
          Set
        </Button>
      </div>
    </div>
  );
}

export function TimePicker({
  value,
  defaultValue = null,
  onValueChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  view = "list",
  hourCycle,
  step = 15,
  min,
  max,
  isTimeDisabled,
  label,
  hint,
  error,
  placeholder = "Pick a time",
  size = "md",
  locale = "en-US",
  clearable = true,
  disabled = false,
  name,
  form,
  required,
  id,
  "aria-label": ariaLabel,
  className = "",
  ...rest
}: TimePickerProps) {
  const uid = useId();
  const panelId = `${uid}-panel`;
  const reduce = useReduceMotion();
  const cycle = hourCycle ?? localeHourCycle(locale);
  const every = Math.max(1, Math.round(step));
  const lo = minutesOfDay(min) ?? 0;
  const hi = minutesOfDay(max) ?? 1439;
  const [current, emit, setOwn] = useControllableState<string | null>(value, defaultValue, onValueChange);
  const minutes = minutesOfDay(current);
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = !disabled && (openProp ?? ownOpen);
  const trigger = useRef<HTMLButtonElement>(null);
  useFormReset(trigger, () => setOwn(defaultValue));

  const setOpen = (next: boolean) => {
    if (next === open) return;
    if (openProp === undefined) setOwnOpen(next);
    onOpenChange?.(next);
  };
  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) trigger.current?.focus({ preventScroll: true });
  };
  const layer = usePickerLayer({ open, onOpenChange: setOpen, trigger, matchWidth: view === "list" });

  const pick = (t: number) => {
    emit(timeOfDay(t));
    close(true);
  };
  const allowed = (t: number) => t >= lo && t <= hi && t % every === 0 && !isTimeDisabled?.(timeOfDay(t));

  const onTriggerKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !open) {
      e.preventDefault();
      setOpen(true);
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      close(true);
    }
  };

  const nameOf = (t: number) => formatTimeOfDay(t, locale, cycle);
  const text = minutes == null ? "" : nameOf(minutes);
  const panel = datePickerPanelMotion(reduce, layer.placement);
  const named = typeof label === "string" ? label : (ariaLabel ?? "Time");

  return (
    <DatePickerField
      {...rest}
      layer={layer}
      open={open}
      onToggle={() => (open ? close(false) : setOpen(true))}
      onTriggerKeyDown={onTriggerKeyDown}
      triggerRef={trigger}
      panelId={panelId}
      popup={view === "list" ? "listbox" : "dialog"}
      icon={<Clock3 strokeWidth={1.75} />}
      text={text}
      placeholder={placeholder}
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
      clearLabel="Clear time"
      id={id}
      aria-label={ariaLabel}
      className={className}
    >
      <FormValue name={name} value={current ?? null} form={form} disabled={disabled} required={required} onMissing={() => trigger.current?.focus()} />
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
                      // Escape closes without a change. The key is cancelled, so a modal dialog around the picker stays open.
                      if (e.key !== "Escape" || e.defaultPrevented) return;
                      e.preventDefault();
                      close(true);
                    },
                  })}
                  className={`z-50 flex flex-col outline-none ${layer.host.dark ? "dark" : ""}`}
                >
                  {view === "list" ? (
                    <TimeList
                      id={panelId}
                      label={named}
                      slots={timeSlots(every, lo, hi)}
                      allowed={allowed}
                      selected={minutes}
                      name={nameOf}
                      every={every}
                      onPick={pick}
                      motionProps={panel}
                    />
                  ) : (
                    <motion.div
                      id={panelId}
                      role="dialog"
                      aria-label={`${named}, choose a time`}
                      initial={panel.initial}
                      animate={panel.animate}
                      exit={panel.exit}
                      style={panel.style}
                      className="flex min-h-0 flex-col overflow-hidden rounded-menu bg-panel text-ink shadow-floating dark:bg-float"
                    >
                      <TimeColumns label={named} selected={minutes} allowed={allowed} every={every} cycle={cycle} locale={locale} onSet={pick} onCancel={() => close(true)} />
                    </motion.div>
                  )}
                </div>
              </FloatingFocusManager>
            )}
          </AnimatePresence>
        </FloatingPortal>
      )}
    </DatePickerField>
  );
}
