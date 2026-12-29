/*!
 * Kiln · Porcelain · Reaction picker
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/reaction-picker.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from Arc (https://github.com/kuratlielia/uiarc), registry/components/reactions/reactions.tsx @ 8302b52 (the tray's
 * toolbar keys and the caption under it). Copyright (c) 2026 Elia Kuratli.
 * Changed for Kiln: tokens instead of shadcn colours and per-reaction hues (the chosen reaction takes the accent); the
 * tray is an anchored layer on Floating UI that mounts through the layer host, so it is never clipped and works in a
 * modal dialog; the tray is exported for Reactions; Arc's roving toolbar (arrows, Home, End) and caption in place of the
 * label chip; focus moves into the tray on open and back on a pick or Escape, which is cancelled; the count rolls with
 * Kiln's label roll and is the button's description; open and value pairs; no sounds.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useId, useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { AnimatePresence, motion, useSpring, useTransform, useVelocity } from "motion/react";
import { FloatingFocusManager, FloatingPortal, type Placement } from "@floating-ui/react";
import { Check, Flame, Heart, Laugh, PartyPopper, SmilePlus, ThumbsUp } from "lucide-react";
import { fillLabel } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { usePickerLayer } from "../../../../core/date-time.js";
import { layerHost } from "../../../../core/layer.js";
import { originOf } from "../../../../core/menus.js";
import { useControllableState } from "../../../../core/state.js";
import { MicroActionsRoll, microActionsTap } from "../../../../core/micro-actions.js";
import { useMergedRefs } from "../../../../core/refs.js";

/** One reaction people can pick. */
export interface ReactionPickerOption {
  /** Unique key, e.g. "love". It is the picker's value and the key in Reactions' list. */
  id: string;
  /** Its name, shown under the tray and read by screen readers, e.g. "Love". */
  label: string;
  /** The glyph: a 20 px icon such as <Heart />, or an emoji such as "🎉". */
  icon: ReactNode;
}

/** The default set: like, love, haha, fire and party. */
export const REACTION_PICKER_OPTIONS: ReactionPickerOption[] = [
  { id: "like", label: "Like", icon: <ThumbsUp /> },
  { id: "love", label: "Love", icon: <Heart /> },
  { id: "haha", label: "Haha", icon: <Laugh /> },
  { id: "fire", label: "Fire", icon: <Flame /> },
  { id: "party", label: "Party", icon: <PartyPopper /> },
];

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

/** A glyph box: an svg icon at `px`, an emoji at the matching text size. */
export function ReactionPickerGlyph({ icon, size = 20, className = "" }: { icon: ReactNode; size?: 16 | 20; className?: string }) {
  return (
    <span
      aria-hidden
      className={`inline-grid shrink-0 place-items-center leading-none ${size === 20 ? "size-5 text-title [&_svg]:size-5" : "size-4 text-body-lg [&_svg]:size-4"} [&_svg]:stroke-[1.75] ${className}`}
    >
      {icon}
    </span>
  );
}

/* The tray ------------------------------------------------------------------------------------------------------ */

// One option slot: a 40 px button and the 2 px gap after it.
const SLOT = 42;
const RISE = { type: "spring", stiffness: 520, damping: 22, mass: 0.6 } as const;
const LIFT = { type: "spring", stiffness: 600, damping: 26, mass: 0.5 } as const;
const BLOB = { stiffness: 520, damping: 34, mass: 0.6 } as const;
const STAGGER = 0.035;

export interface ReactionPickerTrayProps {
  /** Whether the tray is showing. */
  open: boolean;
  /** Called with false when a press outside, Escape or Tab closes it. A pick does not call it; close it in `onPick`. */
  onOpenChange: (open: boolean) => void;
  /** The button the tray grows from. It is the tray's anchor and gets focus back after Escape. */
  anchor: RefObject<HTMLElement | null>;
  /** The reactions, in order. */
  options: ReactionPickerOption[];
  /** Whether the viewer already has this reaction: it shows as pressed, with a check in the caption. */
  isChosen: (id: string) => boolean;
  /** Called with the picked option and its glyph element (for a flight from it), e.g. to toggle it and close. */
  onPick: (option: ReactionPickerOption, glyph: HTMLElement | null) => void;
  /** Where the tray prefers to open; it flips when there is no room. */
  side?: "top" | "bottom";
  /** Names the tray, e.g. "Reactions". */
  label?: string;
  /** The tray's id, for the anchor's aria-controls. */
  id?: string;
}

/**
 * The floating row of reactions that Reaction picker and Reactions open: each one rises in turn, a highlight glides
 * (and stretches) to the hovered or focused one, which lifts while its neighbours lean in, and the caption under the row
 * names it. ←/→ (or ↑/↓), Home and End move; Enter or Space picks; Escape closes and returns focus to the anchor.
 */
export function ReactionPickerTray({ open, onOpenChange, anchor, options, isChosen, onPick, side = "top", label = "Reactions", id }: ReactionPickerTrayProps) {
  const menuSkin = useSkin("menu", "float");
  const reduce = useReduceMotion();
  const placement: Placement = side;
  const layer = usePickerLayer({ open, onOpenChange, trigger: anchor, placement });
  const toolbar = useRef<HTMLDivElement>(null);
  // Right to left, the row runs the other way: the highlight moves toward the start and the arrows swap.
  const isRtl = () => (toolbar.current ? getComputedStyle(toolbar.current).direction === "rtl" : false);
  const { setAnchor } = layer;
  // The anchor is registered on every commit, not when the tray opens: the layer host is worked out as `open` turns
  // true, earlier in that same commit, and must find the anchor already there.
  useLayoutEffect(() => {
    setAnchor(anchor.current);
  });

  const first = Math.max(0, options.findIndex((option) => isChosen(option.id)));
  const [focusIndex, setFocusIndex] = useState(first);
  const [hovered, setHovered] = useState<number | null>(null);
  const [focused, setFocused] = useState(false);
  // Each opening starts from the chosen reaction, or the first.
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (open) {
      setFocusIndex(first);
      setHovered(null);
    }
  }
  const active = hovered ?? (focused ? focusIndex : null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const glyphs = useRef<(HTMLSpanElement | null)[]>([]);

  // The highlight springs between slots and stretches with its speed, then settles round.
  const x = useSpring(0, BLOB);
  const speed = useVelocity(x);
  const scaleX = useTransform(speed, (v) => (reduce ? 1 : 1 + Math.min(Math.abs(v) / 2200, 0.45)));
  const scaleY = useTransform(scaleX, (s) => 1 - (s - 1) * 0.35);
  const shown = useRef(false);
  useLayoutEffect(() => {
    if (active === null) {
      shown.current = false;
      return;
    }
    const at = active * SLOT * (isRtl() ? -1 : 1);
    if (!shown.current || reduce) x.jump(at);
    else x.set(at);
    shown.current = true;
  }, [active, reduce, x]);

  const move = (event: KeyboardEvent<HTMLDivElement>) => {
    const ahead = isRtl() ? -1 : 1;
    const steps: Record<string, number> = { ArrowRight: ahead, ArrowDown: 1, ArrowLeft: -ahead, ArrowUp: -1 };
    const count = options.length;
    if (event.key === "Escape") {
      if (event.defaultPrevented) return;
      event.preventDefault();
      onOpenChange(false);
      anchor.current?.focus({ preventScroll: true });
      return;
    }
    const next = event.key in steps ? (focusIndex + steps[event.key]! + count) % count : event.key === "Home" ? 0 : event.key === "End" ? count - 1 : -1;
    if (next < 0) return;
    event.preventDefault();
    setHovered(null);
    setFocusIndex(next);
    buttons.current[next]?.focus();
  };

  const caption = active !== null ? options[active] : undefined;
  const captionChosen = caption ? isChosen(caption.id) : false;
  const from = reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6, y: placement.startsWith("bottom") ? -6 : 6 };

  return (
    <FloatingPortal root={layer.host.root}>
      <AnimatePresence>
        {open && (
          <FloatingFocusManager key="tray" context={layer.context} modal={false} initialFocus={0} returnFocus={false}>
            <div ref={layer.setFloating} style={layer.floatingStyles} {...layer.getFloatingProps()} className={`z-50 outline-none ${layer.host.dark ? "dark" : ""}`}>
              <motion.div
                {...menuSkin?.host}
                id={id}
                initial={from}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.9, transition: { duration: durations.fast, ease: easings.out } }}
                transition={reduce ? { duration: durations.fast } : { ...springs.snap, opacity: { duration: durations.fast } }}
                style={{ transformOrigin: originOf(layer.placement) }}
                className="flex flex-col items-stretch gap-0.5 rounded-menu bg-float p-1.5 text-ink shadow-floating"
              >
                {menuSkin?.layer}
                <div
                  ref={toolbar}
                  role="toolbar"
                  aria-label={label}
                  aria-orientation="horizontal"
                  onKeyDown={move}
                  onFocus={() => setFocused(true)}
                  onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
                  }}
                  onPointerLeave={() => setHovered(null)}
                  className="relative isolate flex gap-0.5"
                >
                  <motion.span
                    aria-hidden
                    className="pointer-events-none absolute start-0 top-0 -z-10 size-10 rounded-full bg-tint"
                    style={{ x, scaleX, scaleY }}
                    initial={false}
                    animate={{ opacity: active === null ? 0 : 1 }}
                    transition={{ duration: reduce ? 0 : durations.fast }}
                  />
                  {options.map((option, index) => {
                    const chosen = isChosen(option.id);
                    const lifted = active === index && !reduce;
                    const near = !reduce && active !== null && Math.abs(index - active) === 1;
                    const delay = reduce ? 0 : 0.03 + index * STAGGER;
                    return (
                      <motion.button
                        key={option.id}
                        ref={(node) => {
                          buttons.current[index] = node;
                        }}
                        type="button"
                        aria-label={option.label}
                        aria-pressed={chosen}
                        tabIndex={index === focusIndex ? 0 : -1}
                        data-reaction={option.id}
                        onFocus={() => setFocusIndex(index)}
                        onPointerMove={(event) => {
                          if (event.pointerType === "mouse" && hovered !== index) setHovered(index);
                        }}
                        onClick={() => onPick(option, glyphs.current[index] ?? null)}
                        initial={{ opacity: 0, y: reduce ? 0 : 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ opacity: { duration: durations.fast, delay }, y: { ...RISE, delay } }}
                        className={`relative grid size-10 shrink-0 place-items-center rounded-full transition-colors duration-150 focus-visible:ring-offset-float ${focusRing} ${
                          chosen ? "bg-signal-wash text-signal-ink ring-1 ring-inset ring-signal/40 [&_svg]:fill-signal/20" : lifted ? "text-ink" : "text-ink-muted"
                        }`}
                      >
                        <motion.span
                          ref={(node) => {
                            glyphs.current[index] = node;
                          }}
                          className="inline-grid"
                          initial={false}
                          animate={{ y: lifted ? -4 : near ? -1.5 : 0, scale: lifted ? 1.22 : near ? 1.06 : 1 }}
                          transition={LIFT}
                        >
                          <ReactionPickerGlyph icon={option.icon} />
                        </motion.span>
                      </motion.button>
                    );
                  })}
                </div>
                {/* Names the lit reaction, so an icon never has to explain itself. Screen readers get the buttons' names. */}
                <div aria-hidden className="relative flex h-5 items-center justify-center overflow-hidden text-caption leading-4 text-ink-muted">
                  <AnimatePresence mode="popLayout" initial={false}>
                    {caption && (
                      <motion.span
                        key={`${caption.id}:${captionChosen}`}
                        className="inline-flex items-center gap-1 whitespace-nowrap"
                        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -6, transition: { duration: durations.fast } }}
                        transition={{ duration: reduce ? durations.fast : durations.base, ease: easings.out }}
                      >
                        {captionChosen && <Check className="size-3" strokeWidth={2} />}
                        {caption.label}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            </div>
          </FloatingFocusManager>
        )}
      </AnimatePresence>
    </FloatingPortal>
  );
}

/* The picker ---------------------------------------------------------------------------------------------------- */

export type ReactionPickerSize = "sm" | "md";

type NativeButton = Omit<ComponentProps<"button">, "children" | "onChange" | "defaultValue" | "value" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface ReactionPickerProps extends NativeButton {
  /** The reactions, in order. Defaults to like, love, haha, fire and party (REACTION_PICKER_OPTIONS). */
  options?: ReactionPickerOption[];
  /** The viewer's reaction id, or null for none, for controlled use, e.g. `value={post.myReaction}`. */
  value?: string | null;
  /** The starting reaction when uncontrolled, e.g. "love". */
  defaultValue?: string | null;
  /** Called with the picked id, or null when the viewer picks their own reaction again to take it back. */
  onValueChange?: (value: string | null) => void;
  /** Reactions from everyone else, e.g. 24. The viewer's own is added on top. */
  count?: number;
  /** Turns the count into text, e.g. `(n) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n))`. Default: 1,284 in `locale`. */
  formatCount?: (count: number) => string;
  /** Reads the count to screen readers as the button's description. Default: `labels.count`, e.g. "24 reactions". */
  describeCount?: (count: number) => string;
  /** Formats the count, e.g. "de-DE" for 1.284 (default "en-US"). */
  locale?: string;
  /** 32 or 36 px tall. */
  size?: ReactionPickerSize;
  /** Where the tray prefers to open; it flips when there is no room. */
  side?: "top" | "bottom";
  /** Controlled tray state. */
  open?: boolean;
  /** The tray starts open, uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the tray opens or closes, e.g. setOpen. */
  onOpenChange?: (open: boolean) => void;
  /** Replace any built-in word, e.g. for another language. */
  labels?: Partial<ReactionPickerLabels>;
}

/** Every word the picker reads out. `{reaction}` and `{count}` are filled in. */
export const reactionPickerLabels = {
  /** The button's name with nothing picked. */
  add: "Add reaction",
  /** The button's name once picked. */
  reacted: "Reacted with {reaction}",
  /** Names the tray. */
  tray: "Reactions",
  /** The count, read as the button's description. */
  countOne: "{count} reaction",
  countOther: "{count} reactions",
};

export type ReactionPickerLabels = typeof reactionPickerLabels;

// The flight: across evenly, up slowing into the peak and down speeding out of it, so it traces one arc.
const FLIGHT = 0.46;
const EASE_IN = [0.55, 0, 1, 0.45] as const;
const LAND = 1.15;
const JELLY = { type: "spring", stiffness: 620, damping: 14, mass: 0.6 } as const;
const SPARKS = Array.from({ length: 8 }, (_, index) => {
  const angle = (index / 8) * Math.PI * 2;
  const far = index % 2 === 0;
  return { id: index, x: Math.cos(angle) * (far ? 18 : 13), y: Math.sin(angle) * (far ? 18 : 13), far };
});

type Point = { x: number; y: number };
type Flight = { key: number; option: ReactionPickerOption; previous: ReactionPickerOption | null; from: Point; to: Point; scale: number; root: HTMLElement | null };

const centreOf = (el: Element) => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

/**
 * A reaction button for a post or message, one reaction per viewer. Pressing it grows a tray of reactions out of the
 * button; the one picked arcs down onto the button, which catches it with a squash and a burst while the count rolls.
 * Picking the same one again takes it back. With reduced motion the tray fades and the button changes in place.
 */
export function ReactionPicker({
  options = REACTION_PICKER_OPTIONS,
  value,
  defaultValue = null,
  onValueChange,
  count = 0,
  formatCount: formatCountProp,
  describeCount: describeCountProp,
  locale = "en-US",
  size = "md",
  side = "top",
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  "aria-label": ariaLabel,
  labels,
  "aria-describedby": describedBy,
  disabled,
  onClick,
  onKeyDown,
  className = "",
  ref,
  ...rest
}: ReactionPickerProps) {
  const text = { ...reactionPickerLabels, ...labels };
  const formatCount = formatCountProp ?? ((n: number) => new Intl.NumberFormat(locale).format(n));
  const describeCount = describeCountProp ?? ((n: number) => fillLabel(n === 1 ? text.countOne : text.countOther, { count: formatCount(n) }));
  const reduce = useReduceMotion();
  const trayId = useId();
  const countId = useId();
  const [current, setCurrent] = useControllableState<string | null>(value, defaultValue, onValueChange);
  const [isOpen, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
  const open = isOpen && !disabled;
  const trigger = useRef<HTMLButtonElement>(null);
  const setTrigger = useMergedRefs(trigger, ref);
  const iconRef = useRef<HTMLSpanElement>(null);
  const [flight, setFlight] = useState<Flight | null>(null);
  // Counts catches, so each landing replays the squash and the sparks.
  const [catches, setCatches] = useState(0);
  const [direction, setDirection] = useState<"up" | "down">("up");

  const chosen = options.find((option) => option.id === current) ?? null;
  // While a reaction is in the air the button keeps what it had, so nothing changes on it until the catch.
  const shown = flight ? flight.previous : chosen;
  const total = count + (current ? 1 : 0);
  const name = chosen ? fillLabel(text.reacted, { reaction: chosen.label }) : (ariaLabel ?? text.add);

  const pick = (option: ReactionPickerOption, glyph: HTMLElement | null) => {
    const next = option.id === current ? null : option.id;
    const target = iconRef.current;
    if (next && glyph && target && !reduce) {
      const lifted = glyph.getBoundingClientRect().width > 22;
      setFlight({ key: Date.now(), option, previous: chosen, from: centreOf(glyph), to: centreOf(target), scale: lifted ? 1.22 : 1, root: layerHost(trigger.current).root });
      // The flying copy takes over: hide the original so it does not shrink away inside the closing tray.
      glyph.style.visibility = "hidden";
    } else if (next) setCatches((n) => n + 1);
    setDirection(next ? "up" : "down");
    setCurrent(next);
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  };

  return (
    <span className="relative inline-flex shrink-0">
      <motion.button
        {...rest}
        ref={setTrigger}
        type="button"
        disabled={disabled}
        aria-label={name}
        aria-expanded={open}
        aria-controls={open ? trayId : undefined}
        aria-describedby={[describedBy, total > 0 ? countId : null].filter(Boolean).join(" ") || undefined}
        data-state={open ? "open" : "closed"}
        whileTap={microActionsTap(reduce, disabled)}
        transition={springs.snap}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) setOpen(!open);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || event.key !== (side === "top" ? "ArrowUp" : "ArrowDown") || open) return;
          event.preventDefault();
          setOpen(true);
        }}
        className={`relative inline-flex shrink-0 select-none items-center gap-1.5 rounded-full font-medium tabular-nums transition-[background-color,color,box-shadow,opacity] duration-200 disabled:pointer-events-none disabled:opacity-[0.45] ${focusRing} ${
          size === "sm" ? "h-8 ps-2 pe-3 text-label" : "h-9 ps-2.5 pe-3.5 text-body"
        } ${
          shown
            ? "bg-signal-wash text-signal-ink ring-1 ring-inset ring-signal/40 [&_svg]:fill-signal/20"
            : "bg-panel text-ink-muted shadow-[0_0_0_1px_var(--kiln-line-soft)] hover:bg-tint hover:text-ink data-[state=open]:bg-tint data-[state=open]:text-ink dark:bg-transparent dark:shadow-[0_0_0_1px_var(--kiln-line)]"
        } ${total > 0 ? "" : size === "sm" ? "pe-2" : "pe-2.5"} ${className}`}
      >
        <span ref={iconRef} aria-hidden className="relative inline-grid size-5 place-items-center">
          {/* The catch: sparks from where it lands. */}
          {catches > 0 && !reduce && chosen && (
            <span key={catches} className="pointer-events-none absolute inset-0">
              {SPARKS.map((spark) => (
                <motion.span
                  key={spark.id}
                  className={`absolute left-1/2 top-1/2 rounded-full bg-signal ${spark.far ? "size-1" : "size-[3px]"}`}
                  style={{ translate: "-50% -50%" }}
                  initial={{ opacity: 0, x: 0, y: 0 }}
                  animate={{ opacity: [0, 1, 0], x: spark.x, y: spark.y }}
                  transition={{ duration: 0.5, ease: easings.out, delay: spark.far ? 0 : 0.04 }}
                />
              ))}
            </span>
          )}
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              key={`${shown?.id ?? "none"}-${shown ? catches : 0}`}
              className="inline-grid"
              initial={reduce ? { opacity: 0 } : shown ? { opacity: 1, scaleX: LAND * 1.3, scaleY: LAND * 0.78 } : { opacity: 0, scale: 0.5, y: -6 }}
              animate={{ opacity: 1, scaleX: 1, scaleY: 1, scale: 1, y: 0 }}
              exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: 6, scale: 0.8, transition: { duration: 0.14, ease: easings.out } }}
              transition={shown ? JELLY : springs.snap}
            >
              <ReactionPickerGlyph icon={shown ? shown.icon : <SmilePlus />} />
            </motion.span>
          </AnimatePresence>
        </span>
        {total > 0 && <MicroActionsRoll text={formatCount(total)} direction={direction} align="end" reduce={reduce} />}
        <span id={countId} hidden>
          {describeCount(total)}
        </span>
      </motion.button>

      <ReactionPickerTray
        id={trayId}
        open={open}
        onOpenChange={setOpen}
        anchor={trigger}
        options={options}
        isChosen={(id) => id === current}
        onPick={pick}
        side={side}
        label={text.tray}
      />

      {/* The picked reaction in the air: across on one curve, up then down on another. */}
      {flight && (
        <FloatingPortal root={flight.root}>
          <motion.span
            key={flight.key}
            aria-hidden
            className="pointer-events-none fixed left-0 top-0 z-[60] inline-grid text-signal-ink"
            style={{ translate: "-50% -50%" }}
            initial={{ x: flight.from.x, y: flight.from.y, scale: flight.scale }}
            animate={{
              x: flight.to.x,
              y: [flight.from.y, Math.min(flight.from.y, flight.to.y) - 18, flight.to.y],
              scale: [flight.scale, 1.4, LAND],
              rotate: [0, -12, 0],
            }}
            transition={{
              x: { duration: FLIGHT, ease: easings.inOut },
              y: { duration: FLIGHT, ease: [easings.out, EASE_IN], times: [0, 0.4, 1] },
              scale: { duration: FLIGHT, ease: [easings.out, EASE_IN], times: [0, 0.4, 1] },
              rotate: { duration: FLIGHT, ease: [easings.out, easings.inOut], times: [0, 0.4, 1] },
            }}
            onAnimationComplete={() => {
              setFlight(null);
              setCatches((n) => n + 1);
            }}
          >
            <ReactionPickerGlyph icon={flight.option.icon} />
          </motion.span>
        </FloatingPortal>
      )}
    </span>
  );
}
