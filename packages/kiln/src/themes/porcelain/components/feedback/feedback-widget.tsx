/*!
 * Kiln · Porcelain · Feedback widget
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/feedback-widget.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities; Kiln's Button and IconButton (a 28 px close button instead of a 20 px one);
 * the shell springs its real width and height to what it holds instead of a layout animation, and its corner rounds
 * on the theme's radius; an `open` pair; a fixed or absolute strategy; focus goes to the field once the shell has
 * grown, to Try again on an error and back to the corner button on close; the field shows a focus ring; dismissing by
 * Escape or an outside press keeps the draft, and Cancel clears it; the motion tokens. Kept from beUI: a corner button
 * that grows into a short form, a sending state, a thank-you with a burst of sprinkles that closes itself, and an
 * error that keeps the message for another try. Also: it is a real form that can post to a URL or a React action, and a
 * server's message comes back through `error`.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "motion/react";
import { AlertCircle, MessageSquare, X } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { useGuidanceObserveSize, useGuidanceSize } from "../../../../core/guidance.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { signupMethod, useSignup, type SignupAction, type SignupStatus } from "../../../../core/signup.js";
import { Button } from "../actions/button.js";
import { IconButton } from "../actions/icon-button.js";

export interface FeedbackWidgetData {
  /** The message as typed. Never blank. */
  message: string;
}

export interface FeedbackWidgetLabels {
  /** The corner button's spoken name. */
  trigger: string;
  close: string;
  cancel: string;
  submit: string;
  sentTitle: string;
  sentDescription: string;
  errorTitle: string;
  errorDescription: string;
  retry: string;
}

export interface FeedbackWidgetProps extends Omit<ComponentProps<"div">, "children" | "title" | "onSubmit"> {
  /** Sends the message on the client. May return a promise: the form shows a sending state until it settles, and an error if it rejects. */
  onSubmit?: (data: FeedbackWidgetData) => void | Promise<void>;
  /** Where the form posts without `onSubmit`: a URL the browser posts to, or a React form action that gets the FormData.
   *  A thrown error shows the error state. */
  action?: SignupAction;
  /** How a URL `action` is sent (default "post"). */
  method?: "post" | "get";
  /** The field's name in the posted form (default "message"). */
  name?: string;
  /** A message from the server, e.g. from your action's state: the error state shows it. */
  error?: ReactNode;
  /** Idle (the form), sending or done (the thank-you), when you track it yourself. */
  status?: SignupStatus;
  /** Called when the status changes. */
  onStatusChange?: (status: SignupStatus) => void;
  /** The corner it sits in and grows from. */
  position?: "bottom-right" | "bottom-left";
  /** Fixed pins it to the viewport; Absolute sits in the nearest positioned ancestor, for previews. */
  strategy?: "fixed" | "absolute";
  /** The form's heading, which also names the field, e.g. "Help us improve". */
  title?: string;
  /** The field's placeholder, e.g. "Share an idea or report a bug". */
  placeholder?: string;
  /** The corner button's icon. Defaults to a speech bubble. */
  icon?: ReactNode;
  /** Whether the form is open (controlled). */
  open?: boolean;
  /** Open on first render (uncontrolled). */
  defaultOpen?: boolean;
  /** Called when the form opens or closes, including when the thank-you closes itself. */
  onOpenChange?: (open: boolean) => void;
  /** Replace any of the words, e.g. { submit: "Send" }. */
  labels?: Partial<FeedbackWidgetLabels>;
}

const LABELS: FeedbackWidgetLabels = {
  trigger: "Send feedback",
  close: "Close",
  cancel: "Cancel",
  submit: "Submit",
  sentTitle: "Thanks!",
  sentDescription: "Your feedback helps us build something better.",
  errorTitle: "Something went wrong",
  errorDescription: "We couldn’t send your feedback. Please try again.",
  retry: "Try again",
};

type Phase = "form" | "sending" | "sent" | "error";
/** How long the thank-you stays before the form closes itself. */
const SENT_MS = 1600;
const CORNER = 48;
/** How far the contents slide while the shell grows, toward the corner they come from. */
const SLIDE = 40;

// Sprinkles that burst from the thank-you tick, alternating the two tones.
const SPRINKLES = Array.from({ length: 8 }, (_, i) => {
  const angle = (i / 8) * Math.PI * 2;
  return { x: Math.cos(angle) * 26, y: Math.sin(angle) * 26, tone: i % 2 === 0 ? "bg-positive" : "bg-signal" };
});

/**
 * A feedback button that sits in a corner and grows into a short form: a message field, Cancel and Submit. Sending
 * shows on the button; a thank-you bursts in and closes itself, and an error keeps the message for another try.
 */
export function FeedbackWidget({
  onSubmit,
  action,
  method = "post",
  name = "message",
  error: serverError,
  status: statusProp,
  onStatusChange,
  position = "bottom-right",
  strategy = "fixed",
  title = "Help us improve",
  placeholder = "Share an idea or report a bug",
  icon,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  labels: overrides,
  className = "",
  ref,
  onKeyDown: onKeyDownProp,
  ...rest
}: FeedbackWidgetProps) {
  const popoverSkin = useSkin("popover", "panel");
  const labels = { ...LABELS, ...overrides };
  const reduce = useReduceMotion();
  const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
  const [message, setMessage] = useState("");
  const titleId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const setRoot = useMergedRefs(rootRef, ref);
  const formRef = useRef<HTMLFormElement>(null);
  const retrying = useRef(false);
  const signup = useSignup({
    form: formRef,
    name,
    status: statusProp,
    onStatusChange,
    action,
    handler: onSubmit ? (value: string) => onSubmit({ message: value }) : undefined,
    validate: (value) => (value ? null : labels.errorDescription),
    error: serverError,
    failMessage: labels.errorDescription,
    onReset: () => setMessage(""),
  });
  const phase: Phase = signup.status === "sending" ? "sending" : signup.status === "done" ? "sent" : signup.error ? "error" : "form";
  const panelRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);
  const busy = phase === "sending";

  // Every open starts at the form (a leaving thank-you keeps showing while the shell closes). Before paint, so the old
  // phase never shows.
  const { restart, clearError } = signup;
  const opened = useRef(open);
  useLayoutEffect(() => {
    const was = opened.current;
    opened.current = open;
    if (!open || was) return;
    restart();
    clearError();
    // Only on opening: `restart` and `clearError` are new functions each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const close = (clear: boolean) => {
    const node = rootRef.current;
    returnFocus.current = !!node && (node.contains(document.activeElement) || document.activeElement === document.body);
    if (clear) setMessage("");
    setOpen(false);
  };

  // The shell springs from the corner button to the form's measured size and back.
  const size = useGuidanceSize(reduce);
  useGuidanceObserveSize(panelRef, size.report, open);
  useLayoutEffect(() => {
    if (!open) size.report(CORNER, CORNER);
  }, [open, size]);
  // 0 is the theme's large panel corner, 1 a full circle round the corner button.
  const round = useMotionValue(open ? 0 : 1);
  const borderRadius = useTransform(round, (t) => `calc(var(--radius-panel-lg) * ${1 - t} + ${(t * CORNER) / 2}px)`);
  useEffect(() => {
    if (reduce) {
      round.jump(open ? 0 : 1);
      return;
    }
    const playing = animate(round, open ? 0 : 1, springs.glide);
    return () => playing.stop();
  }, [open, reduce, round]);

  // The field takes focus once the shell has grown, so the caret never shows inside a moving panel. Each opening starts
  // at the form; a send that begins first cancels it, so focus never lands in a form that is leaving.
  useEffect(() => {
    if (!open || phase !== "form") return;
    // Try again sends the kept message as soon as the form is back.
    if (retrying.current) {
      retrying.current = false;
      formRef.current?.requestSubmit();
      return;
    }
    const timer = window.setTimeout(() => fieldRef.current?.focus({ preventScroll: true }), reduce ? 0 : 320);
    return () => window.clearTimeout(timer);
  }, [open, phase, reduce]);
  useEffect(() => {
    if (!open && returnFocus.current) {
      returnFocus.current = false;
      triggerRef.current?.focus({ preventScroll: true });
    }
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    if (phase === "error") panel?.querySelector<HTMLElement>("[data-retry]")?.focus({ preventScroll: true });
    if (phase === "sent") panel?.focus({ preventScroll: true });
  }, [open, phase]);

  // The thank-you closes itself.
  const latestClose = useRef(close);
  latestClose.current = close;
  useEffect(() => {
    if (!open || phase !== "sent") return;
    const timer = window.setTimeout(() => latestClose.current(true), SENT_MS);
    return () => window.clearTimeout(timer);
  }, [open, phase]);

  // An outside press dismisses the form, except while it sends.
  useEffect(() => {
    if (!open || busy) return;
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current?.contains(event.target as Node)) return;
      latestClose.current(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, busy]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDownProp?.(event);
    if (event.key !== "Escape" || event.defaultPrevented || !open || busy) return;
    // Claimed, so a modal around the page leaves this key to the form.
    event.preventDefault();
    close(false);
  };

  const left = position === "bottom-left";
  const corner = left ? "left-0" : "right-0";
  const slide = left ? -SLIDE : SLIDE;
  const contents = reduce
    ? { duration: durations.fast }
    : { opacity: { duration: durations.base, ease: easings.out }, x: springs.glide, scale: springs.glide, filter: { duration: durations.base, ease: easings.out }, rotate: springs.glide };
  const gone = reduce ? { opacity: 0, transition: { duration: 0 } } : undefined;
  const view = {
    initial: reduce ? { opacity: 0 } : { opacity: 0, y: 8, filter: "blur(4px)" },
    animate: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: reduce ? durations.fast : durations.base, ease: easings.out } },
    exit: reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -8, filter: "blur(4px)", transition: { duration: durations.fast, ease: easings.out } },
  };
  const card = "rounded-nested bg-tint";

  return (
    <div {...rest} ref={setRoot} onKeyDown={onKeyDown} className={`pointer-events-none bottom-4 z-30 ${strategy === "absolute" ? "absolute inset-x-4 @container" : left ? "fixed left-4" : "fixed right-4"} ${className}`}>
      {/* One shell grows out of the corner button; the contents keep their own size and slide in from that corner. */}
      <motion.div
        {...popoverSkin?.host}
        style={{ width: size.width, height: size.height, borderRadius }}
        className={`pointer-events-auto absolute bottom-0 overflow-hidden bg-panel text-ink shadow-floating dark:bg-float ${corner}`}
      >
        {popoverSkin?.layer}
        <AnimatePresence initial={false} mode="popLayout">
          {open ? (
            <motion.div
              key="panel"
              ref={panelRef}
              role="dialog"
              aria-modal={false}
              // Named by the title in every phase: the heading itself shows only on the form.
              aria-label={title}
              tabIndex={-1}
              initial={reduce ? { opacity: 0 } : { opacity: 0, x: slide, scale: 0.97, filter: "blur(2px)" }}
              animate={{ opacity: 1, x: 0, scale: 1, filter: "blur(0px)" }}
              exit={gone ?? { opacity: 0, x: slide, scale: 0.97, filter: "blur(2px)" }}
              transition={contents}
              className={`absolute bottom-0 ${strategy === "absolute" ? "w-[min(100cqw,320px)]" : "w-[min(86vw,320px)]"} p-2 outline-none ${corner}`}
            >
              <AnimatePresence mode="popLayout" initial={false}>
                {phase === "sent" ? (
                  <motion.div key="sent" {...view}>
                    <div role="status" className={`${card} flex flex-col items-center justify-center gap-1.5 px-4 py-6 text-center`}>
                      <div className="relative mb-1 flex size-12 items-center justify-center">
                        {!reduce &&
                          SPRINKLES.map((sprinkle) => (
                            <motion.span
                              key={`${sprinkle.x}-${sprinkle.y}`}
                              aria-hidden
                              initial={{ opacity: 0, scale: 0.4, x: 0, y: 0 }}
                              animate={{ opacity: [0, 1, 0], scale: [0, 1, 0.4], x: sprinkle.x, y: sprinkle.y }}
                              transition={{ duration: 0.6, delay: 0.18, ease: easings.out }}
                              className={`absolute size-1.5 rounded-full ${sprinkle.tone}`}
                            />
                          ))}
                        <motion.div
                          aria-hidden
                          initial={reduce ? false : { scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ ...springs.wobble, delay: 0.04 }}
                          className="flex size-12 items-center justify-center rounded-full bg-positive text-white"
                        >
                          <svg viewBox="0 0 24 24" fill="none" className="size-5">
                            <motion.path
                              d="M5 12.5l4.5 4.5L19 7.5"
                              stroke="currentColor"
                              strokeWidth={2.5}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              initial={reduce ? false : { pathLength: 0 }}
                              animate={{ pathLength: 1 }}
                              transition={{ duration: 0.35, ease: easings.out, delay: 0.15 }}
                            />
                          </svg>
                        </motion.div>
                      </div>
                      <p className="m-0 text-body font-medium leading-5 text-ink">{labels.sentTitle}</p>
                      <p className="m-0 text-caption leading-4 text-ink-muted">{labels.sentDescription}</p>
                    </div>
                  </motion.div>
                ) : phase === "error" ? (
                  <motion.div key="error" {...view}>
                    <div role="alert" className={`${card} px-4 py-5 text-center`}>
                      <div aria-hidden className="mx-auto flex size-12 items-center justify-center rounded-full bg-critical-wash text-critical-ink">
                        <AlertCircle className="size-5" />
                      </div>
                      <p className="m-0 mt-3 text-body font-medium leading-5 text-ink">{labels.errorTitle}</p>
                      <p className="m-0 mt-1 text-caption leading-4 text-ink-muted">{signup.error}</p>
                      <Button
                        size="sm"
                        data-retry=""
                        onClick={() => {
                          // The button leaves with the error, so focus waits on the panel while the message sends again.
                          panelRef.current?.focus({ preventScroll: true });
                          retrying.current = true;
                          signup.clearError();
                        }}
                        className="mt-4"
                      >
                        {labels.retry}
                      </Button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.form key="form" ref={formRef} noValidate method={signupMethod(action, method)} action={signup.action} onSubmit={signup.onSubmit} {...view}>
                    <div className={`${card} min-h-[150px] px-4 pb-3 pt-3 has-[textarea:focus-visible]:ring-2 has-[textarea:focus-visible]:ring-signal`}>
                      <div className="flex items-center justify-between gap-3">
                        <h3 id={titleId} className="m-0 text-body font-medium leading-5 text-ink">
                          {title}
                        </h3>
                        <IconButton aria-label={labels.close} variant="ghost" shape="circle" size="xs" className="-me-1.5" disabled={busy} onClick={() => close(false)}>
                          <X strokeWidth={1.75} />
                        </IconButton>
                      </div>
                      <textarea
                        ref={fieldRef}
                        name={name}
                        aria-labelledby={titleId}
                        value={message}
                        onChange={(event) => setMessage(event.target.value)}
                        placeholder={placeholder}
                        readOnly={busy}
                        rows={3}
                        className="mt-1.5 block w-full resize-none border-0 bg-transparent p-0 text-body leading-5 text-ink outline-none placeholder:text-ink-faint max-sm:text-base"
                      />
                    </div>
                    <div className="flex items-center gap-2 px-1 pb-1 pt-2">
                      <Button variant="secondary" disabled={busy} onClick={() => close(true)} className="flex-1">
                        {labels.cancel}
                      </Button>
                      <Button type="submit" loading={busy} disabled={!busy && message.trim().length === 0} className="flex-1">
                        {labels.submit}
                      </Button>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>
            </motion.div>
          ) : (
            <motion.button
              key="trigger"
              ref={triggerRef}
              type="button"
              aria-label={labels.trigger}
              aria-haspopup="dialog"
              onClick={() => setOpen(true)}
              initial={reduce ? { opacity: 0 } : { opacity: 0, x: -slide, filter: "blur(2px)" }}
              animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
              exit={gone ?? { opacity: 0, x: -slide, filter: "blur(2px)" }}
              transition={contents}
              whileTap={reduce ? undefined : { scale: 0.92 }}
              className={`absolute bottom-0 grid size-12 place-items-center rounded-full text-ink outline-none [-webkit-tap-highlight-color:transparent] hover:bg-tint focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal ${corner}`}
            >
              <motion.span
                aria-hidden
                initial={reduce ? false : { rotate: 45, scale: 0.97 }}
                animate={{ rotate: 0, scale: 1 }}
                exit={reduce ? undefined : { rotate: 45, scale: 0.97 }}
                transition={contents}
                className="grid size-5 shrink-0 place-items-center [&>svg]:size-full"
              >
                {icon ?? <MessageSquare />}
              </motion.span>
            </motion.button>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
