/*!
 * Kiln · Porcelain · Painted login
 * Ported from Panelo UI (https://github.com/raycanvas-ai/paneloui), components/panelo/blocks/login-pages/three/index.tsx @ e619cf0.
 * Copyright (c) 2026 Raycanvas. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: Porcelain tokens instead of the warmed paper mix (a panel card, filled fields as the wells); built
 * on Kiln's Input; the theme's serif in place of the downloaded Newsreader font; visible labels over the fields; each
 * field says what to fix under it after the first submit; the arrow only shows (and only takes Tab) once both fields
 * have something in them, while Enter submits at any time; brand, copy, links and the art are props; a handler that
 * returns a promise shows the pending state and its rejection as the form's error; the shared painted canvas, painted
 * in only with motion allowed; container queries; no demo brand mark.
 */
"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type ReactNode, type SubmitEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Check, CircleAlert } from "lucide-react";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../core/motion.js";
import { authEmailError, authErrorMessage, useAuthTask, usePaintedCanvas } from "../../../core/auth-states.js";
import { Input } from "../components/text-entry/input.js";
import type { HeadingLevel } from "./parts.js";

export interface PaintedLoginValues {
  email: string;
  password: string;
}

export interface PaintedLoginProps extends Omit<ComponentProps<"section">, "title" | "children" | "onSubmit"> {
  /** The headline, set large in the serif, e.g. "Where your notes become knowledge" (default "Welcome back"). */
  title?: ReactNode;
  /** A short line above the headline, e.g. "Log in to". */
  eyebrow?: ReactNode;
  /** Heading level for the headline (default 2). */
  headingLevel?: HeadingLevel;
  /** One control at the top right of the form, e.g. a Help link. */
  action?: ReactNode;
  /** Where Back goes, e.g. "/". Without it or `onBack` there is no Back link. */
  backHref?: string;
  /** Called by Back when there is no href. */
  onBack?: () => void;
  /** Back's text (default "Back"). */
  backLabel?: string;
  /** Your mark and name at the bottom of the form, e.g. `<><Logo className="h-8" /> Folia</>`. */
  brand?: ReactNode;
  /** A line or two beside the brand, e.g. "Open notes for a thoughtful team." */
  tagline?: ReactNode;
  /** The window beside the form in a wide column. Defaults to a generated pointillist painting (no image to ship). */
  art?: ReactNode;
  /** The same painting, blurred, behind the card (default true). */
  backdrop?: boolean;
  /**
   * Called with the values once both fields look right. Return a promise to show the pending state until it settles;
   * if it rejects, its message shows as the form error, e.g. "That email and password don't match."
   */
  onSubmit?: (values: PaintedLoginValues) => void | PromiseLike<unknown>;
  /** Shows the pending state, when you track the request yourself. */
  pending?: boolean;
  /** A message for the whole form, e.g. "That email and password don't match." */
  error?: ReactNode;
  /** Fills the email field, e.g. from the last sign-in. */
  defaultEmail?: string;
  /** The arrow button's name (default "Log in"). */
  submitLabel?: string;
  /** Under the form, e.g. "Don't have an account? Sign up". */
  footer?: ReactNode;
  /** Fill the viewport with no frame, for a block that is the whole page. */
  fullScreen?: boolean;
  className?: string;
}

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel";
/** The backdrop only needs a small painting: CSS stretches and blurs it. */
const BACKDROP_SIZE = [960, 600] as const;

/** The generated painting in a box: sized to it, or painted once small for the blurred backdrop. */
function Painting({ backdrop = false, className = "" }: { backdrop?: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduce = useReduceMotion();
  usePaintedCanvas(ref, backdrop ? { dot: 3.2, size: BACKDROP_SIZE } : { dot: 2, animate: !reduce });
  // The ground colour of the painting is part of the artwork, like a photo, so it shows until the first dots land.
  return <canvas ref={ref} aria-hidden className={`bg-spotlight ${className}`} />;
}

/**
 * An editorial login: a card over a blurred painting, with a window onto the same painting beside the form, a large
 * serif headline and two quiet fields. The arrow that logs in slides into the password field once both fields have
 * something in them; the brand and a tagline sit at the foot of the form.
 */
export function PaintedLogin({
  title = "Welcome back",
  eyebrow,
  headingLevel = 2,
  action,
  backHref,
  onBack,
  backLabel = "Back",
  brand,
  tagline,
  art,
  backdrop = true,
  onSubmit,
  pending: pendingProp,
  error: errorProp,
  defaultEmail = "",
  submitLabel = "Log in",
  footer,
  fullScreen = false,
  className = "",
  ...rest
}: PaintedLoginProps) {
  const Heading = `h${headingLevel}` as const;
  const id = useId();
  const reduce = useReduceMotion();
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState("");
  const [tried, setTried] = useState(false);
  const [ownError, setOwnError] = useState("");
  const [signedIn, setSignedIn] = useState<string | null>(null);
  const task = useAuthTask<"submit">();
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);

  const pending = pendingProp ?? task.busy === "submit";
  const formError = errorProp ?? ownError;
  const emailError = authEmailError(email);
  const passwordError = password ? "" : "Enter your password.";
  // The arrow shows once both fields have something in them, as in the original; Enter submits at any time.
  const ready = Boolean(email.trim() && password);

  useEffect(() => {
    if (signedIn) doneRef.current?.focus();
  }, [signedIn]);

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    setTried(true);
    setOwnError("");
    if (emailError || passwordError) {
      (emailError ? emailRef : passwordRef).current?.focus();
      return;
    }
    const values = { email: email.trim(), password };
    task.start(
      "submit",
      () => onSubmit?.(values),
      () => setSignedIn(values.email),
      (reason) => setOwnError(authErrorMessage(reason)),
    );
  };

  const backClass = `-ml-0.5 inline-flex w-fit items-center gap-1.5 rounded-chip text-body font-medium leading-5 text-ink-muted transition-colors hover:text-ink ${focusRing}`;

  return (
    <section
      aria-labelledby={`${id}-title`}
      className={`@container relative isolate w-full min-w-0 overflow-hidden bg-backdrop ${fullScreen ? "min-h-dvh" : "rounded-panel-lg shadow-resting"} ${className}`}
      {...rest}
    >
      {backdrop && <Painting backdrop className="absolute inset-0 -z-10 size-full scale-110 blur-[3px]" />}

      <div className={`grid w-full place-items-center p-3 @md:p-6 @3xl:p-8 ${fullScreen ? "min-h-dvh" : ""}`}>
        <div className="grid w-full min-w-0 max-w-[480px] rounded-panel-lg bg-panel p-2.5 text-ink shadow-floating @3xl:min-h-[600px] @3xl:max-w-[1000px] @3xl:grid-cols-[minmax(0,0.82fr)_minmax(0,1fr)]">
          <div className="relative hidden min-h-[420px] overflow-hidden rounded-panel @3xl:block">{art ?? <Painting className="absolute inset-0 size-full" />}</div>

          <div className="flex min-w-0 flex-col px-4 pb-5 pt-5 @md:px-7 @md:pb-6 @md:pt-6 @3xl:pb-7 @3xl:pl-10 @3xl:pr-6 @3xl:pt-9 @5xl:pl-12 @5xl:pr-8">
            {(backHref || onBack || action) && (
              <div className="flex min-h-8 items-center justify-between gap-3">
                {backHref ? (
                  <a href={backHref} className={backClass}>
                    <ArrowLeft aria-hidden size={14} strokeWidth={2.25} />
                    {backLabel}
                  </a>
                ) : onBack ? (
                  <button type="button" onClick={onBack} className={backClass}>
                    <ArrowLeft aria-hidden size={14} strokeWidth={2.25} />
                    {backLabel}
                  </button>
                ) : (
                  <span />
                )}
                {action && <div className="flex shrink-0 items-center gap-2 text-label leading-5 text-ink-muted">{action}</div>}
              </div>
            )}

            {eyebrow && <p className="mt-8 text-title-sm font-medium leading-7 tracking-[-0.01em] text-ink @3xl:mt-12">{eyebrow}</p>}
            <Heading
              id={`${id}-title`}
              className={`text-balance font-serif text-display font-normal leading-[1.1] tracking-[-0.015em] text-ink @md:text-display-lg @5xl:text-[52px] ${eyebrow ? "mt-3" : "mt-8 @3xl:mt-12"}`}
            >
              {title}
            </Heading>

            <AnimatePresence mode="popLayout" initial={false}>
              {signedIn ? (
                <motion.div
                  key="done"
                  ref={doneRef}
                  tabIndex={-1}
                  role="status"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={reduce ? { duration: durations.instant } : springs.glide}
                  className="mt-9 flex items-center gap-3 rounded-control bg-inset px-4 py-3.5 text-body leading-5 text-ink outline-none"
                >
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-contrast text-on-contrast">
                    <Check aria-hidden size={14} strokeWidth={2.75} />
                  </span>
                  <span className="min-w-0 [overflow-wrap:anywhere]">
                    Signed in as <span className="font-medium">{signedIn}</span>
                  </span>
                </motion.div>
              ) : (
                <motion.form
                  key="form"
                  noValidate
                  onSubmit={submit}
                  onKeyDown={(event) => {
                    // Two text fields and no submit button: browsers skip implicit submission, so Enter asks for it here.
                    if (event.key !== "Enter" || ready || pending || event.nativeEvent.isComposing) return;
                    if (!(event.target instanceof HTMLInputElement)) return;
                    event.preventDefault();
                    event.currentTarget.requestSubmit();
                  }}
                  aria-describedby={formError ? `${id}-error` : undefined}
                  exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -6, transition: { duration: durations.fast } }}
                  className="mt-9 grid gap-4"
                >
                  <Input
                    ref={emailRef}
                    label="Email"
                    type="email"
                    name="email"
                    autoComplete="email"
                    inputMode="email"
                    variant="filled"
                    size="lg"
                    placeholder="Enter your email"
                    value={email}
                    onValueChange={setEmail}
                    error={tried && emailError ? emailError : undefined}
                  />
                  <Input
                    ref={passwordRef}
                    label="Password"
                    type="password"
                    name="password"
                    autoComplete="current-password"
                    variant="filled"
                    size="lg"
                    placeholder="Enter your password"
                    value={password}
                    onValueChange={setPassword}
                    error={tried && passwordError ? passwordError : undefined}
                    trailing={
                      <AnimatePresence initial={false}>
                        {(ready || pending) && (
                          <motion.button
                            key="go"
                            type="submit"
                            aria-label={submitLabel}
                            aria-busy={pending || undefined}
                            initial={reduce ? { opacity: 0 } : { opacity: 0, x: 4 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, x: 4, transition: { duration: durations.fast } }}
                            transition={{ duration: durations.base, ease: easings.out }}
                            className={`-mr-1.5 grid size-8 place-items-center rounded-control-sm bg-contrast text-on-contrast transition-opacity hover:opacity-90 ${focusRing}`}
                          >
                            {pending ? (
                              <motion.span
                                aria-hidden
                                className="block size-4 rounded-full border-2 border-on-contrast/30 border-t-on-contrast"
                                animate={reduce ? { opacity: [1, 0.4, 1] } : { rotate: 360 }}
                                transition={reduce ? { duration: 1.4, repeat: Infinity } : { duration: 0.75, repeat: Infinity, ease: "linear" }}
                              />
                            ) : (
                              <ArrowRight aria-hidden size={16} strokeWidth={2} />
                            )}
                          </motion.button>
                        )}
                      </AnimatePresence>
                    }
                  />
                  <AnimatePresence initial={false}>
                    {formError && (
                      <motion.div
                        key="error"
                        className="overflow-hidden"
                        initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, height: 0 }}
                        transition={springs.glide}
                      >
                        <p id={`${id}-error`} role="alert" className="flex items-start gap-2 rounded-control bg-critical-wash px-3 py-2.5 text-label leading-5 text-critical-ink">
                          <CircleAlert aria-hidden size={16} strokeWidth={1.75} className="mt-0.5 shrink-0" />
                          <span className="min-w-0">{formError}</span>
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <span role="status" className="sr-only">
                    {pending ? "Logging in…" : ""}
                  </span>
                </motion.form>
              )}
            </AnimatePresence>

            {footer && <div className="mt-6 text-label leading-5 text-ink-muted">{footer}</div>}

            {(brand || tagline) && (
              <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-12 @3xl:pt-10">
                {brand && <div className="flex min-w-0 items-center gap-2 text-display-sm font-medium leading-none tracking-[-0.03em] text-ink">{brand}</div>}
                {tagline && <p className="max-w-[24ch] font-serif text-label leading-4 text-ink-muted">{tagline}</p>}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
