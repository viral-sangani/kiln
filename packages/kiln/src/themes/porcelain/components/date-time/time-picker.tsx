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
 * Also from UI Stacks (https://github.com/nazmijavier/uistacks), components/text-entry/time-input.tsx @ 71248f2 (the
 * typed hour and minute boxes of `typeable`, with their AM/PM switch). Copyright (c) 2026 UI Stacks (Meya Lab).
 * Kiln's Time input folded in here: its boxes are the field and the list is this picker's. Every word is in `labels`.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useId, useLayoutEffect, useMemo, useRef, useState, type ClipboardEvent, type ComponentProps, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { AnimatePresence, motion, useAnimationControls } from "motion/react";
import { FloatingFocusManager, FloatingPortal } from "@floating-ui/react";
import { Check, Clock3 } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { useLayerFocus } from "../../../../core/layer-container.js";
import { usePickerLayer } from "../../../../core/date-time.js";
import { useControllableState } from "../../../../core/state.js";
import { FormValue, useFormReset } from "../../../../core/form-fields.js";
import { fillLabel } from "../../../../core/controls.js";
import { dayPeriodNames, formatTimeOfDay, localeHourCycle, minutesOfDay, timeOfDay, timeSlots } from "../../../../core/dates.js";
import { Button } from "../actions/button.js";
import { DatePickerField, datePickerPanelMotion, type DatePickerSize } from "./date-picker.js";

/** Every word Time picker writes or reads out. `{label}`, `{from}`, `{to}` and `{period}` are filled in. */
export const timePickerLabels = {
  placeholder: "Pick a time",
  clear: "Clear time",
  none: "none",
  name: "Time",
  panel: "{label}, choose a time",
  noTimes: "No times available",
  hours: "{label}, hours",
  minutes: "{label}, minutes",
  period: "{label}, {am} or {pm}",
  cancel: "Cancel",
  set: "Set",
  showTimes: "Show times",
  hourBox: "Hours",
  minuteBox: "Minutes",
  empty: "Empty",
  dayHalf: "AM or PM",
  between: "Pick a time from {from} to {to}.",
  after: "Pick a time from {from}.",
  before: "Pick a time until {to}.",
};

export type TimePickerLabels = typeof timePickerLabels;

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
  /** Shown while no time is picked. Default `labels.placeholder`. */
  placeholder?: string;
  /**
   * Type the time into hour and minute boxes (digits, ↑ ↓, Home, End, A and P, or a pasted "4:30 pm"); the button at
   * the end opens the list or columns. For times people know by heart: a start time, an alarm, a departure.
   */
  typeable?: boolean;
  /** Words to replace, e.g. `{ placeholder: "Uhrzeit wählen", set: "OK" }`. AM and PM come from `locale`. */
  labels?: Partial<TimePickerLabels>;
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
function useKeepInList(list: RefObject<HTMLElement | null>, key: number | null, inset = 4) {
  const centred = useRef(false);
  useLayoutEffect(() => {
    const box = list.current;
    const el = key == null ? null : box?.querySelector<HTMLElement>(`[data-key="${key}"]`);
    if (!box || !el) return;
    const top = el.offsetTop;
    const bottom = top + el.offsetHeight;
    // Only the list scrolls, never the page.
    if (!centred.current) box.scrollTop = top - (box.clientHeight - el.offsetHeight) / 2;
    else if (top < box.scrollTop + inset) box.scrollTop = top - inset;
    else if (bottom > box.scrollTop + box.clientHeight - inset) box.scrollTop = bottom - box.clientHeight + inset;
    centred.current = true;
  }, [list, key, inset]);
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
  emptyText: string;
}

/** The list view: a listbox that holds focus and moves a highlight, which screen readers follow. */
function TimeList({ id, label, slots, allowed, selected, name, every, onPick, motionProps, emptyText }: TimeListProps) {
  const menuSkin = useSkin("menu", "float");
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
  useKeepInList(list, active, 0);
  const mayFocus = useLayerFocus(true);
  useLayoutEffect(() => {
    if (mayFocus) list.current?.focus({ preventScroll: true });
  }, []);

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
      {...menuSkin?.host}
      initial={motionProps.initial}
      animate={motionProps.animate}
      exit={motionProps.exit}
      style={motionProps.style}
      className="flex min-h-0 max-h-[inherit] flex-col overflow-hidden rounded-menu bg-panel p-2 shadow-floating dark:bg-float"
    >
      {menuSkin?.layer}
      {/* Seven complete rows around the selection. The frame stays fixed on short screens, too. */}
      <div
        ref={list}
        id={id}
        role="listbox"
        aria-label={label}
        aria-activedescendant={active == null ? undefined : `${uid}-${active}`}
        tabIndex={0}
        onKeyDown={onKeyDown}
        className="group relative min-h-0 max-h-[15.75rem] overflow-y-auto overscroll-contain text-ink outline-none"
      >
        {slots.length === 0 && (
          <div role="option" aria-selected={false} aria-disabled className="px-2.5 py-2 text-label text-ink-muted">
            {emptyText}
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
              className={`flex h-9 items-center justify-between gap-2 rounded-[max(0px,calc(var(--kiln-radius-menu)-0.5rem))] px-2 text-body leading-5 tabular-nums transition-colors duration-75 ${
                off ? "cursor-not-allowed opacity-50" : "cursor-pointer"
              } ${hot ? "bg-ink/[0.06] group-focus-visible:outline-solid group-focus-visible:outline-2 group-focus-visible:-outline-offset-2 group-focus-visible:outline-signal" : ""}`}
            >
              <span className={`whitespace-nowrap ${off ? "line-through" : ""} ${on ? "font-medium" : ""}`}>{name(t)}</span>
              {on && <Check aria-hidden size={16} strokeWidth={2} />}
            </div>
          );
        })}
      </div>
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
  words: TimePickerLabels;
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** The columns view: hours, minutes and, on a 12-hour clock, AM and PM, then Cancel and Set. */
function TimeColumns({ label, selected, allowed, every, cycle, locale, onSet, onCancel, words }: TimeColumnsProps) {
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
  const mayFocus = useLayerFocus(true);
  useLayoutEffect(() => {
    if (mayFocus) body.current?.querySelector<HTMLElement>('[role="listbox"]')?.focus({ preventScroll: true });
  }, []);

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
        <TimeColumn label={fillLabel(words.hours, { label })} items={hourItems} selected={hour} onSelect={chooseHour} onSubmit={submit} />
        <TimeColumn label={fillLabel(words.minutes, { label })} items={minuteItems} selected={minute} onSelect={chooseMinute} onSubmit={submit} />
        {cycle === 12 && (
          <TimeColumn label={fillLabel(words.period, { label, am: periods[0], pm: periods[1] })} items={halfItems} selected={draft == null ? null : half} onSelect={chooseHalf} onSubmit={submit} />
        )}
      </div>
      <div className="flex shrink-0 justify-end gap-2 border-t border-line px-2 py-2">
        <Button size="sm" variant="ghost" onClick={onCancel}>
          {words.cancel}
        </Button>
        <Button size="sm" variant="primary" disabled={!ready} onClick={submit}>
          {words.set}
        </Button>
      </div>
    </div>
  );
}

/** The time as boxes. On a 12-hour clock `h` is 1–12 and `pm` says which half; on a 24-hour clock `h` is 0–23. */
type Parts = { h: number | null; m: number | null; pm: boolean };
type Seg = "h" | "m";

function partsOf(t: number | null, cycle: TimePickerHourCycle): Parts {
  if (t == null) return { h: null, m: null, pm: false };
  const [H, M] = [Math.floor(t / 60), t % 60];
  return { h: cycle === 12 ? H % 12 || 12 : H, m: M, pm: H >= 12 };
}
function minutesOfParts(p: Parts, cycle: TimePickerHourCycle): number | null {
  if (p.h === null || p.m === null) return null;
  return (cycle === 12 ? (p.h % 12) + (p.pm ? 12 : 0) : p.h) * 60 + p.m;
}

const SEG_SIZES: Record<DatePickerSize, { seg: string; period: string }> = {
  sm: { seg: "h-6 w-6 rounded-key", period: "h-5 px-1.5" },
  md: { seg: "h-7 w-[26px] rounded-chip", period: "h-6 px-2" },
  lg: { seg: "h-8 w-7 rounded-chip", period: "h-6 px-2" },
  xl: { seg: "h-9 w-8 rounded-chip", period: "h-7 px-2.5" },
};

interface TimeSegmentsProps {
  hourId: string;
  minutes: number | null;
  onChange: (t: number | null) => void;
  cycle: TimePickerHourCycle;
  step: number;
  locale: string;
  size: DatePickerSize;
  disabled: boolean;
  invalid: boolean;
  describedBy?: string;
  onOpen: () => void;
  words: TimePickerLabels;
}

/** The typed field of `typeable`: hour and minute boxes that take digits, arrows and a pasted time, and an AM/PM switch. */
function TimeSegments({ hourId, minutes, onChange, cycle, step, locale, size, disabled, invalid, describedBy, onOpen, words }: TimeSegmentsProps) {
  const reduce = useReduceMotion();
  const uid = useId();
  const sz = SEG_SIZES[size];
  const periods = dayPeriodNames(locale);
  // The boxes are the truth while someone types: "4 : --" is a real state though the value is still none.
  const [parts, setParts] = useState(() => partsOf(minutes, cycle));
  // A value (or clock) that changed from outside re-reads the boxes; what we sent ourselves doesn't, so clearing the
  // minutes of 16:30 keeps the 4.
  const [seen, setSeen] = useState({ minutes, cycle });
  if (seen.cycle !== cycle || seen.minutes !== minutes) {
    setSeen({ minutes, cycle });
    setParts(partsOf(minutes ?? minutesOfParts(parts, seen.cycle), cycle));
  }
  const [typing, setTyping] = useState<{ seg: Seg; text: string; at: number } | null>(null);
  const hourRef = useRef<HTMLInputElement>(null);
  const minuteRef = useRef<HTMLInputElement>(null);
  const periodRef = useRef<HTMLDivElement>(null);
  const nudge = { h: useAnimationControls(), m: useAnimationControls() };
  const hourMin = cycle === 12 ? 1 : 0;
  const hourMax = cycle === 12 ? 12 : 23;
  const pad = (n: number) => String(n).padStart(2, "0");

  const commit = (next: Parts) => {
    setParts(next);
    const t = minutesOfParts(next, cycle);
    if (t === minutes) return;
    setSeen({ minutes: t, cycle });
    onChange(t);
  };
  const focusSeg = (seg: Seg) => (seg === "h" ? hourRef : minuteRef).current?.focus();

  // Digits typed in quick succession build one number ("1", then "1": 11).
  const typeDigit = (seg: Seg, d: string, at: number) => {
    const max = seg === "h" ? hourMax : 59;
    const prev = typing && typing.seg === seg && at - typing.at < 1200 ? typing.text : "";
    let text = prev + d;
    // "13" on a 12-hour clock can't be an hour, so the 3 starts a new one.
    if (text.length === 2 && Number(text) > max) text = d;
    const n = Number(text);
    if (seg === "m" || n >= hourMin) commit({ ...parts, [seg]: n });
    // Done when no second digit could follow: a 4 in the hour, a 7 in the minutes, or two digits.
    if (text.length === 2 || n * 10 > max) {
      setTyping(null);
      if (seg === "h") focusSeg("m");
    } else setTyping({ seg, text, at });
  };

  const stepSeg = (seg: Seg, dir: 1 | -1) => {
    setTyping(null);
    if (seg === "h") {
      const span = hourMax - hourMin + 1;
      const h = parts.h === null ? (dir > 0 ? hourMin : hourMax) : ((parts.h - hourMin + dir + span) % span) + hourMin;
      commit({ ...parts, h });
    } else {
      // Snaps to the step: 4:07 goes up to 4:10 with a step of 5.
      const raw = parts.m === null ? (dir > 0 ? 0 : 60 - step) : dir > 0 ? (Math.floor(parts.m / step) + 1) * step : (Math.ceil(parts.m / step) - 1) * step;
      commit({ ...parts, m: ((raw % 60) + 60) % 60 });
    }
    // The new number rolls in from the side it came from.
    if (!reduce) void nudge[seg].start({ y: [dir * 6, 0], opacity: [0.35, 1], transition: { duration: 0.18, ease: [0.22, 1, 0.36, 1] } });
  };

  const setPeriod = (pm: boolean) => {
    if (pm !== parts.pm) commit({ ...parts, pm });
  };

  const onSegKey = (seg: Seg, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.altKey && e.key === "ArrowDown") {
      e.preventDefault();
      onOpen();
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    // Left and right move between the boxes in the writing direction.
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const k = rtl && e.key === "ArrowLeft" ? "ArrowRight" : rtl && e.key === "ArrowRight" ? "ArrowLeft" : e.key;
    if (/^\d$/.test(k)) {
      e.preventDefault();
      typeDigit(seg, k, e.timeStamp);
    } else if (k === "ArrowUp" || k === "ArrowDown") {
      e.preventDefault();
      stepSeg(seg, k === "ArrowUp" ? 1 : -1);
    } else if (k === "Home" || k === "End") {
      e.preventDefault();
      setTyping(null);
      commit({ ...parts, [seg]: k === "Home" ? (seg === "h" ? hourMin : 0) : seg === "h" ? hourMax : 59 });
    } else if (k === "Backspace" || k === "Delete") {
      e.preventDefault();
      setTyping(null);
      if (parts[seg] === null && k === "Backspace" && seg === "m") focusSeg("h");
      else commit({ ...parts, [seg]: null });
    } else if (k === "ArrowRight" || ((k === ":" || k === ".") && seg === "h")) {
      e.preventDefault();
      setTyping(null);
      if (seg === "h") focusSeg("m");
      else periodRef.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
    } else if (k === "ArrowLeft") {
      e.preventDefault();
      setTyping(null);
      if (seg === "m") focusSeg("h");
    } else if (cycle === 12 && /^[ap]$/i.test(k)) {
      e.preventDefault();
      setPeriod(k.toLowerCase() === "p");
    } else if (k.length === 1) {
      // Anything else printable is ignored, so a box never shows stray text.
      e.preventDefault();
    }
  };

  /** Pasting "4:30 pm", "16:30" or "0930" fills every box at once. */
  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const hit = /(\d{1,2})\s*[:.h]?\s*(\d{2})\s*([ap])?/i.exec(e.clipboardData.getData("text"));
    e.preventDefault();
    if (!hit) return;
    let H = Number(hit[1]);
    const M = Number(hit[2]);
    if (hit[3] && H <= 12) H = (H % 12) + (hit[3].toLowerCase() === "p" ? 12 : 0);
    if (H > 23 || M > 59) return;
    setTyping(null);
    commit(partsOf(H * 60 + M, cycle));
  };

  // A 12-hour hour isn't zero-padded ("9 : 00 AM"); the fixed box width keeps the colon still.
  const unpadded = (seg: Seg) => seg === "h" && cycle === 12;
  const shown = (seg: Seg) =>
    typing?.seg === seg
      ? unpadded(seg)
        ? typing.text.replace(/^0(?=\d)/, "")
        : typing.text.padStart(2, "0")
      : parts[seg] === null
        ? "--"
        : unpadded(seg)
          ? String(parts[seg])
          : pad(parts[seg]!);

  const segment = (seg: Seg) => {
    const n = parts[seg];
    const valueText = n === null ? words.empty : seg === "h" && cycle === 12 ? `${n} ${periods[parts.pm ? 1 : 0]}` : String(n);
    return (
      <motion.span animate={nudge[seg]} className="flex">
        <input
          ref={seg === "h" ? hourRef : minuteRef}
          id={seg === "h" ? hourId : undefined}
          type="text"
          inputMode="numeric"
          role="spinbutton"
          autoComplete="off"
          spellCheck={false}
          disabled={disabled}
          aria-label={seg === "h" ? words.hourBox : words.minuteBox}
          aria-valuemin={seg === "h" ? hourMin : 0}
          aria-valuemax={seg === "h" ? hourMax : 59}
          aria-valuenow={n ?? undefined}
          aria-valuetext={valueText}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          value={shown(seg)}
          onKeyDown={(e) => onSegKey(seg, e)}
          // Phones send text instead of key presses: take the last digit typed.
          onChange={(e) => {
            const d = e.target.value.replace(/\D/g, "").slice(-1);
            if (d) typeDigit(seg, d, e.timeStamp);
          }}
          onPaste={onPaste}
          onBlur={() => setTyping(null)}
          className={`${sz.seg} cursor-default bg-transparent text-center tabular-nums caret-transparent outline-none transition-colors duration-100 selection:bg-transparent focus:bg-signal-wash focus:text-signal-ink disabled:cursor-not-allowed ${
            n === null && typing?.seg !== seg ? "text-ink-faint" : "text-ink"
          }`}
        />
      </motion.span>
    );
  };

  return (
    <>
      {segment("h")}
      <span aria-hidden className="pointer-events-none text-ink-faint">
        :
      </span>
      {segment("m")}
      {cycle === 12 && (
        <div
          ref={periodRef}
          role="radiogroup"
          aria-label={words.dayHalf}
          onKeyDown={(e) => {
            const k = e.key;
            if (k === "ArrowLeft" || k === "ArrowRight" || k === "ArrowUp" || k === "ArrowDown") {
              e.preventDefault();
              setPeriod(!parts.pm);
              // Focus follows the checked option, as in any radio group.
              requestAnimationFrame(() => periodRef.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus());
            } else if (/^[ap]$/i.test(k)) {
              e.preventDefault();
              setPeriod(k.toLowerCase() === "p");
            }
          }}
          className="ms-1.5 isolate flex shrink-0 rounded-full bg-inset p-0.5"
        >
          {([0, 1] as const).map((p) => {
            const on = (p === 1) === parts.pm;
            return (
              <button
                key={p}
                type="button"
                role="radio"
                aria-checked={on}
                tabIndex={on ? 0 : -1}
                disabled={disabled}
                onClick={() => setPeriod(p === 1)}
                className={`relative flex items-center rounded-full text-caption font-medium leading-4 outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-signal ${sz.period} ${
                  on ? "text-ink" : "text-ink-muted hover:text-ink"
                }`}
              >
                {on && <motion.span layoutId={`${uid}-period`} transition={reduce ? { duration: 0 } : springs.snap} className="absolute inset-0 rounded-full bg-panel shadow-button dark:bg-float" />}
                {/* Above the thumb while it slides across the other button. */}
                <span className="relative z-10">{periods[p]}</span>
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}

/**
 * A field that opens a list of times (or hour, minute and AM/PM columns) to pick one; with `typeable`, hour and minute
 * boxes to type it. It posts "14:30", like `<input type="time">`, and writes times in the locale's own clock.
 */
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
  placeholder,
  typeable = false,
  labels,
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
  const menuSkin = useSkin("menu", "float");
  const uid = useId();
  const panelId = `${uid}-panel`;
  const hourId = `${uid}-hour`;
  const reduce = useReduceMotion();
  const words = { ...timePickerLabels, ...labels };
  const cycle = hourCycle ?? localeHourCycle(locale);
  const every = Math.max(1, Math.round(step));
  const lo = minutesOfDay(min) ?? 0;
  const hi = minutesOfDay(max) ?? 1439;
  const [current, emit, setOwn] = useControllableState<string | null>(value, defaultValue, onValueChange);
  const minutes = minutesOfDay(current);
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = !disabled && (openProp ?? ownOpen);
  const trigger = useRef<HTMLButtonElement>(null);
  useFormReset(trigger, () => setOwn(defaultValue), form);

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
  const named = typeof label === "string" ? label : (ariaLabel ?? words.name);
  // A typed time outside the limits, or on a time that's off, says which times are allowed.
  const outside = typeable && minutes != null && (minutes < lo || minutes > hi || Boolean(isTimeDisabled?.(timeOfDay(minutes))));
  const limits = min && max ? words.between : min ? words.after : max ? words.before : null;
  const rangeError = outside && limits ? fillLabel(limits, { from: nameOf(lo), to: nameOf(hi) }) : null;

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
      placeholder={placeholder ?? words.placeholder}
      emptyLabel={words.none}
      label={label}
      hint={hint}
      error={error ?? rangeError}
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
      control={
        typeable ? (
          <TimeSegments
            hourId={hourId}
            minutes={minutes}
            onChange={(t) => emit(t == null ? null : timeOfDay(t))}
            cycle={cycle}
            step={every}
            locale={locale}
            size={size}
            disabled={disabled}
            invalid={Boolean(error) || outside}
            describedBy={rest["aria-describedby"]}
            onOpen={() => setOpen(true)}
            words={words}
          />
        ) : undefined
      }
      labelFor={hourId}
      triggerLabel={words.showTimes}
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
                      emptyText={words.noTimes}
                    />
                  ) : (
                    <motion.div
                      {...menuSkin?.host}
                      id={panelId}
                      role="dialog"
                      aria-label={fillLabel(words.panel, { label: named })}
                      initial={panel.initial}
                      animate={panel.animate}
                      exit={panel.exit}
                      style={panel.style}
                      className="flex min-h-0 flex-col overflow-hidden rounded-menu bg-panel text-ink shadow-floating dark:bg-float"
                    >
                      {menuSkin?.layer}
                      <TimeColumns label={named} selected={minutes} allowed={allowed} every={every} cycle={cycle} locale={locale} onSet={pick} onCancel={() => close(true)} words={words} />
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
