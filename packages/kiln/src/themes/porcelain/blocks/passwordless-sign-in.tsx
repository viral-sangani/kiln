/*!
 * Kiln · Porcelain · Passwordless sign in
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/blocks/sign-in/sign-in.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities instead of the CSS module; built on Kiln's Input, Otp input, Button and
 * Avatar; each step's work is a handler prop (send the code, check it, resend it, a passkey, providers), and a handler
 * that returns a promise shows the pending state and its rejection as that step's error; the step is a controlled or
 * uncontrolled pair; brand, copy, providers and the signed-in details are props; no third-party logos (a provider
 * without an icon gets a letter tile); the shared step glide, countdown and rolling clock; focus moves to each step's
 * field or heading; container queries.
 */
"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type ReactNode, type SubmitEvent } from "react";
import { AnimatePresence, LayoutGroup, motion, type Transition, type Variants } from "motion/react";
import { Check, KeyRound, Mail } from "lucide-react";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../core/motion.js";
import { useControllableState } from "../../../core/state.js";
import {
  AuthRollingTime,
  authEmailError,
  authEmailFix,
  authErrorMessage,
  authFirstName,
  authNameFromEmail,
  useAuthCountdown,
  useAuthStepHeight,
  useAuthTask,
} from "../../../core/auth-states.js";
import { Button } from "../components/actions/button.js";
import { Avatar } from "../components/data-display/avatar.js";
import { BrandMark } from "../components/data-display/brand-mark.js";
import { Input } from "../components/text-entry/input.js";
import { OtpInput } from "../components/text-entry/otp-input.js";
import type { HeadingLevel } from "./parts.js";

export type PasswordlessSignInStep = "email" | "code" | "done";
/** How someone signed in: "email" (a code), "passkey", or a provider's id. */
export type PasswordlessSignInMethod = "email" | "passkey" | (string & {});

export interface PasswordlessSignInAccount {
  /** e.g. "mira.chen@example.com". */
  email: string;
  /** e.g. "Mira Chen". Without it the greeting guesses a name from the address. */
  name?: string;
  /** Photo URL for the avatar. Without it the avatar shows the name's initial. */
  avatar?: string;
}

export interface PasswordlessSignInProvider {
  /** Passed back to `onProviderSelect`, e.g. "google". */
  id: string;
  /** Shown on the button, e.g. "Google". Its accessible name is "Continue with Google". */
  name: string;
  /** Your logo for it, e.g. `<GoogleLogo />`. Kiln ships no brand logos: without one it shows a letter tile. */
  icon?: ReactNode;
}

export interface PasswordlessSignInDetail {
  /** e.g. "This browser". */
  label: ReactNode;
  /** e.g. "Remembered for 30 days". */
  value: ReactNode;
}

/** A handler's result: nothing, or the account it signed in to (or found), now or once a promise settles. */
type AccountResult = void | PasswordlessSignInAccount | PromiseLike<void | PasswordlessSignInAccount>;

export interface PasswordlessSignInProps extends Omit<ComponentProps<"section">, "title" | "children"> {
  /** The first step's heading, e.g. "Sign in to Fieldnote". */
  title?: ReactNode;
  /** A line under it (default "Enter your email and we'll send you a 6-digit code."). */
  description?: ReactNode;
  /** One control at the top right of the first step, e.g. a "Help" link. */
  action?: ReactNode;
  /** Heading level for each step's heading (default 2). */
  headingLevel?: HeadingLevel;
  /** Your mark and name at the top left of the first step, e.g. `<><Logo /> Fieldnote</>`. */
  brand?: ReactNode;
  /** The current step, when you control it. */
  step?: PasswordlessSignInStep;
  /** The step to start on (default "email"). */
  defaultStep?: PasswordlessSignInStep;
  /** Called when the step changes. */
  onStepChange?: (step: PasswordlessSignInStep) => void;
  /** Fills the email field, e.g. from the last sign-in. */
  defaultEmail?: string;
  /**
   * Sends the code once the address looks right, e.g. `(email) => api.sendCode(email)`. Return a promise to show the
   * pending state; resolve to the account to show its name and photo on the next step; a rejection's message shows
   * under the field, e.g. "No account uses that address."
   */
  onEmailSubmit?: (email: string) => AccountResult;
  /**
   * Checks the code, e.g. `(code, email) => api.verify(email, code)`. It runs as soon as every digit is in. Resolve to
   * sign in (to the account, if you have it); a rejection's message shows under the cells, e.g. "That code has expired."
   */
  onCodeSubmit?: (code: string, email: string) => AccountResult;
  /** Sends a new code, e.g. `(email) => api.sendCode(email)`. A rejection's message shows under the cells. */
  onResend?: (email: string) => void | PromiseLike<unknown>;
  /** Offers "Sign in with a passkey", e.g. `() => passkeys.signIn()`. Resolve to the account to sign in. */
  onPasskey?: () => PasswordlessSignInAccount | PromiseLike<PasswordlessSignInAccount>;
  /** Sign-in providers under the email form, e.g. `[{ id: "google", name: "Google", icon: <GoogleLogo /> }]`. */
  providers?: PasswordlessSignInProvider[];
  /** Called when someone picks a provider. Return a promise to show it pending; resolve to the account to sign in here. */
  onProviderSelect?: (provider: PasswordlessSignInProvider) => AccountResult;
  /** Called once someone is signed in, with the account and how, e.g. to route to the app. */
  onSignIn?: (account: PasswordlessSignInAccount, method: PasswordlessSignInMethod) => void;
  /** Digits in the code (default 6). */
  codeLength?: number;
  /** Seconds before a new code can be sent (default 30). */
  resendAfter?: number;
  /** A line under the code cells, e.g. "It expires in 10 minutes." */
  codeHint?: ReactNode;
  /** Suggests a fix for a common domain typo, like gmial.com (default true). */
  suggestFixes?: boolean;
  /** Rows on the signed-in step under "Signed in with", e.g. `[{ label: "This browser", value: "Remembered for 30 days" }]`. */
  details?: PasswordlessSignInDetail[];
  /** The signed-in step's main button, e.g. "Go to your inbox" (default "Continue"). Shows with an href or a handler. */
  continueLabel?: string;
  /** Where the signed-in step's main button goes, e.g. "/app". */
  continueHref?: string;
  /** Called by the signed-in step's main button when there is no href. */
  onContinue?: () => void;
  /** Adds Sign out to the signed-in step; it goes back to the first step with the address filled in. */
  onSignOut?: () => void;
  /** A bar under the card, beside the status line, e.g. "No account? Sign up". */
  footer?: ReactNode;
  className?: string;
}

type Busy = "email" | "code" | "resend" | "passkey" | `provider:${string}`;
type StepCustom = { direction: number; reduce: boolean; still?: boolean };

/** Steps cross sideways out of a small blur; going back, they return from the other side. */
const stepMotion: Variants = {
  enter: ({ direction, reduce, still }: StepCustom) =>
    still ? { opacity: 1, x: 0, filter: "blur(0px)" } : reduce ? { opacity: 0 } : { opacity: 0, x: direction * 28, filter: "blur(4px)" },
  center: ({ reduce }: StepCustom) => ({
    opacity: 1,
    x: 0,
    filter: "blur(0px)",
    transition: reduce
      ? { duration: durations.instant }
      : { x: springs.glide, opacity: { duration: durations.base, ease: easings.out, delay: 0.05 }, filter: { duration: durations.base, ease: easings.out } },
  }),
  exit: ({ direction, reduce }: StepCustom) =>
    reduce
      ? { opacity: 0, transition: { duration: 0 } }
      : { opacity: 0, x: direction * -20, filter: "blur(4px)", transition: { x: springs.glide, opacity: { duration: durations.fast }, filter: { duration: durations.fast } } },
};

const swap = (reduce: boolean) => ({
  initial: reduce ? { opacity: 0 } : { opacity: 0, y: 6, filter: "blur(4px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  exit: reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -4, filter: "blur(2px)", transition: { duration: durations.fast } },
  transition: (reduce ? { duration: durations.instant } : { duration: durations.base, ease: easings.out }) as Transition,
});

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel";
/** The primary button's look on a link, for the signed-in step's Continue. */
const primaryLink =
  "relative isolate inline-flex h-10 items-center justify-center rounded-control bg-[image:var(--kiln-button-primary-fill)] px-4 text-body-lg font-medium leading-5 text-on-contrast shadow-button-primary before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:bg-on-contrast before:opacity-0 before:transition-opacity hover:before:opacity-[0.08]";
const textButton = `rounded-chip font-medium text-ink underline decoration-rail-strong underline-offset-[3px] hover:decoration-current ${focusRing}`;

/**
 * Sign in without a password: an email step sends a one-time code, a code step checks it with a resend timer, and a
 * signed-in step greets the person with their avatar. A passkey and providers can skip the code. Every step's work
 * comes in as a handler, so the block owns only the UI.
 */
export function PasswordlessSignIn({
  title = "Sign in",
  description,
  action,
  headingLevel = 2,
  brand,
  step: stepProp,
  defaultStep = "email",
  onStepChange,
  defaultEmail = "",
  onEmailSubmit,
  onCodeSubmit,
  onResend,
  onPasskey,
  providers = [],
  onProviderSelect,
  onSignIn,
  codeLength = 6,
  resendAfter = 30,
  codeHint,
  suggestFixes = true,
  details = [],
  continueLabel = "Continue",
  continueHref,
  onContinue,
  onSignOut,
  footer,
  className = "",
  ...rest
}: PasswordlessSignInProps) {
  const Heading = `h${headingLevel}` as const;
  const id = useId();
  const reduce = useReduceMotion();
  const [step, setStep] = useControllableState(stepProp, defaultStep, onStepChange);
  const [direction, setDirection] = useState(1);
  const [email, setEmail] = useState(defaultEmail);
  const [touched, setTouched] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [emailProblem, setEmailProblem] = useState("");
  const [code, setCode] = useState("");
  const [codeProblem, setCodeProblem] = useState("");
  const [account, setAccount] = useState<PasswordlessSignInAccount>({ email: defaultEmail });
  const [method, setMethod] = useState<PasswordlessSignInMethod>("email");
  const [status, setStatus] = useState("");
  const task = useAuthTask<Busy>();
  const [resendIn, restartResend] = useAuthCountdown(resendAfter, step === "code");
  const emailRef = useRef<HTMLInputElement>(null);
  const codeBox = useRef<HTMLDivElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);
  const focusNext = useRef<"email" | "done" | null>(null);
  const { track, height } = useAuthStepHeight(step, reduce);
  const busy = task.busy;

  const shownEmailError = (touched || attempted ? authEmailError(email) : "") || emailProblem;
  const fix = suggestFixes && (touched || attempted) ? authEmailFix(email) : "";
  const custom: StepCustom = { direction, reduce };
  const greetingName = account.name || authNameFromEmail(account.email);
  const methodLabel = method === "email" ? "Email code" : method === "passkey" ? "Passkey" : (providers.find((p) => p.id === method)?.name ?? method);

  useEffect(() => {
    const target = focusNext.current;
    focusNext.current = null;
    if (target === "email") {
      emailRef.current?.focus();
      emailRef.current?.select();
    }
    if (target === "done") doneRef.current?.focus();
  }, [step]);

  const go = (next: PasswordlessSignInStep, towards: number, focus: "email" | "done" | null = null) => {
    focusNext.current = focus;
    setDirection(towards);
    setStep(next);
  };
  const focusCode = () => codeBox.current?.querySelector("input")?.focus();

  const complete = (next: PasswordlessSignInAccount, how: PasswordlessSignInMethod) => {
    setAccount(next);
    setMethod(how);
    go("done", 1, "done");
    setStatus(`Signed in with ${how === "email" ? "an email code" : how === "passkey" ? "a passkey" : (providers.find((p) => p.id === how)?.name ?? how)}`);
    onSignIn?.(next, how);
  };

  const submitEmail = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setAttempted(true);
    setEmailProblem("");
    if (authEmailError(email)) {
      emailRef.current?.focus();
      return;
    }
    const address = email.trim();
    setStatus("Sending a code");
    task.start(
      "email",
      () => onEmailSubmit?.(address),
      (found) => {
        setAccount(found ? { ...found, email: found.email || address } : { email: address });
        setCode("");
        setCodeProblem("");
        restartResend();
        go("code", 1);
        setStatus(`Code sent to ${address}`);
      },
      (reason) => {
        setEmailProblem(authErrorMessage(reason, "We couldn't send a code. Try again."));
        setStatus("Code not sent");
        emailRef.current?.focus();
      },
    );
  };

  const verify = (value: string) => {
    if (busy) return;
    if (value.length < codeLength) {
      setCodeProblem(`Enter all ${codeLength} digits.`);
      focusCode();
      return;
    }
    setStatus("Checking the code");
    task.start(
      "code",
      () => onCodeSubmit?.(value, account.email),
      (found) => complete(found ? { ...account, ...found } : account, "email"),
      (reason) => {
        setCode("");
        setCodeProblem(authErrorMessage(reason, "That code didn't match. Check the latest email and try again."));
        setStatus("The code didn't match");
        focusCode();
      },
    );
  };

  const changeCode = (value: string) => {
    if (busy === "code") return;
    setCode(value);
    if (codeProblem && value) setCodeProblem("");
  };

  const resend = () => {
    if (busy || resendIn > 0) return;
    task.start(
      "resend",
      () => onResend?.(account.email),
      () => {
        restartResend();
        setCode("");
        setCodeProblem("");
        setStatus("New code sent");
        focusCode();
      },
      (reason) => {
        setCodeProblem(authErrorMessage(reason, "We couldn't send a new code. Try again."));
        setStatus("New code not sent");
      },
    );
  };

  const changeEmail = () => {
    task.cancel();
    setAttempted(false);
    setEmailProblem("");
    go("email", -1, "email");
    setStatus("Edit your email");
  };

  const signInWithPasskey = () => {
    if (busy || !onPasskey) return;
    setStatus("Waiting for your passkey");
    task.start(
      "passkey",
      () => onPasskey(),
      (found) => complete(found, "passkey"),
      (reason) => setStatus(authErrorMessage(reason, "Passkey sign-in was cancelled")),
    );
  };

  const signInWith = (provider: PasswordlessSignInProvider) => {
    if (busy) return;
    setStatus(`Opening ${provider.name}`);
    task.start(
      `provider:${provider.id}`,
      () => onProviderSelect?.(provider),
      (found) => {
        if (found) complete(found, provider.id);
      },
      (reason) => setStatus(authErrorMessage(reason, `${provider.name} sign-in didn't finish`)),
    );
  };

  const signOut = () => {
    setEmail(account.email);
    setTouched(false);
    setAttempted(false);
    setCode("");
    go("email", -1, "email");
    setStatus("Signed out");
    onSignOut?.();
  };

  const heading = (key: PasswordlessSignInStep, text: ReactNode, line: ReactNode, ref?: typeof doneRef) => (
    <div className="mb-6 grid gap-1.5">
      <Heading
        ref={ref}
        id={`${id}-${key}`}
        tabIndex={ref ? -1 : undefined}
        className="text-balance text-title font-semibold leading-7 tracking-[-0.01em] text-ink outline-none @sm:text-heading @sm:leading-8"
      >
        {text}
      </Heading>
      {line && <p className="text-pretty text-body leading-5 text-ink-muted [overflow-wrap:anywhere]">{line}</p>}
    </div>
  );

  const avatarMove: Transition = reduce ? { duration: 0 } : springs.glide;

  return (
    <section aria-labelledby={`${id}-${step}`} className={`@container w-full ${className}`} {...rest}>
      <div className="mx-auto w-full max-w-[432px] overflow-hidden rounded-panel-lg bg-panel text-ink shadow-resting">
        <LayoutGroup id={id}>
          {/* Clips the leaving step while the height glides. Steps carry their own padding, so focus rings never reach the clip. */}
          <motion.div className="overflow-hidden" style={{ height }}>
            <div ref={track} className="relative">
              <AnimatePresence mode="popLayout" initial={false} custom={custom}>
                {step === "email" && (
                  <motion.div key="email" className="grid min-w-0 p-6 @sm:p-8" custom={custom} variants={stepMotion} initial="enter" animate="center" exit="exit">
                    {(brand || action) && (
                      <div className="mb-6 flex min-h-8 items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2 text-body font-semibold leading-5 text-ink">{brand}</div>
                        {action && <div className="flex shrink-0 items-center gap-2 text-label leading-5 text-ink-muted">{action}</div>}
                      </div>
                    )}
                    {heading("email", title, description ?? `Enter your email and we'll send you a ${codeLength}-digit code.`)}
                    <form noValidate onSubmit={submitEmail} className="grid gap-4">
                      {/* No gap inside: a closing suggestion would otherwise leave one behind until it unmounts. */}
                      <div className="grid min-w-0">
                        <Input
                          ref={emailRef}
                          label="Email"
                          type="email"
                          name="email"
                          inputMode="email"
                          autoComplete="email"
                          autoCapitalize="none"
                          placeholder="name@example.com"
                          leadingIcon={<Mail strokeWidth={1.5} />}
                          value={email}
                          readOnly={busy === "email"}
                          error={shownEmailError || undefined}
                          onValueChange={(value) => {
                            setEmail(value);
                            if (emailProblem) setEmailProblem("");
                          }}
                          onBlur={() => {
                            if (email.trim()) setTouched(true);
                          }}
                        />
                        <AnimatePresence initial={false}>
                          {fix && (
                            <motion.div
                              key="fix"
                              className="overflow-hidden"
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0, transition: reduce ? { duration: 0 } : undefined }}
                              transition={reduce ? { duration: 0 } : { height: springs.glide, opacity: { duration: durations.fast } }}
                            >
                              <p className="pt-2 text-label leading-5 text-ink-muted [overflow-wrap:anywhere]">
                                Did you mean{" "}
                                <button
                                  type="button"
                                  className={textButton}
                                  aria-label={`Use ${fix}`}
                                  onClick={() => {
                                    setEmail(fix);
                                    setStatus(`Email changed to ${fix}`);
                                    emailRef.current?.focus();
                                  }}
                                >
                                  {fix}
                                </button>
                                ?
                              </p>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                      <Button type="submit" size="lg" shape="rounded" className="w-full" loading={busy === "email"} disabled={!!busy && busy !== "email"}>
                        Continue
                      </Button>
                    </form>

                    {(onPasskey || providers.length > 0) && (
                      <>
                        <div className="my-5 flex items-center gap-3 text-caption leading-4 text-ink-muted">
                          <span aria-hidden className="h-px flex-1 bg-line" />
                          or
                          <span aria-hidden className="h-px flex-1 bg-line" />
                        </div>
                        <div className="grid gap-2">
                          {onPasskey && (
                            <Button
                              variant="secondary"
                              shape="rounded"
                              className="w-full"
                              leadingIcon={<KeyRound strokeWidth={1.75} />}
                              loading={busy === "passkey"}
                              disabled={!!busy && busy !== "passkey"}
                              onClick={signInWithPasskey}
                            >
                              Sign in with a passkey
                            </Button>
                          )}
                          {providers.length > 0 && (
                            <ul aria-label="Single sign-on" className="grid grid-cols-[repeat(auto-fit,minmax(96px,1fr))] gap-2">
                              {providers.map((provider) => {
                                const key: Busy = `provider:${provider.id}`;
                                return (
                                  <li key={provider.id} className="min-w-0">
                                    <Button
                                      variant="secondary"
                                      shape="rounded"
                                      aria-label={`Continue with ${provider.name}`}
                                      leadingIcon={provider.icon ?? <BrandMark name={provider.name} size={16} />}
                                      loading={busy === key}
                                      disabled={!!busy && busy !== key}
                                      onClick={() => signInWith(provider)}
                                      className="w-full min-w-0 px-2.5"
                                    >
                                      <span className="truncate">{provider.name}</span>
                                    </Button>
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </div>
                      </>
                    )}
                  </motion.div>
                )}

                {step === "code" && (
                  <motion.div key="code" className="grid min-w-0 p-6 @sm:p-8" custom={custom} variants={stepMotion} initial="enter" animate="center" exit="exit">
                    {heading("code", "Check your email", `Enter the ${codeLength}-digit code we sent.`)}
                    <div className="mb-6 flex min-w-0 items-center gap-3 rounded-control py-2 pl-2.5 pr-2 shadow-control">
                      <motion.span layoutId="account-avatar" className="relative flex shrink-0" transition={avatarMove}>
                        <Avatar name={greetingName || account.email} src={account.avatar} size="sm" />
                      </motion.span>
                      <span className="min-w-0 flex-1 text-label leading-5 text-ink [overflow-wrap:anywhere]">{account.email}</span>
                      <Button variant="ghost" size="sm" aria-label="Change email" onClick={changeEmail}>
                        Change
                      </Button>
                    </div>
                    <form
                      noValidate
                      onSubmit={(event) => {
                        event.preventDefault();
                        verify(code);
                      }}
                      className="grid gap-4"
                    >
                      <div ref={codeBox} className="min-w-0">
                        <OtpInput
                          label="Verification code"
                          length={codeLength}
                          value={code}
                          onValueChange={changeCode}
                          onComplete={verify}
                          hint={codeHint}
                          error={codeProblem || undefined}
                          disabled={busy === "code"}
                          autoFocus
                          className="max-w-full"
                        />
                      </div>
                      <Button type="submit" size="lg" shape="rounded" className="w-full" loading={busy === "code"} disabled={busy === "resend"}>
                        Verify
                      </Button>
                    </form>
                    <button
                      type="button"
                      aria-disabled={resendIn > 0 || !!busy || undefined}
                      aria-label={resendIn > 0 ? `Resend code, available in ${resendIn} seconds` : "Resend code"}
                      onClick={resend}
                      className={`-mb-2 -ml-2 mt-3 inline-flex h-8 items-center justify-self-start rounded-full px-2 text-label leading-5 transition-colors aria-disabled:cursor-default aria-disabled:font-normal aria-disabled:text-ink-muted ${
                        resendIn > 0 || busy ? "" : "font-medium text-ink hover:bg-tint"
                      } ${focusRing}`}
                    >
                      <AnimatePresence mode="popLayout" initial={false}>
                        <motion.span key={busy === "resend" ? "sending" : resendIn > 0 ? "wait" : "ready"} className="inline-flex items-baseline gap-[0.3em] whitespace-nowrap" {...swap(reduce)}>
                          {busy === "resend" ? (
                            "Sending a new code…"
                          ) : resendIn > 0 ? (
                            <>
                              Resend code in <AuthRollingTime seconds={resendIn} reduce={reduce} />
                            </>
                          ) : (
                            "Resend code"
                          )}
                        </motion.span>
                      </AnimatePresence>
                    </button>
                  </motion.div>
                )}

                {step === "done" && (
                  <motion.div key="done" className="grid min-w-0 p-6 @sm:p-8" custom={{ ...custom, still: true }} variants={stepMotion} initial="enter" animate="center" exit="exit">
                    <div className="relative mb-6 size-20">
                      <svg viewBox="0 0 80 80" aria-hidden className="absolute inset-0 size-full -rotate-90 overflow-visible text-positive">
                        <motion.circle
                          cx="40"
                          cy="40"
                          r="39"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          initial={reduce ? false : { pathLength: 0, opacity: 0 }}
                          animate={{ pathLength: 1, opacity: 1 }}
                          transition={{ pathLength: { duration: durations.slow * 2, ease: easings.inOut, delay: 0.2 }, opacity: { duration: durations.instant, delay: 0.2 } }}
                        />
                      </svg>
                      <motion.span
                        layoutId="account-avatar"
                        className="absolute inset-2 flex"
                        initial={method === "email" || reduce ? false : { opacity: 0, scale: 0.7 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={avatarMove}
                      >
                        <Avatar name={greetingName || account.email} src={account.avatar} size="xl" />
                      </motion.span>
                      <motion.span
                        aria-hidden
                        className="absolute -bottom-0.5 -right-0.5 grid size-6 place-items-center rounded-full bg-positive text-panel ring-2 ring-panel"
                        initial={reduce ? false : { opacity: 0, scale: 0.4 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={reduce ? { duration: 0 } : { ...springs.snap, delay: 0.6 }}
                      >
                        <Check size={14} strokeWidth={2.5} />
                      </motion.span>
                    </div>
                    {heading("done", greetingName ? `Welcome back, ${authFirstName(greetingName)}` : "Welcome back", account.email, doneRef)}
                    <dl className="mb-6 grid border-t border-line">
                      {[{ label: "Signed in with", value: methodLabel }, ...details].map((row, index) => (
                        <div key={index} className="flex justify-between gap-4 border-b border-line py-3 text-label leading-5">
                          <dt className="text-ink-muted">{row.label}</dt>
                          <dd className="text-right text-ink">{row.value}</dd>
                        </div>
                      ))}
                    </dl>
                    {(continueHref || onContinue || onSignOut) && (
                      <div className="grid gap-2">
                        {continueHref ? (
                          <a
                            href={continueHref}
                            className={`${primaryLink} ${focusRing}`}
                          >
                            {continueLabel}
                          </a>
                        ) : onContinue ? (
                          <Button size="lg" shape="rounded" className="w-full" onClick={onContinue}>
                            {continueLabel}
                          </Button>
                        ) : null}
                        {onSignOut && (
                          <Button variant="secondary" size="lg" shape="rounded" className="w-full" onClick={signOut}>
                            Sign out
                          </Button>
                        )}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </LayoutGroup>

        <p role="status" className="sr-only">
          {status}
        </p>
        {footer && (
          <footer className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-line px-6 py-3 text-caption leading-4 text-ink-muted @sm:px-8">
            <span aria-hidden className="relative block min-w-0 flex-[1_1_10rem]">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span key={status} className="block truncate" {...swap(reduce)}>
                  {status}
                </motion.span>
              </AnimatePresence>
            </span>
            <span className="whitespace-nowrap">{footer}</span>
          </footer>
        )}
      </div>
    </section>
  );
}
