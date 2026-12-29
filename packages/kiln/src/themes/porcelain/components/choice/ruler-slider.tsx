/*!
 * Kiln · Porcelain · Ruler slider
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/ruler-slider/ruler-slider.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/range-slider-ruler.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: tokens and utilities instead of the CSS module; Kiln's API (native props, `aria-label` when there
 * is no visible label, the caller's className last); beUI's end stop, so a range the step does not divide still
 * reaches its maximum, with a tick and a label of its own; tick labels without the readout's unit (`formatTick`);
 * ticks drawn in currentColor at 3:1; Slider's rolling digits, the shared reduced-motion hook, motion tokens and helpers.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { animate, motion, useMotionValue, useTransform, type AnimationPlaybackControls } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { clamp, decimalsOf, fillLabel, rubberBand } from "../../../../core/controls.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { FormValue, useFieldsetDisabled, useFormReset } from "../../../../core/form-fields.js";
import { RollingDigits, physicalSpring, releaseVelocity, snapToStep, stepFrom, type SliderSample } from "../../../../core/sliders.js";

export interface RulerSliderProps extends Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "children"> {
  /** The visible label above the readout, e.g. "Weight". It also names the control. */
  label?: ReactNode;
  /** The value under the needle, when you control it, e.g. 72.5. */
  value?: number;
  /** The starting value when uncontrolled, e.g. 70. */
  defaultValue?: number;
  /** Called as each tick passes the needle: while dragging, while the tape coasts after a flick, and for keys. */
  onValueChange?: (value: number) => void;
  /** Called once the tape comes to rest after a drag, a flick, a tap or a key: for work too heavy for every tick. */
  onValueCommit?: (value: number) => void;
  /** The lowest value (default 0). */
  min?: number;
  /** The highest value (default 100). It is always reachable, even when `step` does not divide the range. */
  max?: number;
  /** The value of one small tick (default 1), e.g. 0.5 for half kilos. The tape always rests on a tick. */
  step?: number;
  /** How far Page Up, Page Down and Shift with an arrow move. Defaults to one labelled tick. */
  largeStep?: number;
  /** Small ticks from one labelled tick to the next (default 10). */
  majorEvery?: number;
  /** Pixels between small ticks (default 10). Wider spacing gives finer control. */
  spacing?: number;
  /** Turns the value into the readout and the spoken value, e.g. `(v) => v.toFixed(1)`. */
  format?: (value: number) => string;
  /** Turns a labelled tick's value into its label (default: the number, with only the decimals the labels need). */
  formatTick?: (value: number) => string;
  /** BCP 47 locale for the readout and the tick labels, e.g. "de-DE" for 2,5. Default "en-US". Ignored with `format`. */
  locale?: string;
  /** The unit after the readout, also spoken with the value, e.g. "kg" or "cm". */
  unit?: string;
  /** Posts the value under this name. A disabled ruler posts nothing. */
  name?: string;
  /** The id of the form to post with, when the ruler sits outside it. */
  form?: string;
  /** Greys the ruler out and ignores input. */
  disabled?: boolean;
  /** Names the ruler when there is no visible label, e.g. "Height". */
  "aria-label"?: string;
  /** The words it writes itself, to translate them, e.g. `{ value: "Wert" }`. */
  labels?: Partial<RulerSliderLabels>;
}

/** Every word Ruler slider writes itself. */
export interface RulerSliderLabels {
  /** Names the ruler with no label or `aria-label`: "Value". */
  value: string;
  /** The value read out with a `unit`: "{value} {unit}". */
  withUnit: string;
}

const DEFAULT_LABELS: RulerSliderLabels = {
  value: "Value",
  withUnit: "{value} {unit}",
};

type Drag = { pointer: number; x: number; from: number; moved: boolean; samples: SliderSample[] };

/** Keys and taps glide on this; a value from outside does too. */
const glideSpring = physicalSpring(0.26);
/** Past an end the band pulls the tape home with a touch of overshoot. */
const homeSpring = physicalSpring(0.5, 0.1);
/** Pixels the tape may be pulled past either end, and how far a press may wander before it counts as a drag. */
const STRETCH = 44;
const TAP_SLOP = 4;
/** Flick momentum: a scroll-like throw (about half a second of travel) that eases onto a tick. */
const POWER = 0.42;
const TIME_CONSTANT = 260;
/** A tick: one pixel of currentColor, repeated every `background-size`. */
const TICKS = "absolute inset-x-0 top-0 bg-[image:linear-gradient(to_right,currentColor_0_1px,transparent_1px)] bg-repeat-x";

/**
 * A precise value picked on a tape measure: a ruler of ticks slides under a fixed needle. Drag it one to one, flick it
 * and it coasts onto a tick, pull it past an end and it rubber-bands back, or tap a tick to glide it to the needle. The
 * readout's digits roll as the tape passes. Arrows step one tick, Shift with an arrow and Page keys one labelled tick,
 * Home and End go to the ends, and sideways trackpad scrolling moves the tape. For weights, heights, doses and tips.
 */
export function RulerSlider({
  label,
  value,
  defaultValue,
  onValueChange,
  onValueCommit,
  min = 0,
  max = 100,
  step: stepProp = 1,
  largeStep,
  majorEvery: majorProp = 10,
  spacing = 10,
  format,
  formatTick,
  locale = "en-US",
  unit,
  name,
  form,
  disabled: disabledProp = false,
  "aria-label": ariaLabel,
  labels,
  className = "",
  ref,
  ...rest
}: RulerSliderProps) {
  const fieldSkin = useSkin("field", "control");
  const t = { ...DEFAULT_LABELS, ...labels };
  const reduce = useReduceMotion();
  const labelId = useId();
  const step = stepProp > 0 ? stepProp : 1;
  const top = max > min ? max : min;
  const majorEvery = Math.max(1, Math.round(majorProp));
  const decimals = Math.max(decimalsOf(step), decimalsOf(min));
  const perUnit = spacing / step;
  const snap = (input: number) => snapToStep(input, min, top, step);
  const [internal, setInternal] = useState(() => snap(defaultValue ?? min));
  const rootRef = useRef<HTMLDivElement>(null);
  const disabled = useFieldsetDisabled(rootRef) || disabledProp;
  const setRoot = useMergedRefs(rootRef, ref);
  useFormReset(rootRef, () => setInternal(snap(defaultValue ?? min)), form);
  const current = value === undefined ? internal : snap(value);
  const formatValue = format ?? ((input: number) => input.toLocaleString(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }));
  const large = largeStep ?? step * majorEvery;

  const viewportRef = useRef<HTMLDivElement>(null);
  const latest = useRef(current);
  const drag = useRef<Drag | null>(null);
  const flight = useRef<AnimationPlaybackControls | null>(null);
  const coasting = useRef(false);
  const wheelTimer = useRef<number | undefined>(undefined);
  const [dragging, setDragging] = useState(false);
  // `pos` is the value under the needle as a float; the tape is drawn from it, and ticks commit as they pass the needle.
  const pos = useMotionValue(current);
  const x = useTransform(pos, (at) => -(at - min) * perUnit);

  const emit = (next: number) => {
    if (latest.current === next) return;
    latest.current = next;
    if (value === undefined) setInternal(next);
    onValueChange?.(next);
  };
  const stop = () => {
    flight.current?.stop();
    flight.current = null;
    coasting.current = false;
  };
  /** Lands the tape on a value. Keys and taps glide on a spring that keeps any speed already in the tape. */
  function glideTo(next: number, commit = true) {
    stop();
    emit(next);
    if (reduce) pos.jump(next);
    else flight.current = animate(pos, next, { ...glideSpring, velocity: pos.getVelocity(), restDelta: step / 200, restSpeed: step / 20 });
    if (commit) onValueCommit?.(next);
  }

  // A value from outside (a reset, a linked field) moves the tape there. Values this ruler emitted are already under the needle.
  useLayoutEffect(() => {
    if (current === latest.current) return;
    latest.current = current;
    stop();
    if (reduce) pos.jump(current);
    else flight.current = animate(pos, current, glideSpring);
  });
  // While the tape coasts after a flick, every tick it brings under the needle is the new value, so the readout rolls with it.
  useEffect(() =>
    pos.on("change", (at) => {
      if (coasting.current && !drag.current) emit(snap(at));
    }),
  );
  useEffect(
    () => () => {
      flight.current?.stop();
      window.clearTimeout(wheelTimer.current);
    },
    [],
  );

  // Sideways trackpad scrolling moves the tape; vertical scrolling is left to the page. Bound natively, as React's
  // wheel listener is passive and could not stop the page from scrolling sideways too.
  useEffect(() => {
    const node = viewportRef.current;
    if (!node || disabled) return;
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      stop();
      const next = clamp(pos.get() + event.deltaX / perUnit, min, top);
      pos.set(next);
      emit(snap(next));
      window.clearTimeout(wheelTimer.current);
      wheelTimer.current = window.setTimeout(() => glideTo(snap(pos.get())), 120);
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  });

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (disabled || event.button !== 0 || !event.isPrimary) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    event.currentTarget.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
    // Grabbing a coasting tape catches it where it is, like a finger on a spinning wheel.
    stop();
    drag.current = { pointer: event.pointerId, x: event.clientX, from: pos.get(), moved: false, samples: [{ t: event.timeStamp, p: pos.get() }] };
  }
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const state = drag.current;
    if (!state || state.pointer !== event.pointerId) return;
    const dx = event.clientX - state.x;
    if (!state.moved) {
      if (Math.abs(dx) < TAP_SLOP) return;
      state.moved = true;
      setDragging(true);
    }
    const raw = state.from - dx / perUnit;
    const edge = clamp(raw, min, top);
    const placed = reduce ? edge : edge + rubberBand((raw - edge) * perUnit, STRETCH) / perUnit;
    pos.set(placed);
    state.samples.push({ t: event.timeStamp, p: placed });
    if (state.samples.length > 6) state.samples.shift();
    emit(snap(edge));
  }
  function onPointerEnd(event: PointerEvent<HTMLDivElement>) {
    const state = drag.current;
    if (!state || state.pointer !== event.pointerId) return;
    drag.current = null;
    setDragging(false);
    if (!state.moved) {
      // A tap glides the tape so the tapped tick comes to the needle.
      if (event.type !== "pointerup") return;
      const rect = viewportRef.current?.getBoundingClientRect();
      if (rect) glideTo(snap(pos.get() + (event.clientX - (rect.left + rect.width / 2)) / perUnit));
      return;
    }
    const velocity = event.type === "pointerup" ? releaseVelocity(state.samples, event.timeStamp) : 0;
    const done = () => {
      flight.current = null;
      coasting.current = false;
      const next = snap(pos.get());
      emit(next);
      onValueCommit?.(next);
    };
    if (reduce) {
      pos.jump(snap(pos.get()));
      done();
      return;
    }
    const release = pos.get();
    coasting.current = true;
    if (release < min || release > top) {
      flight.current = animate(pos, clamp(release, min, top), { ...homeSpring, velocity, onComplete: done });
      return;
    }
    // The target is where the throw lands; Motion skips an animation whose target equals where it starts.
    flight.current = animate(pos, snap(release + POWER * velocity), {
      type: "inertia",
      velocity,
      power: POWER,
      timeConstant: TIME_CONSTANT,
      modifyTarget: (target) => snap(target),
      min,
      max: top,
      bounceStiffness: 420,
      bounceDamping: 36,
      restDelta: step / 200,
      onComplete: done,
    });
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (disabled) return;
    const now = latest.current;
    const moves: Record<string, number> = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: large, PageDown: -large };
    let next: number;
    if (event.key === "Home") next = min;
    else if (event.key === "End") next = top;
    else if (event.key in moves) next = stepFrom(now, event.shiftKey && event.key.startsWith("Arrow") ? Math.sign(moves[event.key]!) * large : moves[event.key]!, min, top, step);
    else return;
    event.preventDefault();
    if (next !== now) glideTo(next);
  }

  const text = formatValue(current);
  const majorStep = step * majorEvery;
  const majorPx = spacing * majorEvery;
  // Tick labels carry only the decimals their own spacing needs, so a half-kilo scale reads 30, 35, 40.
  const tickFormat = formatTick ?? ((input: number) => input.toLocaleString(locale, { maximumFractionDigits: decimalsOf(Number(majorStep.toFixed(decimals))) }));
  const steps = Number(((top - min) / step).toFixed(6));
  const majors = Array.from({ length: Math.floor(steps / majorEvery + 1e-9) + 1 }, (_, index) => Number((min + index * majorStep).toFixed(6)));
  // When the step does not divide the range, the maximum sits past the last whole tick, with a tick and label of its own.
  const endStop = steps % 1 > 1e-6;
  const tapeWidth = (top - min) * perUnit + 1;

  return (
    <div
      {...rest}
      ref={setRoot}
      data-disabled={disabled || undefined}
      data-dragging={dragging || undefined}
      className={`relative grid w-full min-w-0 select-none justify-items-center gap-1 ${disabled ? "opacity-50" : ""} ${className}`}
    >
      {label && (
        <span id={labelId} className="text-label leading-5 text-ink-muted">
          {label}
        </span>
      )}
      {/* The readout repeats the slider's aria-valuetext, so screen readers skip it. */}
      <div aria-hidden className="mb-3 inline-flex items-baseline gap-[0.3em] text-display-sm font-medium leading-9 tracking-[-0.02em] text-ink tabular-nums">
        <RollingDigits value={current} text={text} reduce={reduce} />
        {unit && <span className="text-body font-normal leading-5 tracking-normal text-ink-muted">{unit}</span>}
      </div>
      <div
        {...fieldSkin?.host}
        ref={viewportRef}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={label ? undefined : (ariaLabel ?? t.value)}
        aria-labelledby={label ? labelId : undefined}
        aria-valuemin={min}
        aria-valuemax={top}
        aria-valuenow={current}
        aria-valuetext={unit ? fillLabel(t.withUnit, { value: text, unit }) : text}
        aria-orientation="horizontal"
        aria-disabled={disabled || undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onLostPointerCapture={onPointerEnd}
        onKeyDown={onKeyDown}
        className={`relative h-18 w-full touch-pan-y overflow-hidden rounded-control bg-panel shadow-control outline-none [-webkit-tap-highlight-color:transparent] focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page ${
          disabled ? "cursor-not-allowed" : dragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        {fieldSkin?.layer}
        {/* Ticks fade toward the edges, so the eye stays on the needle and the tape reads as running on past view. */}
        <div aria-hidden className="absolute inset-0 [mask-image:linear-gradient(to_right,transparent,var(--kiln-ink)_22%,var(--kiln-ink)_78%,transparent)]">
          {/* The tape starts at the needle, offset half a pixel so a one pixel tick centres exactly under it. */}
          <motion.div className="absolute inset-y-0 left-[calc(50%-0.5px)]" style={{ x, width: tapeWidth }}>
            <span className={`${TICKS} h-3 text-ink/50`} style={{ backgroundSize: `${spacing}px 100%` }} />
            {majorEvery % 2 === 0 && <span className={`${TICKS} h-5 text-ink-faint`} style={{ backgroundSize: `${majorPx / 2}px 100%` }} />}
            <span className={`${TICKS} h-7 text-ink-muted`} style={{ backgroundSize: `${majorPx}px 100%` }} />
            {endStop && <span className="absolute right-0 top-0 h-7 w-px bg-ink-muted" />}
            {majors.map((mark, index) => (
              <span key={mark} className="absolute top-9 -translate-x-1/2 whitespace-nowrap text-caption leading-4 tabular-nums text-ink-muted" style={{ left: index * majorPx }}>
                {tickFormat(mark)}
              </span>
            ))}
            {endStop && (
              <span className="absolute right-0 top-9 translate-x-1/2 whitespace-nowrap text-caption leading-4 tabular-nums text-ink-muted">{tickFormat(top)}</span>
            )}
          </motion.div>
        </div>
        <span aria-hidden className="pointer-events-none absolute left-1/2 top-0 h-9 w-0.5 -translate-x-1/2 rounded-b-full bg-signal" />
      </div>
      <FormValue name={name} value={String(current)} form={form} disabled={disabled} />
    </div>
  );
}
