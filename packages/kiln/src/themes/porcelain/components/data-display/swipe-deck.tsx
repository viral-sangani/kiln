/*!
 * Kiln · Porcelain · Swipe deck
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/card-stack/card-stack.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/swipe-deck.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: token utilities instead of CSS modules; beUI's controlled list of decisions, its springy tilt and
 * `visible` count on Arc's throw, lift and deal-back; Kiln's Buttons, focus ring and motion tokens; no sounds. The
 * deck keeps a card's aspect instead of a fixed height, and a decision made from outside throws the card too.
 */
"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useSpring, useTransform, type MotionValue } from "motion/react";
import { Check, RotateCcw, X } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { fillLabel } from "../../../../core/controls.js";
import { clamp, pushSample, releaseVelocity, type PointerSample } from "../../../../core/media.js";
import { Button } from "../actions/button.js";

export type SwipeDeckDirection = "left" | "right";

export interface SwipeDeckItem {
  /** Unique key for the card, also used in `value`. */
  id: string;
  /** A short name for the card, read in its accessible name and announcements, e.g. "Lisbon". */
  label: string;
}

export interface SwipeDeckDecision {
  /** The `id` of the decided card. */
  id: string;
  /** Which way it went. */
  direction: SwipeDeckDirection;
}

type NativeDiv = Omit<ComponentProps<"div">, "children" | "onChange" | "defaultValue">;

/** Every word SwipeDeck writes itself. `{name}` slots are filled in. */
export interface SwipeDeckLabels {
  /** "Pass": the left action, on its button and the stamp that shows while dragging. */
  left: string;
  /** "Keep": the right action. */
  right: string;
  /** "Undo": the button that brings the last card back. */
  undo: string;
  /** "All cards reviewed": the empty deck's heading. */
  allReviewed: string;
  /** "Start over": the empty deck's button. */
  startOver: string;
  /** "card deck": what screen readers call the deck. */
  deck: string;
  /** "{card}, {index} of {count}": a card's name. */
  card: string;
  /** "Drag the top card, or use the left and right arrow keys, to pass or keep it. Backspace undoes the last decision." */
  hint: (actions: { left: string; right: string }) => string;
  /** "{card}: {action}.": announced after a decision, when there are no `outcomes`. */
  decided: string;
  /** "{card} {outcome}.": announced after a decision, with `outcomes`. */
  decidedOutcome: string;
  /** "3 left.": announced after `decided`. */
  remaining: (count: number) => string;
  /** "All cards reviewed.": announced after `decided` for the last card. */
  noneLeft: string;
  /** "{card} restored.": announced after an undo. */
  restored: string;
  /** "All cards are back in the deck.": announced after Start over. */
  dealtBack: string;
}

const DEFAULT_LABELS: SwipeDeckLabels = {
  left: "Pass",
  right: "Keep",
  undo: "Undo",
  allReviewed: "All cards reviewed",
  startOver: "Start over",
  deck: "card deck",
  card: "{card}, {index} of {count}",
  hint: ({ left, right }) => `Drag the top card, or use the left and right arrow keys, to ${left.toLowerCase()} or ${right.toLowerCase()} it. Backspace undoes the last decision.`,
  decided: "{card}: {action}.",
  decidedOutcome: "{card} {outcome}.",
  remaining: (count) => `${count} left.`,
  noneLeft: "All cards reviewed.",
  restored: "{card} restored.",
  dealtBack: "All cards are back in the deck.",
};

export interface SwipeDeckProps<T extends SwipeDeckItem> extends NativeDiv {
  /** Every card, top of the deck first. Decided cards stay in the list and are skipped. */
  items: T[];
  /** The card's face; it fills the card, e.g. a photo with a caption. */
  renderCard: (item: T) => ReactNode;
  /** Decisions so far, oldest first, controlled. */
  value?: SwipeDeckDecision[];
  /** Decisions already made, uncontrolled. */
  defaultValue?: SwipeDeckDecision[];
  /** Called with every decision so far after a swipe, an undo or a reset. */
  onValueChange?: (value: SwipeDeckDecision[]) => void;
  /** Called with the card and its direction when it is thrown. */
  onSwipe?: (item: T, direction: SwipeDeckDirection) => void;
  /** Called with the card and the direction it had gone when Undo brings it back. */
  onUndo?: (item: T, direction: SwipeDeckDirection) => void;
  /** Called when Start over deals every card back. */
  onReset?: () => void;
  /** The action on each side, on the buttons and the stamps that show while dragging, e.g. `{ left: "Skip", right: "Shortlist" }`, and every other word the deck writes itself. */
  labels?: Partial<SwipeDeckLabels>;
  /** Past tense of each action for announcements, e.g. `{ left: "skipped", right: "shortlisted" }`. */
  outcomes?: { left: string; right: string };
  /** Names the deck for screen readers, e.g. "Destinations to review". */
  label?: string;
  /** How far a card must be dragged to go on release, in px. A fast flick needs less. */
  threshold?: number;
  /** Cards drawn in the stack, the top one included. */
  visible?: number;
  /** The Pass, Undo and Keep buttons under the deck. Keys and drags still work without them. */
  controls?: boolean;
  /** Icon on the left button. Defaults to an X. */
  leftIcon?: ReactNode;
  /** Icon on the right button. Defaults to a check. */
  rightIcon?: ReactNode;
  /** Shown once every card is decided. Pass a function to get `reset`, which deals the cards back. */
  empty?: ReactNode | ((reset: () => void) => ReactNode);
  /** Classes for each card's frame, e.g. a different radius. */
  cardClassName?: string;
}

type Point = { x: number; y: number };
type Exit = Point & { tilt: number };
type Return = Exit & { delay: number };

/** How far each card behind peeks out below the one in front, and how much smaller it is. */
const PEEK = 12;
const SHRINK = 0.05;
/** How far the cards behind rise while the top card is dragged away, in stack steps, and the drag that fully lifts them. */
const LIFT = 0.4;
const LIFT_DISTANCE = 160;
/** Degrees of tilt per px of sideways travel, up to a cap. */
const ROTATE = 0.065;
const MAX_ROTATE = 20;
/** A release faster than this (px/s) throws the card even when it has moved only a little. */
const FLICK = 500;
/** Up and down is not a decision: past a free zone it resists like a rubber band. */
const FREE_Y = 48;
const STRETCH_Y = 140;
/** The card body is elastic: its tilt trails the drag on an underdamped spring, so it sways when the pointer stops. */
const WOBBLE = { stiffness: 260, damping: 14, mass: 0.6 };
const THROW = { type: "spring", visualDuration: 0.5, bounce: 0 } as const;
const FADE_OUT = { duration: 0.22, delay: 0.12, ease: easings.out } as const;
const REDUCED_FADE = { duration: durations.fast, ease: "linear" } as const;
const NONE: SwipeDeckDecision[] = [];

const resistY = (raw: number) => {
  const distance = Math.abs(raw);
  return distance <= FREE_Y ? raw : Math.sign(raw) * (FREE_Y + (1 - 1 / (((distance - FREE_Y) * 0.55) / STRETCH_Y + 1)) * STRETCH_Y);
};
const unresistY = (shown: number) => {
  const distance = Math.abs(shown);
  if (distance <= FREE_Y) return shown;
  const stretch = Math.min(distance - FREE_Y, STRETCH_Y - 1);
  return Math.sign(shown) * (FREE_Y + ((1 / (1 - stretch / STRETCH_Y) - 1) * STRETCH_Y) / 0.55);
};

interface CardProps {
  id: string;
  depth: number;
  visible: number;
  decision: SwipeDeckDirection | null;
  returnFrom?: Return;
  interactive: boolean;
  zIndex: number;
  label: string;
  labels: { left: string; right: string };
  threshold: number;
  lift: MotionValue<number>;
  reduce: boolean;
  className: string;
  fling: (id: string) => Point | undefined;
  onRelease: (id: string, offset: Point, velocity: Point, width: number) => boolean;
  onThrown: (id: string, exit: Exit) => void;
  onGone: (id: string) => void;
  children: ReactNode;
}

function DeckCard({ id, depth, visible, decision, returnFrom, interactive, zIndex, label, labels, threshold, lift, reduce, className, fling, onRelease, onThrown, onGone, children }: CardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  // A card brought back by Undo starts where it left the screen; with reduced motion it fades in at home.
  const travel = returnFrom && !reduce ? returnFrom : undefined;
  const x = useMotionValue(travel?.x ?? 0);
  const y = useMotionValue(travel?.y ?? 0);
  const tilt = useMotionValue(travel?.tilt ?? 1);
  const opacity = useMotionValue(returnFrom ? 0 : 1);
  const lean = useTransform(() => (reduce ? 0 : clamp(x.get() * ROTATE * tilt.get(), -MAX_ROTATE, MAX_ROTATE)));
  const rotate = useSpring(lean, WOBBLE);
  // Depth springs toward its slot; while the top card is dragged away, the cards behind already start to rise.
  const depthTarget = useTransform(lift, (value) => depth - (depth > 0 ? value * LIFT : 0));
  const depthSpring = useSpring(depthTarget, springs.glide);
  const shown = reduce ? depthTarget : depthSpring;
  const scale = useTransform(shown, (value) => 1 - value * SHRINK);
  const lower = useTransform(shown, (value) => value * PEEK);
  // The card one past the last visible slot waits unseen and fades in as it rises.
  const presence = useTransform(shown, [visible - 1, visible], [1, 0]);
  const shade = useTransform(shown, [0, 2], [0, 1]);
  const keep = useTransform(x, [threshold * 0.15, threshold * 0.85], [0, 1]);
  const pass = useTransform(x, [-threshold * 0.85, -threshold * 0.15], [1, 0]);
  const drag = useRef<{ ox: number; oy: number; samples: PointerSample[] } | null>(null);
  const settled = useRef(!returnFrom);
  const wasDecided = useRef(false);
  // A card flying home leaves the stack alone, so the cards behind make room in one motion. Grabbing it mid-flight
  // hands the stack back to the drag.
  const homing = useRef(false);

  // The top card reports how far it has travelled, so the cards behind answer the drag and the throw.
  useEffect(() => {
    if (!interactive) return;
    const update = () => {
      if (!homing.current) lift.set(clamp(Math.hypot(x.get(), y.get() * 0.5) / LIFT_DISTANCE, 0, 1));
    };
    const offX = x.on("change", update);
    const offY = y.on("change", update);
    return () => {
      offX();
      offY();
    };
  }, [interactive, lift, x, y]);

  useLayoutEffect(() => {
    if (decision) {
      // A key or a button can decide the card mid-drag; the throw takes over from the finger.
      drag.current = null;
      homing.current = false;
      cardRef.current?.removeAttribute("data-dragging");
      wasDecided.current = true;
      const direction = decision === "right" ? 1 : -1;
      const width = cardRef.current?.offsetWidth || 320;
      const cx = x.get();
      const cy = y.get();
      // Buttons and keys throw with a default flick; a drag keeps the finger's speed.
      const velocity = fling(id) ?? { x: direction * 900, y: -120 };
      const speed = Math.hypot(velocity.x, velocity.y);
      // Leave along the flick when it heads the chosen way, else along the drag, else straight out.
      let ux = velocity.x;
      let uy = velocity.y;
      if (speed < 200 || Math.sign(ux) !== direction) {
        ux = Math.abs(cx) > 8 ? cx : direction;
        uy = Math.abs(cx) > 8 ? cy * 0.5 : -0.12;
      }
      const length = Math.hypot(ux, uy) || 1;
      ux /= length;
      uy /= length;
      if (Math.abs(ux) < 0.45) {
        ux = direction * 0.45;
        uy = Math.sign(uy || -1) * Math.sqrt(1 - 0.45 * 0.45);
      }
      // Far enough to clear the deck's column; the fade ends before the spring does.
      const reach = width * 1.6;
      const exit = { x: cx + ux * reach, y: cy + uy * reach, tilt: tilt.get() };
      onThrown(id, exit);
      if (reduce) {
        animate(opacity, 0, { ...REDUCED_FADE, onComplete: () => onGone(id) });
        return;
      }
      animate(x, exit.x, { ...THROW, velocity: velocity.x });
      animate(y, exit.y, { ...THROW, velocity: velocity.y });
      animate(opacity, 0, { ...FADE_OUT, onComplete: () => onGone(id) });
      return;
    }
    // Undo, or a first mount from where the card left: come back from there, catching any flight in progress.
    if (!wasDecided.current && settled.current) return;
    wasDecided.current = false;
    settled.current = true;
    const delay = returnFrom?.delay ?? 0;
    if (reduce) {
      x.jump(0);
      y.jump(0);
      animate(opacity, 1, { ...REDUCED_FADE, delay });
      return;
    }
    homing.current = true;
    animate(x, 0, {
      ...springs.glide,
      delay,
      onComplete: () => {
        homing.current = false;
      },
    });
    animate(y, 0, { ...springs.glide, delay });
    animate(opacity, 1, { duration: durations.fast, delay, ease: easings.out });
    // Only the decision drives this effect; the return position is read once, at that moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [decision]);

  function down(event: ReactPointerEvent<HTMLDivElement>) {
    if (!interactive || event.button !== 0 || !event.isPrimary) return;
    if (event.target instanceof Element && event.target.closest("button, a, input, select, textarea, [role='button']")) return;
    x.stop();
    y.stop();
    homing.current = false;
    // Grabbing the top half tips the card the way the hand moves; the bottom half tips it the other way.
    if (Math.abs(x.get()) < 2) {
      const rect = event.currentTarget.getBoundingClientRect();
      tilt.set(event.clientY < rect.top + rect.height / 2 ? 1 : -1);
    }
    drag.current = { ox: event.clientX - x.get(), oy: event.clientY - unresistY(y.get()), samples: [{ t: event.timeStamp, x: event.clientX, y: event.clientY }] };
    event.currentTarget.setPointerCapture?.(event.pointerId);
    event.currentTarget.setAttribute("data-dragging", "");
  }
  function move(event: ReactPointerEvent<HTMLDivElement>) {
    const state = drag.current;
    if (!state || !interactive) return;
    x.set(event.clientX - state.ox);
    y.set(resistY(event.clientY - state.oy));
    pushSample(state.samples, { t: event.timeStamp, x: event.clientX, y: event.clientY }, 12);
  }
  function up(event: ReactPointerEvent<HTMLDivElement>) {
    const state = drag.current;
    drag.current = null;
    event.currentTarget.removeAttribute("data-dragging");
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (!state || !interactive) return;
    const velocity = event.type === "pointercancel" ? { x: 0, y: 0 } : releaseVelocity(state.samples, event.timeStamp, 80, 60);
    if (onRelease(id, { x: x.get(), y: y.get() }, velocity, event.currentTarget.offsetWidth)) return;
    // Short of the threshold the card springs home, keeping the release speed so it settles rather than stopping dead.
    if (reduce) {
      x.jump(0);
      y.jump(0);
      return;
    }
    animate(x, 0, { ...springs.glide, velocity: velocity.x });
    animate(y, 0, { ...springs.glide, velocity: velocity.y });
  }

  const flying = decision !== null;
  const stamp = "pointer-events-none absolute top-4 inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full pl-2.5 pr-3 text-label font-medium leading-5 [&_svg]:size-4";
  return (
    <motion.div
      className="pointer-events-none absolute inset-x-0 top-0 aspect-[4/5] origin-bottom"
      style={{ zIndex, scale, y: lower, opacity: presence }}
      aria-hidden={interactive ? undefined : true}
      inert={!interactive}
    >
      <motion.div
        ref={cardRef}
        style={{ x, y, rotate, opacity }}
        data-top={interactive ? "" : undefined}
        data-flying={flying ? "" : undefined}
        role={interactive ? "group" : undefined}
        aria-label={interactive ? label : undefined}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        className={`pointer-events-auto absolute inset-0 touch-pan-y select-none rounded-panel transition-shadow duration-150 [-webkit-tap-highlight-color:transparent] data-[top]:cursor-grab data-[dragging]:cursor-grabbing data-[dragging]:shadow-floating data-[flying]:shadow-floating group-focus-visible/deck:data-[top]:ring-2 group-focus-visible/deck:data-[top]:ring-signal group-focus-visible/deck:data-[top]:ring-offset-2 group-focus-visible/deck:data-[top]:ring-offset-page [&:not([data-top])]:pointer-events-none ${className}`}
      >
        <div className="relative size-full overflow-hidden rounded-[inherit] bg-sheet text-ink shadow-[0_0_0_1px_var(--kiln-line-soft)] [&_img]:[-webkit-user-drag:none]">
          {children}
          <motion.span aria-hidden style={{ opacity: shade }} className="pointer-events-none absolute inset-0 bg-shade/[0.04] dark:bg-shade/25" />
        </div>
        {/* Cards waiting behind, or coming back to the back of the deck, carry no verdict. */}
        {(interactive || flying) && (
          <>
            <motion.span aria-hidden style={{ opacity: keep }} className={`${stamp} left-4 bg-signal-wash text-signal-ink shadow-hairline`}>
              <Check strokeWidth={2} />
              {labels.right}
            </motion.span>
            <motion.span aria-hidden style={{ opacity: pass }} className={`${stamp} right-4 bg-float text-ink shadow-hairline [&_svg]:text-ink-muted`}>
              <X strokeWidth={2} />
              {labels.left}
            </motion.span>
          </>
        )}
      </motion.div>
    </motion.div>
  );
}

export function SwipeDeck<T extends SwipeDeckItem>({
  items,
  renderCard,
  value,
  defaultValue = NONE,
  onValueChange,
  onSwipe,
  onUndo,
  onReset,
  labels: labelsProp,
  outcomes,
  label = "Cards",
  threshold = 120,
  visible: visibleProp = 3,
  controls = true,
  leftIcon,
  rightIcon,
  empty,
  cardClassName = "",
  className = "",
  ...rest
}: SwipeDeckProps<T>) {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const reduce = useReduceMotion();
  const hintId = useId();
  const visible = Math.max(1, Math.round(visibleProp));
  const [decisions, setDecisions] = useControllableState(value, defaultValue, onValueChange);
  // Cards whose throw has finished. Those decided before the first render never fly.
  const [gone, setGone] = useState<Set<string>>(() => new Set((value ?? defaultValue).map((d) => d.id)));
  const [returning, setReturning] = useState<Record<string, Return>>({});
  const [message, setMessage] = useState("");
  const lift = useMotionValue(0);
  // Where each thrown card left the screen, so Undo and Start over bring it back from there. Only those read it, so
  // it lives in a ref: recording an exit must not re-render the deck in the frame the throw starts.
  const exits = useRef<Record<string, Exit>>({});
  const flings = useRef(new Map<string, Point>());

  const decided = new Map(decisions.map((d) => [d.id, d.direction]));
  const remaining = items.filter((item) => !decided.has(item.id));
  const top = remaining[0];
  const lastDecision = decisions[decisions.length - 1];

  function decide(direction: SwipeDeckDirection) {
    if (!top) return;
    lift.set(0);
    setGone((was) => {
      if (!was.has(top.id)) return was;
      const next = new Set(was);
      next.delete(top.id);
      return next;
    });
    setReturning({});
    setDecisions([...decisions, { id: top.id, direction }]);
    const left = remaining.length - 1;
    const said = outcomes ? fillLabel(labels.decidedOutcome, { card: top.label, outcome: outcomes[direction] }) : fillLabel(labels.decided, { card: top.label, action: labels[direction] });
    setMessage(`${said} ${left ? labels.remaining(left) : labels.noneLeft}`);
    onSwipe?.(top, direction);
  }

  function undo() {
    const item = lastDecision && items.find((entry) => entry.id === lastDecision.id);
    if (!lastDecision || !item) return;
    const exit = exits.current[lastDecision.id];
    setDecisions(decisions.slice(0, -1));
    setReturning(exit ? { [lastDecision.id]: { ...exit, delay: 0 } } : {});
    setMessage(fillLabel(labels.restored, { card: item.label }));
    onUndo?.(item, lastDecision.direction);
  }

  function reset() {
    if (!decisions.length) return;
    // The deck deals itself back: the card that will sit deepest returns first, the top card last.
    const shownCount = Math.min(visible, items.length);
    const back: Record<string, Return> = {};
    items.slice(0, shownCount).forEach((item, i) => {
      const exit = exits.current[item.id];
      if (exit && decided.has(item.id)) back[item.id] = { ...exit, delay: (shownCount - 1 - i) * 0.06 };
    });
    setDecisions([]);
    setReturning(back);
    setMessage(labels.dealtBack);
    onReset?.();
  }

  function release(id: string, offset: Point, velocity: Point, width: number) {
    const direction = Math.sign(offset.x);
    if (!direction || !top || top.id !== id) return false;
    const flick = Math.abs(velocity.x) > FLICK && Math.sign(velocity.x) === direction && Math.abs(offset.x) > 12;
    const far = Math.abs(offset.x) > Math.min(width * 0.35, threshold) && !(Math.sign(velocity.x) === -direction && Math.abs(velocity.x) > 300);
    if (!flick && !far) return false;
    flings.current.set(id, velocity);
    decide(direction > 0 ? "right" : "left");
    return true;
  }

  function onKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      decide(event.key === "ArrowRight" ? "right" : "left");
    } else if (event.key === "Backspace" || ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z")) {
      event.preventDefault();
      undo();
    }
  }

  // The visible window, one more waiting unseen behind it, and every card still flying out.
  const windowIds = new Set(remaining.slice(0, visible + 1).map((item) => item.id));
  const flying = decisions.filter((d) => !gone.has(d.id)).map((d) => d.id);
  const rendered = items.filter((item) => windowIds.has(item.id) || flying.includes(item.id));
  const isEmpty = !top && flying.length === 0;
  const total = items.length;

  return (
    <div {...rest} className={`grid w-full justify-items-center gap-5 ${className}`}>
      <div
        role="group"
        aria-roledescription={labels.deck}
        aria-label={label}
        aria-describedby={hintId}
        tabIndex={0}
        onKeyDown={onKey}
        className="group/deck relative isolate w-full max-w-72 outline-none"
        style={{ paddingBottom: (visible - 1) * PEEK }}
      >
        {/* Holds the card's shape, so nothing reflows as cards come and go. */}
        <div aria-hidden className="aspect-[4/5] w-full" />
        {rendered.map((item) => {
          const decision = decided.get(item.id) ?? null;
          const depth = decision ? 0 : remaining.indexOf(item);
          const index = items.indexOf(item);
          return (
            <DeckCard
              key={item.id}
              id={item.id}
              depth={depth}
              visible={visible}
              decision={decision}
              returnFrom={returning[item.id]}
              interactive={!decision && depth === 0}
              zIndex={decision ? 20 + flying.indexOf(item.id) : visible + 1 - depth}
              label={fillLabel(labels.card, { card: item.label, index: index + 1, count: total })}
              labels={labels}
              threshold={threshold}
              lift={lift}
              reduce={reduce}
              className={cardClassName}
              fling={(id) => {
                const velocity = flings.current.get(id);
                flings.current.delete(id);
                return velocity;
              }}
              onRelease={release}
              onThrown={(id, exit) => {
                exits.current[id] = exit;
              }}
              onGone={(id) => setGone((was) => new Set(was).add(id))}
            >
              {renderCard(item)}
            </DeckCard>
          );
        })}
        <AnimatePresence initial={false}>
          {isEmpty && (
            <motion.div
              key="empty"
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: durations.instant } }}
              transition={reduce ? REDUCED_FADE : { duration: durations.slow, ease: easings.out }}
              className="absolute inset-x-0 top-0 grid aspect-[4/5] place-content-center justify-items-center gap-3 rounded-panel bg-panel p-6 text-center shadow-[0_0_0_1px_var(--kiln-line-soft)] group-focus-visible/deck:ring-2 group-focus-visible/deck:ring-signal group-focus-visible/deck:ring-offset-2 group-focus-visible/deck:ring-offset-page dark:bg-float"
            >
              {typeof empty === "function" ? (
                empty(reset)
              ) : empty !== undefined ? (
                empty
              ) : (
                <>
                  <p className="text-body-lg font-medium leading-6 text-ink">{labels.allReviewed}</p>
                  <Button variant="secondary" size="sm" leadingIcon={<RotateCcw strokeWidth={1.75} />} onClick={reset}>
                    {labels.startOver}
                  </Button>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {controls && (
        <div className="flex flex-wrap justify-center gap-2">
          {/* aria-disabled keeps focus on a button when the deck runs out, instead of dropping it to the page. */}
          <Button variant="secondary" leadingIcon={leftIcon ?? <X strokeWidth={1.75} />} aria-disabled={!top || undefined} onClick={() => top && decide("left")} className="aria-disabled:cursor-default aria-disabled:opacity-45">
            {labels.left}
          </Button>
          <Button variant="ghost" leadingIcon={<RotateCcw strokeWidth={1.75} />} aria-disabled={!lastDecision || undefined} onClick={undo} className="text-ink-muted aria-disabled:cursor-default aria-disabled:opacity-45">
            {labels.undo}
          </Button>
          <Button variant="primary" leadingIcon={rightIcon ?? <Check strokeWidth={1.75} />} aria-disabled={!top || undefined} onClick={() => top && decide("right")} className="aria-disabled:cursor-default aria-disabled:opacity-45">
            {labels.right}
          </Button>
        </div>
      )}
      <p id={hintId} className="sr-only">
        {labels.hint({ left: labels.left, right: labels.right })}
      </p>
      <p className="sr-only" role="status" aria-live="polite">
        {message}
      </p>
    </div>
  );
}
