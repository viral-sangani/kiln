/*!
 * Kiln · Porcelain · Wheel picker
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/wheel-picker.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities; Kiln's API (native props, a visible label or `aria-label`, `name` for forms,
 * disabled options); a listbox with aria-activedescendant instead of a spinbutton, so Up and Down move the way the
 * rows do and every option is announced in place; typeahead, Page Up and Page Down; a tap on a row turns it to the
 * centre; one pointer path for mouse, pen and touch; Motion drives the drum; with reduced motion the drum stays and
 * lands at once instead of swapping for a plain list; no sound.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { animate, motion, useMotionValue, useTransform, type AnimationPlaybackControls } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { clamp } from "../../../../core/controls.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { FormValue, useFieldsetDisabled, useFormReset } from "../../../../core/form-fields.js";
import { drumGeometry, drumRowAt, releaseVelocity, type SliderSample } from "../../../../core/sliders.js";

export type WheelPickerOption = string | { value: string; label: string; disabled?: boolean };

export interface WheelPickerProps extends Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "children"> {
  /** The rows, top to bottom, as strings or `{ value, label, disabled }`: `["January", "February", ...]` or `[{ value: "07", label: "7 am" }]`. */
  options: WheelPickerOption[];
  /** The selected value, when you control it, e.g. "March". */
  value?: string;
  /** The starting value when uncontrolled. Defaults to the first enabled row. */
  defaultValue?: string;
  /** Called as each row reaches the centre: while dragging, while a flick coasts, and for keys. */
  onValueChange?: (value: string) => void;
  /** A visible label above the wheel, e.g. "Month". It also names the list. */
  label?: ReactNode;
  /** Rows seen through the window, odd (default 5). More rows flatten the curve. */
  visibleCount?: number;
  /** Row height in px (default 36). */
  itemHeight?: number;
  /** Posts the value under this name. A disabled wheel posts nothing. */
  name?: string;
  /** The id of the form to post with, when the wheel sits outside it. */
  form?: string;
  /** Greys the wheel out and ignores input. */
  disabled?: boolean;
  /** Names the wheel when there is no visible label, e.g. "Minutes". */
  "aria-label"?: string;
  /** The words it writes itself, to translate them, e.g. `{ options: "Optionen" }`. */
  labels?: Partial<WheelPickerLabels>;
}

/** Every word Wheel picker writes itself. */
export interface WheelPickerLabels {
  /** Names the wheel with no label or `aria-label`: "Options". */
  options: string;
}

const DEFAULT_LABELS: WheelPickerLabels = {
  options: "Options",
};

type Row = { value: string; label: string; disabled: boolean };
type Drag = { pointer: number; y: number; from: number; moved: boolean; samples: SliderSample[] };

/** How fast a flick bleeds off (rows per ms²), the hardest fling (rows per ms), and wheel rows per pixel. */
const DECELERATION = 0.00042;
const MAX_VELOCITY = 0.18;
const WHEEL_SENSITIVITY = 0.012;
/** Wheel idle time before the drum snaps to a row, and how long typed letters build one search. */
const WHEEL_SETTLE_MS = 110;
const TYPEAHEAD_MS = 500;
/** Rows a press may wander before it counts as a drag. */
const TAP_SLOP = 4;
const easeOutCubic = (p: number) => 1 - (1 - p) ** 3;
/** Overshoots a few percent, then settles: the small bounce as a row lands. */
const easeOutBack = (p: number) => 1 + 2.35 * (p - 1) ** 3 + 1.35 * (p - 1) ** 2;
const rowsOf = (options: WheelPickerOption[]): Row[] =>
  options.map((option) => (typeof option === "string" ? { value: option, label: option, disabled: false } : { value: option.value, label: option.label, disabled: !!option.disabled }));

/**
 * One choice from a list on a turning drum, like a phone's date and time wheels. Drag or flick it and it coasts to a
 * row with a small bounce, scroll it, tap a row to turn it to the centre, or use Up, Down, Page Up, Page Down, Home,
 * End and typing. Put several side by side for a date or a duration.
 */
export function WheelPicker({
  options,
  value,
  defaultValue,
  onValueChange,
  label,
  visibleCount = 5,
  itemHeight = 36,
  name,
  form,
  disabled: disabledProp = false,
  "aria-label": ariaLabel,
  labels,
  className = "",
  ref,
  ...rest
}: WheelPickerProps) {
  const fieldSkin = useSkin("field", "control");
  const t = { ...DEFAULT_LABELS, ...labels };
  const reduce = useReduceMotion();
  const uid = useId();
  const labelId = `${uid}-label`;
  const rows = useMemo(() => rowsOf(options), [options]);
  const last = rows.length - 1;
  const firstEnabled = rows.findIndex((row) => !row.disabled);
  const indexOf = (input: string | undefined) => {
    const at = rows.findIndex((row) => row.value === input);
    return at < 0 ? Math.max(0, firstEnabled) : at;
  };
  const [internal, setInternal] = useState(() => defaultValue ?? rows[Math.max(0, firstEnabled)]?.value);
  const controlled = value !== undefined;
  const selected = indexOf(controlled ? value : internal);
  const { itemAngle, radius, height, hideBeyond } = drumGeometry(visibleCount, itemHeight);

  const rootRef = useRef<HTMLDivElement>(null);
  const outer = useRef<HTMLDivElement>(null);
  const disabled = useFieldsetDisabled(outer) || disabledProp;
  const setOuter = useMergedRefs(outer, ref);
  useFormReset(outer, () => setInternal(defaultValue ?? rows[Math.max(0, firstEnabled)]?.value), form);
  const drumRef = useRef<HTMLUListElement>(null);
  const bandRef = useRef<HTMLUListElement>(null);
  const flight = useRef<AnimationPlaybackControls | null>(null);
  /** The row the drum is turning to, while it turns. */
  const heading = useRef<number | null>(null);
  const drag = useRef<Drag | null>(null);
  const wheelTimer = useRef<number | undefined>(undefined);
  const typed = useRef({ text: "", at: 0 });
  /** True while a gesture owns the drum (a drag, a flick coasting, a wheel): each row crossing the centre is the value. */
  const live = useRef(false);
  const emitted = useRef(rows[selected]?.value);
  const latest = useRef({ value, controlled, selected });
  useLayoutEffect(() => {
    latest.current = { value, controlled, selected };
  });
  const [grabbing, setGrabbing] = useState(false);
  // The drum's turn, in rows (a float index). The drum turns `itemAngle` per row; the crisp band is the same drum.
  const scroll = useMotionValue(selected);
  const transform = useTransform(scroll, (at) => `translateZ(${-radius}px) rotateX(${itemAngle * at}deg)`);

  /** Hides rows past the horizon. They stay in the list for screen readers; only their paint goes. */
  const cull = (at: number) => {
    for (const list of [drumRef.current, bandRef.current]) {
      if (!list) continue;
      for (const node of Array.from(list.children) as HTMLElement[]) {
        const want = Math.abs(Number(node.dataset.index) - at) > hideBeyond ? "0" : "";
        if (node.style.opacity !== want) node.style.opacity = want;
      }
    }
  };
  const nearestEnabled = (at: number) => {
    let best = -1;
    let distance = Infinity;
    rows.forEach((row, index) => {
      if (!row.disabled && Math.abs(index - at) < distance) {
        best = index;
        distance = Math.abs(index - at);
      }
    });
    return best;
  };
  function emit(index: number) {
    const row = rows[index];
    if (!row || row.disabled || row.value === emitted.current) return;
    emitted.current = row.value;
    if (!controlled) setInternal(row.value);
    onValueChange?.(row.value);
  }
  /** A controlled value the caller refused turns the drum back to the value it kept. */
  function reconcile() {
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const now = latest.current;
        if (!now.controlled || live.current || drag.current) return;
        emitted.current = rows[now.selected]?.value;
        if (Math.abs(scroll.get() - now.selected) > 0.001) glide(now.selected, 260, easeOutCubic);
      }),
    );
  }
  const stop = () => {
    flight.current?.stop();
    flight.current = null;
    heading.current = null;
  };
  /** Turns the drum to a row over `ms`, then makes it the value. */
  function glide(to: number, ms: number, ease: (p: number) => number = easeOutBack) {
    stop();
    heading.current = to;
    const done = () => {
      flight.current = null;
      heading.current = null;
      live.current = false;
      emit(to);
      reconcile();
    };
    if (reduce || ms <= 0 || Math.abs(scroll.get() - to) < 0.001) {
      scroll.jump(to);
      done();
      return;
    }
    flight.current = animate(scroll, to, { duration: ms / 1000, ease, onComplete: done });
  }
  /** Picks a row from a key or a tap: it is the value at once, and the drum turns to it. */
  function select(index: number) {
    if (index < 0 || rows[index]?.disabled) return;
    live.current = false;
    emit(index);
    glide(index, 300);
  }

  // Each row crossing the centre during a gesture is the value, so the caller sees it change as the drum turns.
  useEffect(
    () =>
      scroll.on("change", (at) => {
        cull(at);
        if (!live.current) return;
        const index = Math.round(clamp(at, 0, last));
        if (!rows[index]?.disabled) emit(index);
      }),
  );
  useLayoutEffect(() => cull(scroll.get()));
  // A value from outside (a reset, a linked field) turns the drum there, unless a gesture is mid-flight.
  useEffect(() => {
    if (live.current || drag.current) return;
    emitted.current = rows[selected]?.value;
    if (heading.current !== selected && Math.abs(scroll.get() - selected) > 0.001) glide(selected, 260, easeOutCubic);
    // Only a new selection moves the drum.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);
  useEffect(
    () => () => {
      flight.current?.stop();
      window.clearTimeout(wheelTimer.current);
    },
    [],
  );

  // Wheel and trackpad scrolling turn the drum continuously, then it snaps once they go idle. At an end, the page
  // scrolls instead. Bound natively, as React's wheel listener is passive and could not stop the page.
  useEffect(() => {
    const node = rootRef.current;
    if (!node || disabled) return;
    const onWheel = (event: WheelEvent) => {
      const delta = (event.deltaMode === 1 ? 16 : 1) * event.deltaY;
      const from = scroll.get();
      if (!delta || (from <= 0 && delta < 0) || (from >= last && delta > 0)) return;
      event.preventDefault();
      stop();
      live.current = !reduce;
      const next = clamp(from + delta * WHEEL_SENSITIVITY, 0, last);
      if (reduce) {
        select(nearestEnabled(from + Math.sign(delta)));
        return;
      }
      scroll.set(next);
      window.clearTimeout(wheelTimer.current);
      wheelTimer.current = window.setTimeout(() => glide(nearestEnabled(scroll.get()), 240), WHEEL_SETTLE_MS);
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  });

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (disabled || event.button !== 0 || !event.isPrimary || rows.length === 0) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    event.currentTarget.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
    stop();
    window.clearTimeout(wheelTimer.current);
    drag.current = { pointer: event.pointerId, y: event.clientY, from: scroll.get(), moved: false, samples: [{ t: event.timeStamp, p: scroll.get() }] };
  }
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const state = drag.current;
    if (!state || state.pointer !== event.pointerId) return;
    const dy = event.clientY - state.y;
    if (!state.moved) {
      if (Math.abs(dy) < TAP_SLOP) return;
      state.moved = true;
      live.current = true;
      setGrabbing(true);
    }
    // Past either end the drum gives, but only a third as much.
    let next = state.from - dy / itemHeight;
    if (next < 0) next *= 0.3;
    else if (next > last) next = last + (next - last) * 0.3;
    scroll.set(next);
    state.samples.push({ t: event.timeStamp, p: next });
    if (state.samples.length > 6) state.samples.shift();
  }
  function onPointerEnd(event: PointerEvent<HTMLDivElement>) {
    const state = drag.current;
    if (!state || state.pointer !== event.pointerId) return;
    drag.current = null;
    setGrabbing(false);
    if (!state.moved) {
      // A tap on a row above or below the centre turns that row to the centre.
      const rect = rootRef.current?.getBoundingClientRect();
      if (event.type !== "pointerup" || !rect) return;
      const offset = drumRowAt(event.clientY - (rect.top + rect.height / 2), radius, itemAngle);
      if (offset) select(nearestEnabled(clamp(Math.round(scroll.get()) + offset, 0, last)));
      else glide(nearestEnabled(scroll.get()), 200);
      return;
    }
    const from = scroll.get();
    if (from < 0 || from > last || reduce) {
      glide(nearestEnabled(clamp(from, 0, last)), 260, easeOutCubic);
      return;
    }
    // Where the flick coasts to: a long, bouncing settle for a hard flick, a short one for a nudge.
    const velocity = event.type === "pointerup" ? clamp(releaseVelocity(state.samples, event.timeStamp) / 1000, -MAX_VELOCITY, MAX_VELOCITY) : 0;
    const coast = ((velocity * velocity) / (2 * DECELERATION)) * Math.sign(velocity);
    const to = nearestEnabled(clamp(Math.round(from + coast), 0, last));
    glide(to, clamp(Math.sqrt(Math.abs(to - from)) * 300 + 240, 280, 1700));
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (disabled || rows.length === 0) return;
    const at = Math.round(clamp(scroll.get(), 0, last));
    const enabled = rows.map((row, index) => (row.disabled ? -1 : index)).filter((index) => index >= 0);
    if (enabled.length === 0) return;
    const after = (from: number, by: number) => {
      if (by > 0) return enabled.find((index) => index >= from + by) ?? enabled[enabled.length - 1]!;
      return [...enabled].reverse().find((index) => index <= from + by) ?? enabled[0]!;
    };
    const page = Math.max(1, visibleCount - 1);
    let next: number;
    if (event.key === "ArrowDown") next = after(at, 1);
    else if (event.key === "ArrowUp") next = after(at, -1);
    else if (event.key === "PageDown") next = after(at, page);
    else if (event.key === "PageUp") next = after(at, -page);
    else if (event.key === "Home") next = enabled[0]!;
    else if (event.key === "End") next = enabled[enabled.length - 1]!;
    else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      // Typeahead: letters typed together search from the row after this one, so "j", "j" steps January, June, July.
      const now = event.timeStamp;
      const text = now - typed.current.at > TYPEAHEAD_MS ? event.key.toLowerCase() : typed.current.text + event.key.toLowerCase();
      typed.current = { text, at: now };
      const order = [...enabled.filter((index) => index > at), ...enabled.filter((index) => index <= at)];
      const repeat = text.length > 1 && [...text].every((char) => char === text[0]);
      const found = order.find((index) => rows[index]!.label.toLowerCase().startsWith(repeat ? text[0]! : text));
      if (found === undefined) return;
      next = found;
    } else return;
    event.preventDefault();
    if (next !== at || Math.abs(scroll.get() - next) > 0.001) select(next);
  }

  const optionId = (index: number) => `${uid}-option-${index}`;
  const rowStyle = (index: number) => ({ top: -itemHeight / 2, height: itemHeight, transform: `rotateX(${-itemAngle * index}deg) translateZ(${radius}px)` });
  const drum = "absolute inset-x-0 top-1/2 m-0 h-0 list-none p-0 [transform-style:preserve-3d] will-change-transform";

  return (
    <div {...rest} ref={setOuter} data-disabled={disabled || undefined} className={`relative flex w-full min-w-0 flex-col gap-2 ${disabled ? "opacity-50" : ""} ${className}`}>
      {label && (
        <span id={labelId} className="text-label font-medium leading-5 text-ink">
          {label}
        </span>
      )}
      <div
        {...fieldSkin?.host}
        ref={rootRef}
        role="listbox"
        tabIndex={disabled ? -1 : 0}
        aria-label={label ? undefined : (ariaLabel ?? t.options)}
        aria-labelledby={label ? labelId : undefined}
        aria-activedescendant={rows.length ? optionId(selected) : undefined}
        aria-disabled={disabled || undefined}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onLostPointerCapture={onPointerEnd}
        className={`relative touch-none select-none overflow-hidden rounded-panel bg-panel shadow-control outline-none [-webkit-tap-highlight-color:transparent] [mask-image:linear-gradient(to_bottom,transparent,var(--kiln-ink)_22%,var(--kiln-ink)_78%,transparent)] focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page ${
          disabled ? "cursor-not-allowed" : grabbing ? "cursor-grabbing" : "cursor-grab"
        }`}
        style={{ height, perspective: 1000 }}
      >
        {fieldSkin?.layer}
        {/* The drum of dimmed rows. Its rows are the listbox's options; rows past the horizon only lose their paint. */}
        <motion.ul ref={drumRef} role="presentation" className={drum} style={{ transform }}>
          {rows.map((row, index) => (
            <li
              key={row.value}
              id={optionId(index)}
              role="option"
              aria-selected={index === selected}
              aria-disabled={row.disabled || undefined}
              data-index={index}
              className={`absolute inset-x-0 flex items-center justify-center overflow-hidden whitespace-nowrap px-3 text-body-lg font-medium text-ink-muted [backface-visibility:hidden] ${row.disabled ? "line-through decoration-ink-faint" : ""}`}
              style={rowStyle(index)}
            >
              {row.label}
            </li>
          ))}
        </motion.ul>
        {/* The centre band: the same drum clipped to one row and drawn crisp. Its own perspective, centred on the
            window's middle, matches the drum's, so the two copies line up exactly. */}
        <div aria-hidden className="pointer-events-none absolute inset-x-1.5 top-1/2 z-10 -translate-y-1/2 overflow-hidden rounded-control bg-tint" style={{ height: itemHeight, perspective: 1000 }}>
          <motion.ul ref={bandRef} className={drum} style={{ transform }}>
            {rows.map((row, index) => (
              <li
                key={row.value}
                data-index={index}
                className={`absolute inset-x-0 flex items-center justify-center overflow-hidden whitespace-nowrap px-3 text-body-lg font-medium text-ink [backface-visibility:hidden] ${row.disabled ? "line-through decoration-ink-faint" : ""}`}
                style={rowStyle(index)}
              >
                {row.label}
              </li>
            ))}
          </motion.ul>
        </div>
      </div>
      <FormValue name={name} value={rows[selected]?.value ?? null} form={form} disabled={disabled} />
    </div>
  );
}
