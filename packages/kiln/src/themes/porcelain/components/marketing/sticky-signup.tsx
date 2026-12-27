/*!
 * Kiln · Porcelain · Sticky signup
 * Based on UI Stacks (https://github.com/nazmijavier/uistacks), components/marketing/sticky-signup.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 * Rewritten for Kiln: rebuilt on core/signup.ts like Newsletter signup; no fake success without a handler.
 * Also: it posts as a real form, to a URL or a React action, through the shared signup hook; every word in `labels`;
 * no pretend success without a handler.
 */
"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type ReactNode, type RefObject } from "react";
import { AnimatePresence, motion, useAnimationControls } from "motion/react";
import { Check, Loader2, X } from "lucide-react";
import { springs } from "../../../../core/motion.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { signupEmailProblem, signupMethod, useSignup, type SignupAction, type SignupStatus } from "../../../../core/signup.js";

/** Every word the pill writes itself. */
export const stickySignupLabels = {
  /** The field's spoken name. */
  email: "Email address",
  placeholder: "you@example.com",
  submit: "Join",
  sending: "Joining",
  missing: "Enter your email address.",
  invalid: "That address looks incomplete.",
  failed: "We couldn't add you. Try again in a moment.",
  /** The joined state's heading and line. */
  joined: "You're on the list",
  joinedText: "We'll be in touch.",
  /** The joined state's close button. */
  close: "Close",
};

export type StickySignupLabels = typeof stickySignupLabels;

export interface StickySignupProps extends Omit<ComponentProps<"div">, "title" | "children" | "onSubmit" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd"> {
  /** Bold line on the left, hidden when the pill is narrow, e.g. "Hear when we bake rye". */
  title?: string;
  /** Line under the title, e.g. "One email on Thursday mornings." */
  description?: string;
  /** Runs on the client with the address once it passes the check. The button waits on the promise; a rejection shows
   *  its message. */
  onJoin?: (email: string) => Promise<unknown> | void;
  /** Where the form posts without `onJoin`: a URL the browser posts to, or a React form action that gets the FormData. */
  action?: SignupAction;
  /** How a URL `action` is sent (default "post"). */
  method?: "post" | "get";
  /** The field's name in the posted form (default "email"). */
  name?: string;
  /** A message from the server, shown until the field is edited. */
  error?: ReactNode;
  /** Idle, sending or done, when you track it yourself. */
  status?: SignupStatus;
  /** Where it starts, e.g. "done" on the page a URL `action` answers with. */
  defaultStatus?: SignupStatus;
  /** Called when the status changes. */
  onStatusChange?: (status: SignupStatus) => void;
  /** The pill slides up once this element (your hero form) has scrolled out above the top. Without it the pill
   *  shows from the start. */
  showAfter?: RefObject<Element | null>;
  /** The pill tucks away while this element (a final sign-up section, the footer) is on screen. */
  hideNear?: RefObject<Element | null>;
  /** The scroll container to watch. Default the window. */
  root?: RefObject<Element | null>;
  /** "fixed" to the viewport (default) or "absolute" to the bottom of a positioned parent (previews, app panes). */
  position?: "fixed" | "absolute";
  /** Controlled visibility; overrides the scroll logic. */
  open?: boolean;
  /** How long the joined state stays before the pill tucks away for good, in ms. Default 4000. */
  joinedFor?: number;
  /** Replace any built-in word, e.g. for another language. */
  labels?: Partial<StickySignupLabels>;
}

// A little overshoot on the way up, then it settles (the owner's "bouncy" feel).
const slide = { type: "spring", stiffness: 380, damping: 24, mass: 0.9 } as const;
const swap = springs.snap;
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel";
const btn =
  "relative isolate inline-flex h-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-5 text-body-lg font-medium leading-5 transition-transform active:scale-[0.97] before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-full before:opacity-0 before:transition-opacity";
const primary = `${btn} bg-[image:var(--kiln-button-primary-fill)] text-on-contrast shadow-button-primary before:bg-on-contrast hover:before:opacity-[0.08] active:before:opacity-[0.14] aria-busy:cursor-default ${focusRing}`;

/**
 * A floating email pill pinned to the bottom of the page. It slides up on a spring once the hero form has scrolled
 * away, tucks back down near the final sign-up section or footer, and never moves while someone is typing in it.
 * Join checks the address, shows a busy state, then a joined state that tucks the pill away for good.
 */
export function StickySignup({
  title,
  description,
  onJoin,
  action,
  method = "post",
  name = "email",
  error: serverError,
  status: statusProp,
  defaultStatus,
  onStatusChange,
  showAfter,
  hideNear,
  root,
  position = "fixed",
  open,
  joinedFor = 4000,
  labels,
  className = "",
  ref,
  onFocus,
  onBlur,
  ...rest
}: StickySignupProps) {
  const text = { ...stickySignupLabels, ...labels };
  const reduce = useReduceMotion();
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const setBox = useMergedRefs(box, ref);
  const input = useRef<HTMLInputElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const shake = useAnimationControls();
  const [email, setEmail] = useState("");
  const [dismissed, setDismissed] = useState(false);
  const [inView, setInView] = useState(!showAfter);
  const [hasFocus, setHasFocus] = useState(false);
  const signup = useSignup({
    form,
    name,
    status: statusProp,
    defaultStatus,
    onStatusChange,
    action,
    handler: onJoin,
    validate: (value) => signupEmailProblem(value, text),
    error: serverError,
    failMessage: text.failed,
    onDone: () => requestAnimationFrame(() => box.current?.querySelector<HTMLElement>("[data-joined]")?.focus({ preventScroll: true })),
    onFail: () => {
      input.current?.focus();
      if (!reduce) shake.start({ x: [0, -7, 6, -4, 2, 0], transition: { duration: 0.38, ease: "easeOut" } });
    },
    onReset: () => setEmail(""),
  });
  const { status, error } = signup;

  // Scroll logic: past the hero form and not yet near the end.
  useEffect(() => {
    if (open !== undefined) return;
    const scroller: Element | Window = root?.current ?? window;
    const measure = () => {
      const r = root?.current?.getBoundingClientRect() ?? { top: 0, bottom: window.innerHeight };
      const start = showAfter?.current?.getBoundingClientRect();
      const end = hideNear?.current?.getBoundingClientRect();
      const past = start ? start.bottom < r.top : true;
      const near = end ? end.top < r.bottom : false;
      setInView(past && !near);
    };
    measure();
    scroller.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      scroller.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [open, root, showAfter, hideNear]);

  // The joined state stays a moment, then the pill tucks away for good.
  useEffect(() => {
    if (status !== "done" || dismissed) return;
    const t = window.setTimeout(() => setDismissed(true), joinedFor);
    return () => window.clearTimeout(t);
  }, [status, dismissed, joinedFor]);

  const wanted = dismissed ? false : status === "done" ? true : (open ?? inView);
  // Never pull the field away from someone typing in it.
  const shown = wanted || (hasFocus && !dismissed);
  const sending = status === "sending";

  return (
    <motion.div
      {...rest}
      ref={setBox}
      initial={false}
      animate={reduce ? { opacity: shown ? 1 : 0 } : { y: shown ? 0 : "calc(100% + 32px)", opacity: shown ? 1 : 0 }}
      transition={reduce ? { duration: 0.2 } : { y: slide, opacity: { duration: 0.25 } }}
      aria-hidden={!shown}
      inert={!shown}
      onFocus={(e) => {
        onFocus?.(e);
        setHasFocus(true);
      }}
      onBlur={(e) => {
        onBlur?.(e);
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHasFocus(false);
      }}
      className={`${position === "fixed" ? "fixed" : "absolute"} inset-x-0 bottom-4 z-40 flex justify-center px-3 @container sm:bottom-6 pointer-events-none ${className}`}
    >
      <div className={`relative w-full max-w-[720px] ${shown ? "pointer-events-auto" : ""}`}>
        <AnimatePresence>
          {error && status === "idle" && !dismissed && (
            <motion.p
              id={`${id}-error`}
              role="alert"
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.98 }}
              transition={swap}
              className="absolute bottom-full end-4 mb-2 rounded-full bg-panel px-3 py-1.5 text-label leading-[18px] text-critical-ink shadow-resting"
            >
              {error}
            </motion.p>
          )}
        </AnimatePresence>
        <div className="rounded-full bg-[color-mix(in_srgb,var(--kiln-float)_88%,transparent)] p-2 shadow-[var(--kiln-shadow-resting),0_12px_32px_-12px_color-mix(in_srgb,var(--kiln-shade)_16%,transparent),0_32px_64px_-24px_color-mix(in_srgb,var(--kiln-shade)_14%,transparent)] backdrop-blur-xl">
          <AnimatePresence mode="popLayout" initial={false}>
            {status === "done" ? (
              <motion.div
                key="joined"
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0 }}
                transition={swap}
                className="flex min-h-11 items-center gap-3 ps-2"
              >
                <motion.span
                  aria-hidden
                  initial={reduce ? false : { scale: 0.4 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 600, damping: 18, delay: 0.05 }}
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-[image:var(--kiln-button-primary-fill)] text-on-contrast shadow-button-primary"
                >
                  <Check size={16} strokeWidth={2} />
                </motion.span>
                <div data-joined tabIndex={-1} className="min-w-0 flex-1 outline-none">
                  <p className="truncate text-body-lg font-medium leading-5 text-ink">{text.joined}</p>
                  {text.joinedText && <p className="truncate text-label leading-[18px] text-ink-muted">{text.joinedText}</p>}
                </div>
                <motion.button
                  type="button"
                  aria-label={text.close}
                  onClick={() => setDismissed(true)}
                  whileTap={reduce ? undefined : { scale: 0.9 }}
                  className={`relative isolate grid size-11 shrink-0 place-items-center rounded-full bg-panel text-ink shadow-button dark:bg-float after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:opacity-0 after:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_18%,transparent)] dark:after:opacity-100 before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-full before:bg-ink before:opacity-0 before:transition-opacity hover:before:opacity-[0.04] active:before:opacity-[0.08] ${focusRing}`}
                >
                  <X size={20} strokeWidth={1.5} />
                </motion.button>
              </motion.div>
            ) : (
              <motion.form
                key="join"
                ref={form}
                noValidate
                method={signupMethod(action, method)}
                action={signup.action}
                onSubmit={signup.onSubmit}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -10, filter: "blur(4px)" }}
                transition={swap}
                className="flex items-center gap-3 @[560px]:ps-3"
              >
                {(title || description) && (
                  <div className="hidden min-w-0 flex-1 @[560px]:block">
                    {title && <p className="truncate text-body-lg font-medium leading-5 text-ink">{title}</p>}
                    {description && <p className="truncate text-label leading-[18px] text-ink-muted">{description}</p>}
                  </div>
                )}
                <motion.div animate={shake} className={`flex min-w-0 flex-1 items-center gap-2 ${title || description ? "@[560px]:max-w-[380px]" : ""}`}>
                  <label htmlFor={`${id}-email`} className="sr-only">
                    {text.email}
                  </label>
                  <input
                    ref={input}
                    id={`${id}-email`}
                    name={name}
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    placeholder={text.placeholder}
                    value={email}
                    readOnly={sending}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? `${id}-error` : undefined}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) signup.clearError();
                    }}
                    className={`h-11 min-w-0 flex-1 rounded-full bg-inset px-4 text-body-lg leading-5 text-ink placeholder:text-ink-faint read-only:opacity-60 ${
                      error ? "shadow-[inset_0_0_0_1px_var(--kiln-critical)]" : "shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_8%,transparent)]"
                    } ${focusRing}`}
                  />
                  <motion.button type="submit" aria-busy={sending || undefined} whileTap={reduce ? undefined : { scale: 0.94 }} transition={{ type: "spring", stiffness: 600, damping: 26 }} className={primary}>
                    {sending ? <Loader2 aria-hidden size={16} strokeWidth={2} className={reduce ? "" : "animate-spin"} /> : null}
                    {sending ? text.sending : text.submit}
                  </motion.button>
                </motion.div>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </div>
      <p aria-live="polite" className="sr-only">
        {status === "done" && !dismissed ? [text.joined, text.joinedText].filter(Boolean).join(". ") : ""}
      </p>
    </motion.div>
  );
}
