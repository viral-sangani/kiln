/*!
 * Kiln · Porcelain · Hold to confirm
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/hold-to-confirm/hold-to-confirm.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/hold-action-button.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: utilities instead of the CSS module; Kiln's API (`confirmed` / `defaultConfirmed` /
 * `onConfirmedChange`); beUI's "Keep holding" label while held and its fill that rises from the bottom (`direction`);
 * the fills on Kiln's proven pairs (accent, destructive, contrast); the shared hold timeline, check, swap text and
 * reduced-motion hook.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useEffect, useId, useRef, type ComponentProps, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useTransform, type TargetAndTransition } from "motion/react";
import { Trash2 } from "lucide-react";
import { fillLabel } from "../../../../core/controls.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { DrawnCheck, holdSeconds, pressScaleFor, useHold } from "../../../../core/buttons.js";
import { ActionSwapText } from "./action-swap.js";

export type HoldToConfirmTone = "accent" | "danger" | "neutral";
export type HoldToConfirmDirection = "horizontal" | "vertical";

type Native = Omit<ComponentProps<"button">, "children" | "onClick" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface HoldToConfirmProps extends Native {
  /** The instruction and the action, e.g. "Hold to delete project". */
  label: string;
  /** Shown while it is held, e.g. "Keep holding". Leave it out to keep `label`. */
  holdingLabel?: string;
  /** Shown once the hold completes, e.g. "Deleted". */
  confirmedLabel?: string;
  /** Called once when a hold completes, e.g. () => deleteProject(id). */
  onConfirm?: () => void;
  /** Hold length in ms, e.g. 1600. */
  duration?: number;
  /** Before the label, e.g. <Archive />. A bin by default. */
  icon?: ReactNode;
  /** Accent fills with the accent; Danger for an action that can't be undone; Neutral fills with the contrast colour. */
  tone?: HoldToConfirmTone;
  /** The fill sweeps in from the start, or rises from the bottom. */
  direction?: HoldToConfirmDirection;
  /** Controlled done state; set it back to false to reset the button, e.g. confirmed={deleted}. */
  confirmed?: boolean;
  /** Starting done state when uncontrolled. */
  defaultConfirmed?: boolean;
  /** Called when the done state changes, e.g. setDeleted. */
  onConfirmedChange?: (confirmed: boolean) => void;
  /** Called when a hold starts and ends, e.g. to show a hint beside it. */
  onHoldChange?: (holding: boolean) => void;
  /** Replaces the words it tells screen readers, e.g. `{ hint: "Halten Sie {seconds} lang gedrückt." }`. */
  labels?: Partial<HoldToConfirmLabels>;
  /** The locale the hold's length is written in, e.g. "de-DE". Default "en-US". */
  locale?: string;
}

/** What it tells screen readers about the hold. `{seconds}` is filled in, e.g. "1.2 seconds". */
export const holdToConfirmLabels = {
  hint: "Press and hold for {seconds} to confirm. With a keyboard, hold Space or Enter.",
  second: "second",
  seconds: "seconds",
};

export type HoldToConfirmLabels = typeof holdToConfirmLabels;

// The surface carries the tone's ink; the fill is a second copy of the face in the fill's colours, revealed by a clip.
const TONES: Record<HoldToConfirmTone, { surface: string; fill: string }> = {
  accent: {
    surface: "border-line text-ink hover:bg-[color-mix(in_srgb,var(--kiln-signal)_6%,var(--kiln-panel))]",
    fill: "bg-signal-ink text-on-contrast",
  },
  danger: {
    surface: "border-[color-mix(in_srgb,var(--kiln-critical)_32%,var(--kiln-line))] text-critical-ink hover:bg-[color-mix(in_srgb,var(--kiln-critical)_6%,var(--kiln-panel))]",
    // Button's destructive fill: the white label stays AA in both modes (scripts/check-contrast.mjs).
    fill: "bg-[color-mix(in_srgb,var(--kiln-critical)_85%,black)] text-white dark:bg-[color-mix(in_srgb,var(--kiln-critical)_72%,black)]",
  },
  neutral: {
    surface: "border-line text-ink hover:bg-[color-mix(in_srgb,var(--kiln-ink)_5%,var(--kiln-panel))]",
    fill: "bg-contrast text-on-contrast",
  },
};

const settled: TargetAndTransition = { opacity: 1, scale: 1, filter: "blur(0px)" };
const iconIn: TargetAndTransition = { opacity: 0, scale: 0.6, filter: "blur(2px)" };
const iconOut: TargetAndTransition = { ...iconIn, transition: { duration: durations.fast, ease: easings.out } };
// Scale rides the spring; opacity and blur tween, so the blur never overshoots below zero.
const iconEnter = { ...springs.snap, opacity: { duration: durations.fast, ease: easings.out }, filter: { duration: durations.fast, ease: easings.out } };

/** Icon and label. The button draws it twice, on the surface and inside the fill, so the colour flips at the fill's edge. */
function Face({ icon, text, done, reduce }: { icon: ReactNode; text: string; done: boolean; reduce: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span className="grid size-[18px] flex-none place-items-center [&_svg]:size-[18px]">
        <AnimatePresence initial={false}>
          <motion.span
            key={done ? "done" : "idle"}
            className="grid place-items-center [grid-area:1/1]"
            initial={reduce ? { opacity: 0 } : iconIn}
            animate={settled}
            exit={reduce ? { opacity: 0, transition: { duration: 0 } } : iconOut}
            transition={reduce ? { duration: durations.fast } : iconEnter}
          >
            {done ? <DrawnCheck reduced={reduce} size={18} delay={0.08} /> : icon}
          </motion.span>
        </AnimatePresence>
      </span>
      <ActionSwapText text={text} effect="blur" />
    </span>
  );
}

/**
 * A button that commits only after it is held, for destructive or hard-to-undo actions where a stray tap must not
 * count. A fill tracks the hold on a steady timeline; letting go early rewinds it, and finishing turns the icon into a
 * check and the label into the done state. Space and Enter can be held too. When people need to read the consequences
 * first, use a confirmation dialog instead.
 */
export function HoldToConfirm({
  label,
  holdingLabel,
  confirmedLabel = "Done",
  onConfirm,
  duration = 1200,
  icon = <Trash2 strokeWidth={1.75} />,
  tone = "accent",
  direction = "horizontal",
  confirmed,
  defaultConfirmed = false,
  onConfirmedChange,
  onHoldChange,
  disabled,
  ref,
  className = "",
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onLostPointerCapture,
  onKeyDown,
  onKeyUp,
  onBlur,
  onContextMenu,
  labels,
  locale = "en-US",
  ...rest
}: HoldToConfirmProps) {
  const fieldSkin = useSkin("field", "control");
  const words = { ...holdToConfirmLabels, ...labels };
  const reduce = useReduceMotion();
  const hintId = useId();
  const own = useRef<HTMLButtonElement | null>(null);
  const mergedRef = useMergedRefs(own, ref);
  const [done, setDone] = useControllableState(confirmed, defaultConfirmed, onConfirmedChange);
  const scale = useMotionValue(1);
  const hold = useHold({
    duration,
    disabled: disabled || done,
    reduced: reduce,
    onComplete: (pointerType) => {
      if (pointerType === "touch") navigator.vibrate?.(12);
      setDone(true);
      onConfirm?.();
    },
    onHoldChange,
  });
  const { progress, holding, handlers, settle } = hold;
  const vertical = direction === "vertical";
  const clipPath = useTransform(progress, (value) => {
    const left = ((1 - Math.min(1, Math.max(0, value))) * 100).toFixed(3);
    return vertical ? `inset(${left}% 0 0 0)` : `inset(0 ${left}% 0 0)`;
  });
  const text = done ? confirmedLabel : holding && holdingLabel ? holdingLabel : label;
  const t = TONES[tone];

  // The press sinks while held and springs back on release.
  useEffect(() => {
    if (reduce) return scale.jump(1);
    const controls = animate(scale, holding ? pressScaleFor(own.current?.offsetWidth ?? 0) : 1, springs.snap);
    return () => controls.stop();
  }, [holding, reduce, scale]);

  // A reset rewinds the fill as the label swaps back; a done state set from outside fills it.
  useEffect(() => {
    if (holding) return;
    if (done && progress.get() < 1) settle(1);
    if (!done && progress.get() > 0) settle(0);
    // Only a change of done should settle; holding is read to skip a live hold.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  return (
    <>
      <motion.button
        {...fieldSkin?.host}
        {...rest}
        ref={mergedRef}
        type="button"
        disabled={disabled}
        aria-disabled={done || undefined}
        aria-label={done ? confirmedLabel : label}
        aria-describedby={done ? undefined : hintId}
        data-state={done ? "done" : holding ? "holding" : "idle"}
        data-tone={tone}
        style={{ scale }}
        onPointerDown={(event) => {
          handlers.onPointerDown(event);
          onPointerDown?.(event);
        }}
        onPointerMove={(event) => {
          handlers.onPointerMove(event);
          onPointerMove?.(event);
        }}
        onPointerUp={(event) => {
          handlers.onPointerUp();
          onPointerUp?.(event);
        }}
        onPointerCancel={(event) => {
          handlers.onPointerCancel();
          onPointerCancel?.(event);
        }}
        onLostPointerCapture={(event) => {
          handlers.onLostPointerCapture();
          onLostPointerCapture?.(event);
        }}
        onKeyDown={(event) => {
          handlers.onKeyDown(event);
          onKeyDown?.(event);
        }}
        onKeyUp={(event) => {
          handlers.onKeyUp(event);
          onKeyUp?.(event);
        }}
        onBlur={(event) => {
          handlers.onBlur();
          onBlur?.(event);
        }}
        onContextMenu={(event) => {
          handlers.onContextMenu(event);
          onContextMenu?.(event);
        }}
        className={`relative inline-flex h-9 touch-manipulation select-none items-center justify-center rounded-control border bg-panel px-5 text-body font-medium outline-none [-webkit-tap-highlight-color:transparent] [-webkit-touch-callout:none] transition-[background-color,border-color,opacity] duration-150 focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-default aria-disabled:hover:bg-panel ${t.surface} ${className}`}
      >
        {fieldSkin?.layer}
        <Face icon={icon} text={text} done={done} reduce={reduce} />
        {/* Covers the border too and keeps its own corners; the clip only ever cuts one straight edge. */}
        <motion.span aria-hidden="true" style={{ clipPath }} className={`pointer-events-none absolute -inset-px flex items-center justify-center rounded-control ${t.fill}`}>
          <Face icon={icon} text={text} done={done} reduce={reduce} />
        </motion.span>
      </motion.button>
      <span id={hintId} className="sr-only">
        {fillLabel(words.hint, { seconds: holdSeconds(duration, locale, words.second, words.seconds) })}
      </span>
      <span className="sr-only" role="status">
        {done ? confirmedLabel : ""}
      </span>
    </>
  );
}
