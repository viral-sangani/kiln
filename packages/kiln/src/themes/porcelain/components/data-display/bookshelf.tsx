/*!
 * Kiln · Porcelain · Bookshelf
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/bookshelf.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: books take a `tone` from Porcelain's contrast-checked token pairs (a raw colour stays possible),
 * shading and shadows are mixed from the shade and glint tokens; the focus ring is the signal colour; Kiln's
 * controllable value, reduced-motion hook and pointer helpers; no sounds; secondary text no longer fades below AA.
 */
"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type WheelEvent as ReactWheelEvent } from "react";
import { animate, motion, useMotionValue, useSpring, useTransform, type MotionValue, type Transition } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { clamp, useHoverCapable } from "../../../../core/media.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { composeHandlers } from "../../../../core/handlers.js";

export type BookshelfTone = "paper" | "stone" | "ink" | "night" | "signal" | "clay";

export interface BookshelfBook {
  /** Unique key, also the open `value`. */
  id: string;
  /** Printed on the spine and the cover, and the book's accessible name, e.g. "The Quiet Harbour". */
  title: string;
  /** Printed on the spine and the cover and added to the accessible name. */
  author?: string;
  /** The cloth: a pair of Porcelain tokens whose text contrast is checked in Light and Dark. */
  tone?: BookshelfTone;
  /** A cloth colour of your own instead of `tone`, any CSS colour. Pair it with `textColor`; you own its contrast. */
  color?: string;
  /** The text colour on `color`. */
  textColor?: string;
  /** A front cover image. Without one the cover is typeset from the title and author. */
  coverImage?: string;
  /** Spine width in px. */
  thickness?: number;
}

type NativeDiv = Omit<ComponentProps<"div">, "children" | "defaultValue" | "onChange">;

export interface BookshelfProps extends NativeDiv {
  /** The books, left to right. */
  books: BookshelfBook[];
  /** The open book's id, or null. Controlled. */
  value?: string | null;
  /** The book open at first, uncontrolled. */
  defaultValue?: string | null;
  /** Called with a book's id when it comes out, and with null when it goes back. */
  onValueChange?: (id: string | null) => void;
  /** Book height in px; the shelf scales down to fit a narrow column. */
  height?: number;
  /** Cover width as a share of the height, e.g. 0.68. */
  coverRatio?: number;
  /** Room between closed books, in px. */
  gap?: number;
  /** Extra room either side of the open book, in px. */
  openGap?: number;
  /** Leans the open cover toward the mouse. Mouse only, and off with reduced motion. */
  tilt?: boolean;
  /** Names the shelf for screen readers, e.g. "Reading list". */
  label?: string;
}

const TONES: Record<BookshelfTone, string> = {
  paper: "bg-panel text-ink dark:bg-float",
  stone: "bg-tint text-ink",
  ink: "bg-contrast text-on-contrast",
  night: "bg-spotlight text-on-spotlight",
  signal: "bg-signal-wash text-signal-ink",
  clay: "bg-[color-mix(in_oklab,var(--kiln-viz-2)_22%,var(--kiln-on-contrast))] text-[color-mix(in_oklab,var(--kiln-viz-2)_40%,var(--kiln-ink))]",
};
const TONE_ORDER: BookshelfTone[] = ["night", "signal", "paper", "clay", "ink", "stone"];

// A book turning in 3D reads as a thing, so it takes a little longer than an interface move. Opening pulls the book
// forward and turns it a beat later; closing turns it back first and pushes it in a beat later.
const PULL = { duration: 0.42, ease: easings.out };
const TURN = { duration: 0.5, ease: easings.out };
const LAG = 0.08;
const INSTANT = { duration: 0 };
const FADE = { duration: 0.2, ease: easings.out };
const DEFAULT_THICKNESS = 40;
const PERSPECTIVE = 1600;
/** How far the open book comes toward the reader, past the spines. */
const PULL_DEPTH = 40;
/** Hover: a finger hooks the top of the spine, lifts it and tips it out a little. */
const HOVER_LIFT = 8;
const HOVER_DEPTH = 10;
const HOVER_TIP = 5;
/** The open cover's largest lean toward the mouse, in degrees. */
const MAX_TILT = 6;
/** Shade on a face turned side-on to the reader. */
const SIDE_SHADE = 0.5;
/** A drag starts after this many px sideways; a released drag glides on by its speed times FLING; past an end it follows at RUBBER. */
const DRAG_SLOP = 6;
const FLING = 0.22;
const RUBBER = 0.3;
const MOUSE = { stiffness: 300, damping: 30 };

const shade = (share: number) => `color-mix(in oklab, var(--kiln-shade) ${share}%, transparent)`;
const glint = (share: number) => `color-mix(in oklab, var(--kiln-glint) ${share}%, transparent)`;
// Rounded cloth: a dark rim on each edge and a soft highlight.
const SPINE_CLOTH = `linear-gradient(90deg, ${shade(28)}, ${glint(14)} 28%, transparent 55%, ${shade(22)})`;
// The hinge: the board folds into the spine a few px in from the edge.
const COVER_HINGE = `linear-gradient(90deg, ${shade(35)}, ${glint(10)} 3%, ${shade(12)} 5%, transparent 9%)`;
// The focus ring is drawn on the book's faces, so it follows the 3D book, not the flat button that holds focus.
const FOCUS_RING = "group-has-[button:focus-visible]:outline-2 group-has-[button:focus-visible]:outline-offset-2 group-has-[button:focus-visible]:outline-signal";

type Layout = { slots: number[]; width: number };

function layoutShelf(books: BookshelfBook[], openIndex: number, cover: number, gap: number, openGap: number): Layout {
  const slots: number[] = [];
  let x = 0;
  books.forEach((book, i) => {
    const open = i === openIndex;
    if (i > 0) x += open || i - 1 === openIndex ? openGap : gap;
    slots.push(x);
    x += open ? cover : (book.thickness ?? DEFAULT_THICKNESS);
  });
  return { slots, width: x };
}

/**
 * A row of book spines. Pick one and it slides off the shelf and turns to show its cover while its neighbours make
 * room; pick it again, press Escape or pick another to put it back. Arrow keys move along the shelf, and with a book
 * open they pull out the next one. A shelf wider than its column can be swiped sideways.
 */
export function Bookshelf({
  books,
  value,
  defaultValue = null,
  onValueChange,
  height = 300,
  coverRatio = 0.68,
  gap = 3,
  openGap = 16,
  tilt = true,
  label = "Bookshelf",
  className = "",
  style,
  ref,
  onPointerDown: onPointerDownProp,
  onPointerMove: onPointerMoveProp,
  onPointerUp: onPointerUpProp,
  onPointerCancel: onPointerCancelProp,
  onWheel: onWheelProp,
  onClickCapture: onClickCaptureProp,
  ...rest
}: BookshelfProps) {
  const reduce = useReduceMotion();
  const canHover = useHoverCapable();
  const [openId, setOpenId] = useControllableState<string | null>(value, defaultValue, onValueChange);
  const openIndex = books.findIndex((book) => book.id === openId);
  // The book that just closed keeps painting above its neighbours until it is back on the shelf.
  const [closingId, setClosingId] = useState<string | null>(null);

  const setOpen = (id: string | null) => {
    if (id === openId) return;
    setClosingId(openId);
    setOpenId(id);
  };

  const cover = Math.round(height * coverRatio);
  const closed = layoutShelf(books, -1, cover, gap, openGap);
  const shelf = layoutShelf(books, openIndex, cover, gap, openGap);

  // The closed shelf fits its column; an open book that no longer fits pans the row so it stays in view.
  const frameRef = useRef<HTMLDivElement>(null);
  const [frameWidth, setFrameWidth] = useState(0);
  useLayoutEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    setFrameWidth(el.clientWidth);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => entry && setFrameWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const fit = frameWidth ? Math.min(1, frameWidth / closed.width) : 1;
  const visibleWidth = frameWidth ? frameWidth / fit : shelf.width;
  // Static per width, so the edge fade doesn't pop in and out as books open.
  const canOverflow = frameWidth > 0 && closed.width + cover + 2 * openGap > visibleWidth;
  const overflowing = openIndex >= 0 && shelf.width > visibleWidth;

  let rowX = -shelf.width / 2;
  if (overflowing) {
    const center = shelf.slots[openIndex]! + cover / 2;
    rowX = clamp(-center, visibleWidth / 2 - shelf.width, -visibleWidth / 2);
  }

  // Swipe, or scroll sideways, to see books cut off by the edges. The pan rides on the automatic centring and resets
  // whenever a book opens or closes.
  const pan = useMotionValue(0);
  const panMin = overflowing ? visibleWidth / 2 - shelf.width - rowX : 0;
  const panMax = overflowing ? -visibleWidth / 2 - rowX : 0;
  const panRange = useRef({ min: panMin, max: panMax, fit });
  panRange.current = { min: panMin, max: panMax, fit };

  useEffect(() => {
    if (pan.get() === 0) return;
    const controls = animate(pan, 0, reduce ? INSTANT : TURN);
    return () => controls.stop();
  }, [openId, pan, reduce]);

  const drag = useRef<{ id: number; x: number; y: number; pan: number; dragging: boolean; lastX: number; lastT: number; vx: number } | null>(null);
  const swallowClick = useRef(false);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    swallowClick.current = false;
    if (!overflowing) return;
    pan.stop();
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, pan: pan.get(), dragging: false, lastX: e.clientX, lastT: e.timeStamp, vx: 0 };
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!d.dragging) {
      if (Math.abs(dx) < DRAG_SLOP || Math.abs(dx) < Math.abs(e.clientY - d.y)) return;
      d.dragging = true;
      e.currentTarget.setPointerCapture?.(e.pointerId);
    }
    const { min, max, fit: scale } = panRange.current;
    const raw = d.pan + dx / scale;
    const over = raw > max ? raw - max : raw < min ? raw - min : 0;
    pan.set(raw - over + over * RUBBER);
    const dt = e.timeStamp - d.lastT;
    if (dt > 0) d.vx = ((e.clientX - d.lastX) / dt) * 1000;
    d.lastX = e.clientX;
    d.lastT = e.timeStamp;
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.dragging) return;
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    swallowClick.current = true;
    const { min, max, fit: scale } = panRange.current;
    const target = clamp(pan.get() + (d.vx * FLING) / scale, min, max);
    if (reduce) pan.set(target);
    else animate(pan, target, TURN);
  };
  const onWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    if (!overflowing || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    pan.stop();
    const { min, max, fit: scale } = panRange.current;
    pan.set(clamp(pan.get() - e.deltaX / scale, min, max));
  };

  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const onKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    const index = buttons.current.indexOf(e.target as HTMLButtonElement);
    if (index < 0 || e.altKey || e.ctrlKey || e.metaKey) return;
    let next = index;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = index + 1;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = index - 1;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = books.length - 1;
    else if (e.key === "Escape" && openId !== null) {
      // Claims the key, so a dialog around the shelf stays open.
      e.preventDefault();
      setOpen(null);
      return;
    } else return;
    e.preventDefault();
    next = clamp(next, 0, books.length - 1);
    buttons.current[next]?.focus();
    // Browsing with a book open keeps one open, like pulling out the next.
    if (openId !== null) setOpen(books[next]!.id);
  };

  const [hoverId, setHoverId] = useState<string | null>(null);
  // Neighbours make room as the open book turns, so they share its lag.
  const slide: Transition = reduce ? INSTANT : { ...TURN, delay: openIndex >= 0 ? LAG : 0 };

  return (
    <div
      {...rest}
      ref={useMergedRefs(frameRef, ref)}
      onPointerDown={composeHandlers(onPointerDownProp, onPointerDown)}
      onPointerMove={composeHandlers(onPointerMoveProp, onPointerMove)}
      onPointerUp={composeHandlers(onPointerUpProp, onPointerUp)}
      onPointerCancel={composeHandlers(onPointerCancelProp, onPointerUp)}
      onWheel={composeHandlers(onWheelProp, onWheel)}
      onClickCapture={(e) => {
        onClickCaptureProp?.(e);
        // A swipe that ends on a book must not open it.
        if (!swallowClick.current) return;
        swallowClick.current = false;
        e.preventDefault();
        e.stopPropagation();
      }}
      // Room above and below for the open book coming forward and its shadow.
      style={{ ...style, height: (height + 64) * fit }}
      className={`relative w-full touch-pan-y overflow-clip ${
        // Books cut by an edge fade out, so the row reads as going on.
        canOverflow ? "[mask-image:linear-gradient(90deg,transparent,var(--kiln-ink)_28px,var(--kiln-ink)_calc(100%-28px),transparent)]" : ""
      } ${className}`}
    >
      <div className="absolute left-1/2 top-1/2" style={{ width: 0, height, marginTop: -height / 2, transform: `scale(${fit})` }}>
        {/* Flat on purpose: each book is its own 3D scene painted in z-index order, so an open book always sits in front
            of its neighbours. The vanishing point is the frame's centre. */}
        <ul aria-label={label} onKeyDown={onKeyDown} className="absolute left-0 top-0 m-0 w-0 list-none p-0" style={{ height, perspective: PERSPECTIVE, perspectiveOrigin: "0 50%" }}>
          {books.map((book, i) => (
            <Book
              key={book.id}
              book={book}
              tone={book.tone ?? TONE_ORDER[i % TONE_ORDER.length]!}
              name={book.author ? `${book.title} by ${book.author}` : book.title}
              x={rowX + shelf.slots[i]!}
              slide={slide}
              pan={pan}
              open={i === openIndex}
              closing={book.id === closingId}
              hovered={canHover && hoverId === book.id}
              tilt={tilt && canHover}
              reduce={reduce}
              height={height}
              cover={cover}
              buttonRef={(el) => {
                buttons.current[i] = el;
              }}
              onToggle={() => setOpen(i === openIndex ? null : book.id)}
              onHover={(over) => setHoverId((id) => (over ? book.id : id === book.id ? null : id))}
              onSettled={() => setClosingId((id) => (id === book.id ? null : id))}
            />
          ))}
        </ul>
      </div>
    </div>
  );
}

interface BookProps {
  book: BookshelfBook;
  tone: BookshelfTone;
  name: string;
  x: number;
  slide: Transition;
  pan: MotionValue<number>;
  open: boolean;
  closing: boolean;
  hovered: boolean;
  tilt: boolean;
  reduce: boolean;
  height: number;
  cover: number;
  buttonRef: (el: HTMLButtonElement | null) => void;
  onToggle: () => void;
  onHover: (over: boolean) => void;
  onSettled: () => void;
}

function Book({ book, tone, name, x, slide, pan, open, closing, hovered, tilt, reduce, height, cover, buttonRef, onToggle, onHover, onSettled }: BookProps) {
  const thickness = book.thickness ?? DEFAULT_THICKNESS;
  const turned = open && !reduce;
  const lifted = hovered && !open && !reduce;
  // Keeps the turned book's cover inside its slot and level with the spines: the box turns around its middle, then shifts by this.
  const turn = (cover - thickness) / 2;
  const cloth = book.color ? "" : TONES[tone];
  const clothStyle = book.color ? { backgroundColor: book.color, color: book.textColor } : undefined;

  // Each face darkens as it turns side-on to the reader, tied to the angle so it stays in step when a turn is cut short.
  const angle = useMotionValue(turned ? -90 : 0);
  const coverShade = useTransform(angle, [-90, 0], [0, SIDE_SHADE]);
  const spineShade = useTransform(angle, [-90, 0], [SIDE_SHADE, 0]);
  // While the cover is more than half turned toward the reader the book paints over its neighbours; side-on again,
  // its cover runs back into the shelf and stays behind the next spine.
  const frontZ = useTransform(angle, (a) => (a < -45 ? 3 : 1));
  const backZ = useTransform(angle, (a) => (a < -45 ? 2 : 1));
  // Reduced motion never turns: the flat open cover simply sits on top.
  const zIndex = reduce ? (open ? 3 : 1) : open ? frontZ : closing ? backZ : 1;

  const tiltX = useSpring(0, MOUSE);
  const tiltY = useSpring(0, MOUSE);
  const canTilt = tilt && turned;
  useEffect(() => {
    if (canTilt) return;
    tiltX.set(0);
    tiltY.set(0);
  }, [canTilt, tiltX, tiltY]);

  const onPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!canTilt || e.pointerType !== "mouse") return;
    // The hit button lies flat over the open cover, so its box is the cover's.
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const px = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    const py = clamp((e.clientY - rect.top) / rect.height, 0, 1);
    tiltY.set((px - 0.5) * 2 * MAX_TILT);
    tiltX.set((0.5 - py) * 2 * MAX_TILT);
  };

  return (
    <motion.li className="group absolute left-0 top-0 [transform-style:preserve-3d]" style={{ width: thickness, height, zIndex }} initial={false} animate={{ x }} transition={slide}>
      <motion.span className="absolute inset-0 block [transform-style:preserve-3d]" style={{ x: pan }}>
        {/* The book is picture only. A browser hit-tests a turned cover only inside its parent's box, the spine's, so
            a flat button over the book's footprint (the spine closed, the cover open) takes the input instead. */}
        <span aria-hidden className="pointer-events-none absolute inset-0 block [transform-style:preserve-3d]">
          {/* Pull: off the shelf toward the reader, or a lift and tip on hover, from the front bottom edge. */}
          <motion.span
            className="absolute left-0 top-0 block [transform-style:preserve-3d]"
            style={{ width: thickness, height, transformOrigin: "50% 100% 0" }}
            initial={false}
            animate={{ y: lifted ? -HOVER_LIFT : 0, z: turned ? PULL_DEPTH : lifted ? HOVER_DEPTH : 0, rotateX: lifted ? -HOVER_TIP : 0 }}
            transition={reduce ? INSTANT : { ...PULL, delay: closing && !open ? LAG : 0 }}
            onAnimationComplete={() => {
              if (closing && !open) onSettled();
            }}
          >
            <motion.span
              className="pointer-events-none absolute left-0 block"
              // A soft pool under the open book, a hair behind the cover's plane so the two never fight for depth.
              style={{ top: height - 12, width: cover, height: 28, z: -2, backgroundImage: `radial-gradient(closest-side, ${shade(42)}, transparent)` }}
              initial={false}
              animate={{ opacity: open ? 1 : 0, scaleX: open || reduce ? 1 : 0.6 }}
              transition={reduce ? FADE : PULL}
            />
            {/* Tilt: the open cover leans toward the mouse. */}
            <motion.span
              className="absolute left-0 top-0 block [transform-style:preserve-3d]"
              style={{ width: thickness, height, rotateX: tiltX, rotateY: tiltY, transformOrigin: `${cover / 2}px 50% 0` }}
            >
              {/* Turn: spine to cover, around the middle of the book. */}
              <motion.span
                className="absolute left-0 top-0 block [transform-style:preserve-3d]"
                style={{ width: thickness, height, transformOrigin: `${thickness / 2}px 50% ${-cover / 2}px` }}
                initial={false}
                animate={{ x: turned ? turn : 0, z: turned ? turn : 0, rotateY: turned ? -90 : 0 }}
                transition={reduce ? INSTANT : { ...TURN, delay: open ? LAG : 0 }}
                onUpdate={(latest) => {
                  const value = Number.parseFloat(String(latest.rotateY));
                  if (!Number.isNaN(value)) angle.set(value);
                }}
              >
                <motion.span
                  className={`absolute left-0 top-0 flex flex-col items-center overflow-hidden rounded-micro py-3 [backface-visibility:hidden] ${cloth} ${FOCUS_RING}`}
                  style={{ ...clothStyle, width: thickness, height }}
                  initial={false}
                  animate={{ opacity: open && reduce ? 0 : 1 }}
                  transition={FADE}
                >
                  <span className="pointer-events-none absolute inset-0" style={{ backgroundImage: SPINE_CLOTH }} />
                  <span className="pointer-events-none absolute inset-x-0 top-2 h-px bg-current opacity-30" />
                  <span className="pointer-events-none absolute inset-x-0 bottom-2 h-px bg-current opacity-30" />
                  {book.author && (
                    <span className="relative max-h-[42%] min-h-0 overflow-hidden text-ellipsis whitespace-nowrap text-caption uppercase tracking-[0.08em] [writing-mode:vertical-rl]">{book.author}</span>
                  )}
                  <span className="relative mt-3 min-h-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap font-serif text-body leading-none [writing-mode:vertical-rl]">{book.title}</span>
                  {!reduce && <motion.span className="pointer-events-none absolute inset-0 bg-shade" style={{ opacity: spineShade }} />}
                </motion.span>
                {/* Closed, the cover runs back from the spine's right edge into the shelf. With reduced motion the book
                    never turns: the cover lies flat and fades in over the spine instead. */}
                <motion.span
                  className={`absolute left-0 top-0 flex flex-col justify-between overflow-hidden rounded-l-micro rounded-r-mini p-5 text-left [backface-visibility:hidden] ${cloth} ${FOCUS_RING}`}
                  style={{ ...clothStyle, width: cover, height, transformOrigin: "0 50%", transform: reduce ? "none" : `translateX(${thickness}px) rotateY(90deg)` }}
                  initial={false}
                  animate={{ opacity: reduce && !open ? 0 : 1 }}
                  transition={FADE}
                >
                  {book.coverImage ? (
                    <img src={book.coverImage} alt="" draggable={false} className="absolute inset-0 size-full object-cover" />
                  ) : (
                    <>
                      <span className="relative line-clamp-4 font-serif text-title leading-tight">{book.title}</span>
                      {book.author && <span className="relative text-caption uppercase tracking-[0.14em]">{book.author}</span>}
                    </>
                  )}
                  <span className="pointer-events-none absolute inset-0" style={{ backgroundImage: COVER_HINGE }} />
                  {!reduce && <motion.span className="pointer-events-none absolute inset-0 bg-shade" style={{ opacity: coverShade }} />}
                </motion.span>
              </motion.span>
            </motion.span>
          </motion.span>
        </span>
        <button
          ref={buttonRef}
          type="button"
          aria-label={name}
          aria-pressed={open}
          onClick={onToggle}
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse") onHover(true);
          }}
          onPointerLeave={() => {
            onHover(false);
            tiltX.set(0);
            tiltY.set(0);
          }}
          onPointerMove={onPointerMove}
          className="absolute left-0 top-0 cursor-pointer border-0 bg-transparent p-0 outline-none"
          style={{ width: open ? cover : thickness, height }}
        />
      </motion.span>
    </motion.li>
  );
}
