/*!
 * Kiln · Porcelain · Share button
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/share-button.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens instead of shadcn colours; Kiln's sizes and the family's press and springs; `open` comes in
 * a controlled pair; the trigger keeps one name and says it is expanded, and points at the actions while they show;
 * the fan opens above or below; arrows, Home and End move through it, Escape closes it (used up, so a dialog around it
 * stays open) and so does leaving it with Tab; a finished action is announced; no sounds.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useEffect, useId, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { AnimatePresence, motion, useIsPresent, type HTMLMotionProps } from "motion/react";
import { Check, Link, Mail, MessageCircle, Share2, X } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { fillLabel, rovingIndex } from "../../../../core/controls.js";
import { microActionsArc, microActionsSpring, microActionsTap, useMicroActionsAnnounce, useMicroActionsTimers } from "../../../../core/micro-actions.js";

export type ShareButtonSize = "sm" | "md" | "lg";
export type ShareButtonSide = "top" | "bottom";

export interface ShareButtonAction {
  /** Passed to `onAction` when the bubble is picked, e.g. "copy". */
  id: string;
  /** The bubble's name, shown beside it on hover or focus, e.g. "Copy link". */
  label: string;
  /** The glyph in the bubble, e.g. `<Link />`. Sized for you. */
  icon: ReactNode;
  /** The name once the action is done, e.g. "Copied". It is announced too. */
  doneLabel?: string;
}

type NativeDiv = Omit<ComponentProps<"div">, "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface ShareButtonProps extends NativeDiv {
  /** The bubbles, from the left. Default: Copy link, Email and Message. */
  actions?: ShareButtonAction[];
  /**
   * Called with the picked action's id. The button shares nothing itself: copy the link, open a composer or call your
   * API here, e.g. `(id) => (id === "copy" ? navigator.clipboard.writeText(url) : openComposer(id))`. Return a promise
   * to show the check once it settles; if it rejects, the fan stays open.
   */
  onAction?: (id: string) => unknown;
  /** Whether the fan is open, for controlled use. */
  open?: boolean;
  /** Whether it starts open when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the fan opens or closes, e.g. `setOpen`. */
  onOpenChange?: (open: boolean) => void;
  /** The trigger's name, e.g. "Share this report". */
  label?: string;
  /** The fan opens above the trigger, or below it near the top of a screen. */
  side?: ShareButtonSide;
  /** The trigger and bubbles: 32, 36 or 40 px. */
  size?: ShareButtonSize;
  /** The words it writes itself, to translate them, e.g. `{ options: "Optionen: {label}" }`. */
  labels?: Partial<ShareButtonLabels>;
  /** The root element, for measuring or focus. */
  ref?: Ref<HTMLDivElement>;
}

/** Every word Share button writes itself. The actions' own words are in `actions`. */
export interface ShareButtonLabels {
  /** Names the open fan; `{label}` is the trigger's name: "{label} options". */
  options: string;
}

const DEFAULT_LABELS: ShareButtonLabels = {
  options: "{label} options",
};

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

const SIZES: Record<ShareButtonSize, { box: string; offset: string; icon: string; radius: number }> = {
  sm: { box: "size-8", offset: "-ml-4 -mt-4", icon: "[&_svg]:size-4", radius: 52 },
  md: { box: "size-9", offset: "-ml-[18px] -mt-[18px]", icon: "[&_svg]:size-[18px]", radius: 58 },
  lg: { box: "size-10", offset: "-ml-5 -mt-5", icon: "[&_svg]:size-5", radius: 64 },
};

// Each action leaves a beat after the one before; they come home faster.
const STAGGER_OUT = 0.04;
const STAGGER_IN = 0.025;
const HOME = { duration: 0.18, ease: easings.out } as const;
const DONE_MS = 1000;

const DEFAULT_ACTIONS: ShareButtonAction[] = [
  { id: "copy", label: "Copy link", doneLabel: "Copied", icon: <Link /> },
  { id: "email", label: "Email", icon: <Mail /> },
  { id: "message", label: "Message", icon: <MessageCircle /> },
];

// A name sits on the outer side of its bubble, away from the fan, so it never lands on a neighbour.
const NAME_SIDE = {
  left: { className: "right-full top-1/2 mr-2 -translate-y-1/2", from: { x: 4, y: 0 } },
  right: { className: "left-full top-1/2 ml-2 -translate-y-1/2", from: { x: -4, y: 0 } },
  top: { className: "bottom-full left-1/2 mb-2 -translate-x-1/2", from: { x: 0, y: 4 } },
  bottom: { className: "left-1/2 top-full mt-2 -translate-x-1/2", from: { x: 0, y: -4 } },
} as const;

/** One bubble. While it flies home it stops taking input at once. */
function Bubble({ ref, style, ...props }: HTMLMotionProps<"button"> & { ref?: Ref<HTMLButtonElement> }) {
  const present = useIsPresent();
  return <motion.button ref={ref} inert={!present} style={{ ...style, pointerEvents: present ? "auto" : "none" }} {...props} />;
}

/**
 * A share button that fans out. Pressing it turns the share mark into a close mark and springs the actions out on an
 * arc, one after another; pointing at or focusing one lifts it and shows its name. Picking one turns its bubble into a
 * check, then the fan folds back into the button. What an action does is up to `onAction`.
 */
export function ShareButton({
  actions = DEFAULT_ACTIONS,
  onAction,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  label = "Share",
  side = "top",
  size = "md",
  labels,
  ref,
  className = "",
  onKeyDown,
  onBlur,
  ...rest
}: ShareButtonProps) {
  const t = { ...DEFAULT_LABELS, ...labels };
  const reduce = useReduceMotion();
  const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
  const buttonSkin = useSkin("button", open ? "secondary" : "primary");
  const [active, setActive] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [said, say] = useMicroActionsAnnounce();
  const { later, clear } = useMicroActionsTimers();
  const groupId = useId();
  const s = SIZES[size];

  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const actionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  // Opening from the keyboard moves focus to the first action.
  const focusOnOpen = useRef(false);

  useEffect(() => {
    if (!open) {
      setActive(null);
      setDone(null);
      return;
    }
    if (focusOnOpen.current) {
      focusOnOpen.current = false;
      actionRefs.current[0]?.focus();
    }
  }, [open]);

  const close = (refocus: boolean) => {
    if (refocus && rootRef.current?.contains(document.activeElement)) triggerRef.current?.focus();
    clear();
    setOpen(false);
  };

  // A press anywhere outside closes the fan.
  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open, setOpen]);

  const run = async (action: ShareButtonAction) => {
    if (done) return;
    try {
      await onAction?.(action.id);
    } catch {
      return;
    }
    setDone(action.id);
    setActive(action.id);
    if (action.doneLabel) say(action.doneLabel);
    later(() => close(true), DONE_MS);
  };

  // Arrows walk the fan, wrapping at either end; Home and End jump to its ends.
  const onBubbleKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const next = rovingIndex(event.key, index, actions.length);
    if (next < 0) return;
    event.preventDefault();
    actionRefs.current[next]?.focus();
  };

  return (
    <div
      {...rest}
      ref={(node) => {
        rootRef.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.key !== "Escape" || !open || event.defaultPrevented) return;
        // Used up, so a dialog around the button stays open.
        event.preventDefault();
        close(true);
      }}
      onBlur={(event) => {
        onBlur?.(event);
        // Tab out of the fan closes it.
        if (open && !done && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node)) setOpen(false);
      }}
      className={`relative inline-flex shrink-0 ${className}`}
    >
      <motion.button
        {...buttonSkin?.host}
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={open ? groupId : undefined}
        whileTap={microActionsTap(reduce, false, true)}
        transition={microActionsSpring}
        onClick={(event) => {
          if (open) return close(false);
          // A click from the keyboard has no pointer position.
          focusOnOpen.current = event.detail === 0;
          setOpen(true);
        }}
        className={`relative isolate z-20 inline-grid shrink-0 select-none place-items-center rounded-full transition-[box-shadow,color] duration-200 before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:opacity-0 before:transition-opacity before:duration-150 ${focusRing} ${s.box} ${s.icon} ${
          open ? "bg-tint text-ink before:bg-ink hover:before:opacity-[0.04]" : "bg-[image:var(--kiln-button-primary-fill)] text-on-contrast shadow-button-primary before:bg-on-contrast hover:before:opacity-[0.08]"
        }`}
      >
        {buttonSkin?.layer}
        {/* The share mark turns a quarter as it gives way to the close mark. */}
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            key={open ? "close" : "share"}
            aria-hidden
            className="inline-flex"
            initial={{ opacity: 0, rotate: reduce ? 0 : open ? -90 : 90, scale: reduce ? 1 : 0.6 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={{ opacity: 0, rotate: reduce ? 0 : open ? 90 : -90, scale: reduce ? 1 : 0.6, transition: reduce ? { duration: 0 } : HOME }}
            transition={microActionsSpring}
          >
            {open ? <X strokeWidth={1.75} /> : <Share2 strokeWidth={1.75} />}
          </motion.span>
        </AnimatePresence>
      </motion.button>

      {/* The fan's centre is the trigger's centre. */}
      <div id={open ? groupId : undefined} role={open ? "group" : undefined} aria-label={open ? fillLabel(t.options, { label }) : undefined} className="absolute left-1/2 top-1/2 size-0">
        <AnimatePresence>
          {open &&
            actions.map((action, index) => {
              const at = microActionsArc(index, actions.length, s.radius, side === "top" ? 158 : -158, side === "top" ? 22 : -22);
              const lifted = active === action.id;
              const finished = done === action.id;
              const name = finished && action.doneLabel ? action.doneLabel : action.label;
              const where = NAME_SIDE[at.x < -s.radius / 3 ? "left" : at.x > s.radius / 3 ? "right" : side];
              const lift = lifted && !reduce ? (side === "top" ? -3 : 3) : 0;
              return (
                <Bubble
                  key={action.id}
                  ref={(node) => {
                    actionRefs.current[index] = node;
                  }}
                  type="button"
                  aria-label={name}
                  onClick={() => void run(action)}
                  onKeyDown={(event) => onBubbleKey(event, index)}
                  onPointerEnter={(event) => event.pointerType === "mouse" && setActive(action.id)}
                  onPointerLeave={() => !done && setActive(null)}
                  onFocus={() => setActive(action.id)}
                  onBlur={() => !done && setActive((current) => (current === action.id ? null : current))}
                  className={`absolute left-0 top-0 inline-grid select-none place-items-center rounded-full transition-[background-color,color] duration-200 ${focusRing} ${s.box} ${s.offset} ${s.icon} ${lifted ? "z-30" : "z-10"} ${
                    finished ? "bg-signal-ink text-on-contrast" : "bg-float text-ink shadow-floating hover:bg-tint"
                  }`}
                  initial={{ x: 0, y: 0, scale: reduce ? 1 : 0.3, opacity: 0 }}
                  animate={{ x: at.x, y: at.y + lift, scale: lifted && !reduce ? 1.1 : 1, opacity: 1 }}
                  exit={{
                    x: reduce ? at.x : 0,
                    y: reduce ? at.y : 0,
                    scale: reduce ? 1 : 0.3,
                    opacity: 0,
                    transition: reduce ? { duration: 0 } : { ...HOME, delay: (actions.length - 1 - index) * STAGGER_IN },
                  }}
                  transition={
                    reduce
                      ? { duration: 0.15 }
                      : { ...microActionsSpring, delay: active ? 0 : index * STAGGER_OUT, opacity: { duration: 0.12, ease: easings.out, delay: index * STAGGER_OUT } }
                  }
                >
                  <AnimatePresence initial={false} mode="popLayout">
                    <motion.span
                      key={finished ? "done" : "icon"}
                      aria-hidden
                      className="inline-flex"
                      initial={{ opacity: 0, scale: reduce ? 1 : 0.5, rotate: reduce ? 0 : -30 }}
                      animate={{ opacity: 1, scale: 1, rotate: 0 }}
                      exit={{ opacity: 0, scale: reduce ? 1 : 0.5, transition: reduce ? { duration: 0 } : HOME }}
                      transition={microActionsSpring}
                    >
                      {finished ? <Check strokeWidth={2.25} /> : action.icon}
                    </motion.span>
                  </AnimatePresence>
                  {/* The name, on the outer side of the bubble you are on. */}
                  <AnimatePresence>
                    {lifted && (
                      <motion.span
                        key={finished ? "done" : "name"}
                        aria-hidden
                        className={`pointer-events-none absolute whitespace-nowrap rounded-full bg-float px-2 py-0.5 text-caption font-medium leading-4 text-ink shadow-floating ${where.className}`}
                        initial={{ opacity: 0, ...(reduce ? {} : where.from) }}
                        animate={{ opacity: 1, x: 0, y: 0 }}
                        exit={{ opacity: 0, ...(reduce ? {} : where.from), transition: reduce ? { duration: 0 } : HOME }}
                        transition={microActionsSpring}
                      >
                        {name}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </Bubble>
              );
            })}
        </AnimatePresence>
      </div>
      <span className="sr-only" role="status" aria-live="polite">
        {said}
      </span>
    </div>
  );
}
