/*!
 * Kiln · Porcelain · Sign in
 * Ported from Panelo UI (https://github.com/raycanvas-ai/paneloui), components/panelo/blocks/login-pages/one/index.tsx @ e619cf0.
 * Also from Panelo UI (https://github.com/raycanvas-ai/paneloui), components/panelo/blocks/login-pages/three/index.tsx @ e619cf0. Copyright (c) 2026 Raycanvas.
 * Copyright (c) 2026 Raycanvas. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: rebuilt on Kiln's Input, Password input, Checkbox and Button with Porcelain tokens; one block with
 * a card and a split layout; brand, providers, copy and handlers as props; messages that show after the first submit
 * and clear as each field is fixed; a pending state and a form error; the generated painting, painted in only with
 * motion allowed; container queries; no third-party logos (a provider without an icon gets a letter tile).
 */
"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type SubmitEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CircleAlert, LogIn, Mail } from "lucide-react";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { springs } from "../../../core/motion.js";
import { fillLabel } from "../../../core/controls.js";
import { authErrorMessage } from "../../../core/auth-states.js";
import { looksLikeEmail, paintPointillism } from "../../../core/panelo-blocks.js";
import { Button } from "../components/actions/button.js";
import { Checkbox } from "../components/choice/checkbox.js";
import { BrandMark } from "../components/data-display/brand-mark.js";
import { Input } from "../components/text-entry/input.js";
import { PasswordInput, type PasswordInputLabels } from "../components/text-entry/password-input.js";
import type { HeadingLevel } from "./parts.js";

export interface SignInProvider {
  /** Passed back to `onProviderSelect`, e.g. "google". */
  id: string;
  /** Shown on the button, e.g. "Google". Its accessible name is "Continue with Google". */
  name: string;
  /** Your logo for it, e.g. `<GoogleLogo />`. Kiln ships no brand logos: without one it shows a letter tile. */
  icon?: ReactNode;
}

export interface SignInValues {
  email: string;
  password: string;
  /** Whether "Remember me" was ticked. */
  remember: boolean;
}

export type SignInLayout = "card" | "split";

/** Every word Sign in writes itself, for translation. The sign-in blocks share these keys. */
export interface SignInLabels {
  // Fields
  /** The email field's label: "Email". */
  email: string;
  /** The email field's placeholder: "name@company.com". */
  emailPlaceholder: string;
  /** The password field's label: "Password". */
  password: string;
  /** The password field's placeholder: "Your password". */
  passwordPlaceholder: string;
  /** The box under the password: "Remember me". */
  rememberMe: string;
  /** The reset link: "Forgot password?". */
  forgotPassword: string;
  // Messages
  /** The email field is empty: "Enter your email address.". */
  emailRequired: string;
  /** The email field doesn't hold an address: "Enter a valid email address, like name@example.com.". */
  emailInvalid: string;
  /** The password field is empty: "Enter your password.". */
  passwordRequired: string;
  /** The form error when `onSubmit` rejects without a message: "Something went wrong. Try again.". */
  unknownError: string;
  /** Announced while the form is sent: "Signing in…". */
  signingIn: string;
  // Providers
  /** The line above the providers: "Or sign in with". */
  orSignInWith: string;
  /** A provider button's name; `{provider}` is its name: "Continue with {provider}". */
  continueWith: string;
  /** The password field's own words: its eye button, "Show password". */
  passwordInput: Partial<PasswordInputLabels>;
}

const DEFAULT_LABELS: SignInLabels = {
  email: "Email",
  emailPlaceholder: "name@company.com",
  password: "Password",
  passwordPlaceholder: "Your password",
  rememberMe: "Remember me",
  forgotPassword: "Forgot password?",
  emailRequired: "Enter your email address.",
  emailInvalid: "Enter a valid email address, like name@example.com.",
  passwordRequired: "Enter your password.",
  unknownError: "Something went wrong. Try again.",
  signingIn: "Signing in…",
  orSignInWith: "Or sign in with",
  continueWith: "Continue with {provider}",
  passwordInput: {},
};

export interface SignInProps extends Omit<ComponentProps<"section">, "title" | "onSubmit" | "children"> {
  /** The heading, e.g. "Sign in to Fieldnote". */
  title?: ReactNode;
  /** A line under the heading, e.g. "Welcome back. Enter your details to continue." */
  description?: ReactNode;
  /** One control at the top right, e.g. a "Create account" link. */
  action?: ReactNode;
  /** Heading level for the title (default 2). */
  headingLevel?: HeadingLevel;
  /** "card": the form alone on a card. "split": the form beside an art panel, which drops away in a narrow column. */
  layout?: SignInLayout;
  /** Your mark and name at the top left, e.g. `<><Logo /> Fieldnote</>`. */
  brand?: ReactNode;
  /** The split layout's art panel. Defaults to a generated pointillist painting (no image to ship). */
  art?: ReactNode;
  /** A card over the art, e.g. a quote from a customer. */
  artCaption?: ReactNode;
  /** Sign-in providers shown under the form, e.g. `[{ id: "google", name: "Google", icon: <GoogleLogo /> }]`. */
  providers?: SignInProvider[];
  /** Called when someone picks a provider. */
  onProviderSelect?: (provider: SignInProvider) => void;
  /**
   * Called with the values once both fields look right. Return a promise to show the pending state until it settles;
   * if it rejects, its message shows as the form error, e.g. "That email and password don't match."
   */
  onSubmit?: (values: SignInValues) => void | Promise<unknown>;
  /** Shows the pending state, when you track the request yourself. */
  pending?: boolean;
  /** A message for the whole form, e.g. "That email and password don't match." */
  error?: ReactNode;
  /** Fills the email field, e.g. from the last sign-in. */
  defaultEmail?: string;
  /** Show "Remember me" (default true). */
  rememberMe?: boolean;
  /** Whether "Remember me" starts ticked. */
  defaultRemember?: boolean;
  /** Where "Forgot password?" goes, e.g. "/reset". */
  forgotPasswordHref?: string;
  /** Called by "Forgot password?" when there is no href, e.g. to open a reset dialog. */
  onForgotPassword?: () => void;
  /** Under the form, e.g. "Don't have an account? Sign up". */
  footer?: ReactNode;
  /** The submit button's label (default "Sign in"). */
  submitLabel?: string;
  /** The words it writes itself, e.g. `{ email: "E-Mail", forgotPassword: "Passwort vergessen?" }`. See `SignInLabels`. */
  labels?: Partial<SignInLabels>;
  /** Classes for the outer section. */
  className?: string;
}

const linkLook =
  "rounded-chip font-medium text-signal-ink underline-offset-2 hover:underline outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel";

export function SignIn({
  title = "Sign in",
  description,
  action,
  headingLevel = 2,
  layout = "card",
  brand,
  art,
  artCaption,
  providers = [],
  onProviderSelect,
  onSubmit,
  pending: pendingProp,
  error: errorProp,
  defaultEmail = "",
  rememberMe = true,
  defaultRemember = false,
  forgotPasswordHref,
  onForgotPassword,
  footer,
  submitLabel = "Sign in",
  labels,
  className = "",
  ...rest
}: SignInProps) {
  const Heading = `h${headingLevel}` as const;
  const t = { ...DEFAULT_LABELS, ...labels };
  const id = useId();
  const reduce = useReduceMotion();
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(defaultRemember);
  // Messages show after the first submit, then clear as each field is fixed.
  const [tried, setTried] = useState(false);
  const [ownPending, setOwnPending] = useState(false);
  const [ownError, setOwnError] = useState<string | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const pending = pendingProp ?? ownPending;
  const formError = errorProp ?? ownError;
  const emailError = !email.trim() ? t.emailRequired : !looksLikeEmail(email) ? t.emailInvalid : "";
  const passwordError = password ? "" : t.passwordRequired;
  const split = layout === "split";

  const submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    setTried(true);
    setOwnError(null);
    if (emailError || passwordError) {
      (emailError ? emailRef : passwordRef).current?.focus();
      return;
    }
    const result = onSubmit?.({ email: email.trim(), password, remember });
    if (!result || typeof (result as Promise<unknown>).then !== "function") return;
    setOwnPending(true);
    try {
      await result;
    } catch (reason) {
      if (mounted.current) setOwnError(authErrorMessage(reason instanceof Error ? reason : null, t.unknownError));
    } finally {
      if (mounted.current) setOwnPending(false);
    }
  };

  const form = (
    <div className={`flex w-full flex-col ${split ? "mx-auto max-w-[400px]" : ""}`}>
      {(brand || action) && (
        <div className={`flex min-h-8 items-center justify-between gap-3 ${split ? "mb-8 @3xl:mb-12" : "mb-6"}`}>
          <div className="flex min-w-0 items-center gap-2 text-body font-semibold leading-5 text-ink">{brand}</div>
          {action && <div className="flex shrink-0 items-center gap-2 text-label leading-5 text-ink-muted">{action}</div>}
        </div>
      )}

      {/* The mark over a faint grid, from the split login page. */}
      <div aria-hidden className="relative mb-2 flex h-28 items-center justify-center">
        <div
          className="pointer-events-none absolute inset-x-0 inset-y-0 [background-image:linear-gradient(to_right,var(--kiln-line-faint)_1px,transparent_1px),linear-gradient(to_bottom,var(--kiln-line-faint)_1px,transparent_1px)] [background-size:28px_28px] [background-position:center] [mask-image:radial-gradient(circle_at_50%_50%,black_10%,transparent_62%)]"
        />
        <span className="relative grid size-12 place-items-center rounded-control-lg bg-contrast text-on-contrast shadow-floating">
          <LogIn size={20} strokeWidth={1.75} />
        </span>
      </div>

      <Heading id={`${id}-title`} className="text-center text-title font-semibold leading-7 tracking-[-0.01em] text-ink @md:text-heading @md:leading-8">
        {title}
      </Heading>
      {description && <p className="mt-1.5 text-center text-body leading-5 text-ink-muted">{description}</p>}

      <form noValidate onSubmit={submit} aria-describedby={formError ? `${id}-error` : undefined} className="mt-7 flex flex-col gap-4">
        <Input
          ref={emailRef}
          label={t.email}
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          placeholder={t.emailPlaceholder}
          leadingIcon={<Mail strokeWidth={1.5} />}
          value={email}
          onValueChange={setEmail}
          error={tried && emailError ? emailError : undefined}
        />
        <PasswordInput
          ref={passwordRef}
          label={t.password}
          name="password"
          meter={false}
          placeholder={t.passwordPlaceholder}
          labels={t.passwordInput}
          value={password}
          onValueChange={setPassword}
          error={tried && passwordError ? passwordError : undefined}
        />

        {(rememberMe || forgotPasswordHref || onForgotPassword) && (
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            {rememberMe ? <Checkbox size="sm" label={t.rememberMe} name="remember" checked={remember} onCheckedChange={setRemember} /> : <span />}
            {forgotPasswordHref ? (
              <a href={forgotPasswordHref} className={`inline-flex min-h-6 items-center text-label leading-5 ${linkLook}`}>
                {t.forgotPassword}
              </a>
            ) : onForgotPassword ? (
              <button type="button" onClick={onForgotPassword} className={`inline-flex min-h-6 items-center text-label leading-5 ${linkLook}`}>
                {t.forgotPassword}
              </button>
            ) : null}
          </div>
        )}

        <AnimatePresence initial={false}>
          {formError && (
            <motion.div
              key="error"
              initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, height: 0 }}
              transition={springs.glide}
              className="overflow-hidden"
            >
              <p id={`${id}-error`} role="alert" className="flex items-start gap-2 rounded-control bg-critical-wash px-3 py-2.5 text-label leading-5 text-critical-ink">
                <CircleAlert aria-hidden size={16} strokeWidth={1.75} className="mt-0.5 shrink-0" />
                <span className="min-w-0">{formError}</span>
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        <Button type="submit" size="lg" shape="rounded" loading={pending} className="mt-1 w-full">
          {submitLabel}
        </Button>
        <span role="status" className="sr-only">
          {pending ? t.signingIn : ""}
        </span>
      </form>

      {providers.length > 0 && (
        <>
          <div className="my-6 flex items-center gap-3 text-caption leading-4 text-ink-muted">
            <span aria-hidden className="h-px flex-1 bg-line" />
            {t.orSignInWith}
            <span aria-hidden className="h-px flex-1 bg-line" />
          </div>
          <ul className="grid grid-cols-1 gap-2.5 @sm:auto-cols-fr @sm:grid-flow-col">
            {providers.map((provider) => (
              <li key={provider.id} className="min-w-0">
                <Button
                  variant="secondary"
                  shape="rounded"
                  aria-label={fillLabel(t.continueWith, { provider: provider.name })}
                  leadingIcon={provider.icon ?? <BrandMark name={provider.name} size={18} />}
                  onClick={() => onProviderSelect?.(provider)}
                  disabled={pending}
                  className="w-full"
                >
                  {provider.name}
                </Button>
              </li>
            ))}
          </ul>
        </>
      )}

      {footer && <div className="mt-6 text-center text-label leading-5 text-ink-muted">{footer}</div>}
    </div>
  );

  if (!split) {
    return (
      <section aria-labelledby={`${id}-title`} className={`@container w-full ${className}`} {...rest}>
        <div className="mx-auto w-full max-w-[440px] rounded-panel-lg bg-panel kiln-glass-panel p-6 text-ink shadow-resting @md:p-8">{form}</div>
      </section>
    );
  }

  return (
    <section aria-labelledby={`${id}-title`} className={`@container w-full ${className}`} {...rest}>
      <div className="grid w-full overflow-hidden rounded-panel-lg bg-panel kiln-glass-panel text-ink shadow-resting @3xl:min-h-[600px] @3xl:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)]">
        <div className="flex px-6 py-8 @md:px-10 @3xl:py-10">{form}</div>
        <div className="relative hidden p-2.5 @3xl:block">
          <div className="relative h-full min-h-[420px] overflow-hidden rounded-panel bg-spotlight">
            {art ?? <Painting />}
            {artCaption && (
              <div className="absolute inset-x-4 bottom-4 rounded-nested bg-panel/95 p-4 text-label leading-5 text-ink shadow-floating">{artCaption}</div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * The generated painting, sized to its box (crisp at any pixel ratio, repainted on resize). With motion allowed it
 * paints itself in once, dot by dot; with reduced motion it appears whole.
 */
function Painting() {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduce = useReduceMotion();
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let cancel = () => {};
    let first = true;
    const observer = new ResizeObserver(([entry]) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(entry.contentRect.width * dpr);
      const h = Math.round(entry.contentRect.height * dpr);
      if (!w || !h || (w === canvas.width && h === canvas.height && !first)) return;
      cancel();
      canvas.width = w;
      canvas.height = h;
      cancel = paintPointillism(canvas, { dot: 2 * dpr, animate: !reduce && first });
      first = false;
    });
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      cancel();
    };
  }, [reduce]);
  return <canvas ref={ref} aria-hidden className="absolute inset-0 size-full bg-spotlight" />;
}
