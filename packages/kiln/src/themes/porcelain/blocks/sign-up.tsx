/*!
 * Kiln · Porcelain · Sign up
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/blocks/signup-form/signup-form.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/signup-form.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: one card from both: Arc's providers, password meter, product updates and welcome step, with beUI's
 * controlled values, extra rules, confirm password and required terms; tokens and utilities instead of the CSS module
 * and beUI's palette classes; built on Kiln's Input, Password input, Checkbox and Button; messages show once a field is
 * left or the form is sent and clear as each is fixed, and the first field to fix takes focus; a handler that returns
 * a promise shows the pending state and its rejection as the form's error; no third-party logos; the shared step glide
 * and drawn check; container queries.
 */
"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type ReactNode, type SubmitEvent } from "react";
import { AnimatePresence, motion, type Transition, type Variants } from "motion/react";
import { CircleAlert, Mail, User } from "lucide-react";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../core/motion.js";
import { useControllableState } from "../../../core/state.js";
import { fillLabel, fillNodes } from "../../../core/controls.js";
import { AuthSuccessMark, authEmailError, authErrorMessage, authFirstName, useAuthStepHeight, useAuthTask } from "../../../core/auth-states.js";
import { Button } from "../components/actions/button.js";
import { Checkbox } from "../components/choice/checkbox.js";
import { BrandMark } from "../components/data-display/brand-mark.js";
import { Input } from "../components/text-entry/input.js";
import { PasswordInput, type PasswordInputLabels, type PasswordRule } from "../components/text-entry/password-input.js";
import type { HeadingLevel } from "./parts.js";

export type SignUpStep = "form" | "done";

export interface SignUpValues {
  /** e.g. "Mira Chen". */
  name: string;
  /** e.g. "mira@northwind.example". */
  email: string;
  password: string;
  /** The repeat, when `confirmPassword` is on. */
  confirmPassword: string;
  /** Whether "Email me product updates" is ticked. */
  updates: boolean;
  /** Whether the terms box is ticked, when `termsLabel` is set. */
  terms: boolean;
}

export type SignUpField = "name" | "email" | "password" | "confirmPassword" | "terms";
export type SignUpErrors = Partial<Record<SignUpField, string>>;

export interface SignUpProvider {
  /** Passed back to `onProviderSelect`, e.g. "github". */
  id: string;
  /** Shown on the button, e.g. "GitHub". Its accessible name is "Sign up with GitHub". */
  name: string;
  /** Your logo for it. Kiln ships no brand logos: without one it shows a letter tile. */
  icon?: ReactNode;
}

/** Every word Sign up writes itself, for translation. The sign-in blocks share these keys. */
export interface SignUpLabels {
  // Fields
  /** The name field's label: "Full name". */
  name: string;
  /** The name field's placeholder: "Mira Chen". */
  namePlaceholder: string;
  /** The email field's label: "Work email". */
  email: string;
  /** The email field's placeholder: "name@example.com". */
  emailPlaceholder: string;
  /** The password field's label: "Password". */
  password: string;
  /** The password field's placeholder: "Choose a password". */
  passwordPlaceholder: string;
  /** The repeat field's label: "Confirm password". */
  confirmPassword: string;
  /** The repeat field's placeholder: "Type it again". */
  confirmPasswordPlaceholder: string;
  // Messages
  /** The name field is empty: "Enter your name.". */
  nameRequired: string;
  /** The name is one letter: "Enter your full name.". */
  nameTooShort: string;
  /** The email field is empty: "Enter your email address.". */
  emailRequired: string;
  /** The email field doesn't hold an address: "Enter a full address, like name@example.com.". */
  emailInvalid: string;
  /** The password field is empty: "Choose a password.". */
  passwordRequired: string;
  /** The first password rule not met, from its label: "Your password needs at least 8 characters.". */
  passwordNeeds: (rule: string) => string;
  /** The repeat field is empty: "Confirm your password.". */
  confirmRequired: string;
  /** The repeat differs: "Passwords don't match.". */
  passwordsDiffer: string;
  /** The terms box is not ticked: "Accept the terms to continue.". */
  termsRequired: string;
  /** The form error when `onSubmit` rejects without a message: "We couldn't create your account. Try again.". */
  submitFailed: string;
  // Providers
  /** Names the list of providers: "Sign up with". */
  providerList: string;
  /** A provider button's name; `{provider}` is its name: "Sign up with {provider}". */
  signUpWith: string;
  /** Between the providers and the form: "or". */
  or: string;
  /** Announced while a provider opens: "Opening {provider}". */
  opening: string;
  /** Announced when a provider rejects without a message: "{provider} didn't finish". */
  providerFailed: string;
  // Status line
  /** Announced while the account is made: "Creating your account". */
  creating: string;
  /** Announced when it fails: "Account not created". */
  notCreated: string;
  /** Announced once made; `{method}` is `yourEmail` or a provider: "Account created with {method}". */
  created: string;
  /** The method in `created` for the form: "your email". */
  yourEmail: string;
  // Welcome step
  /** The welcome heading, from the first name ("" when there is none): "Welcome, Mira", or "Welcome, there". */
  welcome: (firstName: string) => string;
  /** Under it: "Your account is ready.". */
  ready: string;
  /** After that, with the address; `{email}` shows in ink: "We sent a confirmation to {email}.". */
  confirmationSent: string;
  /** The first summary row: "Signed up with". */
  signedUpWith: string;
  /** Its value for the form: "Email". */
  emailMethod: string;
  /** The product updates row: "Product updates". */
  productUpdates: string;
  /** Its value when ticked: "On". */
  on: string;
  /** Its value when not: "Off". */
  off: string;
  /** The password fields' own words: the eye button, the meter and its levels. */
  passwordInput: Partial<PasswordInputLabels>;
}

const DEFAULT_LABELS: SignUpLabels = {
  name: "Full name",
  namePlaceholder: "Mira Chen",
  email: "Work email",
  emailPlaceholder: "name@example.com",
  password: "Password",
  passwordPlaceholder: "Choose a password",
  confirmPassword: "Confirm password",
  confirmPasswordPlaceholder: "Type it again",
  nameRequired: "Enter your name.",
  nameTooShort: "Enter your full name.",
  emailRequired: "Enter your email address.",
  emailInvalid: "Enter a full address, like name@example.com.",
  passwordRequired: "Choose a password.",
  passwordNeeds: (rule) => `Your password needs ${rule.charAt(0).toLowerCase()}${rule.slice(1)}.`,
  confirmRequired: "Confirm your password.",
  passwordsDiffer: "Passwords don't match.",
  termsRequired: "Accept the terms to continue.",
  submitFailed: "We couldn't create your account. Try again.",
  providerList: "Sign up with",
  signUpWith: "Sign up with {provider}",
  or: "or",
  opening: "Opening {provider}",
  providerFailed: "{provider} didn't finish",
  creating: "Creating your account",
  notCreated: "Account not created",
  created: "Account created with {method}",
  yourEmail: "your email",
  welcome: (firstName) => `Welcome, ${firstName || "there"}`,
  ready: "Your account is ready.",
  confirmationSent: "We sent a confirmation to {email}.",
  signedUpWith: "Signed up with",
  emailMethod: "Email",
  productUpdates: "Product updates",
  on: "On",
  off: "Off",
  passwordInput: {},
};

export interface SignUpProps extends Omit<ComponentProps<"section">, "title" | "children" | "onSubmit"> {
  /** The heading (default "Create your account"). */
  title?: ReactNode;
  /** A line under it (default "Start with your work email. You can invite your team after."). */
  description?: ReactNode;
  /** One control at the top right, e.g. a Help link. */
  action?: ReactNode;
  /** Heading level for the heading (default 2). */
  headingLevel?: HeadingLevel;
  /** Your mark and name at the top left, e.g. `<><Logo /> Fieldnote</>`. */
  brand?: ReactNode;
  /** The field values, when you control them. */
  values?: SignUpValues;
  /** Values to start from when uncontrolled, e.g. `{ email: "mira@northwind.example" }` from an invite link. */
  defaultValues?: Partial<SignUpValues>;
  /** Called with every value whenever one changes. */
  onValuesChange?: (values: SignUpValues) => void;
  /** Your own rules on top of the built-in ones, e.g. `(v) => v.email.endsWith("@gmail.com") ? { email: "Use your work email." } : {}`. */
  validate?: (values: SignUpValues) => SignUpErrors;
  /** Rules the password must meet, ticked off live under it. Defaults to 8+ characters with a number or symbol. */
  passwordRules?: PasswordRule[];
  /** Adds a Confirm password field that must match. */
  confirmPassword?: boolean;
  /** The product updates box (default "Email me product updates"); null leaves it out. */
  updatesLabel?: string | null;
  /** Adds a terms box that must be ticked, e.g. "I agree to the Terms and Privacy policy". */
  termsLabel?: string;
  /** A line under the button, e.g. `<>By signing up you agree to our <a href="/terms">Terms</a>.</>`. */
  legal?: ReactNode;
  /** Sign-up providers above the form, e.g. `[{ id: "github", name: "GitHub", icon: <GitHubLogo /> }]`. */
  providers?: SignUpProvider[];
  /** Called when someone picks a provider. Return a promise to show it pending; resolve to their name and email to finish here. */
  onProviderSelect?: (provider: SignUpProvider) => void | Partial<Pick<SignUpValues, "name" | "email">> | PromiseLike<void | Partial<Pick<SignUpValues, "name" | "email">>>;
  /**
   * Called with the values once every rule passes, e.g. `(values) => api.signUp(values)`. Return a promise to show the
   * pending state; a rejection's message shows above the button, e.g. "That email already has an account."
   */
  onSubmit?: (values: SignUpValues) => void | PromiseLike<unknown>;
  /** A message for the whole form from your server, e.g. "Sign-ups are paused for maintenance." */
  error?: ReactNode;
  /** The submit button (default "Create account"). */
  submitLabel?: string;
  /** The current step, when you control it. */
  step?: SignUpStep;
  /** The step to start on (default "form"). */
  defaultStep?: SignUpStep;
  /** Called when the step changes. */
  onStepChange?: (step: SignUpStep) => void;
  /** The welcome step's button (default "Get started"). Shows with an href or a handler. */
  continueLabel?: string;
  /** Where the welcome step's button goes, e.g. "/onboarding". */
  continueHref?: string;
  /** Called by the welcome step's button when there is no href. */
  onContinue?: () => void;
  /** A bar under the card, beside the status line, e.g. "Have an account? Sign in". */
  footer?: ReactNode;
  /** The words it writes itself, e.g. `{ email: "E-Mail (Arbeit)", or: "oder" }`. See `SignUpLabels`. */
  labels?: Partial<SignUpLabels>;
  className?: string;
}

const EMPTY: SignUpValues = { name: "", email: "", password: "", confirmPassword: "", updates: false, terms: false };

const DEFAULT_RULES: PasswordRule[] = [
  { label: "At least 8 characters", test: (v) => v.length >= 8 },
  { label: "One number or symbol", test: (v) => /[\d\W_]/.test(v) },
];

const FIELDS: SignUpField[] = ["name", "email", "password", "confirmPassword", "terms"];

type StepCustom = { direction: number; reduce: boolean };

/** Steps cross sideways out of a small blur; going back, they return from the other side. */
const stepMotion: Variants = {
  enter: ({ direction, reduce }: StepCustom) => (reduce ? { opacity: 0 } : { opacity: 0, x: direction * 24, filter: "blur(4px)" }),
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
      : { opacity: 0, x: direction * -16, filter: "blur(4px)", transition: { x: springs.glide, opacity: { duration: durations.fast }, filter: { duration: durations.fast } } },
};

const swap = (reduce: boolean) => ({
  initial: reduce ? { opacity: 0 } : { opacity: 0, y: 6, filter: "blur(4px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  exit: reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -4, filter: "blur(2px)", transition: { duration: durations.fast } },
  transition: (reduce ? { duration: durations.instant } : { duration: durations.base, ease: easings.out }) as Transition,
});

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel";
const primaryLink =
  "relative isolate inline-flex h-10 items-center justify-center rounded-control bg-[image:var(--kiln-button-primary-fill)] px-4 text-body-lg font-medium leading-5 text-on-contrast shadow-button-primary before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:bg-on-contrast before:opacity-0 before:transition-opacity hover:before:opacity-[0.08]";

/** The built-in checks, then the caller's own; a built-in message wins for the same field. */
function errorsOf(
  values: SignUpValues,
  rules: PasswordRule[],
  confirm: boolean,
  terms: boolean,
  t: SignUpLabels,
  validate?: (values: SignUpValues) => SignUpErrors,
): SignUpErrors {
  const own: SignUpErrors = {};
  if (values.name.trim().length < 2) own.name = values.name.trim() ? t.nameTooShort : t.nameRequired;
  const email = authEmailError(values.email, t);
  if (email) own.email = email;
  const failed = rules.find((rule) => !rule.test(values.password));
  if (!values.password) own.password = t.passwordRequired;
  else if (failed) own.password = t.passwordNeeds(failed.label);
  if (confirm) {
    if (!values.confirmPassword) own.confirmPassword = t.confirmRequired;
    else if (values.confirmPassword !== values.password) own.confirmPassword = t.passwordsDiffer;
  }
  if (terms && !values.terms) own.terms = t.termsRequired;
  const extra = validate?.(values) ?? {};
  const merged: SignUpErrors = {};
  for (const field of FIELDS) {
    const message = own[field] || extra[field];
    if (message) merged[field] = message;
  }
  return merged;
}

/**
 * A sign-up card: providers first, then name, work email and a password with a live strength meter, an optional
 * confirm field, product updates and terms boxes, and a welcome step once the account exists.
 */
export function SignUp({
  title = "Create your account",
  description = "Start with your work email. You can invite your team after.",
  action,
  headingLevel = 2,
  brand,
  values: valuesProp,
  defaultValues,
  onValuesChange,
  validate,
  passwordRules = DEFAULT_RULES,
  confirmPassword = false,
  updatesLabel = "Email me product updates",
  termsLabel,
  legal,
  providers = [],
  onProviderSelect,
  onSubmit,
  error: errorProp,
  submitLabel = "Create account",
  step: stepProp,
  defaultStep = "form",
  onStepChange,
  continueLabel = "Get started",
  continueHref,
  onContinue,
  footer,
  labels,
  className = "",
  ...rest
}: SignUpProps) {
  const Heading = `h${headingLevel}` as const;
  const t = { ...DEFAULT_LABELS, ...labels };
  const id = useId();
  const reduce = useReduceMotion();
  const [values, setValues] = useControllableState(valuesProp, () => ({ ...EMPTY, ...defaultValues }), onValuesChange);
  const [step, setStep] = useControllableState(stepProp, defaultStep, onStepChange);
  const [direction, setDirection] = useState(1);
  const [touched, setTouched] = useState<Partial<Record<SignUpField, boolean>>>({});
  const [formError, setFormError] = useState("");
  // A provider's name, or null for the form.
  const [method, setMethod] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const task = useAuthTask<string>();
  const { track, height } = useAuthStepHeight(step, reduce);
  const refs = {
    name: useRef<HTMLInputElement>(null),
    email: useRef<HTMLInputElement>(null),
    password: useRef<HTMLInputElement>(null),
    confirmPassword: useRef<HTMLInputElement>(null),
    terms: useRef<HTMLInputElement>(null),
  };
  const doneRef = useRef<HTMLHeadingElement>(null);
  const focusDone = useRef(false);
  const busy = task.busy;

  const errors = errorsOf(values, passwordRules, confirmPassword, Boolean(termsLabel), t, validate);
  const shown = (field: SignUpField) => (touched[field] ? errors[field] : undefined);
  const shownFormError = formError || errorProp;
  const custom: StepCustom = { direction, reduce };

  useEffect(() => {
    if (step === "done" && focusDone.current) doneRef.current?.focus();
    focusDone.current = false;
  }, [step]);

  const set = <K extends keyof SignUpValues>(key: K, value: SignUpValues[K]) => {
    setValues({ ...values, [key]: value });
    if (formError) setFormError("");
  };
  const touch = (field: SignUpField) => setTouched((now) => (now[field] ? now : { ...now, [field]: true }));

  const finish = (how: string | null, filled?: Partial<Pick<SignUpValues, "name" | "email">>) => {
    if (filled && (filled.name || filled.email)) setValues({ ...values, name: filled.name || values.name, email: filled.email || values.email });
    setMethod(how);
    focusDone.current = true;
    setDirection(1);
    setStep("done");
    setStatus(fillLabel(t.created, { method: how ?? t.yourEmail }));
  };

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setTouched({ name: true, email: true, password: true, confirmPassword: true, terms: true });
    setFormError("");
    const first = FIELDS.find((field) => errors[field]);
    if (first) {
      refs[first].current?.focus();
      return;
    }
    const sent = { ...values, name: values.name.trim(), email: values.email.trim() };
    setStatus(t.creating);
    task.start(
      "form",
      () => onSubmit?.(sent),
      () => finish(null),
      (reason) => {
        setFormError(authErrorMessage(reason, t.submitFailed));
        setStatus(t.notCreated);
      },
    );
  };

  const continueWith = (provider: SignUpProvider) => {
    if (busy) return;
    setStatus(fillLabel(t.opening, { provider: provider.name }));
    task.start(
      `provider:${provider.id}`,
      () => onProviderSelect?.(provider),
      (filled) => {
        if (filled) finish(provider.name, filled);
      },
      (reason) => setStatus(authErrorMessage(reason, fillLabel(t.providerFailed, { provider: provider.name }))),
    );
  };

  const firstName = authFirstName(values.name);

  return (
    <section aria-labelledby={`${id}-${step}`} className={`@container w-full ${className}`} {...rest}>
      <div className="mx-auto w-full max-w-[432px] overflow-hidden rounded-panel-lg bg-panel text-ink shadow-resting">
        <motion.div className="overflow-hidden" style={{ height }}>
          <div ref={track} className="relative">
            <AnimatePresence mode="popLayout" initial={false} custom={custom}>
              {step === "form" ? (
                <motion.div key="form" className="grid min-w-0 p-6 @sm:p-8" custom={custom} variants={stepMotion} initial="enter" animate="center" exit="exit">
                  {(brand || action) && (
                    <div className="mb-6 flex min-h-8 items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2 text-body font-semibold leading-5 text-ink">{brand}</div>
                      {action && <div className="flex shrink-0 items-center gap-2 text-label leading-5 text-ink-muted">{action}</div>}
                    </div>
                  )}
                  <div className="mb-6 grid gap-1.5">
                    <Heading id={`${id}-form`} className="text-balance text-title font-semibold leading-7 tracking-[-0.01em] text-ink @sm:text-heading @sm:leading-8">
                      {title}
                    </Heading>
                    {description && <p className="text-pretty text-body leading-5 text-ink-muted">{description}</p>}
                  </div>

                  {providers.length > 0 && (
                    <>
                      <ul aria-label={t.providerList} className="grid grid-cols-[repeat(auto-fit,minmax(96px,1fr))] gap-2">
                        {providers.map((provider) => {
                          const key = `provider:${provider.id}`;
                          return (
                            <li key={provider.id} className="min-w-0">
                              <Button
                                variant="secondary"
                                shape="rounded"
                                aria-label={fillLabel(t.signUpWith, { provider: provider.name })}
                                leadingIcon={provider.icon ?? <BrandMark name={provider.name} size={16} />}
                                loading={busy === key}
                                disabled={!!busy && busy !== key}
                                onClick={() => continueWith(provider)}
                                className="w-full min-w-0 px-2.5"
                              >
                                <span className="truncate">{provider.name}</span>
                              </Button>
                            </li>
                          );
                        })}
                      </ul>
                      <div className="my-5 flex items-center gap-3 text-caption leading-4 text-ink-muted">
                        <span aria-hidden className="h-px flex-1 bg-line" />
                        {t.or}
                        <span aria-hidden className="h-px flex-1 bg-line" />
                      </div>
                    </>
                  )}

                  <form noValidate onSubmit={submit} aria-describedby={shownFormError ? `${id}-error` : undefined} className="grid gap-4">
                    <Input
                      ref={refs.name}
                      label={t.name}
                      name="name"
                      autoComplete="name"
                      placeholder={t.namePlaceholder}
                      leadingIcon={<User strokeWidth={1.5} />}
                      value={values.name}
                      readOnly={!!busy}
                      error={shown("name")}
                      onValueChange={(value) => set("name", value)}
                      onBlur={() => {
                        if (values.name) touch("name");
                      }}
                    />
                    <Input
                      ref={refs.email}
                      label={t.email}
                      type="email"
                      name="email"
                      inputMode="email"
                      autoComplete="email"
                      autoCapitalize="none"
                      placeholder={t.emailPlaceholder}
                      leadingIcon={<Mail strokeWidth={1.5} />}
                      value={values.email}
                      readOnly={!!busy}
                      error={shown("email")}
                      onValueChange={(value) => set("email", value)}
                      onBlur={() => {
                        if (values.email) touch("email");
                      }}
                    />
                    <PasswordInput
                      ref={refs.password}
                      label={t.password}
                      name="password"
                      autoComplete="new-password"
                      placeholder={t.passwordPlaceholder}
                      labels={t.passwordInput}
                      rules={passwordRules}
                      value={values.password}
                      readOnly={!!busy}
                      error={shown("password")}
                      onValueChange={(value) => set("password", value)}
                      onBlur={() => {
                        if (values.password) touch("password");
                      }}
                    />
                    {confirmPassword && (
                      <PasswordInput
                        ref={refs.confirmPassword}
                        label={t.confirmPassword}
                        name="confirm-password"
                        autoComplete="new-password"
                        placeholder={t.confirmPasswordPlaceholder}
                        labels={t.passwordInput}
                        meter={false}
                        value={values.confirmPassword}
                        readOnly={!!busy}
                        error={shown("confirmPassword")}
                        onValueChange={(value) => set("confirmPassword", value)}
                        onBlur={() => {
                          if (values.confirmPassword) touch("confirmPassword");
                        }}
                      />
                    )}
                    {(updatesLabel || termsLabel) && (
                      <div className="grid gap-2.5">
                        {updatesLabel && <Checkbox size="sm" name="updates" label={updatesLabel} checked={values.updates} disabled={!!busy} onCheckedChange={(checked) => set("updates", checked)} />}
                        {termsLabel && (
                          <Checkbox
                            ref={refs.terms}
                            size="sm"
                            name="terms"
                            label={termsLabel}
                            checked={values.terms}
                            disabled={!!busy}
                            error={shown("terms")}
                            onCheckedChange={(checked) => {
                              set("terms", checked);
                              touch("terms");
                            }}
                          />
                        )}
                      </div>
                    )}
                    <AnimatePresence initial={false}>
                      {shownFormError && (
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
                            <span className="min-w-0">{shownFormError}</span>
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                    <Button type="submit" size="lg" shape="rounded" className="mt-1 w-full" loading={busy === "form"} disabled={!!busy && busy !== "form"}>
                      {submitLabel}
                    </Button>
                  </form>
                  {legal && <p className="mt-4 text-pretty text-caption leading-4 text-ink-muted">{legal}</p>}
                </motion.div>
              ) : (
                <motion.div key="done" className="grid min-w-0 p-6 @sm:p-8" custom={custom} variants={stepMotion} initial="enter" animate="center" exit="exit">
                  <span className="mb-6 text-positive">
                    <AuthSuccessMark reduce={reduce} />
                  </span>
                  <div className="mb-6 grid gap-1.5">
                    <Heading
                      ref={doneRef}
                      id={`${id}-done`}
                      tabIndex={-1}
                      className="text-balance text-title font-semibold leading-7 tracking-[-0.01em] text-ink outline-none @sm:text-heading @sm:leading-8"
                    >
                      {t.welcome(firstName)}
                    </Heading>
                    <p className="text-pretty text-body leading-5 text-ink-muted">
                      {t.ready}
                      {values.email.trim() && (
                        <>
                          {" "}
                          {fillNodes(t.confirmationSent, { email: <span className="text-ink [overflow-wrap:anywhere]">{values.email.trim()}</span> })}
                        </>
                      )}
                    </p>
                  </div>
                  <dl className="mb-6 grid border-t border-line">
                    <div className="flex justify-between gap-4 border-b border-line py-3 text-label leading-5">
                      <dt className="text-ink-muted">{t.signedUpWith}</dt>
                      <dd className="text-end text-ink">{method ?? t.emailMethod}</dd>
                    </div>
                    {updatesLabel && (
                      <div className="flex justify-between gap-4 border-b border-line py-3 text-label leading-5">
                        <dt className="text-ink-muted">{t.productUpdates}</dt>
                        <dd className="text-end text-ink">{values.updates ? t.on : t.off}</dd>
                      </div>
                    )}
                  </dl>
                  {continueHref ? (
                    <a href={continueHref} className={`${primaryLink} ${focusRing}`}>
                      {continueLabel}
                    </a>
                  ) : onContinue ? (
                    <Button size="lg" shape="rounded" className="w-full" onClick={onContinue}>
                      {continueLabel}
                    </Button>
                  ) : null}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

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
