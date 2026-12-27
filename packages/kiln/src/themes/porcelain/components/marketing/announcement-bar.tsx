/*!
 * Kiln · Porcelain · Announcement bar
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/announcement-bar/announcement-bar.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities instead of a CSS module; Kiln's API (a `variant` of subtle, contrast or accent;
 * `storageKey` for the remembered dismissal, so `id` stays the element's own); the countdown is Kiln's Countdown in its
 * inline variant instead of a second copy; the shared surface-size spring, storage and tab-visibility helpers; focus
 * rings that keep 3:1 on the contrast bar; Escape is left alone. Under reduced motion it never rotates on its own and
 * leaves at once.
 */
"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useIsPresent, useMotionValue, useTransform, type AnimationPlaybackControls } from "motion/react";
import { ArrowRight, ChevronDown, ChevronUp, Pause, Play, X } from "lucide-react";
import { fillLabel } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { guidanceStorageGet, guidanceStorageSet, guidanceWrap, useGuidanceObserveSize, useGuidancePageVisible, useGuidanceSize } from "../../../../core/guidance.js";
import { Countdown, type CountdownLabels } from "./countdown.js";

export interface AnnouncementBarAction {
  /** The link's words, e.g. "See what's new". */
  label: string;
  /** Where it goes, e.g. "/changelog". Without it the action is a button. */
  href?: string;
  /** Runs on click, link or button. */
  onClick?: () => void;
}

export interface AnnouncementBarMessage {
  /** Stable id, reported to the callbacks, e.g. "easter-buns". */
  id: string;
  /** The line itself, e.g. "Hot cross buns are back until Easter." */
  message: ReactNode;
  /** A call to action after the line. */
  action?: AnnouncementBarAction;
  /** Counts down to a moment after the line, e.g. { to: "2026-04-01T00:00:00Z", label: "Ends in" }. */
  countdown?: { to: Date | string | number; label?: string; timeZone?: string };
}

/** subtle: a quiet band on the page colour; contrast: the inverted band; accent: a wash of the accent. */
export type AnnouncementBarVariant = "subtle" | "contrast" | "accent";

/** Every word the bar writes itself. `{position}` and `{total}` are filled in. */
export const announcementBarLabels = {
  /** The region's name, unless `label` says. */
  region: "Announcements",
  slide: "{position} of {total}",
  previous: "Previous announcement",
  next: "Next announcement",
  pause: "Pause announcements",
  resume: "Resume announcements",
  dismiss: "Dismiss",
  /** A countdown's name when it has no label. */
  timeLeft: "Time left",
  /** What a countdown says once it reaches zero. */
  ended: "Ended",
  /** What screen readers call each message when there are several. */
  slideRole: "slide",
  /** What screen readers call the bar when it has several messages. */
  carouselRole: "carousel",
  /** The countdowns' own words (units, spoken time), as Countdown's `labels`, e.g. `{ daysShort: "T" }`. */
  countdown: {} as Partial<CountdownLabels>,
};

export type AnnouncementBarLabels = typeof announcementBarLabels;

type NativeSection = Omit<ComponentProps<"section">, "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface AnnouncementBarProps extends NativeSection {
  /** The messages, shown one at a time, e.g. [{ id: "launch", message: "The online shop is open", action: { label: "Order now", href: "/shop" } }]. */
  messages: AnnouncementBarMessage[];
  /** Remembers a dismissal in localStorage under this key, e.g. "easter-buns-2026". A new key shows a new campaign to everyone again. */
  storageKey?: string;
  /** Controlled: whether the bar shows. */
  open?: boolean;
  /** Uncontrolled: whether it starts shown. A dismissal remembered under `storageKey` hides it anyway. */
  defaultOpen?: boolean;
  /** Called with false when it is dismissed. */
  onOpenChange?: (open: boolean) => void;
  /** Controlled: the message on show, by position. */
  index?: number;
  /** Uncontrolled: the first message on show. */
  defaultIndex?: number;
  /** Called with the new position whenever the message changes. */
  onIndexChange?: (index: number) => void;
  /** Milliseconds each message stays before the next, e.g. 6000. */
  interval?: number;
  /** Rotate on its own. It pauses on hover, on focus and in a hidden tab, and never runs under reduced motion. */
  autoPlay?: boolean;
  /** Previous, next and a pause ring when there are several messages. Off: only the close button shows. */
  controls?: boolean;
  /** A close button that collapses the bar, so the page below eases up. */
  dismissible?: boolean;
  /** The band's colour. */
  variant?: AnnouncementBarVariant;
  /** Called when a message's action is used, e.g. for analytics. */
  onAction?: (message: AnnouncementBarMessage) => void;
  /** Called when a message's countdown reaches zero, e.g. to swap the line for "Orders for Easter are closed". */
  onCountdownEnd?: (message: AnnouncementBarMessage) => void;
  /** The region's accessible name. Default `labels.region`. */
  label?: string;
  /** Replace any built-in word, e.g. for another language. */
  labels?: Partial<AnnouncementBarLabels>;
  /** BCP 47 locale for countdowns' digits and words. Default "en-US". */
  locale?: string;
}

/** Forgets a dismissal remembered under `storageKey`, so the bar shows again. */
export function announcementBarClearDismissal(storageKey: string): void {
  guidanceStorageSet(`kiln-announcement:${storageKey}`, null);
}

const VARIANTS: Record<AnnouncementBarVariant, { bar: string; muted: string; control: string; ring: string }> = {
  subtle: {
    bar: "border-b border-line bg-inset text-ink",
    muted: "text-ink-muted",
    control: "text-ink-muted hover:bg-ink/[0.06] hover:text-ink active:bg-ink/10",
    ring: "focus-visible:ring-signal focus-visible:ring-offset-inset",
  },
  contrast: {
    bar: "bg-contrast text-on-contrast",
    muted: "text-on-contrast/70",
    control: "text-on-contrast/70 hover:bg-on-contrast/10 hover:text-on-contrast active:bg-on-contrast/15",
    ring: "focus-visible:ring-on-contrast focus-visible:ring-offset-contrast",
  },
  accent: {
    bar: "border-b border-signal/20 bg-signal-wash text-signal-ink",
    muted: "text-signal-ink",
    control: "text-signal-ink hover:bg-signal-ink/10 active:bg-signal-ink/15",
    ring: "focus-visible:ring-signal focus-visible:ring-offset-signal-wash",
  },
};

const RING = 2 * Math.PI * 8;
const ICON = 32;
const GAP = 2;

function Face({
  message,
  direction,
  position,
  total,
  variant,
  reduce,
  onSize,
  onAction,
  onCountdownEnd,
  words,
  locale,
}: {
  words: AnnouncementBarLabels;
  locale: string;
  message: AnnouncementBarMessage;
  direction: number;
  position: number;
  total: number;
  variant: AnnouncementBarVariant;
  reduce: boolean;
  onSize: (width: number, height: number) => void;
  onAction?: (message: AnnouncementBarMessage) => void;
  onCountdownEnd?: (message: AnnouncementBarMessage) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const present = useIsPresent();
  useGuidanceObserveSize(ref, onSize, present);
  const v = VARIANTS[variant];
  const { action, countdown } = message;
  const act = () => {
    action?.onClick?.();
    onAction?.(message);
  };
  const ctaClass = `group/cta inline-flex items-center gap-1 whitespace-nowrap rounded-mini font-medium underline decoration-current/30 underline-offset-[3px] outline-none transition-[text-decoration-color] hover:decoration-current focus-visible:ring-2 focus-visible:ring-offset-2 ${v.ring}`;
  const arrow = <ArrowRight aria-hidden size={14} strokeWidth={1.75} className="transition-transform duration-150 rtl:-scale-x-100 motion-safe:group-hover/cta:translate-x-0.5 rtl:motion-safe:group-hover/cta:-translate-x-0.5" />;
  // Next rises from below and leaves upward; previous runs the other way.
  const from = reduce ? { opacity: 0 } : { opacity: 0, y: `${direction * 70}%`, filter: "blur(4px)" };
  const gone = reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: `${direction * -60}%`, filter: "blur(4px)", transition: { y: springs.glide, opacity: { duration: durations.fast, ease: easings.out }, filter: { duration: durations.fast } } };
  return (
    <motion.div
      ref={ref}
      initial={from}
      animate={{ opacity: 1, y: "0%", filter: "blur(0px)" }}
      exit={gone}
      transition={reduce ? { duration: durations.base } : { y: springs.glide, opacity: { duration: durations.base, ease: easings.out }, filter: { duration: durations.base } }}
      role={total > 1 ? "group" : undefined}
      aria-roledescription={total > 1 ? words.slideRole : undefined}
      aria-label={total > 1 ? fillLabel(words.slide, { position, total }) : undefined}
      inert={!present}
      className="absolute inset-x-0 top-0 flex min-h-8 items-center justify-center @max-[35rem]:justify-start"
    >
      <p className="m-0 flex flex-wrap items-baseline justify-center gap-x-3 gap-y-0.5 py-1.5 text-center text-body leading-5 text-balance @max-[35rem]:justify-start @max-[35rem]:gap-x-2.5 @max-[35rem]:text-start">
        <span className="min-w-0">{message.message}</span>
        {countdown && (
          <span className={`inline-flex items-baseline gap-1.5 whitespace-nowrap ${v.muted}`}>
            {countdown.label && <span>{countdown.label}</span>}
            <Countdown
              variant="inline"
              target={countdown.to}
              timeZone={countdown.timeZone}
              label={countdown.label ?? words.timeLeft}
              completeLabel={words.ended}
              labels={words.countdown}
              locale={locale}
              onComplete={() => onCountdownEnd?.(message)}
            />
          </span>
        )}
        {action &&
          (action.href ? (
            <a href={action.href} onClick={act} className={ctaClass}>
              {action.label}
              {arrow}
            </a>
          ) : (
            <button type="button" onClick={act} className={ctaClass}>
              {action.label}
              {arrow}
            </button>
          ))}
      </p>
    </motion.div>
  );
}

/**
 * A slim bar for the very top of a page: a launch, a sale with a countdown, a maintenance window. Several messages
 * rotate, each rising in while the bar springs to its height; rotation pauses on hover, focus or a hidden tab, and
 * `controls` adds previous, next and a pause ring. Dismissing collapses it so the page eases up, and with
 * `storageKey` the dismissal is remembered.
 */
export function AnnouncementBar({
  messages,
  storageKey,
  open: openProp,
  defaultOpen = true,
  onOpenChange,
  index: indexProp,
  defaultIndex = 0,
  onIndexChange,
  interval = 6000,
  autoPlay = true,
  controls = false,
  dismissible = true,
  variant = "subtle",
  onAction,
  onCountdownEnd,
  label: labelProp,
  labels,
  locale = "en-US",
  className = "",
  onPointerEnter,
  onPointerLeave,
  onFocus,
  onBlur,
  ...rest
}: AnnouncementBarProps) {
  const words = { ...announcementBarLabels, ...labels };
  const label = labelProp ?? words.region;
  const reduce = useReduceMotion();
  const uid = useId();
  const total = messages.length;
  const v = VARIANTS[variant];
  const key = storageKey ? `kiln-announcement:${storageKey}` : null;

  // Open: controlled, or the bar's own, hidden before paint when this key was dismissed before.
  const [openOwn, setOpenOwn] = useState(defaultOpen);
  const [remembered, setRemembered] = useState(false);
  useLayoutEffect(() => {
    if (openProp !== undefined) return;
    setRemembered(!!key && guidanceStorageGet(key) === "dismissed");
  }, [key, openProp]);
  const open = openProp ?? (openOwn && !remembered);
  const dismiss = () => {
    if (key) guidanceStorageSet(key, "dismissed");
    if (openProp === undefined) setOpenOwn(false);
    onOpenChange?.(false);
  };

  // Rotation.
  const [indexOwn, setIndexOwn] = useState(defaultIndex);
  const current = guidanceWrap(indexProp ?? indexOwn, total);
  const [direction, setDirection] = useState(1);
  const go = useCallback(
    (step: number) => {
      if (total < 2) return;
      const next = guidanceWrap(current + step, total);
      setDirection(step > 0 ? 1 : -1);
      if (indexProp === undefined) setIndexOwn(next);
      onIndexChange?.(next);
    },
    [current, indexProp, onIndexChange, total],
  );

  const [userPaused, setUserPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const visible = useGuidancePageVisible();
  const rotating = autoPlay && !reduce && total > 1;
  const running = rotating && open && !userPaused && !hovered && !focused && visible;

  // The ring is the clock: it runs to full, then the next message comes. Pausing holds it; resuming runs the rest.
  const progress = useMotionValue(0);
  const dash = useTransform(progress, (p) => RING * (1 - p));
  const goRef = useRef(go);
  useLayoutEffect(() => {
    goRef.current = go;
  });
  useEffect(() => {
    progress.jump(0);
  }, [current, progress]);
  useEffect(() => {
    if (!running) return;
    let playing: AnimationPlaybackControls | null = animate(progress, 1, {
      duration: (interval / 1000) * (1 - progress.get()),
      ease: "linear",
      onComplete: () => {
        playing = null;
        goRef.current(1);
      },
    });
    return () => playing?.stop();
  }, [running, current, interval, progress]);

  // The viewport springs to the current message's height, which wraps on narrow screens.
  const size = useGuidanceSize(reduce);

  const message = messages[current];
  // A dismissal remembered from an earlier visit removes the bar outright, before paint, rather than playing its collapse.
  if (!message || (remembered && openProp === undefined)) return null;
  const navigable = controls && total > 1;
  const count = (navigable ? 2 + (rotating ? 1 : 0) : 0) + (dismissible ? 1 : 0);
  const mirror = count * ICON + Math.max(count - 1, 0) * GAP;
  const iconClass = `relative grid size-8 shrink-0 place-items-center rounded-full outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-offset-1 ${v.control} ${v.ring}`;

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.section
          key="bar"
          {...rest}
          aria-label={label}
          aria-roledescription={total > 1 ? words.carouselRole : undefined}
          initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { height: 0, opacity: 0, transition: { height: springs.glide, opacity: { duration: durations.fast, ease: easings.out } } }}
          transition={reduce ? { duration: durations.fast } : { height: springs.glide, opacity: { duration: durations.base, ease: easings.out } }}
          onPointerEnter={(e) => {
            onPointerEnter?.(e);
            if (e.pointerType === "mouse") setHovered(true);
          }}
          onPointerLeave={(e) => {
            onPointerLeave?.(e);
            setHovered(false);
          }}
          onFocus={(e) => {
            onFocus?.(e);
            setFocused(true);
          }}
          onBlur={(e) => {
            onBlur?.(e);
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
          }}
          className={`@container overflow-hidden ${className}`}
        >
          <div className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-1.5 ps-4 pe-2 @max-[35rem]:grid-cols-[minmax(0,1fr)_auto] @max-[35rem]:gap-2 @max-[35rem]:ps-3.5 ${v.bar}`}>
            {/* Mirrors the controls, so the message is centred on the page rather than in the space they leave. */}
            <div aria-hidden style={{ width: mirror } as CSSProperties} className="@max-[35rem]:hidden" />
            <motion.div id={`${uid}-slides`} className="relative min-h-8 overflow-hidden" style={{ height: size.height }} aria-live={running ? "off" : "polite"} aria-atomic="false">
              <AnimatePresence initial={false} custom={direction}>
                <Face
                  key={message.id}
                  message={message}
                  direction={direction}
                  position={current + 1}
                  total={total}
                  variant={variant}
                  reduce={reduce}
                  onSize={size.report}
                  onAction={onAction}
                  onCountdownEnd={onCountdownEnd}
                  words={words}
                  locale={locale}
                />
              </AnimatePresence>
            </motion.div>
            <div className="flex items-center gap-0.5">
              {navigable && (
                <>
                  <button type="button" aria-label={words.previous} aria-controls={`${uid}-slides`} onClick={() => go(-1)} className={iconClass}>
                    <ChevronUp aria-hidden size={16} strokeWidth={1.75} />
                  </button>
                  {rotating && (
                    <button type="button" aria-label={userPaused ? words.resume : words.pause} aria-pressed={userPaused} onClick={() => setUserPaused((p) => !p)} className={iconClass}>
                      <svg viewBox="0 0 20 20" aria-hidden className="size-5 -rotate-90 overflow-visible">
                        <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeOpacity={0.25} strokeWidth={1.75} />
                        <motion.circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeDasharray={RING} style={{ strokeDashoffset: dash }} />
                      </svg>
                      <span className="absolute inset-0 grid place-items-center">{userPaused ? <Play aria-hidden size={9} strokeWidth={2.4} fill="currentColor" /> : <Pause aria-hidden size={9} strokeWidth={2.4} fill="currentColor" />}</span>
                    </button>
                  )}
                  <button type="button" aria-label={words.next} aria-controls={`${uid}-slides`} onClick={() => go(1)} className={iconClass}>
                    <ChevronDown aria-hidden size={16} strokeWidth={1.75} />
                  </button>
                </>
              )}
              {dismissible && (
                <button type="button" aria-label={words.dismiss} onClick={dismiss} className={iconClass}>
                  <X aria-hidden size={16} strokeWidth={1.75} />
                </button>
              )}
            </div>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
