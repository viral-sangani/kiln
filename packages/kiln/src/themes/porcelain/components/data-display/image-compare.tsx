/*!
 * Kiln · Porcelain · Image compare
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/image-compare/image-compare.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/before-after-slider.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: token utilities instead of CSS modules; Kiln's value / defaultValue / onValueChange; beUI's sweep
 * on first view and its disabled state; the slider's value and keys now follow the WAI-ARIA slider pattern (Right and
 * Up raise it, Home is the minimum), where Arc's value fell as the divider moved right; the motion tokens.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent, type ReactNode, type Ref } from "react";
import { animate, motion, useInView, useMotionValue, useTransform, type AnimationPlaybackControls } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings } from "../../../../core/motion.js";
import { clamp } from "../../../../core/media.js";

export type ImageCompareOrientation = "horizontal" | "vertical";

type NativeDiv = Omit<ComponentProps<"div">, "children" | "defaultValue" | "onChange">;

export interface ImageCompareProps extends NativeDiv {
  /** The original, on the left (or top). Pass an image with its own alt text; it is sized to cover the frame. */
  before: ReactNode;
  /** The result, on the right (or bottom), the same size as `before`. */
  after: ReactNode;
  /** Where the divider sits, in percent of the frame from the left (or top): how much of `before` shows. Controlled. */
  value?: number;
  /** Where the divider starts, uncontrolled, e.g. 50. */
  defaultValue?: number;
  /** Called with the divider's new place, in percent, as it moves. */
  onValueChange?: (value: number) => void;
  /** "vertical" stacks the images top and bottom. Changing it swings the divider a quarter turn. */
  orientation?: ImageCompareOrientation;
  /** Captions over each side, e.g. ["Original", "Retouched"]. They fade as the divider reaches them. False hides them. */
  captions?: [string, string] | false;
  /** Names the divider for screen readers, e.g. "Retouch comparison". */
  label?: string;
  /** The frame's proportions, as a CSS aspect-ratio, e.g. "16 / 9". */
  aspectRatio?: string;
  /** Sweeps the divider once, a little each way, when the frame first scrolls into view, to show that it moves. Off with reduced motion. */
  hint?: boolean;
  /** Locks the divider and dims the frame. */
  disabled?: boolean;
  /** The frame. */
  ref?: Ref<HTMLDivElement>;
}

type Metrics = { w: number; h: number; bw: number; bh: number; aw: number; ah: number };
type Drag = { pointer: number; grab: number; press: boolean; started: boolean; x: number; y: number; raw: number };

/** Motion drops velocity on time-defined springs, so hand-offs run them written as stiffness and damping, settling far below a pixel. */
const physical = (visualDuration: number, bounce: number) => {
  const root = (2 * Math.PI) / (visualDuration * 1.2);
  return { type: "spring" as const, stiffness: root * root, damping: 2 * (1 - bounce) * root, restDelta: 0.002, restSpeed: 0.02 };
};
const moveSpring = physical(0.3, 0.12);
const turnSpring = physical(0.45, 0.1);
/** Rubber-band travel past an edge, the handle's inset from the frame, how far it gives inside that inset, a key press at a limit, the caption inset. */
const STRETCH = 9;
const MARGIN = 42;
const GIVE = 12;
const BUMP_PX = 150;
const INSET = 12;
/** How far, in percent, the first-view hint sweeps each way, and how long it takes. */
const HINT_REACH = 10;
const HINT_DURATION = 1.6;
const lerp = (from: number, to: number, amount: number) => from + (to - from) * amount;
/** iOS style resistance: travel past a limit gives less and less, and never more than `limit` pixels. */
const rubber = (distance: number, limit = STRETCH) => Math.sign(distance) * (1 - 1 / ((Math.abs(distance) * 0.55) / limit + 1)) * limit;
/** The handle keeps the line's pace in the middle and slows smoothly near an edge, so it is never cut off. */
const give = (distance: number) => GIVE * (1 - 1 / (distance / GIVE + 1));
const soften = (at: number, size: number) => (at < MARGIN ? MARGIN - give(MARGIN - at) : at > size - MARGIN ? size - MARGIN + give(at - size + MARGIN) : at);
const fade = (room: number) => clamp(room / 28, 0, 1);

/** The before side of a line through `center` at `angle`, cut from the frame: the clip while the divider turns. */
function halfPlane(w: number, h: number, center: [number, number], angle: number) {
  const nx = -Math.cos(angle);
  const ny = -Math.sin(angle);
  const side = ([x, y]: [number, number]) => (x - center[0]) * nx + (y - center[1]) * ny;
  const corners: [number, number][] = [
    [0, 0],
    [w, 0],
    [w, h],
    [0, h],
  ];
  const points: [number, number][] = [];
  corners.forEach((corner, i) => {
    const next = corners[(i + 1) % 4]!;
    const a = side(corner);
    const b = side(next);
    if (a >= 0) points.push(corner);
    if (a >= 0 !== b >= 0) {
      const t = a / (a - b);
      points.push([corner[0] + (next[0] - corner[0]) * t, corner[1] + (next[1] - corner[1]) * t]);
    }
  });
  return points.length ? `polygon(${points.map(([x, y]) => `${x.toFixed(2)}px ${y.toFixed(2)}px`).join(", ")})` : "inset(50%)";
}

/**
 * Before and after, split by a divider. Drag anywhere to move it: the handle follows 1:1, rubber-bands past the edges
 * and stays where it is let go. A press on the image springs the divider there; on touch the press waits for a
 * sideways drag so the page still scrolls. Arrow keys step 1% (Shift 10%), Home and End show one side whole, and a
 * double-click on the handle springs it back to the middle.
 */
export function ImageCompare({
  before,
  after,
  value,
  defaultValue = 50,
  onValueChange,
  orientation = "horizontal",
  captions = ["Before", "After"],
  label = "Before and after",
  aspectRatio = "3 / 2",
  hint = false,
  disabled = false,
  className = "",
  style,
  ref,
  ...rest
}: ImageCompareProps) {
  const lensSkin = useSkin("lens", "selection");
  const reduce = useReduceMotion();
  const vertical = orientation === "vertical";
  const [internal, setInternal] = useState(() => clamp(defaultValue, 0, 100));
  const current = clamp(value ?? internal, 0, 100);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const handleRef = useRef<HTMLDivElement>(null);
  const beforeChip = useRef<HTMLSpanElement>(null);
  const afterChip = useRef<HTMLSpanElement>(null);
  const latest = useRef(current);
  const goal = useRef(current);
  const drag = useRef<Drag | null>(null);
  const pressedHandle = useRef(false);
  const [dragging, setDragging] = useState(false);
  const [quiet, setQuiet] = useState(false);
  const inView = useInView(rootRef, { once: true, amount: 0.6 });
  // The hint plays once per mount, and never after the reader has touched the divider.
  const hintState = useRef<"pending" | "done">(hint ? "pending" : "done");
  const hintRun = useRef<AnimationPlaybackControls | null>(null);

  // The divider is a committed position plus a catch-up offset: a press springs the offset to zero while the pointer
  // moves the position 1:1, so the divider glides to the finger and never trails it.
  const pos = useMotionValue(current);
  const lag = useMotionValue(0);
  const theta = useMotionValue(vertical ? 90 : 0);
  const metrics = useMotionValue<Metrics>({ w: 0, h: 0, bw: 0, bh: 0, aw: 0, ah: 0 });
  const shown = useTransform(() => pos.get() + lag.get());
  const turn = useTransform(() => clamp(theta.get() / 90, 0, 1));
  /** The divider's pivot in pixels, blending from the side-by-side layout to the stacked one as it turns. */
  const center = (p: number, m: Metrics): [number, number] => [lerp((p / 100) * m.w, m.w / 2, turn.get()), lerp(m.h / 2, (p / 100) * m.h, turn.get())];
  // At rest every style is a percentage, so the server renders it and a resize never lags; only a turn uses pixels.
  const clipPath = useTransform(() => {
    const angle = theta.get();
    const p = clamp(shown.get(), 0, 100);
    const m = metrics.get();
    if (angle === 0 || !m.w) return angle >= 45 ? `inset(0 0 ${(100 - p).toFixed(3)}% 0)` : `inset(0 ${(100 - p).toFixed(3)}% 0 0)`;
    if (angle === 90) return `inset(0 0 ${(100 - p).toFixed(3)}% 0)`;
    return halfPlane(m.w, m.h, center(p, m), (angle * Math.PI) / 180);
  });
  const atRest = (angle: number, m: Metrics) => angle === 0 || angle === 90 || !m.w;
  const pivotX = useTransform(() => {
    const angle = theta.get();
    const m = metrics.get();
    return atRest(angle, m) ? (angle >= 45 ? "50%" : `${shown.get()}%`) : `${center(shown.get(), m)[0]}px`;
  });
  const pivotY = useTransform(() => {
    const angle = theta.get();
    const m = metrics.get();
    return atRest(angle, m) ? (angle >= 45 ? `${shown.get()}%` : "50%") : `${center(shown.get(), m)[1]}px`;
  });
  /** How far the handle sits from the line along the drag axis, so it stays whole near an edge. */
  const offset = () => {
    const m = metrics.get();
    if (!m.w) return 0;
    const p = shown.get();
    const x = (p / 100) * m.w;
    const y = (p / 100) * m.h;
    return lerp(soften(x, m.w) - x, soften(y, m.h) - y, turn.get());
  };
  const handleX = useTransform(() => offset() * Math.cos((theta.get() * Math.PI) / 180));
  const handleY = useTransform(() => offset() * Math.sin((theta.get() * Math.PI) / 180));
  // Captions fade as the divider reaches them, and hand over mid-turn when the after caption changes corner.
  const beforeOpacity = useTransform(() => {
    const m = metrics.get();
    const k = turn.get();
    const p = clamp(shown.get(), 0, 100);
    const across = clamp(1 - k * 3, 0, 1);
    const down = clamp(k * 3 - 2, 0, 1);
    if (!m.w) return across + down;
    return across * fade((p / 100) * m.w - (INSET + m.bw + 8)) + down * fade((p / 100) * m.h - (INSET + m.bh + 8));
  });
  const afterAcross = useTransform(() => {
    const m = metrics.get();
    const k = clamp(1 - turn.get() * 3, 0, 1);
    return m.w ? k * fade(m.w - INSET - m.aw - 8 - (clamp(shown.get(), 0, 100) / 100) * m.w) : k;
  });
  const afterDown = useTransform(() => {
    const m = metrics.get();
    const k = clamp(turn.get() * 3 - 2, 0, 1);
    return m.w ? k * fade(m.h - INSET - m.ah - 8 - (clamp(shown.get(), 0, 100) / 100) * m.h) : k;
  });

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || typeof ResizeObserver === "undefined") return;
    const measure = () =>
      metrics.set({
        w: root.clientWidth,
        h: root.clientHeight,
        bw: beforeChip.current?.offsetWidth ?? 0,
        bh: beforeChip.current?.offsetHeight ?? 0,
        aw: afterChip.current?.offsetWidth ?? 0,
        ah: afterChip.current?.offsetHeight ?? 0,
      });
    const observer = new ResizeObserver(measure);
    [root, beforeChip.current, afterChip.current].forEach((node) => node && observer.observe(node));
    measure();
    return () => observer.disconnect();
  }, [metrics]);

  // A new orientation swings the divider a quarter turn about its pivot while the clip follows it.
  useEffect(() => {
    const target = vertical ? 90 : 0;
    if (theta.get() === target) return;
    if (reduce) theta.jump(target);
    else animate(theta, target, turnSpring);
  }, [reduce, theta, vertical]);

  // Places that arrive from outside a drag (props, keys, a double-click) spring the divider there.
  useLayoutEffect(() => {
    latest.current = current;
    if (drag.current?.started || goal.current === current) return;
    goal.current = current;
    stopHint();
    const from = pos.get() + lag.get();
    lag.jump(0);
    pos.jump(from);
    if (reduce) pos.jump(current);
    else animate(pos, current, moveSpring);
  });

  // The hint moves only the picture, never the value, so screen readers hear nothing and a controlled parent sees no change.
  useEffect(() => {
    if (!inView || reduce || disabled || hintState.current !== "pending") return;
    const from = pos.get();
    const run = animate(pos, [from, Math.min(100, from + HINT_REACH), Math.max(0, from - HINT_REACH), from], {
      duration: HINT_DURATION,
      ease: easings.inOut,
      times: [0, 0.3, 0.7, 1],
      delay: 0.25,
    });
    hintRun.current = run;
    // Done once it finishes or the reader cuts in, so a cleanup that stopped it early lets the next run play it again.
    run.then(() => {
      if (hintRun.current !== run) return;
      hintRun.current = null;
      hintState.current = "done";
    });
    return () => {
      if (hintRun.current !== run) return;
      run.stop();
      hintRun.current = null;
      pos.jump(from);
    };
  }, [inView, reduce, disabled, pos]);

  /** Any input ends the hint where the value says the divider is. */
  function stopHint() {
    hintState.current = "done";
    if (!hintRun.current) return;
    hintRun.current.stop();
    hintRun.current = null;
    pos.jump(latest.current);
  }

  function commit(next: number, live = false) {
    if (live && Math.round(next) === Math.round(latest.current)) return;
    const rounded = Number(next.toFixed(2));
    if (rounded === latest.current) return;
    latest.current = rounded;
    if (value === undefined) setInternal(rounded);
    onValueChange?.(rounded);
  }

  const percentAt = (event: PointerEvent<HTMLDivElement>) => {
    const rect = rootRef.current!.getBoundingClientRect();
    return vertical ? ((event.clientY - rect.top) / (rect.height || 1)) * 100 : ((event.clientX - rect.left) / (rect.width || 1)) * 100;
  };
  const axisSize = () => {
    const rect = rootRef.current?.getBoundingClientRect();
    return (vertical ? rect?.height : rect?.width) || 1;
  };
  /** Focus that follows a pointer keeps the handle quiet: no ring until a key is pressed. */
  function focusQuietly() {
    const node = handleRef.current;
    if (!node || document.activeElement === node) return;
    setQuiet(true);
    node.focus({ preventScroll: true });
  }

  function start(state: Drag, at: number) {
    const from = pos.get() + lag.get();
    state.started = true;
    state.grab = state.press ? 0 : at - from;
    lag.jump(0);
    pos.jump(from);
    setDragging(true);
    focusQuietly();
    follow(state, at, true);
  }
  /** Puts the line under the pointer, with resistance past the edges, and commits the place once per whole percent. */
  function follow(state: Drag, at: number, first = false) {
    const raw = at - state.grab;
    const size = axisSize();
    const edge = clamp(raw, 0, 100);
    const placed = reduce ? edge : edge + (rubber(((raw - edge) / 100) * size) / size) * 100;
    state.raw = raw;
    if (first && state.press && !reduce) {
      const from = pos.get();
      pos.jump(placed);
      lag.jump(from - placed);
      animate(lag, 0, moveSpring);
    } else pos.set(placed);
    commit(edge, true);
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (disabled || event.button !== 0 || !event.isPrimary || !rootRef.current) return;
    stopHint();
    const onHandle = !!(event.target as HTMLElement).closest("[data-handle]");
    pressedHandle.current = onHandle;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const state: Drag = { pointer: event.pointerId, grab: 0, press: !onHandle, started: false, x: event.clientX, y: event.clientY, raw: 0 };
    drag.current = state;
    // A finger on the photo may be scrolling the page, so it waits for a sideways drag; a mouse or the handle answers at once.
    if (event.pointerType !== "touch" || onHandle) start(state, percentAt(event));
  }
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const state = drag.current;
    if (!state || state.pointer !== event.pointerId) return;
    if (!state.started) {
      const along = Math.abs(vertical ? event.clientY - state.y : event.clientX - state.x);
      const across = Math.abs(vertical ? event.clientX - state.x : event.clientY - state.y);
      if (along < 6 && across < 6) return;
      if (across > along) {
        drag.current = null;
        return;
      }
      start(state, percentAt(event));
      return;
    }
    follow(state, percentAt(event));
  }
  function onPointerEnd(event: PointerEvent<HTMLDivElement>) {
    const state = drag.current;
    if (!state || state.pointer !== event.pointerId) return;
    drag.current = null;
    // A tap on the photo moves the divider there.
    if (!state.started) {
      if (event.type === "pointerup") {
        focusQuietly();
        commit(clamp(percentAt(event), 0, 100));
      }
      return;
    }
    // The divider stays where it was let go. Past an edge, or still catching up with a press, it springs on with the speed it had.
    const from = pos.get() + lag.get();
    const velocity = lag.getVelocity() + (from > 100 || from < 0 ? pos.getVelocity() : 0);
    const target = clamp(lag.get() !== 0 ? state.raw : from, 0, 100);
    lag.jump(0);
    pos.jump(from);
    goal.current = Number(target.toFixed(2));
    if (from !== target) {
      if (reduce) pos.jump(target);
      else animate(pos, target, { ...moveSpring, velocity });
    }
    commit(target);
    setDragging(false);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (disabled) return;
    const large = event.shiftKey ? 10 : 1;
    // The slider's value is the share of `before` when side by side and of `after` when stacked, so Right and Up
    // always raise it and each arrow moves the divider the way it points.
    const sign = vertical ? -1 : 1;
    const toward: Record<string, number> = { ArrowRight: large, ArrowUp: large, ArrowLeft: -large, ArrowDown: -large, PageUp: 10, PageDown: -10 };
    let next: number;
    if (event.key === "Home") next = vertical ? 100 : 0;
    else if (event.key === "End") next = vertical ? 0 : 100;
    else if (event.key in toward) next = Math.round(latest.current) + sign * toward[event.key]!;
    else return;
    event.preventDefault();
    setQuiet(false);
    stopHint();
    const clamped = clamp(next, 0, 100);
    if (clamped === latest.current) {
      if (!reduce && next !== clamped) animate(pos, goal.current, { ...moveSpring, velocity: ((Math.sign(next - clamped) * BUMP_PX) / axisSize()) * 100 });
      return;
    }
    commit(clamped);
  }

  const setRoot = (node: HTMLDivElement | null) => {
    rootRef.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  };
  const share = Math.round(vertical ? 100 - current : current);
  const capsule = dragging ? (vertical ? { width: 36, height: 56 } : { width: 56, height: 36 }) : { width: 40, height: 40 };
  const morph = reduce ? { duration: 0 } : moveSpring;
  const chip = "pointer-events-none absolute z-[1] rounded-full bg-float/80 px-2.5 py-0.5 text-caption font-medium leading-5 text-ink shadow-hairline backdrop-blur-md backdrop-saturate-150";

  return (
    <div
      {...rest}
      ref={setRoot}
      data-orientation={orientation}
      data-dragging={dragging || undefined}
      data-disabled={disabled || undefined}
      style={{ ...style, aspectRatio }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onLostPointerCapture={onPointerEnd}
      onMouseDown={(event) => event.preventDefault()}
      onDragStart={(event) => event.preventDefault()}
      // Pointer capture sends the double-click to the frame, so it checks where the presses began.
      onDoubleClick={() => {
        if (!disabled && pressedHandle.current && latest.current !== 50) commit(50);
      }}
      className={`group/compare relative isolate block w-full touch-pan-y select-none overflow-clip rounded-panel bg-inset [-webkit-tap-highlight-color:transparent] [container-type:size] data-[orientation=vertical]:touch-pan-x ${
        disabled ? "cursor-default opacity-60" : vertical ? "cursor-ns-resize" : "cursor-ew-resize"
      } after:pointer-events-none after:absolute after:inset-0 after:z-[3] after:rounded-[inherit] after:shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--kiln-ink)_8%,transparent)] ${className}`}
    >
      <div className="absolute inset-0 [&_:is(img,picture,video)]:pointer-events-none [&_:is(img,picture,video)]:block [&_:is(img,picture,video)]:size-full [&_:is(img,picture,video)]:object-cover [&_img]:[-webkit-user-drag:none]">{after}</div>
      <motion.div
        style={{ clipPath }}
        className="absolute inset-0 [&_:is(img,picture,video)]:pointer-events-none [&_:is(img,picture,video)]:block [&_:is(img,picture,video)]:size-full [&_:is(img,picture,video)]:object-cover [&_img]:[-webkit-user-drag:none]"
      >
        {before}
      </motion.div>
      {captions && (
        <>
          <motion.span ref={beforeChip} aria-hidden style={{ opacity: beforeOpacity }} className={`${chip} left-3 top-3`}>
            {captions[0]}
          </motion.span>
          <motion.span ref={afterChip} aria-hidden style={{ opacity: afterAcross }} className={`${chip} right-3 top-3`}>
            {captions[1]}
          </motion.span>
          <motion.span aria-hidden style={{ opacity: afterDown }} className={`${chip} bottom-3 left-3`}>
            {captions[1]}
          </motion.span>
        </>
      )}
      {/* The pivot is a frame-sized layer moved by a share of itself; its top-left corner is the divider's centre. */}
      <motion.div onUpdate={lensSkin?.moved && (() => handleRef.current && lensSkin.moved?.(handleRef.current))} style={{ x: pivotX, y: pivotY }} className="pointer-events-none absolute inset-0 z-[2]">
        <motion.span style={{ rotate: theta }} className="absolute left-0 top-0 size-0">
          {/* The line sits on photography, not on the page, so it stays light in Dark too. */}
          <span className="absolute -left-px top-[calc((100cqw+100cqh)*-1)] h-[calc((100cqw+100cqh)*2)] w-0.5 bg-glint shadow-[0_0_0_0.5px_color-mix(in_oklab,var(--kiln-shade)_18%,transparent)]" />
        </motion.span>
        <motion.span onUpdate={lensSkin?.moved && (() => handleRef.current && lensSkin.moved?.(handleRef.current))} style={{ x: handleX, y: handleY }} className="absolute left-0 top-0">
          <motion.div
            {...lensSkin?.host}
            ref={handleRef}
            data-handle=""
            data-quiet={quiet || undefined}
            role="slider"
            tabIndex={disabled ? -1 : 0}
            aria-label={label}
            aria-orientation={orientation}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={share}
            aria-valuetext={`${share}% ${vertical ? captions ? captions[1].toLowerCase() : "after" : captions ? captions[0].toLowerCase() : "before"}`}
            aria-disabled={disabled || undefined}
            initial={false}
            animate={capsule}
            transition={morph}
            onKeyDown={onKeyDown}
            onBlur={() => setQuiet(false)}
            className="pointer-events-auto absolute left-0 top-0 box-border grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-line bg-float text-ink shadow-floating outline-none transition-[border-color,box-shadow] duration-150 after:absolute after:-inset-2 after:rounded-[inherit] group-hover/compare:border-rail-strong focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel data-[quiet]:ring-0 data-[quiet]:ring-offset-0"
          >
            {lensSkin?.layer}
            <motion.span aria-hidden dir="ltr" style={{ rotate: theta }} className="flex items-center">
              <motion.span initial={false} animate={{ x: dragging && !reduce ? -4 : 0 }} transition={morph} className="-mx-[2.5px] grid place-items-center">
                <ChevronLeft className="size-4" strokeWidth={1.75} />
              </motion.span>
              <motion.span initial={false} animate={{ x: dragging && !reduce ? 4 : 0 }} transition={morph} className="-mx-[2.5px] grid place-items-center">
                <ChevronRight className="size-4" strokeWidth={1.75} />
              </motion.span>
            </motion.span>
          </motion.div>
        </motion.span>
      </motion.div>
    </div>
  );
}
