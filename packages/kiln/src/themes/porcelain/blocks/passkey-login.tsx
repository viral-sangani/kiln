/*!
 * Kiln · Porcelain · Passkey login
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/blocks/login-centered/login-centered.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities instead of the CSS module; built on Kiln's Input, Otp input and Button; the
 * passkey, the code, the resend and the providers are handler props, and the passkey handler gets an AbortSignal that
 * Cancel fires, so a cancelled prompt can't sign anyone in later; a rejected passkey says why and offers email; sign in
 * or sign up is a controlled or uncontrolled pair; brand, copy, legal links and the signed-in details are props; no
 * third-party logos; the shared step glide, countdown, rolling clock and drawn check; container queries.
 */
"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type CSSProperties, type PointerEvent, type ReactNode, type SubmitEvent } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform, type MotionStyle, type Transition, type Variants } from "motion/react";
import { Check, CircleAlert, FingerprintPattern, Mail } from "lucide-react";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../core/motion.js";
import { useControllableState } from "../../../core/state.js";
import { AuthRollingTime, AuthSuccessMark, authEmailError, authErrorMessage, useAuthCountdown, useAuthStepHeight, useAuthTask } from "../../../core/auth-states.js";
import { Button } from "../components/actions/button.js";
import { BrandMark } from "../components/data-display/brand-mark.js";
import { Input } from "../components/text-entry/input.js";
import { OtpInput } from "../components/text-entry/otp-input.js";
import type { HeadingLevel } from "./parts.js";

export type PasskeyLoginMode = "sign-in" | "sign-up";
/** How someone got in: "passkey", "email" (a code) or a provider's id. */
export type PasskeyLoginMethod = "passkey" | "email" | (string & {});

export interface PasskeyLoginAccount {
  /** e.g. "mira.chen@example.com". */
  email: string;
  /** e.g. "Mira Chen". */
  name?: string;
}

export interface PasskeyLoginResult {
  account: PasskeyLoginAccount;
  method: PasskeyLoginMethod;
  mode: PasskeyLoginMode;
}

export interface PasskeyLoginProvider {
  /** Passed back to `onProviderSelect`, e.g. "github". */
  id: string;
  /** Shown on the button, e.g. "GitHub". Its accessible name is "Continue with GitHub". */
  name: string;
  /** Your logo for it. Kiln ships no brand logos: without one it shows a letter tile. */
  icon?: ReactNode;
}

export interface PasskeyLoginLink {
  /** e.g. "Terms". */
  label: string;
  /** e.g. "/terms". */
  href: string;
}

export interface PasskeyLoginDetail {
  /** e.g. "This device". */
  label: ReactNode;
  /** e.g. "Remembered for 30 days". */
  value: ReactNode;
}

export interface PasskeyLoginProps extends Omit<ComponentProps<"section">, "title" | "children"> {
  /** Your mark and name in the top bar, e.g. `<><Logo /> Fieldnote</>`. */
  brand?: ReactNode;
  /** The passkey step's heading (default "Sign in"), e.g. "Sign in to Fieldnote". */
  title?: ReactNode;
  /** A line under it (default "Use the passkey saved on this device. No password needed."). */
  description?: ReactNode;
  /** One control in the top bar before the sign-in / sign-up switch, e.g. a Help link. */
  action?: ReactNode;
  /** Heading level for each step's heading (default 2). */
  headingLevel?: HeadingLevel;
  /** Sign in or create an account, when you control it. The top bar's switch flips it. */
  mode?: PasskeyLoginMode;
  /** The mode to start in (default "sign-in"). */
  defaultMode?: PasskeyLoginMode;
  /** Called when the mode changes. */
  onModeChange?: (mode: PasskeyLoginMode) => void;
  /**
   * Asks the device for a passkey, e.g. `(signal) => passkeys.signIn({ signal })`. Resolve to the account. Cancel fires
   * `signal`; a rejection's message shows under the buttons. Leave it out to start on the email step.
   */
  onPasskey?: (signal: AbortSignal) => PasskeyLoginAccount | PromiseLike<PasskeyLoginAccount>;
  /** Sends the code, e.g. `(email, mode) => api.sendCode(email)`. A rejection's message shows under the field. */
  onEmailSubmit?: (email: string, mode: PasskeyLoginMode) => void | PromiseLike<unknown>;
  /** Checks the code, e.g. `(code, email) => api.verify(email, code)`. A rejection's message shows under the cells. */
  onCodeSubmit?: (code: string, email: string, mode: PasskeyLoginMode) => void | PromiseLike<unknown>;
  /** Sends a new code. A rejection's message shows under the cells. */
  onResend?: (email: string, mode: PasskeyLoginMode) => void | PromiseLike<unknown>;
  /** Providers under the passkey buttons, e.g. `[{ id: "github", name: "GitHub", icon: <GitHubLogo /> }]`. */
  providers?: PasskeyLoginProvider[];
  /** Called when someone picks a provider. Return a promise to show it pending; resolve to the account to finish here. */
  onProviderSelect?: (provider: PasskeyLoginProvider, mode: PasskeyLoginMode) => void | PasskeyLoginAccount | PromiseLike<void | PasskeyLoginAccount>;
  /** Called once someone is in, with the account, how, and whether they signed up. */
  onSignIn?: (result: PasskeyLoginResult) => void;
  /** Digits in the code (default 6). */
  codeLength?: number;
  /** Seconds before a new code can be sent (default 30). */
  resendAfter?: number;
  /** A line under the code cells, e.g. "It expires in 10 minutes." */
  codeHint?: ReactNode;
  /** Rows on the signed-in step under "Method", e.g. `[{ label: "This device", value: "Remembered for 30 days" }]`. */
  details?: PasskeyLoginDetail[];
  /** The signed-in step's main button, e.g. "Open Fieldnote" (default "Continue"). Shows with an href or a handler. */
  continueLabel?: string;
  /** Where the signed-in step's main button goes, e.g. "/app". */
  continueHref?: string;
  /** Called by the signed-in step's main button when there is no href. */
  onContinue?: () => void;
  /** Adds Sign out to the signed-in step; it goes back to the start. */
  onSignOut?: () => void;
  /** Links in the bottom bar, e.g. `[{ label: "Terms", href: "/terms" }, { label: "Privacy", href: "/privacy" }]`. */
  legalLinks?: PasskeyLoginLink[];
  /** The quiet rings behind the card, which lean away from a mouse (default true). */
  backdrop?: boolean;
  /** Fill the viewport with no frame, for a block that is the whole page. */
  fullScreen?: boolean;
  className?: string;
}

type Step = "passkey" | "email" | "code" | "done";
type Phase = "idle" | "waiting" | "verified";
type Busy = "email" | "code" | "resend" | "passkey" | `provider:${string}`;
type StepCustom = { direction: number; reduce: boolean };

/** Concentric rings behind the card. Outer rings drift further, so the set reads as depth rather than a flat pattern. */
const RINGS = Array.from({ length: 14 }, (_, index) => ({ r: 224 + index * 60, k: 1 + index * 0.34, major: index % 3 === 2 }));

/** Steps rise into place out of a small blur; going back, they settle down from above. */
const stepMotion: Variants = {
  enter: ({ direction, reduce }: StepCustom) => (reduce ? { opacity: 0 } : { opacity: 0, y: direction * 12, filter: "blur(4px)" }),
  center: ({ reduce }: StepCustom) => ({
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: reduce
      ? { duration: durations.instant }
      : { y: springs.glide, opacity: { duration: durations.base, ease: easings.out, delay: 0.06 }, filter: { duration: durations.base, ease: easings.out, delay: 0.04 } },
  }),
  exit: ({ direction, reduce }: StepCustom) =>
    reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: direction * -8, filter: "blur(4px)", transition: { duration: durations.fast, ease: easings.out } },
};

const swap = (reduce: boolean) => ({
  initial: reduce ? { opacity: 0 } : { opacity: 0, y: 6, filter: "blur(4px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  exit: reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -4, filter: "blur(2px)", transition: { duration: durations.fast } },
  transition: (reduce ? { duration: durations.instant } : { duration: durations.base, ease: easings.out }) as Transition,
});

/** Both switch labels share one cell and cross-fade in place, so the switch never changes width when the mode flips. */
const labelState = (active: boolean, reduce: boolean) => (active ? { opacity: 1, y: 0 } : { opacity: 0, y: reduce ? 0 : -6 });

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel";
const pageRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";
const primaryLink =
  "relative isolate inline-flex h-10 items-center justify-center rounded-control bg-[image:var(--kiln-button-primary-fill)] px-4 text-body-lg font-medium leading-5 text-on-contrast shadow-button-primary before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:bg-on-contrast before:opacity-0 before:transition-opacity hover:before:opacity-[0.08]";

/** Two rings leave the fingerprint while the device is asked, then stop on their own. */
function PasskeyPulse({ reduce }: { reduce: boolean }) {
  return (
    <span className="relative inline-grid place-items-center">
      {!reduce &&
        [0, 1].map((index) => (
          <motion.span
            key={index}
            className="pointer-events-none absolute -inset-0.5 rounded-full border-[1.5px] border-current"
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: [0.7, 2.1], opacity: [0.6, 0] }}
            transition={{ duration: 1.2, ease: easings.out, delay: index * 0.6 }}
          />
        ))}
      <FingerprintPattern aria-hidden size={16} strokeWidth={1.75} />
    </span>
  );
}

/** Deliberately slower than springs.glide: the rings trail the mouse like a distant layer, never chase it. */
const LAZY = { stiffness: 60, damping: 20 };

/** Pointer drift for the ring backdrop: a mouse only, never under reduced motion. */
function useDrift(off: boolean) {
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const x = useSpring(pointerX, LAZY);
  const y = useSpring(pointerY, LAZY);
  const dx = useTransform(x, (value) => `${value.toFixed(2)}px`);
  const dy = useTransform(y, (value) => `${value.toFixed(2)}px`);
  useEffect(() => {
    if (!off) return;
    pointerX.set(0);
    pointerY.set(0);
  }, [off, pointerX, pointerY]);
  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    if (off || event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    pointerX.set(((event.clientX - box.left) / box.width - 0.5) * -2);
    pointerY.set(((event.clientY - box.top) / box.height - 0.5) * -2);
  };
  const onPointerLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };
  return { style: { "--dx": dx, "--dy": dy } as MotionStyle, onPointerMove, onPointerLeave };
}

/**
 * A centred login that leads with a passkey: one press asks the device, with email and a one-time code as the way
 * round it and providers under a divider. The top bar switches to creating an account, the bottom bar holds the status
 * line and legal links, and quiet rings behind the card lean away from the mouse.
 */
export function PasskeyLogin({
  brand,
  title = "Sign in",
  description = "Use the passkey saved on this device. No password needed.",
  action,
  headingLevel = 2,
  mode: modeProp,
  defaultMode = "sign-in",
  onModeChange,
  onPasskey,
  onEmailSubmit,
  onCodeSubmit,
  onResend,
  providers = [],
  onProviderSelect,
  onSignIn,
  codeLength = 6,
  resendAfter = 30,
  codeHint,
  details = [],
  continueLabel = "Continue",
  continueHref,
  onContinue,
  onSignOut,
  legalLinks = [],
  backdrop = true,
  fullScreen = false,
  className = "",
  onPointerMove,
  onPointerLeave,
  ...rest
}: PasskeyLoginProps) {
  const Heading = `h${headingLevel}` as const;
  const id = useId();
  const reduce = useReduceMotion();
  const [mode, setMode] = useControllableState(modeProp, defaultMode, onModeChange);
  const start: Step = onPasskey && mode === "sign-in" ? "passkey" : "email";
  const [step, setStep] = useState<Step>(start);
  const [direction, setDirection] = useState(1);
  const [phase, setPhase] = useState<Phase>("idle");
  const [passkeyProblem, setPasskeyProblem] = useState("");
  const [verified, setVerified] = useState(false);
  const [email, setEmail] = useState("");
  const [touched, setTouched] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [emailProblem, setEmailProblem] = useState("");
  const [code, setCode] = useState("");
  const [codeProblem, setCodeProblem] = useState("");
  const [account, setAccount] = useState<PasskeyLoginAccount>({ email: "" });
  const [method, setMethod] = useState<PasskeyLoginMethod>("passkey");
  const [status, setStatus] = useState("");
  const task = useAuthTask<Busy>();
  const [resendIn, restartResend] = useAuthCountdown(resendAfter, step === "code");
  const passkeyRef = useRef<HTMLButtonElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const codeBox = useRef<HTMLDivElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);
  const focusNext = useRef<Step | null>(null);
  const abort = useRef<AbortController | null>(null);
  const timers = useRef<number[]>([]);
  const view = step === "email" ? `email-${mode}` : step;
  const { track, height } = useAuthStepHeight(view, reduce);
  const drift = useDrift(reduce || !backdrop);
  const busy = task.busy;
  const signingUp = mode === "sign-up";

  // A mode set from outside moves to that mode's first step.
  const [seenMode, setSeenMode] = useState(mode);
  if (seenMode !== mode) {
    setSeenMode(mode);
    if (step !== "done") {
      setDirection(mode === "sign-up" ? 1 : -1);
      setStep(onPasskey && mode === "sign-in" ? "passkey" : "email");
    }
  }

  const shownEmailError = (touched || attempted ? authEmailError(email) : "") || emailProblem;
  const custom: StepCustom = { direction, reduce };
  const methodLabel = method === "passkey" ? "Passkey" : method === "email" ? "Email code" : (providers.find((p) => p.id === method)?.name ?? method);

  useEffect(() => {
    const pending = timers;
    return () => {
      pending.current.forEach(window.clearTimeout);
      abort.current?.abort();
    };
  }, []);
  useEffect(() => {
    const target = focusNext.current;
    focusNext.current = null;
    if (target === "passkey") passkeyRef.current?.focus();
    if (target === "email") emailRef.current?.focus();
    if (target === "done") doneRef.current?.focus();
  }, [view]);

  const later = (run: () => void, ms: number) => {
    timers.current.push(window.setTimeout(run, reduce ? 0 : ms));
  };
  /** Any new direction drops whatever the previous one was still waiting on. */
  const settle = () => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
    abort.current?.abort();
    abort.current = null;
    task.cancel();
    setVerified(false);
  };
  const go = (next: Step, towards: number, focus: Step | null = next === "code" ? null : next) => {
    focusNext.current = focus;
    setDirection(towards);
    if (next === "passkey") setPhase("idle");
    setStep(next);
  };
  const focusCode = () => codeBox.current?.querySelector("input")?.focus();

  const complete = (next: PasskeyLoginAccount, how: PasskeyLoginMethod) => {
    settle();
    setAccount(next);
    setMethod(how);
    go("done", 1);
    const via = how === "email" ? "an email code" : how === "passkey" ? "a passkey" : (providers.find((p) => p.id === how)?.name ?? how);
    setStatus(`${signingUp ? "Account created" : "Signed in"} with ${via}`);
    onSignIn?.({ account: next, method: how, mode });
  };

  const startPasskey = () => {
    if (!onPasskey || phase !== "idle" || busy) return;
    const controller = new AbortController();
    abort.current = controller;
    setPhase("waiting");
    setPasskeyProblem("");
    setStatus("Waiting for your passkey");
    task.start(
      "passkey",
      () => onPasskey(controller.signal),
      (found) => {
        if (controller.signal.aborted) return;
        setPhase("verified");
        setStatus("Passkey verified");
        later(() => complete(found, "passkey"), 640);
      },
      (reason) => {
        if (controller.signal.aborted) return;
        setPhase("idle");
        setPasskeyProblem(authErrorMessage(reason, "Your device didn't confirm the passkey. Try again, or use email."));
        setStatus("Passkey not confirmed");
        passkeyRef.current?.focus();
      },
    );
  };

  const cancelPasskey = () => {
    settle();
    setPhase("idle");
    setStatus("Passkey request cancelled");
    passkeyRef.current?.focus();
  };

  const switchToEmail = () => {
    if (phase === "verified" || busy) return;
    settle();
    setPhase("idle");
    setPasskeyProblem("");
    setAttempted(false);
    go("email", 1);
    setStatus("We'll email you a sign-in code");
  };

  const switchToPasskey = () => {
    settle();
    setEmailProblem("");
    go("passkey", -1);
    setStatus("Sign in with your passkey");
  };

  const signInWith = (provider: PasskeyLoginProvider) => {
    if (busy || phase !== "idle") return;
    setStatus(`Opening ${provider.name}`);
    task.start(
      `provider:${provider.id}`,
      () => onProviderSelect?.(provider, mode),
      (found) => {
        if (found) complete(found, provider.id);
      },
      (reason) => setStatus(authErrorMessage(reason, `${provider.name} didn't finish`)),
    );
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
    const address = email.trim().toLowerCase();
    setStatus("Sending a code");
    task.start(
      "email",
      () => onEmailSubmit?.(address, mode),
      () => {
        setAccount({ email: address });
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
    if (busy || verified) return;
    if (value.length < codeLength) {
      setCodeProblem(`Enter all ${codeLength} digits.`);
      focusCode();
      return;
    }
    setStatus("Checking the code");
    task.start(
      "code",
      () => onCodeSubmit?.(value, account.email, mode),
      () => {
        setVerified(true);
        setStatus("Code verified");
        later(() => complete(account, "email"), 600);
      },
      (reason) => {
        setCode("");
        setCodeProblem(authErrorMessage(reason, "That code didn't match. Check the latest email and try again."));
        setStatus("The code didn't match");
        focusCode();
      },
    );
  };

  const changeCode = (value: string) => {
    if (busy === "code" || verified) return;
    setCode(value);
    if (codeProblem && value) setCodeProblem("");
  };

  const resend = () => {
    if (busy || verified || resendIn > 0) return;
    task.start(
      "resend",
      () => onResend?.(account.email, mode),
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
    settle();
    setAttempted(false);
    go("email", -1);
    setStatus("Edit your email");
  };

  const switchMode = () => {
    settle();
    setAttempted(false);
    setEmailProblem("");
    setPasskeyProblem("");
    setCode("");
    const next: PasskeyLoginMode = signingUp ? "sign-in" : "sign-up";
    setSeenMode(next);
    setMode(next);
    if (next === "sign-in" && onPasskey) go("passkey", -1);
    else go("email", next === "sign-up" ? 1 : -1);
    setStatus(next === "sign-up" ? "Create an account with your email" : "Sign in to your account");
  };

  const signOut = () => {
    settle();
    setEmail("");
    setTouched(false);
    setAttempted(false);
    setCode("");
    setSeenMode("sign-in");
    setMode("sign-in");
    go(onPasskey ? "passkey" : "email", -1);
    setStatus("Signed out");
    onSignOut?.();
  };

  const heading = (key: Step, text: ReactNode, line: ReactNode, ref?: typeof doneRef) => (
    <div className="mb-6 grid gap-1.5">
      <Heading
        ref={ref}
        id={`${id}-${key}`}
        tabIndex={ref ? -1 : undefined}
        className="text-balance text-title font-semibold leading-7 tracking-[-0.01em] text-ink outline-none @md:text-heading @md:leading-8"
      >
        {text}
      </Heading>
      {line && <p className="text-pretty text-body leading-5 text-ink-muted">{line}</p>}
    </div>
  );

  const passkeyLabel =
    phase === "waiting" ? (
      <>
        <PasskeyPulse reduce={reduce} />
        Waiting for your device
      </>
    ) : phase === "verified" ? (
      <>
        <Check aria-hidden size={16} strokeWidth={2} />
        Passkey verified
      </>
    ) : (
      <>
        <FingerprintPattern aria-hidden size={16} strokeWidth={1.75} />
        Sign in with passkey
      </>
    );

  const providerList = providers.length > 0 && (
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
              disabled={phase !== "idle" || (!!busy && busy !== key)}
              onClick={() => signInWith(provider)}
              className="w-full min-w-0 px-2.5"
            >
              <span className="truncate">{provider.name}</span>
            </Button>
          </li>
        );
      })}
    </ul>
  );

  const divider = (
    <div className="my-5 flex items-center gap-3 text-caption leading-4 text-ink-muted">
      <span aria-hidden className="h-px flex-1 bg-line" />
      or
      <span aria-hidden className="h-px flex-1 bg-line" />
    </div>
  );

  return (
    <section
      aria-labelledby={`${id}-${step}`}
      onPointerMove={(event) => {
        drift.onPointerMove(event);
        onPointerMove?.(event);
      }}
      onPointerLeave={(event) => {
        drift.onPointerLeave();
        onPointerLeave?.(event);
      }}
      className={`@container relative isolate flex w-full min-w-0 flex-col overflow-hidden bg-page text-ink ${
        fullScreen ? "min-h-dvh" : "min-h-[640px] rounded-panel-lg shadow-resting"
      } ${className}`}
      {...rest}
    >
      {backdrop && (
        // Quiet line backdrop: the mask only fades the outer rings into the page; nothing here is filled.
        <motion.div
          aria-hidden
          style={drift.style}
          className="pointer-events-none absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_72%_78%_at_50%_50%,black_38%,transparent_100%)]"
        >
          <svg className="absolute inset-0 size-full overflow-visible">
            <svg x="50%" y="50%" overflow="visible">
              <line x1="-2400" x2="2400" y1="0" y2="0" className="fill-none stroke-line" strokeWidth={1} style={{ transform: "translate(var(--dx, 0px), var(--dy, 0px))" }} />
              <line x1="0" x2="0" y1="-2400" y2="2400" className="fill-none stroke-line" strokeWidth={1} style={{ transform: "translate(var(--dx, 0px), var(--dy, 0px))" }} />
              {RINGS.map((ring) => (
                <circle
                  key={ring.r}
                  r={ring.r}
                  cx="0"
                  cy="0"
                  strokeWidth={1}
                  className={`fill-none ${ring.major ? "stroke-rail-strong" : "stroke-line"}`}
                  style={{ transform: `translate(calc(var(--dx, 0px) * ${ring.k}), calc(var(--dy, 0px) * ${ring.k}))` } as CSSProperties}
                />
              ))}
            </svg>
          </svg>
        </motion.div>
      )}

      {/* The rows live inside the section, so their container query reads the section's width. */}
      <div className="grid min-w-0 flex-1 grid-rows-[56px_minmax(0,1fr)_auto] @md:grid-rows-[64px_minmax(0,1fr)_64px]">
        <header className="flex min-w-0 items-center justify-between gap-3 px-4 @md:px-6">
          <div className="flex min-w-0 items-center gap-2 text-body font-semibold leading-5 text-ink">{brand}</div>
          <div className="flex shrink-0 items-center gap-2">
            {action}
            <p className="m-0 inline-flex items-center gap-1 whitespace-nowrap text-label leading-5 text-ink-muted">
              <span className="hidden justify-items-end @sm:inline-grid">
                {(["sign-in", "sign-up"] as const).map((option) => (
                  <motion.span key={option} aria-hidden={option !== mode || undefined} className="[grid-area:1/1]" initial={false} animate={labelState(option === mode, reduce)} transition={reduce ? { duration: 0 } : { duration: durations.base, ease: easings.out }}>
                    {option === "sign-up" ? "Have an account?" : "No account?"}
                  </motion.span>
                ))}
              </span>
              <button
                type="button"
                aria-label={signingUp ? "Sign in" : "Sign up"}
                onClick={switchMode}
                className={`relative inline-grid h-8 items-center justify-items-center rounded-full px-3 font-medium text-ink transition-colors hover:bg-tint ${pageRing}`}
              >
                {(["sign-in", "sign-up"] as const).map((option) => (
                  <motion.span key={option} aria-hidden className="[grid-area:1/1]" initial={false} animate={labelState(option === mode, reduce)} transition={reduce ? { duration: 0 } : { duration: durations.base, ease: easings.out }}>
                    {option === "sign-up" ? "Sign in" : "Sign up"}
                  </motion.span>
                ))}
              </button>
            </p>
          </div>
        </header>

        <div className="grid min-w-0 place-items-center px-3 py-4 @md:p-6">
          <div className="w-full min-w-0 max-w-[420px] overflow-hidden rounded-panel-lg bg-panel shadow-resting">
            <motion.div className="overflow-hidden" style={{ height }}>
              <div ref={track} className="relative">
                <AnimatePresence mode="popLayout" initial={false} custom={custom}>
                  {step === "passkey" && (
                    <motion.div key="passkey" className="grid min-w-0 p-5 @md:p-8" custom={custom} variants={stepMotion} initial="enter" animate="center" exit="exit">
                      {heading("passkey", title, description)}
                      <div className="grid gap-3">
                        <Button
                          ref={passkeyRef}
                          size="lg"
                          shape="rounded"
                          className="w-full"
                          aria-busy={phase === "waiting" || undefined}
                          aria-disabled={phase !== "idle" || !!busy || undefined}
                          onClick={startPasskey}
                        >
                          {passkeyLabel}
                        </Button>
                        <Button
                          variant="secondary"
                          size="lg"
                          shape="rounded"
                          className="w-full"
                          aria-disabled={phase === "verified" || (!!busy && busy !== "passkey") || undefined}
                          leadingIcon={phase === "waiting" ? undefined : <Mail strokeWidth={1.75} />}
                          onClick={phase === "waiting" ? cancelPasskey : switchToEmail}
                        >
                          {phase === "waiting" ? "Cancel" : "Use email instead"}
                        </Button>
                      </div>
                      <AnimatePresence initial={false}>
                        {passkeyProblem && (
                          <motion.div
                            key="problem"
                            className="overflow-hidden"
                            initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, height: 0 }}
                            transition={springs.glide}
                          >
                            <p role="alert" className="mt-3 flex items-start gap-2 rounded-control bg-critical-wash px-3 py-2.5 text-label leading-5 text-critical-ink">
                              <CircleAlert aria-hidden size={16} strokeWidth={1.75} className="mt-0.5 shrink-0" />
                              <span className="min-w-0">{passkeyProblem}</span>
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                      {providerList && (
                        <>
                          {divider}
                          {providerList}
                        </>
                      )}
                    </motion.div>
                  )}

                  {step === "email" && (
                    <motion.div key={`email-${mode}`} className="grid min-w-0 p-5 @md:p-8" custom={custom} variants={stepMotion} initial="enter" animate="center" exit="exit">
                      {signingUp
                        ? heading("email", "Create your account", "Enter your work email. We'll send a code to confirm it.")
                        : heading("email", "Sign in with email", `We'll send a ${codeLength}-digit code to your inbox.`)}
                      <form noValidate onSubmit={submitEmail} className="grid gap-4">
                        <Input
                          ref={emailRef}
                          label={signingUp ? "Work email" : "Email"}
                          type="email"
                          name="email"
                          inputMode="email"
                          autoComplete="email"
                          autoCapitalize="none"
                          placeholder="name@example.com"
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
                        <Button type="submit" size="lg" shape="rounded" className="w-full" loading={busy === "email"}>
                          {signingUp ? "Create account" : "Send code"}
                        </Button>
                      </form>
                      {signingUp
                        ? providerList && (
                            <>
                              {divider}
                              {providerList}
                            </>
                          )
                        : onPasskey && (
                            <button
                              type="button"
                              onClick={switchToPasskey}
                              className={`-mb-2 mt-4 inline-flex h-8 items-center gap-2 justify-self-center rounded-full px-3 text-label font-medium leading-5 text-ink-muted transition-colors hover:bg-tint hover:text-ink ${focusRing}`}
                            >
                              <FingerprintPattern aria-hidden size={14} strokeWidth={1.75} />
                              Use a passkey instead
                            </button>
                          )}
                    </motion.div>
                  )}

                  {step === "code" && (
                    <motion.div key="code" className="grid min-w-0 p-5 @md:p-8" custom={custom} variants={stepMotion} initial="enter" animate="center" exit="exit">
                      {heading(
                        "code",
                        "Check your email",
                        <>
                          Enter the code sent to <span className="text-ink [overflow-wrap:anywhere]">{account.email}</span>.{" "}
                          <button type="button" onClick={changeEmail} className={`rounded-chip font-medium text-ink underline decoration-rail-strong underline-offset-[3px] hover:decoration-current ${focusRing}`}>
                            Change
                          </button>
                        </>,
                      )}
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
                            disabled={busy === "code" || verified}
                            autoFocus
                            className="max-w-full"
                          />
                        </div>
                        <Button
                          type="submit"
                          size="lg"
                          shape="rounded"
                          className="w-full"
                          loading={busy === "code"}
                          aria-disabled={verified || undefined}
                          leadingIcon={verified ? <Check strokeWidth={2} /> : undefined}
                        >
                          {verified ? "Verified" : signingUp ? "Verify and create account" : "Verify"}
                        </Button>
                      </form>
                      <button
                        type="button"
                        aria-disabled={resendIn > 0 || verified || !!busy || undefined}
                        aria-label={resendIn > 0 ? `Resend code, available in ${resendIn} seconds` : "Resend code"}
                        onClick={resend}
                        className={`-mb-2 mt-4 inline-flex h-8 items-center justify-self-center rounded-full px-3 text-label leading-5 transition-colors aria-disabled:cursor-default aria-disabled:font-normal aria-disabled:text-ink-muted ${
                          resendIn > 0 || verified || busy ? "" : "font-medium text-ink-muted hover:bg-tint hover:text-ink"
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
                    <motion.div key="done" className="grid min-w-0 p-5 @md:p-8" custom={custom} variants={stepMotion} initial="enter" animate="center" exit="exit">
                      <span className="mb-6 text-positive">
                        <AuthSuccessMark reduce={reduce} />
                      </span>
                      {heading(
                        "done",
                        signingUp ? "Your account is ready" : account.name ? `Welcome back, ${account.name.trim().split(/\s+/)[0]}` : "Welcome back",
                        <>
                          You&apos;re signed in as{" "}
                          <span className="text-ink [overflow-wrap:anywhere]">{account.email}</span>.
                        </>,
                        doneRef,
                      )}
                      <dl className="-mt-2 mb-6 grid border-t border-line">
                        {[{ label: "Method", value: methodLabel }, ...details].map((row, index) => (
                          <div key={index} className="flex justify-between gap-4 border-b border-line py-3 text-label leading-5">
                            <dt className="text-ink-muted">{row.label}</dt>
                            <dd className="text-right text-ink">{row.value}</dd>
                          </div>
                        ))}
                      </dl>
                      {(continueHref || onContinue || onSignOut) && (
                        <div className="grid gap-2">
                          {continueHref ? (
                            <a href={continueHref} className={`${primaryLink} ${focusRing}`}>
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
          </div>
        </div>

        <footer className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 pb-3 text-caption leading-4 text-ink-muted @md:px-6 @md:pb-0">
          <p role="status" className="sr-only">
            {status}
          </p>
          <span aria-hidden className="relative block min-w-0 flex-[1_1_10rem]">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span key={status} className="block truncate" {...swap(reduce)}>
                {status}
              </motion.span>
            </AnimatePresence>
          </span>
          {legalLinks.length > 0 && (
            <nav aria-label="Legal" className="flex shrink-0 gap-1">
              {legalLinks.map((link) => (
                <a key={link.href} href={link.href} className={`inline-flex h-8 items-center rounded-full px-2 text-ink-muted transition-colors hover:bg-tint hover:text-ink ${pageRing}`}>
                  {link.label}
                </a>
              ))}
            </nav>
          )}
        </footer>
      </div>
    </section>
  );
}
