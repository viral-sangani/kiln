/*!
 * Kiln · Porcelain · Action swap
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/action-swap/action-swap.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/action-swap.tsx, action-swap-blur.tsx,
 * action-swap-roll.tsx and action-swap-cascade.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: tokens and utilities instead of CSS modules; Kiln's API (variant, size, value pairs, a press
 * handler that can cancel the step); beUI's blur, roll and cascade swaps join Arc's letter morph as `effect`, and
 * beUI's icon-only mode; ActionSwapText is the label on its own, which Kiln's other buttons reuse; the shared
 * reduced-motion hook (exits are instant too) and motion tokens; a visible focus ring; the live region sits beside the
 * button, not inside it.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode, type RefObject } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useTransform, type TargetAndTransition, type Transition, type Variants } from "motion/react";
import { CircleAlert } from "lucide-react";
import { useMergedRefs } from "../../../../core/refs.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { splitLetters } from "../../../../core/letters.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { ButtonSpinner, isThenable, pressScaleFor, useGlyphs, useMorphWidth } from "../../../../core/buttons.js";

/** How one label turns into the next: "morph" keeps the letters two labels share and lifts the rest in; "blur" swaps
 *  the whole label through a soft blur; "roll" rolls it up through its own slot; "cascade" rolls it letter by letter. */
export type ActionSwapEffect = "morph" | "blur" | "roll" | "cascade";
export type ActionSwapTone = "neutral" | "accent" | "success" | "warning" | "danger";
export type ActionSwapVariant = "primary" | "secondary";
export type ActionSwapSize = "sm" | "md" | "lg";

/* The label --------------------------------------------------------------------------------------------------- */

export interface ActionSwapTextProps extends Omit<ComponentProps<"span">, "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd"> {
  /** The text to show; a new value plays the swap, e.g. "Saved". Screen readers read the current text. */
  text: string;
  /** How the old text leaves and the new one arrives. */
  effect?: ActionSwapEffect;
  /** Every other text this slot shows, e.g. ["Copied"]. The slot keeps the widest one's width and swaps in place;
   *  without it the width springs to each new text. */
  reserve?: readonly string[];
  /** Where the text sits when the slot is wider than it (with `reserve`). */
  align?: "start" | "center";
}

const settled: TargetAndTransition = { opacity: 1, x: 0, y: 0, scale: 1, filter: "blur(0px)" };
const swap = springs.snap;
const leave = { duration: durations.fast, ease: easings.out } as const;
const ENTER: Record<"blur" | "roll", { from: TargetAndTransition; to: TargetAndTransition }> = {
  blur: { from: { opacity: 0, scale: 0.9, filter: "blur(2px)" }, to: { opacity: 0, scale: 0.96, filter: "blur(2px)", transition: leave } },
  roll: { from: { opacity: 0, y: "90%", filter: "blur(3px)" }, to: { opacity: 0, y: "-90%", filter: "blur(3px)", transition: { duration: 0.14, ease: easings.out } } },
};
/** Cascade rolls a label in one letter at a time, left to right; the old one leaves at half the stagger, so its tail lingers. */
const STAGGER = 0.025;
const LETTER: Variants = {
  initial: { opacity: 0, y: "105%", filter: "blur(3px)" },
  animate: (delay: number = 0) => ({ opacity: 1, y: "0%", filter: "blur(0px)", transition: { ...swap, delay } }),
  exit: (delay: number = 0) => ({ opacity: 0, y: "-105%", filter: "blur(3px)", transition: { ...leave, delay: delay / 2 } }),
};
/** Morphed letters rise about 0.3em out of a soft blur; the outgoing ones lift away a little faster. */
const glyphIn: TargetAndTransition = { opacity: 0, y: 4, filter: "blur(4px)" };
const glyphOut: TargetAndTransition = { opacity: 0, y: -3, filter: "blur(4px)", transition: leave };
const fadeIn: TargetAndTransition = { opacity: 0 };
const fadeOut: TargetAndTransition = { opacity: 0, transition: { duration: 0 } };
const instant: Transition = { duration: durations.instant };

const letters = (text: string) => splitLetters(text).map((char, i) => (
  <span key={i} className="inline-block whitespace-pre">
    {char}
  </span>
));

/**
 * A label that animates from one text to the next, keeping its width honest: it springs to each new text, or holds
 * the widest of `reserve`. The visible letters are decoration; screen readers get the current text once. Use it
 * inside any control whose label changes, e.g. Copy to Copied.
 */
export function ActionSwapText({ text, effect = "morph", reserve, align = "start", className = "", ...rest }: ActionSwapTextProps) {
  const reduce = useReduceMotion();
  const content = useRef<HTMLSpanElement>(null);
  const width = useMorphWidth(content, text, reduce);
  const glyphs = useGlyphs(text);
  const sizers = [...new Set([text, ...(reserve ?? [])])];
  const kind = reduce ? "fade" : effect;
  const justify = align === "center" ? "justify-center" : "justify-start";
  const layer = `absolute inset-0 flex items-center whitespace-pre ${justify}`;

  return (
    <motion.span {...rest} style={{ width }} className={`relative inline-flex min-w-0 max-w-full data-[morphing]:[clip-path:inset(-0.6em_0_-0.6em_-0.3em)] ${className}`}>
      <span className="sr-only">{text}</span>
      <span
        ref={content}
        aria-hidden="true"
        className={`relative inline-grid shrink-0 items-center whitespace-pre ${align === "center" ? "justify-items-center" : "justify-items-start"} ${kind === "roll" || kind === "cascade" ? "[clip-path:inset(0_-100vw)]" : ""}`}
      >
        {sizers.map((s) => (
          <span key={s} dir="auto" className={`invisible col-start-1 row-start-1 ${kind === "morph" && s === text ? "hidden" : ""}`}>
            {kind === "cascade" ? letters(s) : s}
          </span>
        ))}
        {kind === "morph" ? (
          // The row is the current text: kept letters stay, new ones rise in, and leaving ones pop out of the flow.
          <span dir="auto" className="relative col-start-1 row-start-1 inline-flex whitespace-pre">
            <AnimatePresence mode="popLayout" initial={false}>
              {glyphs.map((g) => (
                <motion.span
                  key={g.id}
                  className="inline-block whitespace-pre"
                  layout="position"
                  layoutDependency={text}
                  initial={glyphIn}
                  animate={settled}
                  exit={glyphOut}
                  transition={{ duration: durations.base, ease: easings.out, delay: g.lead + Math.min(g.order * 0.016, 0.12), layout: springs.glide }}
                >
                  {g.char}
                </motion.span>
              ))}
            </AnimatePresence>
          </span>
        ) : kind === "cascade" ? (
          <AnimatePresence initial={false}>
            <motion.span key={text} className={layer} initial="initial" animate="animate" exit="exit">
              <span dir="auto">
                {splitLetters(text).map((char, i) => (
                  // Own states: a label that swaps away and straight back re-enters mid-exit, and only owned targets restore.
                  <motion.span key={i} className="inline-block whitespace-pre" custom={i * STAGGER} variants={LETTER} initial="initial" animate="animate" exit="exit">
                    {char}
                  </motion.span>
                ))}
              </span>
            </motion.span>
          </AnimatePresence>
        ) : (
          <AnimatePresence initial={false}>
            <motion.span
              key={text}
              className={layer}
              initial={kind === "fade" ? fadeIn : ENTER[kind].from}
              animate={settled}
              exit={kind === "fade" ? fadeOut : ENTER[kind].to}
              transition={kind === "fade" ? instant : swap}
            >
              {text}
            </motion.span>
          </AnimatePresence>
        )}
      </span>
    </motion.span>
  );
}

/* The button -------------------------------------------------------------------------------------------------- */

export interface ActionSwapState {
  /** Unique key, used as the value, e.g. "follow". */
  id: string;
  /** Text while this state shows, e.g. "Follow". It is also the button's name. */
  label: string;
  /** A 16 px icon before the label, e.g. <UserPlus />. */
  icon?: ReactNode;
  /** Colour while this state shows: "neutral" keeps the variant's look, "accent" fills with the accent, and "success",
   *  "warning" and "danger" tint the pill and colour the icon, to confirm a result. */
  tone?: ActionSwapTone;
  /** Shown while `onAction` runs on the way into this state, e.g. "Sending" before "Sent". Without it the pill folds
   *  into a round spinner. */
  pendingLabel?: string;
  /** Milliseconds to stay in this state before moving on by itself, for a brief confirmation such as "Sent". */
  holdFor?: number;
}

type NativeButton = Omit<ComponentProps<"button">, "children" | "value" | "defaultValue" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface ActionSwapProps extends NativeButton {
  /** The states the button steps through on each press, wrapping at the end, e.g. Follow then Following. */
  states: ActionSwapState[];
  /** The id of the state shown, for controlled use, e.g. following ? "following" : "follow". */
  value?: string;
  /** The state shown first when uncontrolled. Defaults to the first. */
  defaultValue?: string;
  /** Called with the next state's id, and the state, once a press has moved on, e.g. (id) => setFollowing(id === "following"). */
  onValueChange?: (value: string, state: ActionSwapState) => void;
  /** Runs on press before the button moves on, e.g. (next) => api.follow(next.id === "following"). Return a promise
   *  to show the working state; a rejection shows `failureLabel`, then returns to where it was. */
  onAction?: (next: ActionSwapState, current: ActionSwapState) => void | PromiseLike<unknown>;
  /** Shown for a moment after `onAction` fails. */
  failureLabel?: string;
  /** Spoken while `onAction` runs into a state with no `pendingLabel`. Default "Working". */
  workingLabel?: string;
  /** How the label changes. */
  effect?: ActionSwapEffect;
  /** Primary fills with the contrast colour; Secondary is a raised white pill. A state's `tone` overrides it. */
  variant?: ActionSwapVariant;
  /** 32, 36 and 40 px tall. */
  size?: ActionSwapSize;
  /** Shows only the icon; the label becomes the button's name. */
  iconOnly?: boolean;
}

type Phase = { kind: "idle" } | { kind: "working"; target: ActionSwapState } | { kind: "failed" };
const IDLE: Phase = { kind: "idle" };
const FAILURE_HOLD = 1800;
/** A fast response still shows the working shape long enough to read as a step, never as a flash. */
const MIN_WORKING = 450;
const ICON = 16;
const GAP = 8;

const SIZES: Record<ActionSwapSize, { box: string; pad: number; circle: number }> = {
  sm: { box: "h-8 min-w-8 text-label", pad: 12, circle: 8 },
  md: { box: "h-9 min-w-9 text-body", pad: 16, circle: 10 },
  lg: { box: "h-10 min-w-10 text-body-lg", pad: 18, circle: 12 },
};
const BASE: Record<ActionSwapVariant, string> = {
  primary: "bg-contrast text-on-contrast shadow-button-primary",
  secondary: "bg-panel text-ink shadow-button dark:bg-float",
};
// A tint of the status hue into the panel, under ink text: the icon carries the colour.
const TONES: Record<Exclude<ActionSwapTone, "neutral">, { box: string; icon: string }> = {
  accent: { box: "bg-signal-ink text-on-contrast shadow-button-primary", icon: "" },
  success: { box: "bg-[color-mix(in_oklab,var(--kiln-positive)_12%,var(--kiln-panel))] text-ink shadow-[0_0_0_1px_color-mix(in_oklab,var(--kiln-positive)_32%,transparent)]", icon: "text-positive-ink" },
  warning: { box: "bg-[color-mix(in_oklab,var(--kiln-caution)_14%,var(--kiln-panel))] text-ink shadow-[0_0_0_1px_color-mix(in_oklab,var(--kiln-caution)_36%,transparent)]", icon: "text-caution-ink" },
  danger: { box: "bg-[color-mix(in_oklab,var(--kiln-critical)_12%,var(--kiln-panel))] text-ink shadow-[0_0_0_1px_color-mix(in_oklab,var(--kiln-critical)_32%,transparent)]", icon: "text-critical-ink" },
};

const iconIn: TargetAndTransition = { opacity: 0, scale: 0.5, filter: "blur(4px)" };
const iconOut: TargetAndTransition = { ...iconIn, transition: leave };
const iconEnter: Transition = { scale: springs.snap, opacity: { duration: durations.base, ease: easings.out }, filter: { duration: durations.base, ease: easings.out } };
/** Success lands with a little more give: the icon wipes in from its leading edge as it settles. */
const successIn: TargetAndTransition = { ...iconIn, clipPath: "inset(0% 100% 0% 0%)" };
const successRest: TargetAndTransition = { ...settled, clipPath: "inset(0% 0% 0% 0%)" };
const successEnter: Transition = { ...iconEnter, clipPath: { duration: 0.36, ease: easings.out, delay: 0.02 } };

const pressed: Variants = {
  pressed: (button: RefObject<HTMLButtonElement | null>) => ({ scale: pressScaleFor(button.current?.offsetWidth ?? 0), transition: { duration: durations.instant, ease: easings.out } }),
};

/**
 * A compact button that steps through a few related states (Follow and Following, Send, Sending and Sent), morphing
 * its width, tone, icon and letters together. A press can run an async action first: the pill shows a pending label,
 * or folds into a round spinner, and shows the failure label if it fails. Each state can move on by itself after a
 * moment. Every change can be interrupted mid-flight.
 */
export function ActionSwap({
  states,
  value,
  defaultValue,
  onValueChange,
  onAction,
  failureLabel = "Try again",
  workingLabel = "Working",
  effect = "morph",
  variant = "primary",
  size = "md",
  iconOnly = false,
  type = "button",
  disabled,
  onClick,
  style,
  className = "",
  ref,
  ...rest
}: ActionSwapProps) {
  const neutralSkin = useSkin("button", variant, disabled);
  const reduce = useReduceMotion();
  const own = useRef<HTMLButtonElement | null>(null);
  const mergedRef = useMergedRefs(own, ref);
  const [internal, setInternal] = useState(defaultValue ?? states[0]?.id ?? "");
  const [phase, setPhase] = useState<Phase>(IDLE);
  const [spoken, setSpoken] = useState("");
  const run = useRef(0);
  const current = value ?? internal;
  const index = Math.max(0, states.findIndex((s) => s.id === current));
  const active = states[index] ?? states[0];
  const next = states[(index + 1) % Math.max(1, states.length)] ?? active;
  const inactive = disabled || states.length < 2;
  const working = phase.kind === "working";
  const folded = phase.kind === "working" && !phase.target.pendingLabel && !iconOnly;

  function commit(to: ActionSwapState) {
    setPhase(IDLE);
    if (value === undefined) setInternal(to.id);
    setSpoken(to.label);
    onValueChange?.(to.id, to);
  }
  function fail() {
    setPhase({ kind: "failed" });
    setSpoken(failureLabel);
  }
  function advance() {
    if (!active || !next || inactive || working) return;
    const to = next;
    const id = ++run.current;
    let result: void | PromiseLike<unknown>;
    try {
      result = onAction?.(to, active);
    } catch {
      fail();
      return;
    }
    if (!isThenable(result)) {
      commit(to);
      return;
    }
    setPhase({ kind: "working", target: to });
    setSpoken(to.pendingLabel ?? workingLabel);
    const started = performance.now();
    const settle = (done: () => void) => window.setTimeout(() => run.current === id && done(), Math.max(0, MIN_WORKING - (performance.now() - started)));
    result.then(
      () => settle(() => commit(to)),
      () => settle(fail),
    );
  }

  // Timers read the latest props through a ref, so a parent re-render never restarts a hold.
  const latest = useRef({ commit, next });
  useLayoutEffect(() => {
    latest.current = { commit, next };
  });
  useEffect(
    () => () => {
      run.current += 1;
    },
    [],
  );
  const holdFor = phase.kind === "idle" ? active?.holdFor : undefined;
  useEffect(() => {
    if (!holdFor) return;
    const timer = window.setTimeout(() => latest.current.next && latest.current.commit(latest.current.next), holdFor);
    return () => window.clearTimeout(timer);
  }, [holdFor, active?.id]);
  useEffect(() => {
    if (phase.kind !== "failed") return;
    const timer = window.setTimeout(() => setPhase(IDLE), FAILURE_HOLD);
    return () => window.clearTimeout(timer);
  }, [phase]);

  // One value drives the fold: the padding eases from the pill's to the circle's on the same spring as the label.
  const s = SIZES[size];
  const fold = useMotionValue(folded ? 1 : 0);
  useEffect(() => {
    const flight = animate(fold, folded ? 1 : 0, reduce ? { duration: 0 } : springs.glide);
    return () => flight.stop();
  }, [fold, folded, reduce]);
  const pad = useTransform(fold, (f) => `${(iconOnly ? s.circle : s.pad + (s.circle - s.pad) * f).toFixed(2)}px`);

  if (!active) return null;

  const view =
    phase.kind === "working"
      ? { key: "working", label: phase.target.pendingLabel ?? "", icon: <ButtonSpinner reduced={reduce} />, tone: active.tone ?? "neutral" }
      : phase.kind === "failed"
        ? { key: "failed", label: failureLabel, icon: <CircleAlert strokeWidth={1.75} />, tone: "danger" as const }
        : { key: `state:${active.id}`, label: active.label, icon: active.icon, tone: active.tone ?? "neutral" };
  const label = iconOnly ? "" : view.label;
  const tone = view.tone === "neutral" ? null : TONES[view.tone];
  const buttonSkin = tone ? null : neutralSkin;
  const draw = view.tone === "success" && !reduce;
  const name = view.label || (phase.kind === "working" ? `${active.label}, working` : active.label);

  return (
    <>
      <motion.button
        {...buttonSkin?.host}
        {...rest}
        ref={mergedRef}
        type={type}
        // Pinned, so the server and a reduced-motion client (which drops whileTap, and Motion's implicit tabindex) agree.
        tabIndex={rest.tabIndex ?? 0}
        disabled={inactive}
        aria-disabled={working || undefined}
        aria-busy={working || undefined}
        aria-label={iconOnly || !view.label ? name : undefined}
        data-phase={phase.kind}
        data-tone={view.tone}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) advance();
        }}
        custom={own}
        variants={pressed}
        whileTap={reduce || inactive || working ? undefined : "pressed"}
        style={{ ...style, paddingLeft: pad, paddingRight: pad }}
        className={`relative isolate inline-flex shrink-0 select-none items-center justify-center overflow-clip whitespace-nowrap rounded-full font-medium leading-5 outline-none transition-[background-color,color,box-shadow,opacity] duration-200 before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:bg-current before:opacity-0 before:transition-opacity before:duration-150 hover:before:opacity-[0.06] active:before:opacity-[0.1] focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page disabled:pointer-events-none disabled:opacity-[0.45] aria-busy:cursor-progress ${s.box} ${tone ? tone.box : BASE[variant]} ${className}`}
      >
        {buttonSkin?.layer}
        <motion.span
          aria-hidden="true"
          className="relative grid h-4 shrink-0 place-items-center justify-start overflow-visible [&>*]:[grid-area:1/1] [&_svg]:size-4"
          initial={false}
          animate={{ width: view.icon ? ICON + (label ? GAP : 0) : 0 }}
          transition={reduce ? { duration: 0 } : springs.glide}
        >
          <AnimatePresence initial={false}>
            {view.icon ? (
              <motion.span
                key={view.key}
                className={`grid size-4 place-items-center ${tone?.icon ?? ""}`}
                initial={reduce ? fadeIn : draw ? successIn : iconIn}
                animate={draw ? successRest : settled}
                exit={reduce ? fadeOut : iconOut}
                transition={reduce ? instant : draw ? successEnter : iconEnter}
              >
                {view.icon}
              </motion.span>
            ) : null}
          </AnimatePresence>
        </motion.span>
        {!iconOnly && <ActionSwapText text={label} effect={effect} />}
      </motion.button>
      <span className="sr-only" role="status" aria-live="polite">
        {spoken}
      </span>
    </>
  );
}
