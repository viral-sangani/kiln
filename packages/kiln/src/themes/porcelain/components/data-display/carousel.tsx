/*!
 * Kiln · Porcelain · Carousel
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/carousel/carousel.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/cylinder-carousel.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: token utilities instead of CSS modules; one position in slide units drives both layouts, the row
 * and beUI's cylinder (concave or convex), which share the keys, tabs, arrows, live announcements and rotation; Kiln's
 * controllable index, Icon buttons and motion tokens. The cylinder now has a name, slides and controls, steps with
 * play and pause instead of rolling on its own, keeps vertical swipes and wheel turns for the page, and loops by keys
 * and tabs too.
 */
"use client";

import {
  Children,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type Ref,
} from "react";
import { AnimatePresence, animate, motion, motionValue, useMotionValue, useTransform, type AnimationPlaybackControls, type MotionValue } from "motion/react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { fillLabel, isRtl, logicalKey } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { clamp, pushSample, releaseVelocity, ringIndex, ringOffset, rubberBand, rubberBandInverse, useElementSize, type PointerSample } from "../../../../core/media.js";
import { IconButton } from "../actions/icon-button.js";

export type CarouselLayout = "row" | "cylinder";
export type CarouselCurve = "concave" | "convex";

type NativeSection = Omit<ComponentProps<"section">, "children" | "onChange">;

export interface CarouselProps extends NativeSection {
  /** Names the carousel for screen readers, e.g. "Featured stays". */
  label: string;
  /** One child per slide, e.g. a card or an image. */
  children: ReactNode;
  /** "row": a flat strip with the current slide centred and its neighbours peeking. "cylinder": slides ride the wall of a turning drum and loop round. */
  layout?: CarouselLayout;
  /** The current slide, controlled, e.g. to sync it with a list beside it. */
  index?: number;
  /** The slide shown first, uncontrolled. */
  defaultIndex?: number;
  /** Called with the new slide's index whenever it changes, by drag, key, tab, arrow or rotation. */
  onIndexChange?: (index: number) => void;
  /** Row: the width of one slide as a CSS length; `cqw` is a share of the carousel's width, e.g. "min(80cqw, 340px)". */
  slideSize?: string;
  /** Cylinder: the largest a slide grows, in px (square), at the drum's edge. Slides shrink below it in narrow frames, e.g. 160. */
  itemSize?: number;
  /** Cylinder: how many slides sit fully in view, with one more cut by each edge, e.g. 5. */
  visibleSlides?: number;
  /** Cylinder: "concave" looks into the drum (the centre slide smallest and farthest), "convex" at its outside (the centre slide biggest). */
  curve?: CarouselCurve;
  /** Names each slide and its tab, e.g. `(i, n) => \`Stay ${i + 1} of ${n}\``. Defaults to "2 of 5". */
  slideLabel?: (index: number, count: number) => string;
  /** Milliseconds per slide. Adds a play button that steps through the slides; it pauses on hover, keyboard focus and drag, and is left out with reduced motion. */
  interval?: number;
  /** Starts stepping on mount when `interval` is set. Off by default, so motion starts with the reader. */
  autoplay?: boolean;
  /** The row of tabs and arrows under the slides. Keys, drags and swipes still work without it. */
  controls?: boolean;
  /** Every word the carousel writes; `slide` fills in `{index}` and `{count}` unless `slideLabel` is given. */
  labels?: Partial<CarouselLabels>;
  /** The <section>. */
  ref?: Ref<HTMLElement>;
}

type Drag = {
  pointer: number;
  startX: number;
  startY: number;
  /** The unbanded position when the drag took hold. */
  origin: number;
  locked: "x" | "y" | null;
  caught: boolean;
  samples: PointerSample[];
};

/** Movement before a press is read as a drag, or handed to the page as a vertical scroll. */
const SLOP = 6;
/** Release speed in px/s that always moves the row at least one slide. */
const FLICK = 360;
/** Width of a resting dot and of the current pill, in px. */
const DOT = 6;
const PILL = 22;
/** Row: scale and opacity of a slide one full step from the centre. */
const SCALE = 0.9;
const DIM = 0.5;
/** Row: where a flick would come to rest, with a paging deceleration rate (px travelled for a release speed in px/s). */
const project = (velocity: number, rate = 0.995) => ((velocity / 1000) * rate) / (1 - rate);
/** Cylinder: slides rolled per slide width dragged; above 1 the drum outruns the pointer and feels lighter. */
const DRAG_SPEED = 1.5;
/** Cylinder: a flick keeps rolling by its speed (slides/s) times this, up to MAX_FLICK slides. */
const FLICK_MOMENTUM = 0.45;
const MAX_FLICK = 6;
/** Cylinder: a soft spring that takes the release speed, so a flick rolls on, drifts past the stop and eases back. */
const ROLL = { type: "spring", stiffness: 40, damping: 20, mass: 3, restDelta: 0.001, restSpeed: 0.005 } as const;
/** Cylinder: the wall angle at the frame's edge, and the angle past which a slide is parked out of sight. */
const THETA_EDGE = (72 * Math.PI) / 180;
const THETA_CLAMP = (95 * Math.PI) / 180;
const MIN_SCALE = 0.55;
/** Position springs settle well below a pixel. */
const GLIDE = { ...springs.glide, restDelta: 0.0005, restSpeed: 0.01 };

/** Every word Carousel writes itself. `{index}` and `{count}` are filled in. */
export interface CarouselLabels {
  /** "Slides": the track's name. */
  slides: string;
  /** "{index} of {count}": a slide's name and its dot. */
  slide: string;
  /** "Choose a slide": the dots' group. */
  chooseSlide: string;
  /** "Previous slide" */
  previous: string;
  /** "Next slide" */
  next: string;
  /** "Start slide rotation" */
  start: string;
  /** "Pause slide rotation" */
  pause: string;
  /** "carousel": what screen readers call the whole. */
  carousel: string;
  /** "slide": what screen readers call one slide. */
  slideRole: string;
}

/** The carousel's own words, in English. */
export const carouselLabels: CarouselLabels = {
  slides: "Slides",
  slide: "{index} of {count}",
  chooseSlide: "Choose a slide",
  previous: "Previous slide",
  next: "Next slide",
  start: "Start slide rotation",
  pause: "Pause slide rotation",
  carousel: "carousel",
  slideRole: "slide",
};

interface Cylinder {
  size: number;
  height: number;
  half: number;
  gap: number;
  edge: number;
  alpha: number;
  k: number;
  projection: number;
  arc: number;
  convex: boolean;
}

/** The drum's geometry for a stage `width` px wide: one perspective projection gives every slide its place, size and height. */
function cylinderGeometry(width: number, visible: number, itemSize: number, convex: boolean): Cylinder {
  const stage = width || 800;
  const half = stage / 2;
  const edge = (visible + 1) / 2;
  let sum = 0;
  for (let i = 0; i < visible; i++) {
    const t = Math.abs(i - (visible - 1) / 2) / edge;
    sum += convex ? 1 - (1 - MIN_SCALE) * t : MIN_SCALE + (1 - MIN_SCALE) * t;
  }
  // The resting row takes at most about two thirds of the stage, the rest is air and the half-cut slide at each edge.
  const size = Math.min(itemSize, (stage * 0.65) / sum);
  const alpha = THETA_EDGE / edge;
  const k = Math.max(0.2, (MIN_SCALE - Math.cos(THETA_EDGE)) / (1 - MIN_SCALE));
  const arc = size * 0.35;
  return {
    size,
    // Room for the valley (or arch) the slides ride on.
    height: Math.round(size + arc * 0.6),
    half,
    gap: stage / (visible + 1),
    edge,
    alpha,
    k,
    projection: (half * (Math.cos(THETA_EDGE) + k)) / Math.sin(THETA_EDGE),
    arc,
    convex,
  };
}

export function Carousel({
  label,
  children,
  layout = "row",
  index: indexProp,
  defaultIndex = 0,
  onIndexChange,
  slideSize = "min(80cqw, 340px)",
  itemSize = 180,
  visibleSlides = 5,
  curve = "concave",
  slideLabel: slideLabelProp,
  labels,
  interval,
  autoplay = false,
  controls = true,
  className = "",
  style,
  onKeyDown,
  onFocus,
  onBlur,
  ref,
  ...rest
}: CarouselProps) {
  const slides = Children.toArray(children);
  const count = slides.length;
  const text = { ...carouselLabels, ...labels };
  const slideLabel = slideLabelProp ?? ((i: number, n: number) => fillLabel(text.slide, { index: i + 1, count: n }));
  const last = Math.max(0, count - 1);
  const cylinder = layout === "cylinder";
  const id = useId();
  const reduce = useReduceMotion();
  const [own, setIndex] = useControllableState(indexProp, () => clamp(defaultIndex, 0, last), onIndexChange);
  const index = clamp(Math.round(own), 0, last);
  const [startIndex] = useState(index);
  const [playing, setPlaying] = useState(autoplay);
  const [hovered, setHovered] = useState(false);
  const [focusPaused, setFocusPaused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [inView, setInView] = useState(true);
  const [pageVisible, setPageVisible] = useState(true);
  const [announcement, setAnnouncement] = useState("");

  /** The track's place in slide units: 1.5 is halfway from the second slide to the third. The cylinder's runs past both ends. */
  const position = useMotionValue(index);
  const step = useMotionValue(0);
  const x = useTransform(() => -position.get() * step.get());
  // One drain per tab, so a pill that just ran out keeps its state while it shrinks away.
  const drains = useMemo(() => Array.from({ length: count }, () => motionValue(0)), [count]);

  const rootRef = useRef<HTMLElement | null>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const playRef = useRef<HTMLButtonElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const viewportWidth = useRef(0);
  const target = useRef(index);
  const travel = useRef<AnimationPlaybackControls | null>(null);
  const drag = useRef<Drag | null>(null);
  const wheel = useRef({ active: false, raw: 0, timer: 0 });
  const swallowClick = useRef(false);

  const stage = useElementSize(viewportRef);
  const geometry = useMemo(() => cylinderGeometry(stage.width, Math.max(1, visibleSlides), itemSize, curve === "convex"), [stage.width, visibleSlides, itemSize, curve]);
  const canRotate = Boolean(interval) && count > 1 && !reduce;
  const running = canRotate && playing && !hovered && !focusPaused && !dragging && inView && pageVisible;

  /** Pixels the pointer travels for one slide. */
  const pxPerSlide = () => (cylinder ? geometry.gap / DRAG_SPEED : Math.abs(step.get()));
  /** 1 when the next slide lies to the right, -1 in a right-to-left layout. Multiplies every sideways distance. */
  const way = () => (isRtl(rootRef.current) ? -1 : 1);
  const ready = () => count > 1 && pxPerSlide() > 0;
  /** The row resists past its ends; the cylinder has none. */
  const band = (raw: number) => {
    if (cylinder) return raw;
    const size = viewportWidth.current || 1;
    const px = pxPerSlide() || 1;
    if (raw < 0) return -rubberBand(-raw * px, size) / px;
    if (raw > last) return last + rubberBand((raw - last) * px, size) / px;
    return raw;
  };
  const unband = (shown: number) => {
    if (cylinder) return shown;
    const size = viewportWidth.current || 1;
    const px = pxPerSlide() || 1;
    if (shown < 0) return -rubberBandInverse(-shown * px, size) / px;
    if (shown > last) return last + rubberBandInverse((shown - last) * px, size) / px;
    return shown;
  };
  const indexAt = (pos: number) => (cylinder ? ringIndex(pos, count) : clamp(Math.round(pos), 0, last));

  /** Springs the track to `to` (slide units) from wherever it is, carrying the speed it already has. */
  function glide(to: number, velocity = 0, roll = false) {
    travel.current?.stop();
    travel.current = null;
    if (reduce) {
      position.jump(to);
      return;
    }
    travel.current = animate(position, to, { ...(roll ? ROLL : GLIDE), velocity });
  }

  /** Comes to rest on the slide nearest `pos` and makes it current. */
  function land(pos: number, { velocity = 0, announce = true, roll = false }: { velocity?: number; announce?: boolean; roll?: boolean } = {}) {
    const next = cylinder ? Math.round(pos) : clamp(Math.round(pos), 0, last);
    target.current = next;
    glide(next, velocity, roll);
    const i = indexAt(next);
    if (i === index) return;
    setIndex(i);
    if (announce) setAnnouncement(slideLabel(i, count));
  }

  /** Goes to slide `i`; the cylinder takes the shorter way round. */
  function goTo(i: number, announce = true) {
    land(cylinder ? target.current + ringOffset(i, target.current, count) : i, { announce });
  }

  // The row measures the distance between slide centres. Centres ignore each slide's scale, and rects keep the
  // sub-pixel step offsetLeft would round away.
  useLayoutEffect(() => {
    if (cylinder) return;
    const viewport = viewportRef.current;
    const measure = () => {
      const track = trackRef.current;
      const [first, second] = Array.from(track?.children ?? []) as HTMLElement[];
      if (!track || !viewport || !first) return;
      const center = (node: HTMLElement) => {
        const rect = node.getBoundingClientRect();
        return rect.left + rect.width / 2;
      };
      viewportWidth.current = viewport.clientWidth;
      step.set(second ? center(second) - center(first) : first.offsetWidth);
      // The server places the start slide with CSS; from here on the position owns the track.
      track.dataset.measured = "";
    };
    measure();
    if (!viewport || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [cylinder, step, count]);

  // Switching layouts lands on the current slide without travelling.
  useLayoutEffect(() => {
    travel.current?.stop();
    target.current = index;
    position.jump(index);
    // Only a change of layout re-seats the track.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cylinder]);

  // A tab whose slide has been passed by empties at once.
  useEffect(
    () =>
      position.on("change", (value) => {
        drains.forEach((drain, i) => {
          const distance = cylinder ? Math.abs(ringOffset(i, value, count)) : Math.abs(value - i);
          if (i !== indexAt(target.current) && distance >= 1 && drain.get() !== 0) drain.jump(0);
        });
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [position, drains, cylinder, count],
  );

  // An index from outside (a controlled change) moves the track there.
  useEffect(() => {
    if (indexAt(target.current) === index) return;
    const to = cylinder ? target.current + ringOffset(index, target.current, count) : index;
    target.current = to;
    glide(to);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  // Rotation: the current tab's pill drains, then the next slide comes in.
  const advance = useRef(() => {});
  advance.current = () => (cylinder ? land(target.current + 1, { announce: false }) : goTo(index >= last ? 0 : index + 1, false));
  useEffect(() => {
    if (!running || !interval) return;
    const drain = drains[index];
    if (!drain) return;
    const controls = animate(drain, 1, { duration: ((1 - drain.get()) * interval) / 1000, ease: "linear", onComplete: () => advance.current() });
    return () => controls.stop();
  }, [running, index, interval, drains]);

  useEffect(() => {
    const root = rootRef.current;
    if (!interval || !root) return;
    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            if (entry) setInView(entry.isIntersecting);
          });
    observer?.observe(root);
    const onVisibility = () => setPageVisible(document.visibilityState !== "hidden");
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [interval]);

  // A sideways trackpad swipe moves the slides 1:1 and settles on the nearest one once it, momentum included, ends.
  // A mostly vertical one is the page's.
  const onWheel = useRef<(event: WheelEvent) => void>(() => {});
  onWheel.current = (event: WheelEvent) => {
    const state = wheel.current;
    if (!ready() || drag.current) return;
    if (!state.active && Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
    event.preventDefault();
    if (!state.active) {
      state.active = true;
      travel.current?.stop();
      travel.current = null;
      state.raw = unband(position.get());
    }
    state.raw += (way() * event.deltaX * (event.deltaMode === 1 ? 16 : 1)) / pxPerSlide();
    position.set(band(state.raw));
    window.clearTimeout(state.timer);
    state.timer = window.setTimeout(() => {
      state.active = false;
      land(position.get(), { velocity: position.getVelocity(), roll: cylinder });
    }, 120);
  };
  useEffect(() => {
    const viewport = viewportRef.current;
    const state = wheel.current;
    if (!viewport) return;
    const listener = (event: WheelEvent) => onWheel.current(event);
    viewport.addEventListener("wheel", listener, { passive: false });
    return () => {
      viewport.removeEventListener("wheel", listener);
      window.clearTimeout(state.timer);
    };
  }, []);

  useEffect(() => () => travel.current?.stop(), []);

  /** The slide under a point, nearest the centre when two overlap. */
  function slideAt(clientX: number, clientY: number) {
    const nodes = Array.from((cylinder ? stageRef.current : trackRef.current)?.children ?? []) as HTMLElement[];
    let hit: number | null = null;
    let best = Infinity;
    nodes.forEach((node, i) => {
      if (i >= count) return;
      const rect = node.getBoundingClientRect();
      if (clientX < rect.left || clientX > rect.right || (cylinder && (clientY < rect.top || clientY > rect.bottom))) return;
      const distance = cylinder ? Math.abs(ringOffset(i, target.current, count)) : 0;
      if (distance < best) {
        best = distance;
        hit = i;
      }
    });
    return hit;
  }

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (!ready() || drag.current || (event.pointerType === "mouse" && event.button !== 0)) return;
    swallowClick.current = false;
    // Touching a visibly moving track catches it where it is, as a hand stops a spinning wheel. A settling tail is
    // left alone, so a tap still selects.
    const caught = travel.current !== null && position.isAnimating() && Math.abs(position.get() - target.current) * pxPerSlide() > 12;
    if (caught) {
      travel.current?.stop();
      travel.current = null;
    }
    drag.current = { pointer: event.pointerId, startX: event.clientX, startY: event.clientY, origin: 0, locked: null, caught, samples: [] };
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const current = drag.current;
    if (!current || current.pointer !== event.pointerId) return;
    if (!current.locked) {
      const dx = event.clientX - current.startX;
      const dy = event.clientY - current.startY;
      if (Math.abs(dx) < SLOP && Math.abs(dy) < SLOP) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        current.locked = "y";
        return;
      }
      // The slop is used up rather than applied, so the slides start from under the finger without a jump.
      current.locked = "x";
      travel.current?.stop();
      travel.current = null;
      current.startX = event.clientX;
      current.origin = unband(position.get());
      event.currentTarget.setPointerCapture?.(event.pointerId);
      setDragging(true);
    }
    if (current.locked !== "x") return;
    position.set(band(current.origin - (way() * (event.clientX - current.startX)) / pxPerSlide()));
    pushSample(current.samples, { t: event.timeStamp, x: event.clientX, y: event.clientY });
  }

  function finish(event: ReactPointerEvent<HTMLDivElement>, cancelled: boolean) {
    const current = drag.current;
    if (!current || current.pointer !== event.pointerId) return;
    drag.current = null;
    if (current.locked === "x") {
      swallowClick.current = true;
      setDragging(false);
      const px = cancelled ? 0 : way() * releaseVelocity(current.samples, event.timeStamp).x;
      const speed = -px / pxPerSlide();
      const pos = position.get();
      if (cylinder) {
        land(pos + clamp(speed * FLICK_MOMENTUM, -MAX_FLICK, MAX_FLICK), { velocity: speed, roll: true });
        return;
      }
      // The landing slide comes from where the flick would carry the row, not from where the finger let go.
      const from = target.current;
      let to = Math.round(pos - project(px) / pxPerSlide());
      if (Math.abs(px) > FLICK) {
        const direction = px < 0 ? 1 : -1;
        if ((to - from) * direction < 1) to = from + direction;
      }
      // Inside the ends the row moves 1:1 with the pointer, so the sampled speed carries into the spring. Past an end
      // the banded value's own speed is the true one.
      land(to, { velocity: pos >= 0 && pos <= last ? speed : position.getVelocity() });
    } else if (current.caught) {
      swallowClick.current = true;
      land(position.get(), { roll: cylinder });
    } else if (!cancelled && current.locked === null) {
      const hit = slideAt(event.clientX, event.clientY);
      if (hit !== null && hit !== index) {
        swallowClick.current = true;
        goTo(hit);
      }
    } else if (cancelled) {
      land(target.current);
    }
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || count < 2) return;
    const node = event.target as HTMLElement;
    if (node.closest("input, textarea, select, [contenteditable]")) return;
    let next: number | null = null;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      const by = logicalKey(event.key, isRtl(rootRef.current)) === "ArrowRight" ? 1 : -1;
      if (cylinder) land(target.current + by);
      else goTo(clamp(target.current + by, 0, last));
      next = indexAt(target.current);
    } else if (event.key === "Home" || event.key === "End") {
      next = event.key === "Home" ? 0 : last;
      goTo(next);
    }
    if (next === null) return;
    event.preventDefault();
    if (node.getAttribute("role") === "tab") tabRefs.current[next]?.focus({ preventScroll: true });
    else if (viewportRef.current?.contains(node) && node !== viewportRef.current) viewportRef.current?.focus({ preventScroll: true });
  }

  function toggleRotation() {
    const drain = drains[index];
    if (!playing) {
      setPlaying(true);
      return;
    }
    setPlaying(false);
    // Pausing refills the pill: this slide stays until the reader moves on.
    if (drain) {
      if (reduce) drain.jump(0);
      else animate(drain, 0, { duration: durations.slow, ease: easings.out });
    }
  }

  const setRoot = useCallback(
    (node: HTMLElement | null) => {
      rootRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );

  const tabs = controls && count > 1;
  const rootStyle = { ...style, "--carousel-slide": slideSize, "--carousel-start": startIndex } as CSSProperties;
  const iconIn = reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 };
  const iconOut = reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.6, transition: { duration: durations.fast, ease: easings.out } };
  const slideProps = (i: number) => ({
    id: `${id}-slide-${i}`,
    role: tabs ? "tabpanel" : "group",
    "aria-roledescription": text.slideRole,
    "aria-label": slideLabel(i, count),
    inert: i !== index,
  });
  const edgePad = cylinder ? "" : "px-[calc((100cqw-var(--carousel-slide))/2)]";

  return (
    <section
      {...rest}
      ref={setRoot}
      aria-roledescription={text.carousel}
      aria-label={label}
      data-layout={layout}
      style={rootStyle}
      onKeyDown={handleKeyDown}
      onFocus={(event) => {
        onFocus?.(event);
        // Keyboard focus inside pauses rotation; the play button itself does not.
        setFocusPaused(event.target !== playRef.current && event.target.matches(":focus-visible"));
      }}
      onBlur={(event) => {
        onBlur?.(event);
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocusPaused(false);
      }}
      className={`@container grid w-full min-w-0 grid-cols-[minmax(0,1fr)] gap-4 [--carousel-way:1] rtl:[--carousel-way:-1] ${className}`}
    >
      <div
        ref={viewportRef}
        role="group"
        aria-label={text.slides}
        tabIndex={0}
        data-dragging={dragging || undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(event) => finish(event, false)}
        onPointerCancel={(event) => finish(event, true)}
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse") setHovered(true);
        }}
        onPointerLeave={() => setHovered(false)}
        onClickCapture={(event) => {
          if (!swallowClick.current) return;
          event.preventDefault();
          event.stopPropagation();
          swallowClick.current = false;
        }}
        onDragStart={(event) => event.preventDefault()}
        style={cylinder ? { height: geometry.height } : undefined}
        className={`relative min-w-0 cursor-grab touch-pan-y select-none rounded-panel outline-none [-webkit-tap-highlight-color:transparent] data-[dragging]:cursor-grabbing focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-4 focus-visible:ring-offset-page [&_img]:[-webkit-user-drag:none] ${
          cylinder ? "" : "overflow-x-clip"
        }`}
      >
        {cylinder ? (
          // The clip sits on an inner stage, so it cuts the slides at the edges but not the focus ring.
          <div ref={stageRef} className="absolute inset-0 overflow-hidden">
            {slides.map((slide, i) => (
              <CylinderSlide key={isValidElement(slide) && slide.key != null ? slide.key : i} index={i} count={count} position={position} geometry={geometry} {...slideProps(i)}>
                {slide}
              </CylinderSlide>
            ))}
          </div>
        ) : (
          <motion.div
            ref={trackRef}
            style={{ x }}
            className={`flex gap-4 ${edgePad} [&:not([data-measured])]:translate-x-[calc(var(--carousel-way)*var(--carousel-start)*-1*(var(--carousel-slide)+1rem))]`}
          >
            {slides.map((slide, i) => (
              <RowSlide key={isValidElement(slide) && slide.key != null ? slide.key : i} index={i} position={position} {...slideProps(i)}>
                {slide}
              </RowSlide>
            ))}
          </motion.div>
        )}
      </div>
      {tabs && (
        <div className={`flex min-w-0 items-center gap-2 @max-[340px]:gap-1 ${cylinder ? "justify-center" : edgePad}`}>
          {canRotate && (
            <IconButton ref={playRef} variant="outline" size="sm" aria-label={playing ? text.pause : text.start} onClick={toggleRotation}>
              <span className="grid size-4 place-items-center [&_svg]:!size-[15px]">
                <AnimatePresence initial={false}>
                  <motion.span
                    key={playing ? "pause" : "play"}
                    className="col-start-1 row-start-1 grid place-items-center"
                    initial={iconIn}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={iconOut}
                    transition={reduce ? { duration: durations.instant } : { ...springs.snap, opacity: { duration: durations.fast, ease: easings.out } }}
                  >
                    {playing ? <Pause strokeWidth={1.75} fill="currentColor" aria-hidden /> : <Play strokeWidth={1.75} fill="currentColor" aria-hidden />}
                  </motion.span>
                </AnimatePresence>
              </span>
            </IconButton>
          )}
          <div role="tablist" aria-label={text.chooseSlide} className="flex min-w-0 flex-wrap items-center">
            {slides.map((_, i) => (
              <CarouselDot
                key={i}
                index={i}
                count={count}
                cylinder={cylinder}
                position={position}
                drain={drains[i]!}
                selected={i === index}
                label={slideLabel(i, count)}
                controls={`${id}-slide-${i}`}
                tabRef={(node) => {
                  tabRefs.current[i] = node;
                }}
                onSelect={() => goTo(i)}
              />
            ))}
          </div>
          <div className={`flex shrink-0 gap-2 @max-[340px]:gap-1 ${cylinder ? "" : "ms-auto"}`}>
            <IconButton
              variant="outline"
              size="sm"
              aria-label={text.previous}
              aria-disabled={!cylinder && index === 0 ? true : undefined}
              onClick={() => (cylinder ? land(target.current - 1) : target.current > 0 && goTo(target.current - 1))}
              className="aria-disabled:cursor-default aria-disabled:opacity-45"
            >
              <ChevronLeft strokeWidth={1.75} aria-hidden className="rtl:-scale-x-100" />
            </IconButton>
            <IconButton
              variant="outline"
              size="sm"
              aria-label={text.next}
              aria-disabled={!cylinder && index === last ? true : undefined}
              onClick={() => (cylinder ? land(target.current + 1) : target.current < last && goTo(target.current + 1))}
              className="aria-disabled:cursor-default aria-disabled:opacity-45"
            >
              <ChevronRight strokeWidth={1.75} aria-hidden className="rtl:-scale-x-100" />
            </IconButton>
          </div>
        </div>
      )}
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </span>
    </section>
  );
}

interface SlideProps {
  id: string;
  role: string;
  "aria-roledescription": string;
  "aria-label": string;
  inert: boolean;
  index: number;
  position: MotionValue<number>;
  children: ReactNode;
}

/** A row slide shrinks and dims with its distance from the centre, read from the track's position so it never lags the finger. */
function RowSlide({ index, position, children, ...rest }: SlideProps) {
  const scale = useTransform(position, [index - 1, index, index + 1], [SCALE, 1, SCALE]);
  const opacity = useTransform(position, [index - 1, index, index + 1], [DIM, 1, DIM]);
  return (
    <motion.div {...rest} style={{ scale, opacity }} className="min-w-0 shrink-0 grow-0 basis-[var(--carousel-slide)] origin-center">
      {children}
    </motion.div>
  );
}

/**
 * A cylinder slide sits on the drum's wall at the angle its distance from the centre gives, seen through one
 * perspective: place, size and height share a single depth term, so nothing overlaps or reorders. The edge is the exit.
 */
function CylinderSlide({ index, count, position, geometry: g, children, ...rest }: SlideProps & { count: number; geometry: Cylinder }) {
  const offset = useTransform(() => ringOffset(index, position.get(), count));
  // The concave wall follows the inside perspective (slow, tight centre); the convex one spaces evenly, since the inside
  // projection would push its big centre slides into each other.
  const x = useTransform(() => {
    const o = offset.get();
    if (g.convex) return o * g.gap;
    const theta = clamp(o * g.alpha, -THETA_CLAMP, THETA_CLAMP);
    return (g.projection * Math.sin(theta)) / (Math.cos(theta) + g.k);
  });
  // Linear in wall angle, so every step out (or in) is visibly bigger than the last.
  const scale = useTransform(() => {
    const t = Math.min(Math.abs(offset.get()) / g.edge, THETA_CLAMP / THETA_EDGE);
    return g.convex ? 1 - (1 - MIN_SCALE) * t : MIN_SCALE + (1 - MIN_SCALE) * t;
  });
  // A parabola across the stage: a valley inside the drum, an arch outside. Unclamped, so slides entering never pop.
  const y = useTransform(() => {
    const t = x.get() / (g.half || 1);
    const valley = g.arc * (0.5 - t * t) * 0.6;
    return g.convex ? -valley : valley;
  });
  const visibility = useTransform(() => (Math.abs(x.get()) > g.half + g.size ? "hidden" : "visible"));
  // In CSS, so the server draws a right-to-left page the right way round too.
  const place = useTransform(x, (value) => `calc(var(--carousel-way) * ${value}px)`);
  return (
    <motion.div
      {...rest}
      style={{ x: place, y, scale, visibility, width: g.size, height: g.size, marginLeft: -g.size / 2, marginTop: -g.size / 2 }}
      className="absolute left-1/2 top-1/2"
    >
      {children}
    </motion.div>
  );
}

/** Each tab grows toward a pill as the slides near its slide, so the pill hands over continuously instead of hopping. */
function CarouselDot({
  index,
  count,
  cylinder,
  position,
  drain,
  selected,
  label,
  controls,
  tabRef,
  onSelect,
}: {
  index: number;
  count: number;
  cylinder: boolean;
  position: MotionValue<number>;
  drain: MotionValue<number>;
  selected: boolean;
  label: string;
  controls: string;
  tabRef: Ref<HTMLButtonElement>;
  onSelect: () => void;
}) {
  const emphasis = useTransform(() => {
    const p = position.get();
    const distance = cylinder ? Math.abs(ringOffset(index, p, count)) : Math.abs(clamp(p, 0, count - 1) - index);
    return Math.max(0, 1 - distance);
  });
  const width = useTransform(emphasis, (value) => DOT + (PILL - DOT) * value);
  return (
    <button
      ref={tabRef}
      type="button"
      role="tab"
      aria-selected={selected}
      aria-controls={controls}
      aria-label={label}
      tabIndex={selected ? 0 : -1}
      onClick={onSelect}
      className="group/dot grid h-8 w-7 shrink-0 place-items-center rounded-full outline-none [-webkit-tap-highlight-color:transparent] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal"
    >
      <motion.span aria-hidden style={{ width }} className="relative block h-1.5 overflow-hidden rounded-full bg-rail-strong transition-colors duration-150 group-hover/dot:bg-ink-faint">
        <motion.span style={{ opacity: emphasis }} className="absolute inset-0 bg-ink" />
        <motion.span style={{ scaleX: drain }} className="absolute inset-0 origin-right bg-rail-strong rtl:origin-left" />
      </motion.span>
    </button>
  );
}
