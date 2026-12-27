/*!
 * Kiln · Porcelain · Timeline scrubber
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/timeline.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities (the veil over neighbours is the page colour, the cards are Porcelain's
 * resting panels); the `value` pair through the kit's controllable state; Left and Right follow the reading direction;
 * labels without the locale provider; the layout maths exported for tests; the kit's reduced-motion setting, under
 * which the track jumps instead of gliding. Kept from beUI: cards that scale and veil as they leave a central
 * playhead, year numerals drifting behind on a parallax, tick groups in the gaps, cables fanning to the centred card,
 * dragging with a threshold, rubber-banded ends and flick momentum, horizontal wheel and trackpad swipes, and one tab
 * stop that arrows, Home and End move.
 */
"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { animate, motion, useMotionValue, useTransform, type AnimationPlaybackControls, type MotionValue } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { useControllableState } from "../../../../core/state.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { guidanceClamp as clamp } from "../../../../core/guidance.js";

export interface TimelineScrubberEvent {
  /** Stable identity, used for `value`, e.g. "launch". */
  id: string;
  /** An ISO date string or a Date, read in UTC, e.g. "2024-03-04". */
  date: string | Date;
  /** The card's heading, cut to one line, e.g. "Public beta". */
  title: string;
  /** A picture or chart inside the card. Keep it non-interactive: the card itself is the button. */
  media?: ReactNode;
  /** A line under the media: a stat, a tag, a count, e.g. "1,204 sign-ups". */
  meta?: ReactNode;
}

export interface TimelineScrubberLabels {
  /** The timeline's spoken name when there is no aria-label. */
  label: string;
  /** How to move, read after the name. */
  hint: string;
}

export interface TimelineScrubberProps extends Omit<ComponentProps<"section">, "children" | "defaultValue" | "onChange" | "onPointerDown" | "onPointerMove" | "onPointerUp" | "onPointerCancel"> {
  /** The events, in date order, each a card along the track. */
  events: TimelineScrubberEvent[];
  /** The id of the event at the playhead (controlled). */
  value?: string;
  /** The event at the playhead on first render (uncontrolled). Defaults to the first event. */
  defaultValue?: string;
  /** Called with the event id when another event reaches the playhead. */
  onValueChange?: (id: string) => void;
  /** Card width in px at full size; it shrinks to fit narrow stages. */
  itemWidth?: number;
  /** Stage height in px. */
  height?: number;
  /** Large year numerals drifting behind the cards. */
  years?: boolean;
  /** A group of ticks in each gap between cards. */
  ruler?: boolean;
  /** Lines fanning from the top and bottom centre to the cards near the playhead. */
  cables?: boolean;
  /** Formats the date on each card. Defaults to a short date like "Mar 4 ’24" in `locale`. */
  formatDate?: (date: Date) => string;
  /** BCP 47 locale for the default date, e.g. "fr-FR" (default "en-US"). */
  locale?: string;
  /** Formats the year numerals. Defaults to a two-digit year like "’24". */
  formatYear?: (date: Date) => string;
  /** Replace the spoken words, e.g. { label: "Release history" }. */
  labels?: Partial<TimelineScrubberLabels>;
}

/** Where cards sit and how far apart, for a stage `stageWidth` wide. */
export interface TimelineScrubberGeometry {
  /** Track px per event. */
  step: number;
  /** Card width at full size. */
  cardWidth: number;
  /** From the centred card's centre to a neighbour's. */
  near: number;
  /** Half the stage width. */
  halfWidth: number;
  /** The gap between two cards. */
  gap: number;
}

// The release spring takes the flick's velocity, so the track coasts past the finger and settles on an event.
const GLIDE = { type: "spring", stiffness: 120, damping: 24, mass: 1, restDelta: 0.001 } as const;
/** Events a flick carries per event-per-second of release speed, and at most. */
const FLICK_MOMENTUM = 0.3;
const MAX_FLICK = 4;
/** Pointer travel before a press becomes a drag; below it the press is a click. */
const DRAG_THRESHOLD = 4;
/** Past either end the track follows the pointer at this fraction. */
const RUBBER_BAND = 0.3;
/** Neighbours rest at this scale under a veil of this strength, in the page colour, so they stay solid. */
const SIDE_SCALE = 0.72;
const SIDE_DIM = 0.45;
/** Year numerals drift at this fraction of the track speed, a far layer behind the cards. */
const YEAR_PARALLAX = 0.5;
const YEAR_INSET = 0.33;
const GAP_TICKS = 5;
const GAP_TICK_SPAN = 0.7;
const TICK_SHORT = 0.13;
const TICK_TALL = 0.2;
/** Cables meet a card just inside its corners; only the centred card and its neighbours carry them. */
const CABLE_REACH = 0.8;
const CABLE_HOLD = 1;
const CABLE_FADE = 1.6;
const SELECT_NONE = "select-none [-webkit-touch-callout:none]";

const toDate = (date: string | Date) => (typeof date === "string" ? new Date(date) : date);
const yearOf = (date: Date) => `’${String(date.getUTCFullYear()).slice(-2)}`;
const dateIn = (month: Intl.DateTimeFormat) => (date: Date) => `${month.format(date)} ${date.getUTCDate()} ${yearOf(date)}`;

/** The layout for a stage: about a third of it per card on desktop, more on phones, so neighbours show beside it. */
export function timelineScrubberGeometry(stageWidth: number, itemWidth = 340): TimelineScrubberGeometry {
  const cardWidth = Math.min(itemWidth, stageWidth * (stageWidth < 640 ? 0.58 : 0.36));
  const gap = clamp(cardWidth * 0.22, 40, 72);
  return { step: cardWidth * SIDE_SCALE + gap, cardWidth, near: (cardWidth * (1 + SIDE_SCALE)) / 2 + gap, halfWidth: stageWidth / 2, gap };
}

/** A card's centre from the stage centre at `offset` events from the playhead. The first step leaves the same gap beside the full-size card as between the smaller ones. */
export function timelineScrubberX(offset: number, { step, near }: Pick<TimelineScrubberGeometry, "step" | "near">): number {
  const a = Math.abs(offset);
  return Math.sign(offset) * (a <= 1 ? a * near : near + (a - 1) * step);
}

/** A card's scale at `offset` events from the playhead. */
export function timelineScrubberScale(offset: number): number {
  return 1 - (1 - SIDE_SCALE) * Math.min(Math.abs(offset), 1);
}

/** One numeral per year, centred on the boundary where that year begins (the first at the first event). */
export function timelineScrubberYears(dates: Date[], format: (date: Date) => string = yearOf): { key: string; label: string; position: number }[] {
  const marks: { key: string; label: string; position: number }[] = [];
  let previous: number | null = null;
  dates.forEach((date, i) => {
    const year = date.getUTCFullYear();
    if (year === previous) return;
    previous = year;
    marks.push({ key: String(year), label: format(date), position: i === 0 ? 0 : i - 0.5 });
  });
  return marks;
}

interface CardProps {
  scroll: MotionValue<number>;
  index: number;
  geometry: TimelineScrubberGeometry;
  event: TimelineScrubberEvent;
  dateLabel: string;
  active: boolean;
  onSelect: (index: number) => void;
  onKeyDown: (e: KeyboardEvent<HTMLButtonElement>, index: number) => void;
  buttonRef: (node: HTMLButtonElement | null) => void;
}

function Card({ scroll, index, geometry, event, dateLabel, active, onSelect, onKeyDown, buttonRef }: CardProps) {
  const id = useId();
  const { cardWidth } = geometry;
  const offset = useTransform(scroll, (s) => index - s);
  // Off-stage cards stay rendered (the stage clips them), so Home and End can focus a card that is still far away.
  const x = useTransform(offset, (o) => timelineScrubberX(o, geometry));
  const scale = useTransform(offset, timelineScrubberScale);
  // Nearer the playhead paints on top, so an arriving card slides over the leaving one.
  const zIndex = useTransform(offset, (o) => 100 - Math.round(Math.abs(o) * 10));
  const veil = useTransform(offset, (o) => SIDE_DIM * Math.min(Math.abs(o), 1));
  return (
    <motion.li data-active={active || undefined} className="absolute left-1/2 top-1/2" style={{ x, scale, zIndex, width: cardWidth, marginLeft: -cardWidth / 2 }}>
      <div className="relative -translate-y-1/2">
        {/* One solid surface, so the cables and ticks stop at its edge. */}
        <div className="relative overflow-hidden rounded-panel-lg bg-panel shadow-resting dark:bg-float">
          <div className="px-3.5 pb-2 pt-3">
            <p id={`${id}-date`} className="m-0 text-caption leading-4 text-ink-muted tabular-nums">
              {dateLabel}
            </p>
            <h3 id={`${id}-title`} className="m-0 truncate text-body-lg font-medium leading-6 tracking-[-0.01em] text-ink">
              {event.title}
            </h3>
          </div>
          <div className="px-2">
            <div className="aspect-[16/10] overflow-hidden rounded-nested bg-inset">{event.media}</div>
          </div>
          {event.meta ? <div className="flex items-center gap-1.5 px-3.5 py-2.5 text-label leading-5 text-ink-muted tabular-nums">{event.meta}</div> : <div className="h-2" />}
          <motion.div aria-hidden className="pointer-events-none absolute inset-0 bg-page" style={{ opacity: veil }} />
        </div>
        {/* Stretched over the card, so the media stays content outside the button. */}
        <button
          ref={buttonRef}
          type="button"
          tabIndex={active ? 0 : -1}
          aria-current={active ? "step" : undefined}
          aria-labelledby={`${id}-date ${id}-title`}
          onClick={() => onSelect(index)}
          onKeyDown={(e) => onKeyDown(e, index)}
          className="absolute inset-0 cursor-pointer rounded-panel-lg outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page"
        />
      </div>
    </motion.li>
  );
}

/** Lines from the top and bottom apexes to one card's near corners, ending behind the card so they meet its edge. */
function Cables({ scroll, index, geometry, height }: { scroll: MotionValue<number>; index: number; geometry: TimelineScrubberGeometry; height: number }) {
  const { halfWidth, cardWidth } = geometry;
  const offset = useTransform(scroll, (s) => index - s);
  const reach = (o: number) => (cardWidth / 2) * timelineScrubberScale(o) * CABLE_REACH;
  const left = useTransform(offset, (o) => halfWidth + timelineScrubberX(o, geometry) - reach(o));
  const right = useTransform(offset, (o) => halfWidth + timelineScrubberX(o, geometry) + reach(o));
  const opacity = useTransform(offset, (o) => clamp((CABLE_FADE - Math.abs(o)) / (CABLE_FADE - CABLE_HOLD), 0, 1));
  const y = height / 2;
  return (
    <motion.g style={{ opacity }}>
      <motion.line x1={halfWidth} y1={0} x2={left} y2={y} />
      <motion.line x1={halfWidth} y1={0} x2={right} y2={y} />
      <motion.line x1={halfWidth} y1={height} x2={left} y2={y} />
      <motion.line x1={halfWidth} y1={height} x2={right} y2={y} />
    </motion.g>
  );
}

function YearMark({ scroll, position, step, label, fontSize }: { scroll: MotionValue<number>; position: number; step: number; label: string; fontSize: number }) {
  const x = useTransform(scroll, (s) => (position - s) * step * YEAR_PARALLAX);
  return (
    <motion.div aria-hidden className="absolute left-1/2" style={{ x, top: fontSize * YEAR_INSET }}>
      <span dir="ltr" className="block -translate-x-1/2 font-medium leading-none tracking-tighter text-ink/[0.06] tabular-nums" style={{ fontSize }}>
        {label}
      </span>
    </motion.div>
  );
}

/** The ticks midway between card `index` and the next. The gap keeps one width as cards move, so the group only translates. */
function GapTicks({ scroll, index, geometry }: { scroll: MotionValue<number>; index: number; geometry: TimelineScrubberGeometry }) {
  const { cardWidth, gap } = geometry;
  const x = useTransform(scroll, (s) => {
    const o = index - s;
    const right = timelineScrubberX(o, geometry) + (cardWidth * timelineScrubberScale(o)) / 2;
    const left = timelineScrubberX(o + 1, geometry) - (cardWidth * timelineScrubberScale(o + 1)) / 2;
    return (right + left) / 2;
  });
  const spacing = (gap * GAP_TICK_SPAN) / (GAP_TICKS - 1);
  const middle = (GAP_TICKS - 1) / 2;
  return (
    <motion.div aria-hidden className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center" style={{ x, gap: spacing - 1 }}>
      {Array.from({ length: GAP_TICKS }, (_, i) => (
        <span key={i} className={`block w-px rounded-full ${i === middle ? "bg-ink-faint" : "bg-line"}`} style={{ height: cardWidth * (i === middle ? TICK_TALL : TICK_SHORT) }} />
      ))}
    </motion.div>
  );
}

/**
 * A horizontal timeline of event cards around a fixed playhead. Drag, flick, swipe or use the arrow keys to move
 * through it; the card at the playhead is full size and the others shrink and fade behind, with year numerals
 * drifting in the background.
 */
export function TimelineScrubber({
  events,
  value,
  defaultValue,
  onValueChange,
  itemWidth = 340,
  height = 480,
  years = true,
  ruler = true,
  cables = true,
  formatDate: formatDateProp,
  locale = "en-US",
  formatYear = yearOf,
  labels: overrides,
  "aria-label": ariaLabel,
  className = "",
  style,
  ref,
  ...rest
}: TimelineScrubberProps) {
  const month = useMemo(() => new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" }), [locale]);
  const formatDate = formatDateProp ?? dateIn(month);
  const labels = { label: "Timeline", hint: "Use the arrow keys to move between events.", ...overrides };
  const reduce = useReduceMotion();
  const hintId = useId();
  const last = Math.max(0, events.length - 1);
  const [activeId, setActiveId] = useControllableState(value, () => defaultValue ?? events[0]?.id ?? "", onValueChange);
  // An unknown or removed id falls back to the first event, so there is always one tab stop.
  const found = events.findIndex((e) => e.id === activeId);
  const activeIndex = found === -1 ? 0 : found;

  const stageRef = useRef<HTMLElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    setWidth(el.clientWidth);
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const geometry = timelineScrubberGeometry(width || 800, itemWidth);
  const { step } = geometry;

  // The track position in events: event i is at the playhead when scroll is i.
  const scroll = useMotionValue(activeIndex);
  const glide = useRef<AnimationPlaybackControls | null>(null);
  const gliding = useRef(false);
  const dragging = useRef(false);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const latest = useRef({ events, activeIndex, step, last });
  useLayoutEffect(() => {
    latest.current = { events, activeIndex, step, last };
  });

  const commit = useCallback(
    (index: number) => {
      const event = latest.current.events[index];
      if (!event || index === latest.current.activeIndex) return;
      latest.current.activeIndex = index;
      setActiveId(event.id);
    },
    [setActiveId],
  );

  // Under a drag or the wheel, the event nearest the playhead becomes current. A glide has committed its target already.
  useEffect(
    () =>
      scroll.on("change", (v) => {
        if (!gliding.current) commit(clamp(Math.round(v), 0, latest.current.last));
      }),
    [scroll, commit],
  );

  const stopGlide = useCallback(() => {
    gliding.current = false;
    glide.current?.stop();
    glide.current = null;
  }, []);

  const glideTo = useCallback(
    (to: number, velocity = scroll.getVelocity()) => {
      stopGlide();
      commit(to);
      if (reduce) {
        scroll.set(to);
        return;
      }
      gliding.current = true;
      glide.current = animate(scroll, to, {
        ...GLIDE,
        velocity,
        onComplete: () => {
          gliding.current = false;
          glide.current = null;
        },
      });
    },
    [scroll, stopGlide, commit, reduce],
  );

  // Follow a value changed from outside, or a list that shrank.
  useEffect(() => {
    if (dragging.current || gliding.current) return;
    if (clamp(Math.round(scroll.get()), 0, last) === activeIndex) return;
    glideTo(activeIndex);
  }, [activeIndex, last, scroll, glideTo]);
  useEffect(() => stopGlide, [stopGlide]);

  const select = useCallback(
    (index: number, focus = false) => {
      const target = clamp(index, 0, latest.current.last);
      glideTo(target);
      if (focus) buttons.current[target]?.focus({ preventScroll: true });
    },
    [glideTo],
  );

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const forward = rtl ? "ArrowLeft" : "ArrowRight";
    const back = rtl ? "ArrowRight" : "ArrowLeft";
    const next = e.key === forward ? index + 1 : e.key === back ? index - 1 : e.key === "Home" ? 0 : e.key === "End" ? latest.current.last : null;
    if (next === null) return;
    e.preventDefault();
    select(next, true);
  };

  const drag = useRef({ id: -1, startX: 0, startScroll: 0, moved: false, lastX: 0, lastT: 0, prevX: 0, prevT: 0 });
  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    stopGlide();
    const now = performance.now();
    drag.current = { id: e.pointerId, startX: e.clientX, startScroll: scroll.get(), moved: false, lastX: e.clientX, lastT: now, prevX: e.clientX, prevT: now };
    dragging.current = true;
  };
  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!dragging.current || e.pointerId !== d.id) return;
    const dx = e.clientX - d.startX;
    if (!d.moved) {
      if (Math.abs(dx) < DRAG_THRESHOLD) return;
      // Captured only once it is a drag, so a plain press still clicks the card under it.
      d.moved = true;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // The pointer is gone; touch keeps its implicit capture.
      }
    }
    const raw = d.startScroll - dx / step;
    scroll.set(raw < 0 ? raw * RUBBER_BAND : raw > last ? last + (raw - last) * RUBBER_BAND : raw);
    d.prevX = d.lastX;
    d.prevT = d.lastT;
    d.lastX = e.clientX;
    d.lastT = performance.now();
  };
  const onPointerUp = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!dragging.current || e.pointerId !== d.id) return;
    dragging.current = false;
    if (!d.moved) return;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Already released.
    }
    const dt = d.lastT - d.prevT;
    const velocity = dt > 0 ? (-(d.lastX - d.prevX) / dt) * 1000 / step : 0; // events per second
    const projected = scroll.get() + clamp(velocity * FLICK_MOMENTUM, -MAX_FLICK, MAX_FLICK);
    glideTo(clamp(Math.round(projected), 0, last), velocity);
  };

  // Horizontal wheel and trackpad swipes move the track; a vertical wheel stays with the page. A native listener,
  // since React's wheel handler is passive and could not stop the browser's back swipe.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    let settle: number | undefined;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      stopGlide();
      const { step, last } = latest.current;
      scroll.set(clamp(scroll.get() + e.deltaX / step, -0.3, last + 0.3));
      window.clearTimeout(settle);
      settle = window.setTimeout(() => glideTo(clamp(Math.round(scroll.get()), 0, latest.current.last), 0), 140);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      window.clearTimeout(settle);
    };
  }, [scroll, stopGlide, glideTo]);

  const dates = useMemo(() => events.map((e) => toDate(e.date)), [events]);
  const marks = useMemo(() => timelineScrubberYears(dates, formatYear), [dates, formatYear]);

  return (
    <section
      {...rest}
      ref={useMergedRefs(stageRef, ref)}
      aria-label={ariaLabel ?? labels.label}
      aria-describedby={[hintId, rest["aria-describedby"]].filter(Boolean).join(" ")}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      style={{ ...style, height }}
      // overflow: clip keeps far cards out of the page width, and the clip-path also clips composited layers; the whole
      // stage fades at its sides together.
      className={`relative w-full cursor-grab touch-pan-y overflow-clip overscroll-x-contain [clip-path:inset(0)] [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)] active:cursor-grabbing ${SELECT_NONE} ${className}`}
    >
      <p id={hintId} className="sr-only">
        {labels.hint}
      </p>
      {years && marks.map((mark) => <YearMark key={mark.key} scroll={scroll} position={mark.position} step={step} label={mark.label} fontSize={height * 0.2} />)}
      {cables && (
        <svg aria-hidden fill="none" strokeWidth={1} className="pointer-events-none absolute inset-0 size-full stroke-line [mask-image:linear-gradient(to_bottom,transparent,black_6%,black_94%,transparent)]">
          {events.map((event, i) => (
            <Cables key={event.id} scroll={scroll} index={i} geometry={geometry} height={height} />
          ))}
        </svg>
      )}
      {/* The playhead, over the cables, so it reads as the line they hang from. */}
      <div aria-hidden className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-[linear-gradient(to_bottom,transparent,currentColor_6%,currentColor_94%,transparent)] text-ink-muted" />
      {ruler && events.slice(0, -1).map((event, i) => <GapTicks key={event.id} scroll={scroll} index={i} geometry={geometry} />)}
      <ul className="absolute inset-0 m-0 list-none p-0">
        {events.map((event, i) => (
          <Card
            key={event.id}
            scroll={scroll}
            index={i}
            geometry={geometry}
            event={event}
            dateLabel={formatDate(dates[i]!)}
            active={i === activeIndex}
            onSelect={select}
            onKeyDown={onKeyDown}
            buttonRef={(node) => {
              buttons.current[i] = node;
            }}
          />
        ))}
      </ul>
    </section>
  );
}
