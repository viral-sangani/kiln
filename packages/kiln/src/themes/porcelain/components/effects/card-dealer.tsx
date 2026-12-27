/*!
 * Kiln · Porcelain · Card dealer
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/card-dealer.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: token utilities and a token back pattern; Kiln's focus ring and reduced-motion hook; a polite
 * announcement of how many cards each zone holds after a move; names for the zones; a hand card lifts on keyboard
 * focus as well as hover; the table mirrors in a right-to-left page, deck at the start.
 */
"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { arc, motion, useAnimate, type AnimationPlaybackControls, type Transition } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { useHoverCapable } from "../../../../core/media.js";
import { useMergedRefs } from "../../../../core/refs.js";

export type CardDealerZone = "deck" | "hand" | "pile";

export interface CardDealerCard {
  /** Unique key; the card keeps its element as it moves between zones. */
  id: string;
  /** Where the card is: face down in the deck, fanned in the hand, or face up on the pile. */
  zone: CardDealerZone;
  /** The card's accessible name in the hand, e.g. "Ephemeral: lasting a very short time". */
  label: string;
}

type NativeSection = Omit<ComponentProps<"section">, "children">;

export interface CardDealerProps<T extends CardDealerCard> extends NativeSection {
  /** Every card on the table. Order within a zone is its stacking and fan order. Change a card's `zone` to deal it. */
  cards: T[];
  /** The card's face, filling the card, e.g. a word and its meaning. */
  renderFace: (card: T) => ReactNode;
  /** The card's back, shown in the deck. Defaults to a hatched pattern. */
  renderBack?: (card: T) => ReactNode;
  /** Makes the cards in the hand buttons; called with the card's id, e.g. to move it to the pile. */
  onCardSelect?: (id: string) => void;
  /** Card width in px. */
  cardWidth?: number;
  /** Card height in px. */
  cardHeight?: number;
  /** The most room between neighbouring cards in the hand, in px; a crowded hand packs tighter to fit. */
  spread?: number;
  /** Tilt between neighbouring cards in the hand, in degrees. */
  angle?: number;
  /** Names the table for screen readers, e.g. "Study cards". */
  label?: string;
  /** The zones' names in the announcement after a move, e.g. `{ deck: "to learn", hand: "in hand", pile: "learned" }`. */
  labels?: Partial<CardDealerLabels>;
}

/** The words CardDealer writes itself: each zone's name in the announcement after a move. */
export const cardDealerLabels = { deck: "in the deck", hand: "in the hand", pile: "on the pile" };
export type CardDealerLabels = typeof cardDealerLabels;

// A card crossing the table arcs high and lands with a small settle; a card changing slots in the hand only hops.
// The arc's length is the whole effect, so these are tuned here rather than taken from the shared springs.
const FLIGHT: Transition = { type: "spring", visualDuration: 0.55, bounce: 0.18 };
const HOP: Transition = { type: "spring", visualDuration: 0.4, bounce: 0.2 };
// A negative strength bends sideways moves above the line in both directions.
const FLIGHT_STRENGTH = -0.35;
const HOP_STRENGTH = -0.3;
// Cards in one move leave one after another; a big move shares a fixed window, so dealing a whole deck still flows.
const STAGGER = 0.045;
const MAX_STAGGER_WINDOW = 0.6;
const EDGE = 16;
const HOVER_LIFT = 18;
const HOVER_PUSH = 14;
// The fan's outermost tilt and drop whatever the hand's size, so a whole deck becomes one shallow ribbon.
const MAX_FAN_ANGLE = 40;
const MAX_FAN_DROP = 26;
const FAN_DROP = 2.2;

type Pose = { x: number; y: number; rotate: number; faceDown: boolean; z: number };

/** A steady tilt per card on the pile, so a card keeps its angle once it lands. */
function pileTilt(id: string) {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return ((Math.abs(hash) % 17) - 8) * 1.1;
}

/**
 * A card table: a face-down deck, a fanned hand and a pile. Every card stays mounted, and moving one between zones is
 * just a change of its `zone`: it arcs across the table to its new place, flipping in flight. Reordering the hand
 * makes cards hop over each other into their new slots.
 */
export function CardDealer<T extends CardDealerCard>({
  cards,
  renderFace,
  renderBack,
  onCardSelect,
  cardWidth = 84,
  cardHeight = 120,
  spread = 46,
  angle = 5,
  label = "Card table",
  labels,
  className = "",
  ref,
  ...rest
}: CardDealerProps<T>) {
  const zoneLabels = { ...cardDealerLabels, ...labels };
  const reduce = useReduceMotion();
  const canHover = useHoverCapable();
  const stageRef = useRef<HTMLElement>(null);
  const stage = useMergedRefs<HTMLElement>(stageRef, ref);
  const [size, setSize] = useState<{ width: number; height: number; rtl: boolean } | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  // Where each card was last drawn, read while rendering to tell a flight from a hop from a card that stayed put.
  const previous = useRef(new Map<string, { zone: CardDealerZone; slot: number }>());
  const resized = useRef(false);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const measure = () => {
      resized.current = true;
      const rtl = getComputedStyle(stage).direction === "rtl";
      setSize((was) => (was && was.width === stage.clientWidth && was.height === stage.clientHeight && was.rtl === rtl ? was : { width: stage.clientWidth, height: stage.clientHeight, rtl }));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  const deck = cards.filter((card) => card.zone === "deck");
  const hand = cards.filter((card) => card.zone === "hand");
  const pile = cards.filter((card) => card.zone === "pile");

  useLayoutEffect(() => {
    const next = new Map<string, { zone: CardDealerZone; slot: number }>();
    for (const list of [deck, hand, pile]) list.forEach((card, slot) => next.set(card.id, { zone: card.zone, slot }));
    previous.current = next;
    resized.current = false;
  });

  // After a move, say how the zones stand. Not on the first render, which is the table as it was laid out.
  const summary = `${deck.length} ${zoneLabels.deck}, ${hand.length} ${zoneLabels.hand}, ${pile.length} ${zoneLabels.pile}.`;
  const firstSummary = useRef(summary);
  useEffect(() => {
    if (summary === firstSummary.current) return;
    firstSummary.current = "";
    setAnnouncement(summary);
  }, [summary]);

  // Laid out left to right; a right-to-left page gets the mirror image, deck at the start and the fan reversed.
  const poseFor = (card: T, slot: number): Pose => {
    const pose = layout(card, slot);
    return size?.rtl ? { ...pose, x: size.width - cardWidth - pose.x, rotate: -pose.rotate } : pose;
  };

  const layout = (card: T, slot: number): Pose => {
    const width = size?.width ?? 0;
    const height = size?.height ?? 0;
    if (card.zone === "deck") {
      // A thin visible edge for the first few cards, then the stack stops growing.
      const depth = Math.min(slot, 6) * 0.6;
      return { x: EDGE - depth, y: EDGE - depth, rotate: 0, faceDown: true, z: slot };
    }
    if (card.zone === "pile") return { x: width - cardWidth - EDGE, y: EDGE, rotate: pileTilt(card.id), faceDown: false, z: 400 + slot };
    const count = hand.length;
    const offset = slot - (count - 1) / 2;
    const edge = Math.max((count - 1) / 2, 1);
    const reach = offset / edge;
    const tilt = Math.min(angle * edge, MAX_FAN_ANGLE);
    const drop = Math.min(FAN_DROP * edge * edge, MAX_FAN_DROP);
    const room = width - cardWidth - EDGE * 2;
    const stepX = count > 1 ? Math.min(spread, room / (count - 1)) : 0;
    const hoveredSlot = hovered ? hand.findIndex((item) => item.id === hovered) : -1;
    const push = hoveredSlot < 0 || slot === hoveredSlot ? 0 : Math.sign(slot - hoveredSlot) * HOVER_PUSH;
    return {
      x: width / 2 - cardWidth / 2 + offset * stepX + push,
      // Outer cards sit lower, so the fan reads as held, not laid flat.
      y: height - cardHeight - EDGE + reach * reach * drop - (slot === hoveredSlot ? HOVER_LIFT : 0),
      rotate: reach * tilt,
      faceDown: false,
      z: slot === hoveredSlot ? 300 : 100 + slot,
    };
  };

  // Moving cards leave in stacking order, so a deal or a collect fans out.
  let moving = 0;
  const movers = cards.filter((card) => {
    const was = previous.current.get(card.id);
    return was !== undefined && was.zone !== card.zone;
  }).length;
  const stagger = movers > 1 ? Math.min(STAGGER, MAX_STAGGER_WINDOW / (movers - 1)) : 0;
  const transitionFor = (card: T, slot: number): Transition => {
    if (reduce || resized.current) return { duration: 0 };
    const was = previous.current.get(card.id);
    if (!was) return { duration: 0 };
    if (was.zone !== card.zone) {
      const delay = moving * stagger;
      moving += 1;
      return { ...FLIGHT, delay, path: arc({ strength: FLIGHT_STRENGTH }) };
    }
    if (card.zone === "hand" && was.slot !== slot) return { ...HOP, path: arc({ strength: HOP_STRENGTH }) };
    return HOP;
  };

  const renderCard = (card: T, slot: number) => {
    const pose = poseFor(card, slot);
    const interactive = card.zone === "hand" && onCardSelect !== undefined;
    return (
      <CardFrame key={card.id} pose={pose} transition={transitionFor(card, slot)} width={cardWidth} height={cardHeight}>
        {/* The faces never change element, so a card flips in flight instead of remounting face up. */}
        <div className="size-full [perspective:800px]">
          <motion.span
            aria-hidden
            className="relative block size-full [transform-style:preserve-3d]"
            initial={false}
            animate={{ rotateY: pose.faceDown ? 180 : 0 }}
            transition={reduce ? { duration: 0 } : FLIGHT}
          >
            <span className="absolute inset-0 overflow-hidden rounded-nested bg-panel text-ink shadow-[0_0_0_1px_var(--kiln-line-soft),0_6px_16px_-8px_color-mix(in_oklab,var(--kiln-shade)_35%,transparent)] [backface-visibility:hidden] dark:bg-float">
              {renderFace(card)}
            </span>
            <span className="absolute inset-0 overflow-hidden rounded-nested [backface-visibility:hidden] [transform:rotateY(180deg)]">
              {renderBack ? renderBack(card) : <CardDealerBack />}
            </span>
          </motion.span>
        </div>
        {interactive && (
          <button
            type="button"
            aria-label={card.label}
            onClick={() => onCardSelect?.(card.id)}
            onPointerEnter={(event) => {
              if (canHover && event.pointerType === "mouse") setHovered(card.id);
            }}
            onPointerLeave={() => setHovered((id) => (id === card.id ? null : id))}
            onFocus={() => setHovered(card.id)}
            onBlur={() => setHovered((id) => (id === card.id ? null : id))}
            className="absolute inset-0 cursor-pointer rounded-nested outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          />
        )}
      </CardFrame>
    );
  };

  return (
    <section
      {...rest}
      ref={stage}
      aria-label={label}
      // isolate: the cards' z-index orders them against each other only, never over the page's sticky chrome.
      className={`relative isolate h-80 w-full touch-manipulation select-none ${className}`}
    >
      {/* One flat list, so a card changing zones keeps its element and flies; zone by zone with the hand in fan order,
          so Tab follows the hand. */}
      {size ? [deck, hand, pile].flatMap((zone) => zone.map((card, slot) => renderCard(card, slot))) : null}
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </span>
    </section>
  );
}

/**
 * Moves one card. Imperative, so each move stops the last one first: an arc path keeps running when its target
 * changes, and a long flight ending after a quick hop would write its stale end point back.
 */
function CardFrame({ pose, transition, width, height, children }: { pose: Pose; transition: Transition; width: number; height: number; children: ReactNode }) {
  const [frame, animateFrame] = useAnimate<HTMLDivElement>();
  const running = useRef<AnimationPlaybackControls | null>(null);

  useLayoutEffect(() => {
    if (!frame.current) return;
    running.current?.stop();
    running.current = animateFrame(frame.current, { x: pose.x, y: pose.y, rotate: pose.rotate }, transition);
    // A move starts when the pose changes; the transition belongs to that same render and must not restart it alone.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pose.x, pose.y, pose.rotate]);

  useLayoutEffect(() => () => running.current?.stop(), []);

  return (
    <div ref={frame} className="absolute left-0 top-0" style={{ width, height, zIndex: pose.z }}>
      {children}
    </div>
  );
}

function CardDealerBack() {
  return (
    <span className="block size-full rounded-[inherit] bg-[repeating-linear-gradient(45deg,var(--kiln-rail)_0_6px,var(--kiln-panel)_6px_12px)] shadow-[inset_0_0_0_1px_var(--kiln-line)] dark:bg-[repeating-linear-gradient(45deg,var(--kiln-rail)_0_6px,var(--kiln-float)_6px_12px)]" />
  );
}
