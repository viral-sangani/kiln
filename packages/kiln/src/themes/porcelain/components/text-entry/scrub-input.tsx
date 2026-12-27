/*!
 * Kiln · Porcelain · Scrub input
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/scrub-input/scrub-input.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities instead of the CSS module, Kiln's motion tokens and reduced-motion hook, `ref` as a
 * prop, the value and unit pairs, Home, End, Page Up and Page Down on the spinbutton, a 28 px unit button, and the stand-in
 * cursor of a locked pointer mounted with useLayerHost.
 */
"use client";

import {
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type ComponentProps,
  type FocusEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, animate, motion, useMotionValue, useTransform, type Transition } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, springs } from "../../../../core/motion.js";
import { useLayerHost } from "../../../../core/layer.js";
import { fillLabel } from "../../../../core/controls.js";

export type ScrubInputSource = "scrub" | "type" | "key" | "reset";
export type ScrubInputSize = "sm" | "md";

export interface ScrubInputChangeDetails {
  /** What made the change: a drag on the label, typed text, a key, or a double click on the label. */
  source: ScrubInputSource;
  /** The unit in effect after the change, e.g. "px". */
  unit: string;
}

/**
 * A compact number field for inspectors and property panels. Drag the label sideways to scrub the value (the pointer locks
 * where the browser allows it, so a long drag never runs out of screen), or click in and type. Typed text may be arithmetic
 * such as `12*2` or `(100-24)/2`, and may carry a unit from `units`, such as `50%`. Shift moves ten times coarser and Alt ten
 * times finer. At `min` and `max` the field strains past the limit and springs back. It stays a spinbutton: the arrows step,
 * Page Up and Page Down take coarse steps, Home and End jump to the limits, Enter commits, Escape restores the last value,
 * and a double click on the label restores `resetValue`.
 */
/** Every word ScrubInput writes itself. `{unit}` and `{value}` are filled in. */
export interface ScrubInputLabels {
  /** "Unit: {unit}. Change unit": the unit button, when there are several units. */
  changeUnit: string;
  /** "{value} {unit}": the value as screen readers hear it, with a unit. */
  valueWithUnit: string;
  /** "percent": how screen readers hear %. */
  percent: string;
  /** "degrees": how screen readers hear deg and °. */
  degrees: string;
}

const DEFAULT_LABELS: ScrubInputLabels = {
  changeUnit: "Unit: {unit}. Change unit",
  valueWithUnit: "{value} {unit}",
  percent: "percent",
  degrees: "degrees",
};

export interface ScrubInputProps
  extends Omit<ComponentProps<"input">, "value" | "defaultValue" | "onChange" | "type" | "size" | "min" | "max" | "step" | "prefix"> {
  /** The drag handle before the number: a short word such as "W", or a 16 px icon. With an icon, give the field an `aria-label`. */
  label: ReactNode;
  /** The number, e.g. 240. */
  value?: number;
  /** The starting number when uncontrolled, e.g. 0. */
  defaultValue?: number;
  /** Every change, including each step of a drag, e.g. (n, { source }) => setWidth(n). */
  onValueChange?: (value: number, details: ScrubInputChangeDetails) => void;
  /** Once a change settles (a drag ends, Enter or blur commits typing, a key steps), e.g. to save it. */
  onValueCommit?: (value: number, details: ScrubInputChangeDetails) => void;
  /** Lowest value, e.g. 0. */
  min?: number;
  /** Highest value, e.g. 100. */
  max?: number;
  /** One arrow press, or one step of a drag, e.g. 1. */
  step?: number;
  /** The step with Alt held, e.g. 0.1. Defaults to a tenth of `step`. */
  fineStep?: number;
  /** The step with Shift held, and for Page Up and Page Down, e.g. 10. Defaults to ten times `step`. */
  coarseStep?: number;
  /** Decimal places kept, e.g. 2. Defaults to the precision of `fineStep`. */
  precision?: number;
  /** Pointer travel in px for one step of a drag, e.g. 4 for slower scrubbing. */
  pixelsPerStep?: number;
  /** Wrap from `max` round to `min`, as an angle does, e.g. with min 0 and max 360. Needs both limits. */
  wrap?: boolean;
  /** The unit after the number, e.g. "px". With more than one of `units` it is a button that cycles them. */
  unit?: string;
  /** The starting unit when uncontrolled, e.g. "px". */
  defaultUnit?: string;
  /** Units the field accepts and cycles, e.g. ["px", "%", "rem"]. Typing "50%" switches to %. */
  units?: readonly string[];
  /** Called when the unit changes, e.g. setUnit. */
  onUnitChange?: (unit: string) => void;
  /** Where a double click on the label returns to, e.g. 0. */
  resetValue?: number;
  /** A quiet fill for where the value sits between `min` and `max`. On by default when both are set. */
  track?: boolean;
  /** 32 px (sm) or 36 px (md) tall. */
  size?: ScrubInputSize;
  /** Lock the pointer during a drag where the browser allows it. On by default. */
  pointerLock?: boolean;
  /** Every word the field writes itself, e.g. `{ changeUnit: "Unité : {unit}. Changer d’unité", percent: "pour cent" }`. */
  labels?: Partial<ScrubInputLabels>;
  /** Classes for the wrapper. */
  className?: string;
}

/** Movement before a press on the label becomes a drag, the most pixels the field strains past a limit, and the stored overshoot. */
const SLOP = 3;
const STRAIN = 12;
const OVERSHOOT_CAP = 90;
const settle: Transition = springs.glide;
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

const SIZES: Record<ScrubInputSize, { root: string; shell: string }> = {
  sm: { root: "h-8 text-label", shell: "rounded-control-sm" },
  md: { root: "h-9 text-body", shell: "rounded-control" },
};

const decimalsOf = (value: number) => {
  const text = String(value);
  if (text.includes("e-")) return Number(text.split("e-")[1]);
  return (text.split(".")[1] ?? "").length;
};
const roundTo = (value: number, places: number) => {
  const f = 10 ** places;
  return Math.round(value * f) / f;
};
/** Resistance past a limit: each extra pixel gives less, and the strain never passes `limit`. */
const rubber = (distance: number, limit = STRAIN) => Math.sign(distance) * (1 - 1 / ((Math.abs(distance) * 0.55) / limit + 1)) * limit;
const format = (value: number, places: number) => String(roundTo(value, places)).replace(/^-0$/, "0");
const spokenUnit = (unit: string, words: ScrubInputLabels) => (unit === "%" ? words.percent : unit === "deg" || unit === "°" ? words.degrees : unit);

/**
 * Evaluates + - * / and parentheses over numbers that may carry one of `units`, e.g. "12*2", "(100-24)/2" or "50%".
 * Returns the value and the unit it named, or null for anything else (an unknown unit too).
 */
export function scrubInputEvaluate(text: string, units: readonly string[]): { value: number; unit?: string } | null {
  const source = text
    .trim()
    .replace(/,/g, ".")
    .replace(/[×x](?=\s*[\d(.])/gi, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-");
  if (!source) return null;
  const tokens = source.match(/\d*\.?\d+(?:e[+-]?\d+)?|[a-z%°]+|[-+*/()]|\S/gi);
  if (!tokens) return null;
  const list = tokens;
  let index = 0;
  let unit: string | undefined;
  let bad = false;
  const known = units.map((entry) => entry.toLowerCase());
  const peek = () => list[index];
  function primary(): number {
    const token = list[index++];
    if (token === "(") {
      const inner = sum();
      if (list[index++] !== ")") bad = true;
      return inner;
    }
    if (token === "-") return -primary();
    if (token === "+") return primary();
    if (token === undefined || !/^\d*\.?\d+/.test(token)) {
      bad = true;
      return 0;
    }
    const number = Number(token);
    const next = peek();
    if (next && /^[a-z%°]+$/i.test(next)) {
      index++;
      const word = next.toLowerCase();
      const alias = word === "°" ? "deg" : word === "deg" ? "°" : word;
      const found = known.includes(word) ? known.indexOf(word) : known.indexOf(alias);
      if (found < 0) bad = true;
      else unit = units[found];
    }
    return number;
  }
  function product(): number {
    let left = primary();
    while (peek() === "*" || peek() === "/") {
      const op = list[index++];
      const right = primary();
      left = op === "*" ? left * right : left / right;
    }
    return left;
  }
  function sum(): number {
    let left = product();
    while (peek() === "+" || peek() === "-") {
      const op = list[index++];
      const right = product();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }
  const value = sum();
  if (bad || index !== list.length || !Number.isFinite(value)) return null;
  return { value, unit };
}

type Drag = { id: number; lastX: number; travel: number; raw: number; start: number; moved: boolean; locked: boolean; mouse: boolean };

export function ScrubInput({
  label,
  value,
  defaultValue = 0,
  onValueChange,
  onValueCommit,
  min = -Infinity,
  max = Infinity,
  step = 1,
  fineStep,
  coarseStep,
  precision,
  pixelsPerStep = 2,
  wrap = false,
  unit: unitProp,
  defaultUnit,
  units,
  onUnitChange,
  resetValue,
  track,
  size = "md",
  pointerLock = true,
  labels,
  className = "",
  disabled,
  id: idProp,
  onFocus,
  onBlur,
  onKeyDown,
  ref,
  ...rest
}: ScrubInputProps) {
  const words = { ...DEFAULT_LABELS, ...labels };
  const uid = useId();
  const id = idProp ?? `${uid}-input`;
  const reduce = useReduceMotion();
  const inputRef = useRef<HTMLInputElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLLabelElement>(null);
  useImperativeHandle(ref, () => inputRef.current as HTMLInputElement, []);

  const fine = fineStep ?? step / 10;
  const coarse = coarseStep ?? step * 10;
  const places = precision ?? Math.max(decimalsOf(step), decimalsOf(fine));
  const canWrap = wrap && Number.isFinite(min) && Number.isFinite(max) && max > min;
  const showTrack = (track ?? true) && Number.isFinite(min) && Number.isFinite(max) && max > min;

  const [inner, setInner] = useState(defaultValue);
  const current = value ?? inner;
  const [innerUnit, setInnerUnit] = useState(defaultUnit ?? unitProp ?? units?.[0] ?? "");
  const unit = unitProp ?? innerUnit;
  const unitList = units ?? (unit ? [unit] : []);
  // The text being typed; null while the field shows the number.
  const [draft, setDraft] = useState<string | null>(null);
  const [scrubbing, setScrubbing] = useState<null | { locked: boolean }>(null);
  const [modifier, setModifier] = useState<"fine" | "coarse" | null>(null);
  const [invalid, setInvalid] = useState(false);
  const host = useLayerHost(handleRef, !!scrubbing?.locked);

  // The latest value and unit, for handlers that run between renders (a drag fires many moves per frame).
  const latest = useRef({ current, unit });
  useEffect(() => {
    latest.current = { current, unit };
  }, [current, unit]);
  const drag = useRef<Drag | null>(null);
  const suppressClick = useRef(false);
  const invalidTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(invalidTimer.current), []);

  // Strain past a limit in px: positive past max, negative past min. It stretches the shell and leans the number.
  const strain = useMotionValue(0);
  const shellWidth = useMotionValue(160);
  const shellScale = useTransform(() => 1 + Math.abs(strain.get()) / Math.max(1, shellWidth.get()));
  const shellOrigin = useTransform(strain, (s) => (s >= 0 ? 0 : 1));
  const lean = useTransform(strain, (s) => s * 0.5);
  const fraction = showTrack ? Math.min(1, Math.max(0, (current - min) / (max - min))) : 0;
  const fill = useMotionValue(fraction);
  const cursorX = useMotionValue(0);
  const cursorY = useMotionValue(0);

  useEffect(() => {
    const node = shellRef.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => shellWidth.set(node.offsetWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, [shellWidth]);

  // The fill follows a drag one to one and glides to typed or stepped values.
  useEffect(() => {
    if (reduce || drag.current?.moved) {
      fill.jump(fraction);
      return;
    }
    const controls = animate(fill, fraction, springs.glide);
    return () => controls.stop();
  }, [fill, fraction, reduce]);

  const emit = useCallback(
    (next: number, source: ScrubInputSource, commit: boolean, nextUnit = latest.current.unit) => {
      if (next !== latest.current.current) {
        latest.current = { current: next, unit: nextUnit };
        if (value === undefined) setInner(next);
        onValueChange?.(next, { source, unit: nextUnit });
      }
      if (commit) onValueCommit?.(next, { source, unit: nextUnit });
    },
    [onValueChange, onValueCommit, value],
  );

  const constrain = (next: number) => {
    const rounded = roundTo(next, places);
    if (canWrap) {
      const span = max - min;
      return roundTo(((((rounded - min) % span) + span) % span) + min, places);
    }
    return Math.min(max, Math.max(min, rounded));
  };

  /** A kick on the strain: the field leans toward the push and springs home. */
  const bump = (direction: number) => {
    if (reduce) return;
    animate(strain, 0, { ...settle, velocity: direction * 260 });
  };

  const flagInvalid = () => {
    setInvalid(true);
    clearTimeout(invalidTimer.current);
    invalidTimer.current = setTimeout(() => setInvalid(false), 900);
    bump(-1);
  };

  const setUnit = (next: string) => {
    if (unitProp === undefined) setInnerUnit(next);
    onUnitChange?.(next);
    latest.current = { ...latest.current, unit: next };
  };

  /** Typed text becomes the value; text that is not a number or a sum shakes the field and keeps the old value. */
  const commitDraft = (text: string | null = draft) => {
    setDraft(null);
    if (text === null || text.trim() === format(latest.current.current, places)) return true;
    const parsed = scrubInputEvaluate(text, unitList);
    if (!parsed) {
      flagInvalid();
      return false;
    }
    let nextUnit = latest.current.unit;
    if (parsed.unit && parsed.unit !== nextUnit) {
      nextUnit = parsed.unit;
      setUnit(nextUnit);
    }
    if (!canWrap && (parsed.value > max || parsed.value < min)) bump(parsed.value > max ? 1 : -1);
    emit(constrain(parsed.value), "type", true, nextUnit);
    return true;
  };

  const stepBy = (direction: 1 | -1, kind: "fine" | "coarse" | null) => {
    const amount = kind === "coarse" ? coarse : kind === "fine" ? fine : step;
    const base = latest.current.current;
    if (!canWrap && ((direction > 0 && base >= max) || (direction < 0 && base <= min))) {
      bump(direction);
      return;
    }
    // Coarse steps land on the coarse grid, so 13 goes to 20, not 23.
    const next =
      kind === "coarse"
        ? (direction > 0 ? Math.floor(base / amount + 1e-9) + 1 : Math.ceil(base / amount - 1e-9) - 1) * amount
        : base + direction * amount;
    emit(constrain(next), "key", true);
  };

  /* ---- Scrubbing ---- */

  const endScrub = useCallback(
    (cancel: boolean) => {
      const state = drag.current;
      drag.current = null;
      if (!state) return;
      document.documentElement.style.removeProperty("cursor");
      if (document.pointerLockElement === handleRef.current) document.exitPointerLock?.();
      setScrubbing(null);
      setModifier(null);
      if (!state.moved) return;
      suppressClick.current = true;
      if (cancel) emit(state.start, "scrub", true);
      else onValueCommit?.(latest.current.current, { source: "scrub", unit: latest.current.unit });
      if (reduce) strain.jump(0);
      else animate(strain, 0, settle);
    },
    [emit, onValueCommit, reduce, strain],
  );

  // While scrubbing, Escape puts the value back, and Shift or Alt changes the step on the fly.
  useEffect(() => {
    if (!scrubbing) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        endScrub(true);
        return;
      }
      if (event.key === "Shift" || event.key === "Alt") setModifier(event.shiftKey ? "coarse" : event.altKey ? "fine" : null);
    };
    const onLock = () => {
      if (drag.current?.locked && document.pointerLockElement !== handleRef.current) endScrub(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    document.addEventListener("pointerlockchange", onLock);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      document.removeEventListener("pointerlockchange", onLock);
    };
  }, [endScrub, scrubbing]);

  useEffect(
    () => () => {
      document.documentElement.style.removeProperty("cursor");
    },
    [],
  );

  const onHandleDown = (event: ReactPointerEvent<HTMLLabelElement>) => {
    if (disabled || drag.current || (event.pointerType === "mouse" && event.button !== 0)) return;
    event.preventDefault();
    if (draft !== null) commitDraft();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const now = latest.current.current;
    drag.current = { id: event.pointerId, lastX: event.clientX, travel: 0, raw: now, start: now, moved: false, locked: false, mouse: event.pointerType === "mouse" };
    cursorX.jump(event.clientX);
    cursorY.jump(event.clientY);
  };

  const onHandleMove = (event: ReactPointerEvent<HTMLLabelElement>) => {
    const state = drag.current;
    if (!state || event.pointerId !== state.id) return;
    const locked = document.pointerLockElement === handleRef.current;
    const dx = locked ? event.movementX : event.clientX - state.lastX;
    state.lastX = event.clientX;
    state.travel += dx;
    if (!state.moved) {
      if (Math.abs(state.travel) < SLOP) return;
      state.moved = true;
      inputRef.current?.blur();
      document.documentElement.style.cursor = "ew-resize";
      if (pointerLock && state.mouse && handleRef.current?.requestPointerLock) {
        try {
          const request = handleRef.current.requestPointerLock() as unknown;
          if (request instanceof Promise) request.catch(() => {});
        } catch {
          // Pointer lock is optional.
        }
      }
      setScrubbing({ locked: false });
    }
    if (locked && !state.locked) {
      state.locked = true;
      setScrubbing({ locked: true });
    }

    // A stand-in cursor replaces the locked pointer and wraps at the window's edges, as long scrubs do in design tools.
    if (locked) {
      const width = window.innerWidth;
      cursorX.jump((((cursorX.get() + dx) % width) + width) % width);
    } else {
      cursorX.jump(event.clientX);
      cursorY.jump(event.clientY);
    }

    const mode = event.shiftKey ? "coarse" : event.altKey ? "fine" : null;
    const amount = mode === "coarse" ? coarse : mode === "fine" ? fine : step;
    if (mode !== modifier) setModifier(mode);
    state.raw += (dx / pixelsPerStep) * amount;

    if (!canWrap) {
      const perPx = amount / pixelsPerStep;
      const over = state.raw > max ? (state.raw - max) / perPx : state.raw < min ? (state.raw - min) / perPx : 0;
      // Cap the stored overshoot, so turning back starts moving the value again after a short relax, not a long walk.
      if (Math.abs(over) > OVERSHOOT_CAP) state.raw = (over > 0 ? max : min) + Math.sign(over) * OVERSHOOT_CAP * perPx;
      strain.jump(reduce ? 0 : rubber(Math.max(-OVERSHOOT_CAP, Math.min(OVERSHOOT_CAP, over))));
    }
    const next = constrain(Math.round(state.raw / amount) * amount);
    if (next !== latest.current.current) emit(next, "scrub", false);
  };

  const onHandleUp = (event: ReactPointerEvent<HTMLLabelElement>) => {
    if (drag.current && event.pointerId === drag.current.id) endScrub(false);
  };

  const onHandleClick = (event: ReactMouseEvent<HTMLLabelElement>) => {
    event.preventDefault();
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    if (disabled) return;
    inputRef.current?.focus();
    inputRef.current?.select();
  };

  const onHandleDoubleClick = () => {
    if (disabled || resetValue === undefined) return;
    emit(constrain(resetValue), "reset", true);
  };

  /* ---- Typing and keys ---- */

  const reselect = () => requestAnimationFrame(() => inputRef.current?.select());

  const onInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    const k = event.key;
    if (k === "ArrowUp" || k === "ArrowDown" || k === "PageUp" || k === "PageDown") {
      event.preventDefault();
      if (draft !== null && !commitDraft()) return;
      const page = k === "PageUp" || k === "PageDown";
      stepBy(k === "ArrowUp" || k === "PageUp" ? 1 : -1, page || event.shiftKey ? "coarse" : event.altKey ? "fine" : null);
      reselect();
    } else if ((k === "Home" && Number.isFinite(min)) || (k === "End" && Number.isFinite(max))) {
      event.preventDefault();
      setDraft(null);
      emit(k === "Home" ? min : max, "key", true);
      reselect();
    } else if (k === "Enter") {
      event.preventDefault();
      commitDraft();
      reselect();
    } else if (k === "Escape" && draft !== null) {
      event.preventDefault();
      event.stopPropagation();
      setDraft(null);
      reselect();
    }
  };

  const onInputFocus = (event: FocusEvent<HTMLInputElement>) => {
    onFocus?.(event);
    event.currentTarget.select();
  };
  const onInputBlur = (event: FocusEvent<HTMLInputElement>) => {
    onBlur?.(event);
    commitDraft();
  };

  const cycleUnit = () => {
    if (unitList.length < 2) return;
    setUnit(unitList[(unitList.indexOf(unit) + 1) % unitList.length]);
  };

  const s = SIZES[size];
  const text = draft ?? format(current, places);
  const valueText = unit ? fillLabel(words.valueWithUnit, { value: format(current, places), unit: spokenUnit(unit, words) }) : format(current, places);
  const multiplier = modifier === "coarse" ? `×${format(coarse / step, 2)}` : modifier === "fine" ? `×${format(fine / step, 3)}` : null;
  const pop = reduce ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.96 };
  const quick = { duration: durations.instant };

  return (
    <div
      data-scrubbing={scrubbing ? "" : undefined}
      className={`group relative isolate grid w-full min-w-0 grid-cols-[auto_minmax(0,1fr)] items-stretch text-ink ${s.root} ${disabled ? "opacity-50" : ""} ${className}`}
    >
      {/* The shell is its own layer behind the row, so it can strain past a limit without stretching the text. */}
      <motion.div
        ref={shellRef}
        aria-hidden
        style={{ scaleX: shellScale, originX: shellOrigin }}
        className={`absolute inset-0 -z-10 overflow-hidden bg-inset transition-[background-color,box-shadow] duration-150 group-focus-within:bg-panel group-has-[input:focus-visible]:ring-2 group-has-[input:focus-visible]:ring-offset-2 group-has-[input:focus-visible]:ring-offset-page ${s.shell} ${
          invalid
            ? "shadow-[0_0_0_1px_var(--kiln-critical)] group-has-[input:focus-visible]:ring-critical"
            : `group-focus-within:shadow-control group-data-[scrubbing]:shadow-control group-has-[input:focus-visible]:ring-signal ${disabled ? "" : "group-hover:shadow-control"}`
        }`}
      >
        {showTrack && <motion.span style={{ scaleX: fill }} className="pointer-events-none absolute inset-0 origin-left bg-ink/5 group-data-[scrubbing]:bg-ink/10" />}
      </motion.div>

      {/* The label is the grab area: a drag scrubs, a click focuses the number, a double click resets. */}
      <label
        ref={handleRef}
        htmlFor={id}
        onPointerDown={onHandleDown}
        onPointerMove={onHandleMove}
        onPointerUp={onHandleUp}
        onPointerCancel={onHandleUp}
        onClick={onHandleClick}
        onDoubleClick={onHandleDoubleClick}
        className={`flex min-w-7 touch-pan-y select-none items-center justify-center ps-2.5 pe-1 font-medium text-ink-muted transition-colors duration-150 group-data-[scrubbing]:text-ink [&_svg]:size-4 [&_svg]:shrink-0 ${
          disabled ? "cursor-not-allowed" : "cursor-ew-resize hover:text-ink"
        }`}
      >
        {label}
      </label>

      <motion.div style={{ x: lean }} className="flex min-w-0 items-center gap-0.5 pe-1">
        <input
          {...rest}
          ref={inputRef}
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          spellCheck={false}
          role="spinbutton"
          aria-valuenow={current}
          aria-valuemin={Number.isFinite(min) ? min : undefined}
          aria-valuemax={Number.isFinite(max) ? max : undefined}
          aria-valuetext={valueText}
          aria-invalid={invalid || undefined}
          disabled={disabled}
          value={text}
          onChange={(event) => setDraft(event.target.value)}
          onFocus={onInputFocus}
          onBlur={onInputBlur}
          onKeyDown={onInputKeyDown}
          className="h-full w-full min-w-0 flex-1 truncate bg-transparent ps-1 tabular-nums text-ink outline-none selection:bg-signal-wash disabled:cursor-not-allowed"
        />
        {unit &&
          (unitList.length > 1 ? (
            <button
              type="button"
              disabled={disabled}
              onClick={cycleUnit}
              aria-label={fillLabel(words.changeUnit, { unit })}
              className={`relative grid h-7 min-w-7 shrink-0 place-items-center overflow-hidden rounded-control-xs px-1 text-caption text-ink-muted transition-colors duration-150 hover:bg-tint hover:text-ink disabled:cursor-not-allowed ${ring}`}
            >
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={unit}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduce ? { opacity: 0, transition: quick } : { opacity: 0, y: -6, transition: quick }}
                  transition={reduce ? quick : springs.snap}
                  className="block"
                >
                  {unit}
                </motion.span>
              </AnimatePresence>
            </button>
          ) : (
            <span aria-hidden className="shrink-0 px-1.5 text-caption text-ink-muted">
              {unit}
            </span>
          ))}
      </motion.div>

      {/* Shift or Alt during a drag: the multiplier rides above the field. */}
      <AnimatePresence>
        {multiplier && !scrubbing?.locked && (
          <motion.span
            key="multiplier"
            aria-hidden
            initial={pop}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, transition: quick }}
            transition={reduce ? quick : springs.snap}
            className="pointer-events-none absolute bottom-[calc(100%+6px)] start-1.5 z-10 rounded-full bg-contrast px-2 text-caption leading-5 tabular-nums text-on-contrast"
          >
            {multiplier}
          </motion.span>
        )}
      </AnimatePresence>

      {scrubbing?.locked &&
        host.root &&
        createPortal(
          <motion.div
            aria-hidden
            style={{ x: cursorX, y: cursorY }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={quick}
            className={`pointer-events-none fixed left-0 top-0 z-[2147483647] -ml-[13px] -mt-2 flex items-center gap-1 ${host.dark ? "dark" : ""}`}
          >
            <svg width="26" height="16" viewBox="0 0 26 16" className="block fill-contrast stroke-on-contrast" strokeWidth="1.4" strokeLinejoin="round">
              <path d="M1.5 8 L7.5 2.5 V6 H18.5 V2.5 L24.5 8 L18.5 13.5 V10 H7.5 V13.5 Z" />
            </svg>
            {multiplier && <span className="rounded-full bg-contrast px-1.5 text-caption leading-4 tabular-nums text-on-contrast">{multiplier}</span>}
          </motion.div>,
          host.root,
        )}
    </div>
  );
}
