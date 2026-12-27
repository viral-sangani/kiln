/*!
 * Kiln · Porcelain · Arc picker
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/arc-picker.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities; the selection drawn in the ink and signal colours, with Kiln's focus ring;
 * strings as props (`instructions`, `emptyLabel`) instead of beUI's locale provider; Kiln's motion tokens and the
 * shared reduced-motion hook; the arc's geometry shared with the wheel picker's helpers in core.
 */
"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from "react";
import { animate, motion, useMotionValue, useSpring, useTransform, type AnimationPlaybackControls, type MotionValue } from "motion/react";
import { useMergedRefs } from "../../../../core/refs.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { clamp } from "../../../../core/controls.js";
import { FormValue, useFieldsetDisabled, useFormReset } from "../../../../core/form-fields.js";
import { arcPlacement, type ArcSide } from "../../../../core/sliders.js";

export interface ArcPickerOption {
  /** What the picker reports and submits, e.g. "4". */
  value: string;
  /** The text on the arc, e.g. "4 guests". */
  label: string;
  /** Shown dimmed and skipped by keys, drags and scrolling. */
  disabled?: boolean;
}

export type ArcPickerSide = ArcSide;

export interface ArcPickerProps extends Omit<ComponentProps<"div">, "children" | "defaultValue" | "onChange"> {
  /** The choices along the arc, in order: `[{ value: "2", label: "2 guests" }, ...]`. */
  options: readonly ArcPickerOption[];
  /** The selected value, when you control it, e.g. "4". */
  value?: string;
  /** The starting value when uncontrolled. Defaults to the first enabled option. */
  defaultValue?: string;
  /** Called for each enabled choice crossed while scrolling, dragging and coasting, and for keys and clicks. */
  onValueChange?: (value: string) => void;
  /** The side the arc bows toward (default right). Top and bottom run sideways and scroll horizontally. */
  side?: ArcPickerSide;
  /** The arc's radius in px (default 280). Larger radii give a gentler curve. */
  radius?: number;
  /** The least spacing along the arc in px (default 48). Sideways arcs also make room for the widest label. */
  itemHeight?: number;
  /** How many options show at once (default 7). */
  visibleCount?: number;
  /** Greys the picker out and ignores input. */
  disabled?: boolean;
  /** Posts the value under this name. A disabled picker posts nothing. */
  name?: string;
  /** The id of the form to post with, when the picker sits outside it. */
  form?: string;
  /** Read to screen readers after the name, to explain the gestures. Defaults to an English hint that fits `side`. */
  instructions?: string;
  /** Shown when there are no options (default "No options"). */
  emptyLabel?: string;
  /** The words it writes itself, to translate them, e.g. `{ hintVertical: "Ziehen oder scrollen, um zu wählen." }`. `instructions` wins. */
  labels?: Partial<ArcPickerLabels>;
}

/** Every word Arc picker writes itself, besides `emptyLabel` and the name. */
export interface ArcPickerLabels {
  /** The gesture hint when the arc runs across: "Drag sideways or scroll to choose. Arrow keys move, Home and End jump to the ends." */
  hintHorizontal: string;
  /** The gesture hint when the arc runs up and down: "Drag up or down or scroll to choose. Arrow keys move, Home and End jump to the ends." */
  hintVertical: string;
}

/** A short projection of the release speed, so a flick coasts through a few detents before the spring settles it. */
const COAST_SECONDS = 0.18;
const WHEEL_SETTLE_MS = 120;
/** Room for the brackets and their small step outward, kept constant so no label's measured width changes. */
const BRACKET_SPACE = 24;
const BRACKET_GAP = 4;
const BRACKET_EXPANSION = 6;
const settleSpring = springs.glide;
const frameSpring = { stiffness: springs.glide.stiffness, damping: springs.glide.damping };
const activitySpring = { stiffness: springs.snap.stiffness, damping: springs.snap.damping };
const DEFAULT_LABELS: ArcPickerLabels = {
  hintHorizontal: "Drag sideways or scroll to choose. Arrow keys move, Home and End jump to the ends.",
  hintVertical: "Drag up or down or scroll to choose. Arrow keys move, Home and End jump to the ends.",
};

interface ArcOptionProps {
  option: ArcPickerOption;
  index: number;
  position: MotionValue<number>;
  anchor: number | string;
  radius: number;
  spacing: number;
  shown: number;
  side: ArcPickerSide;
  selected: boolean;
  disabled: boolean;
  setRef: (element: HTMLButtonElement | null) => void;
  onSelect: () => void;
}

/** One choice, placed on the arc from its distance to the scroll position and faded as it nears the ends of view. */
function ArcOption({ option, index, position, anchor, radius, spacing, shown, side, selected, disabled, setRef, onSelect }: ArcOptionProps) {
  const horizontal = side === "top" || side === "bottom";
  const transform = useTransform(position, (at) => {
    const { x, y, rotate } = arcPlacement(index - at, spacing, radius, side);
    const pin = horizontal ? "-50%" : side === "left" ? "-100%" : "0%";
    return `translate3d(${x}px, ${y}px, 0) translate(${pin}, -50%) rotate(${rotate}deg)`;
  });
  const opacity = useTransform(position, (at) => clamp((shown / 2 + 0.5 - Math.abs(index - at)) / 1.5, 0, 1) * (disabled || option.disabled ? 0.4 : 1));
  const pointerEvents = useTransform(position, (at) => (Math.abs(index - at) < shown / 2 ? "auto" : "none"));
  return (
    <motion.button
      ref={setRef}
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled || option.disabled}
      tabIndex={selected && !disabled && !option.disabled ? 0 : -1}
      data-value={option.value}
      data-selected={selected || undefined}
      onClick={(event) => {
        if (!event.defaultPrevented) onSelect();
      }}
      className={`absolute whitespace-nowrap rounded-full px-3 py-1 text-heading font-light leading-8 tracking-[-0.01em] outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page disabled:cursor-not-allowed ${
        horizontal ? "text-center" : side === "left" ? "text-right" : "text-left"
      } ${selected ? "text-ink" : "text-ink-muted hover:text-ink"}`}
      style={{
        top: horizontal ? (side === "top" ? 36 : "calc(100% - 36px)") : "50%",
        left: horizontal ? "50%" : anchor,
        transformOrigin: horizontal ? "center" : side === "left" ? "right center" : "left center",
        maxWidth: horizontal ? "calc(100% - 4rem)" : "calc(100% - 3rem)",
        transform,
        opacity,
        pointerEvents,
      }}
    >
      <span className="block overflow-hidden text-ellipsis">{option.label}</span>
    </motion.button>
  );
}

/** Two brackets that hug the selected label, step outward while the arc moves, and glide to a new label's width. */
function SelectionFrame({ width, expansion, side, anchor, visible }: { width: MotionValue<number>; expansion: MotionValue<number>; side: ArcPickerSide; anchor: number | string; visible: boolean }) {
  const horizontal = side === "top" || side === "bottom";
  const place = (edge: "leading" | "trailing") =>
    ([size = 0, amount = 0]: number[]) => {
      const reach = horizontal ? size / 2 : (edge === "leading" ? side === "left" : side === "right") ? size : 0;
      const open = clamp(amount, 0, 1);
      const gap = BRACKET_GAP + open * BRACKET_EXPANSION;
      return `translate3d(${edge === "leading" ? -reach - gap : reach + gap}px, -50%, 0) scaleY(${1 - open * 0.08})`;
    };
  const leading = useTransform([width, expansion], place("leading"));
  const trailing = useTransform([width, expansion], place("trailing"));
  const opacity = useTransform(width, (size) => (size > 0 ? 1 : 0));
  return (
    <div
      aria-hidden
      dir="ltr"
      className="pointer-events-none absolute size-0 text-heading font-light leading-8 text-signal"
      style={{ top: horizontal ? (side === "top" ? 36 : "calc(100% - 36px)") : "50%", left: horizontal ? "50%" : anchor, visibility: visible ? undefined : "hidden" }}
    >
      <motion.span className="absolute right-0" style={{ transform: leading, opacity }}>
        [
      </motion.span>
      <motion.span className="absolute left-0" style={{ transform: trailing, opacity }}>
        ]
      </motion.span>
    </div>
  );
}

/**
 * One choice from a short list laid along a curve, like a dial: drag or scroll the arc and it coasts to a choice with
 * momentum, or click one. The chosen label sits between two brackets that stretch while the arc moves. The arc bows
 * toward any side. Arrows, Shift with an arrow, Page Up, Page Down, Home and End move the choice, as in a radio group.
 */
export function ArcPicker({
  options,
  value,
  defaultValue,
  onValueChange,
  side = "right",
  radius = 280,
  itemHeight = 48,
  visibleCount = 7,
  disabled: disabledProp = false,
  name,
  form,
  instructions,
  emptyLabel = "No options",
  labels,
  className = "",
  style,
  onKeyDown,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onLostPointerCapture,
  onFocusCapture,
  onBlurCapture,
  onClickCapture,
  "aria-label": ariaLabel = "Choose an option",
  "aria-describedby": describedBy,
  ref,
  ...rest
}: ArcPickerProps) {
  const t = { ...DEFAULT_LABELS, ...labels };
  const reduce = useReduceMotion();
  const horizontal = side === "top" || side === "bottom";
  const instructionsId = useId();
  const root = useRef<HTMLDivElement>(null);
  const disabled = useFieldsetDisabled(root) || disabledProp;
  const mergedRef = useMergedRefs(root, ref);
  useFormReset(root, () => {
    if (!controlled) setInternalValue(defaultValue ?? first);
  }, form);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const first = options.find((option) => !option.disabled)?.value;
  const [internalValue, setInternalValue] = useState(defaultValue ?? first);
  const controlled = value !== undefined;
  const candidate = controlled ? value : internalValue;
  const selectedValue = options.some((option) => option.value === candidate && !option.disabled) ? candidate : first;
  // Resolve against new options in the same render, so a removed choice cannot come back later.
  if (!controlled && internalValue !== selectedValue) setInternalValue(selectedValue);
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === selectedValue),
  );
  const safeRadius = Math.max(120, Number.isFinite(radius) ? radius : 280);
  const rowHeight = Math.max(32, Number.isFinite(itemHeight) ? itemHeight : 48);
  const count = Math.max(3, Number.isFinite(visibleCount) ? Math.floor(visibleCount) : 7);
  const [measurements, setMeasurements] = useState({ width: 0, labelWidth: 0 });
  const labelsKey = JSON.stringify(options.map((option) => option.label));
  const spacing = horizontal ? Math.max(rowHeight, measurements.labelWidth + BRACKET_SPACE * 2) : rowHeight;
  const verticalInset = Math.max(BRACKET_SPACE, Math.min(measurements.width * 0.42, measurements.width - measurements.labelWidth - BRACKET_SPACE));
  const anchor = measurements.width ? (side === "left" ? measurements.width - verticalInset : verticalInset) : side === "left" ? "58%" : "42%";
  const curveRadius = horizontal ? Math.max(safeRadius, spacing * 2) : safeRadius;
  const shownCount = horizontal ? Math.min(count, Math.max(1, (measurements.width || count * spacing) / spacing)) : count;
  const horizontalHeight = Math.ceil(Math.max(rowHeight * 2, curveRadius * (1 - Math.cos(Math.min(1.35, (shownCount * spacing) / (2 * curveRadius)))) + rowHeight + 24));
  const position = useMotionValue(selectedIndex);
  const activity = useMotionValue(0);
  const expansion = useSpring(activity, activitySpring);
  const frameTarget = useMotionValue(0);
  const frameWidth = useSpring(frameTarget, frameSpring);
  const frameMeasured = useRef(false);
  const animation = useRef<AnimationPlaybackControls | null>(null);
  const wheelTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wheelTarget = useRef<number | null>(null);
  const reconcileFrame = useRef(0);
  const request = useRef(selectedValue);
  const tracking = useRef(false);
  const instant = useRef(false);
  const drag = useRef<{ id: number; coordinate: number; position: number; lastCoordinate: number; time: number; velocity: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const focusWithin = useRef(false);
  const optionsKey = JSON.stringify(options.map((option) => [option.value, !!option.disabled]));
  const configuration = JSON.stringify([optionsKey, side, spacing, disabled, reduce]);
  const previousConfiguration = useRef(configuration);
  const latest = useRef({ options, selectedIndex, selectedValue, controlled, disabled, reduce, spacing, horizontal, onValueChange });
  useLayoutEffect(() => {
    latest.current = { options, selectedIndex, selectedValue, controlled, disabled, reduce, spacing, horizontal, onValueChange };
  });

  const measureFrame = useCallback(() => {
    const current = latest.current;
    const width = buttons.current.get(current.selectedValue ?? "")?.offsetWidth ?? 0;
    frameTarget.set(width);
    // The first measurement and keyboard changes are immediate; pointer changes keep the brackets' spring going.
    if (!frameMeasured.current || instant.current || current.reduce) frameWidth.jump(width);
    frameMeasured.current = true;
  }, [frameTarget, frameWidth]);

  useLayoutEffect(() => {
    // Untransformed sizes only: animated bounds would change the spacing every frame. Font loading still triggers this.
    void optionsKey;
    void labelsKey;
    const element = root.current;
    if (!element) return;
    const measure = () => {
      const width = element.clientWidth;
      const labelWidth = Math.max(0, ...Array.from(buttons.current.values(), (button) => button.offsetWidth));
      setMeasurements((previous) => (previous.width === width && previous.labelWidth === labelWidth ? previous : { width, labelWidth }));
      measureFrame();
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    for (const button of buttons.current.values()) observer.observe(button);
    return () => observer.disconnect();
  }, [optionsKey, labelsKey, measureFrame]);

  useLayoutEffect(() => {
    void selectedValue;
    void reduce;
    measureFrame();
  }, [selectedValue, reduce, measureFrame]);

  const stop = useCallback(() => {
    animation.current?.stop();
    animation.current = null;
    if (wheelTimer.current) clearTimeout(wheelTimer.current);
    wheelTimer.current = null;
    wheelTarget.current = null;
    cancelAnimationFrame(reconcileFrame.current);
    tracking.current = false;
    activity.set(0);
    if (latest.current.reduce) expansion.jump(0);
    const pointer = drag.current;
    drag.current = null;
    if (pointer && root.current?.hasPointerCapture?.(pointer.id)) root.current.releasePointerCapture(pointer.id);
  }, [activity, expansion]);

  const settle = useCallback(
    (index: number, immediate = false) => {
      animation.current?.stop();
      const complete = () => {
        tracking.current = false;
        animation.current = null;
        wheelTarget.current = null;
        activity.set(0);
      };
      if (immediate || latest.current.reduce) {
        position.jump(index);
        complete();
      } else animation.current = animate(position, index, { ...settleSpring, onComplete: complete });
    },
    [activity, position],
  );

  useLayoutEffect(() => {
    const changed = previousConfiguration.current !== configuration;
    previousConfiguration.current = configuration;
    // An accepted live selection must not cancel the gesture or snap its floating position; a change from outside
    // takes over at once.
    if (changed || !tracking.current || selectedValue !== request.current) {
      stop();
      request.current = selectedValue;
      settle(selectedIndex, instant.current || disabled || reduce);
    }
    if (changed) suppressClick.current = false;
    instant.current = false;
    if (focusWithin.current && selectedValue !== undefined && !disabled) buttons.current.get(selectedValue)?.focus({ preventScroll: true });
  }, [selectedValue, selectedIndex, configuration, disabled, reduce, settle, stop]);

  const publish = useCallback(
    (index: number, keyboard = false) => {
      const current = latest.current;
      const option = current.options[index];
      if (!option || option.disabled || current.disabled || option.value === request.current) return;
      request.current = option.value;
      if (!current.controlled) setInternalValue(option.value);
      current.onValueChange?.(option.value);
      if (!current.controlled) return;
      cancelAnimationFrame(reconcileFrame.current);
      // Give React a full frame to commit the caller's update before treating it as refused.
      reconcileFrame.current = requestAnimationFrame(() => {
        reconcileFrame.current = requestAnimationFrame(() => {
          if (request.current !== option.value || latest.current.selectedValue === option.value) return;
          stop();
          request.current = latest.current.selectedValue;
          settle(latest.current.selectedIndex, keyboard);
          if ((keyboard || focusWithin.current) && latest.current.selectedValue !== undefined) buttons.current.get(latest.current.selectedValue)?.focus({ preventScroll: true });
        });
      });
    },
    [settle, stop],
  );

  const select = useCallback(
    (index: number, keyboard = false) => {
      const current = latest.current;
      const option = current.options[index];
      if (!option || option.disabled || current.disabled) return;
      stop();
      instant.current = keyboard;
      if (keyboard) {
        expansion.jump(0);
        frameWidth.jump(frameTarget.get());
      }
      publish(index, keyboard);
      settle(index, keyboard);
      if (keyboard) buttons.current.get(option.value)?.focus({ preventScroll: true });
    },
    [expansion, frameTarget, frameWidth, publish, settle, stop],
  );

  const nearestEnabled = useCallback((at: number) => {
    let nearest = -1;
    let distance = Infinity;
    latest.current.options.forEach((option, index) => {
      if (!option.disabled && Math.abs(index - at) < distance) {
        nearest = index;
        distance = Math.abs(index - at);
      }
    });
    return nearest;
  }, []);

  // While a gesture moves the arc, each enabled choice it crosses is published in order, so none is skipped.
  useEffect(
    () =>
      position.on("change", (at) => {
        if (!tracking.current || latest.current.disabled) return;
        const next = nearestEnabled(at);
        if (next < 0) return;
        const previous = latest.current.options.findIndex((option) => option.value === request.current);
        const step = next > previous ? 1 : -1;
        if (previous < 0 || previous === next) publish(next);
        else for (let index = previous + step; step > 0 ? index <= next : index >= next; index += step) publish(index);
      }),
    [nearestEnabled, position, publish],
  );

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    // Bound natively, as React's wheel listener is passive and could not stop the page from scrolling.
    const wheel = (event: WheelEvent) => {
      const current = latest.current;
      if (current.disabled || event.ctrlKey || drag.current?.moved || !current.options.some((option) => !option.disabled)) return;
      const useX = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      if (!current.horizontal && useX) return;
      const delta =
        (current.horizontal && useX ? event.deltaX : event.deltaY) *
        (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? (current.horizontal ? element.clientWidth : element.clientHeight) : 1);
      if (!delta) return;
      const enabled = current.options.map((option, index) => ({ option, index })).filter(({ option }) => !option.disabled);
      const low = enabled[0]?.index ?? 0;
      const high = enabled[enabled.length - 1]?.index ?? low;
      const from = wheelTarget.current ?? position.get();
      // At an end, wheel events go back to the page's own scroll.
      if ((from <= low && delta < 0) || (from >= high && delta > 0)) return;
      event.preventDefault();
      if (wheelTimer.current) clearTimeout(wheelTimer.current);
      if (current.reduce) {
        const at = enabled.findIndex(({ option }) => option.value === request.current);
        const next = enabled[clamp(at + Math.sign(delta), 0, enabled.length - 1)];
        if (next) select(next.index, true);
        return;
      }
      if (wheelTarget.current === null) {
        animation.current?.stop();
        animation.current = null;
      }
      instant.current = false;
      tracking.current = true;
      activity.set(1);
      const next = clamp(from + delta / current.spacing, low, high);
      // Wheel deltas already carry trackpad momentum, so the arc follows them directly.
      wheelTarget.current = next;
      position.set(next);
      wheelTimer.current = setTimeout(() => {
        wheelTimer.current = null;
        wheelTarget.current = null;
        settle(nearestEnabled(next));
      }, WHEEL_SETTLE_MS);
    };
    element.addEventListener("wheel", wheel, { passive: false });
    return () => {
      element.removeEventListener("wheel", wheel);
      stop();
    };
  }, [activity, nearestEnabled, position, select, settle, stop]);

  const keyboard = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || disabled) return;
    const enabled = options.map((option, index) => ({ option, index })).filter(({ option }) => !option.disabled);
    if (!enabled.length) return;
    const at = Math.max(
      0,
      enabled.findIndex(({ option }) => option.value === request.current),
    );
    let next: number;
    switch (event.key) {
      case "ArrowDown":
      case "ArrowRight":
        next = at + (event.shiftKey ? 5 : 1);
        break;
      case "ArrowUp":
      case "ArrowLeft":
        next = at - (event.shiftKey ? 5 : 1);
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = enabled.length - 1;
        break;
      case "PageDown":
        next = at + 5;
        break;
      case "PageUp":
        next = at - 5;
        break;
      default:
        return;
    }
    event.preventDefault();
    const option = enabled[clamp(next, 0, enabled.length - 1)];
    if (option) select(option.index, true);
  };

  const release = (event: PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    drag.current = null;
    if (root.current?.hasPointerCapture?.(event.pointerId)) root.current.releasePointerCapture(event.pointerId);
    if (!current.moved) return;
    suppressClick.current = true;
    if (cancelled) {
      tracking.current = false;
      activity.set(0);
      settle(latest.current.selectedIndex);
    } else {
      const velocity = performance.now() - current.time > 100 ? 0 : current.velocity;
      settle(nearestEnabled(position.get() + (reduce ? 0 : velocity * COAST_SECONDS)));
    }
  };

  return (
    <div
      {...rest}
      ref={mergedRef}
      role="radiogroup"
      aria-label={ariaLabel}
      aria-describedby={[describedBy, instructionsId].filter(Boolean).join(" ")}
      aria-disabled={disabled || undefined}
      aria-orientation={horizontal ? "horizontal" : "vertical"}
      data-side={side}
      className={`relative w-full min-w-0 select-none overflow-hidden ${disabled ? "cursor-default opacity-50" : "cursor-grab active:cursor-grabbing"} ${className}`}
      style={{
        touchAction: horizontal ? "pan-y pinch-zoom" : "pan-x pinch-zoom",
        height: horizontal ? horizontalHeight : count * rowHeight,
        maskImage: `linear-gradient(to ${horizontal ? "right" : "bottom"}, transparent, var(--kiln-ink) 12%, var(--kiln-ink) 88%, transparent)`,
        ...style,
      }}
      onKeyDown={keyboard}
      onFocusCapture={(event) => {
        focusWithin.current = true;
        onFocusCapture?.(event);
      }}
      onBlurCapture={(event) => {
        if (event.relatedTarget && !root.current?.contains(event.relatedTarget)) focusWithin.current = false;
        onBlurCapture?.(event);
      }}
      onPointerDown={(event) => {
        onPointerDown?.(event);
        if (event.defaultPrevented || disabled || selectedValue === undefined || event.button !== 0 || !event.isPrimary) return;
        stop();
        suppressClick.current = false;
        const coordinate = horizontal ? event.clientX : event.clientY;
        drag.current = { id: event.pointerId, coordinate, position: position.get(), lastCoordinate: coordinate, time: performance.now(), velocity: 0, moved: false };
      }}
      onPointerMove={(event) => {
        onPointerMove?.(event);
        const current = drag.current;
        if (event.defaultPrevented || !current || current.id !== event.pointerId) return;
        const coordinate = horizontal ? event.clientX : event.clientY;
        const delta = coordinate - current.coordinate;
        if (!current.moved && Math.abs(delta) < 6) return;
        current.moved = true;
        tracking.current = true;
        instant.current = false;
        activity.set(reduce ? 0 : 1);
        if (root.current && !root.current.hasPointerCapture?.(event.pointerId)) root.current.setPointerCapture?.(event.pointerId);
        const now = performance.now();
        const elapsed = Math.max(8, now - current.time);
        current.velocity = current.velocity * 0.35 + ((current.lastCoordinate - coordinate) / spacing / elapsed) * 1000 * 0.65;
        current.lastCoordinate = coordinate;
        current.time = now;
        const next = clamp(current.position - delta / spacing, 0, Math.max(0, options.length - 1));
        position.set(reduce ? Math.round(next) : next);
      }}
      onPointerUp={(event) => {
        onPointerUp?.(event);
        release(event, false);
      }}
      onPointerCancel={(event) => {
        onPointerCancel?.(event);
        release(event, true);
      }}
      onLostPointerCapture={(event) => {
        onLostPointerCapture?.(event);
        release(event, true);
      }}
      onClickCapture={(event) => {
        onClickCapture?.(event);
        // A drag that ends over a choice is not a click on it.
        if (suppressClick.current && event.detail > 0) {
          event.preventDefault();
          event.stopPropagation();
          suppressClick.current = false;
        }
      }}
    >
      <span id={instructionsId} className="sr-only">
        {instructions ?? (horizontal ? t.hintHorizontal : t.hintVertical)}
      </span>
      <FormValue name={name} value={selectedValue ?? null} form={form} disabled={disabled} />
      {options.map((option, index) => (
        <ArcOption
          key={option.value}
          option={option}
          index={index}
          position={position}
          anchor={anchor}
          radius={curveRadius}
          spacing={spacing}
          shown={shownCount}
          side={side}
          selected={option.value === selectedValue}
          disabled={disabled}
          setRef={(element) => {
            if (element) buttons.current.set(option.value, element);
            else buttons.current.delete(option.value);
          }}
          onSelect={() => select(index)}
        />
      ))}
      <SelectionFrame width={frameWidth} expansion={expansion} side={side} anchor={anchor} visible={selectedValue !== undefined} />
      {!options.length && <span className="absolute inset-0 flex items-center justify-center text-body text-ink-muted">{emptyLabel}</span>}
    </div>
  );
}
