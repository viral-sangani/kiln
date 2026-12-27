/*!
 * Kiln · Porcelain · Workspace sign up
 * Ported from Panelo UI (https://github.com/raycanvas-ai/paneloui), components/panelo/blocks/login-pages/two/index.tsx @ e619cf0.
 * Copyright (c) 2026 Raycanvas. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: rebuilt on Kiln's Input, Password input, Radio group, Chip input and Button with Porcelain tokens;
 * the third step invites teammates and picks a plan; the progress rail on the spotlight band also sums up each finished
 * step, and becomes a header with a step bar in a narrow column; every option list and handler is a prop, and a
 * handler that returns a promise shows the pending state and its rejection as the step's error; steps slide with
 * Motion, or swap at once with reduced motion; focus moves to each new step's heading; no third-party logos.
 */
"use client";

import { useCallback, useEffect, useId, useRef, useState, type ReactNode, type SubmitEvent, type ComponentProps } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, Check, CircleAlert } from "lucide-react";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { springs } from "../../../core/motion.js";
import { fillLabel } from "../../../core/controls.js";
import { authErrorMessage } from "../../../core/auth-states.js";
import { looksLikeEmail, slugify } from "../../../core/panelo-blocks.js";
import { useControllableState } from "../../../core/state.js";
import { Button } from "../components/actions/button.js";
import { RadioGroup } from "../components/choice/radio-group.js";
import { BrandMark } from "../components/data-display/brand-mark.js";
import { ChipInput, type ChipInputLabels } from "../components/text-entry/chip-input.js";
import { Input } from "../components/text-entry/input.js";
import { PasswordInput, type PasswordInputLabels, type PasswordRule } from "../components/text-entry/password-input.js";
import type { HeadingLevel } from "./parts.js";

export type WorkspaceSignUpStep = "account" | "workspace" | "team";

export interface WorkspaceSignUpAccount {
  name: string;
  email: string;
  password: string;
}

export interface WorkspaceSignUpWorkspace {
  name: string;
  /** The URL part, e.g. "northwind" for northwind.fieldnote.app. */
  slug: string;
  /** One of `teamSizes`. */
  size: string;
}

export interface WorkspaceSignUpValues {
  account: WorkspaceSignUpAccount;
  workspace: WorkspaceSignUpWorkspace;
  /** The chosen plan's value, when `plans` are given. */
  plan?: string;
  /** Teammates' email addresses to invite. */
  invites: string[];
}

export interface WorkspaceSignUpPlan {
  /** e.g. "team". */
  value: string;
  /** e.g. "Team". */
  label: string;
  /** e.g. "Unlimited projects and shared views". */
  description?: ReactNode;
  /** Right side of the card, e.g. "$12 / seat". */
  price?: ReactNode;
}

export interface WorkspaceSignUpProvider {
  /** Passed back to `onProviderSelect`, e.g. "github". */
  id: string;
  /** Shown on the button, e.g. "GitHub". */
  name: string;
  /** Your logo for it. Kiln ships no brand logos: without one it shows a letter tile. */
  icon?: ReactNode;
}

/** Every word Workspace sign up writes itself, for translation. The sign-in blocks share these keys. */
export interface WorkspaceSignUpLabels {
  // The steps: their names in the rail, then each step's heading and line
  /** "Create your account". */
  accountStep: string;
  /** "Your account". */
  accountTitle: string;
  /** "Your name, your work email and a password.". */
  accountBody: string;
  /** "Set up your workspace". */
  workspaceStep: string;
  /** "Your workspace". */
  workspaceTitle: string;
  /** "Name it after your team or company. You can change it later.". */
  workspaceBody: string;
  /** "Invite your team". */
  teamStep: string;
  /** "Your team". */
  teamTitle: string;
  /** "Bring people in now, or skip this and do it later.". */
  teamBody: string;
  // Progress
  /** Names the list of steps: "Progress". */
  progress: string;
  /** The narrow header's line: "Step {step} of {total}: {label}". */
  stepOf: string;
  /** The narrow header's line once finished: "All steps done". */
  allDone: string;
  /** Read after a finished step: ", done". */
  stepDone: string;
  /** Read after the current step: ", current step". */
  stepCurrent: string;
  /** Read after a later step: ", not started". */
  stepUpcoming: string;
  /** The team step's summary of invites: "1 invite", "3 invites". */
  inviteCount: (count: number) => string;
  // Account fields
  /** "Full name". */
  name: string;
  /** "Ada Okafor". */
  namePlaceholder: string;
  /** "Work email". */
  email: string;
  /** "name@company.com". */
  emailPlaceholder: string;
  /** "Password". */
  password: string;
  // Workspace fields
  /** "Workspace name". */
  workspaceName: string;
  /** "Northwind". */
  workspaceNamePlaceholder: string;
  /** "Workspace URL". */
  workspaceUrl: string;
  /** "northwind". */
  workspaceUrlPlaceholder: string;
  /** Under the URL: "Lowercase letters, numbers and dashes.". */
  workspaceUrlHint: string;
  /** The sizes' label, and the finished summary's row: "Team size". */
  teamSize: string;
  // Team fields
  /** The plans' label, and the finished summary's row: "Plan". */
  plan: string;
  /** "Invite teammates". */
  inviteTeammates: string;
  /** "name@company.com". */
  invitePlaceholder: string;
  /** "Optional. Paste several addresses at once; each gets an email invite.". */
  inviteHint: string;
  // Messages
  /** "Enter your name.". */
  nameRequired: string;
  /** "Enter your work email.". */
  emailRequired: string;
  /** "Enter a valid email address, like name@company.com.". */
  emailInvalid: string;
  /** "Create a password.". */
  passwordRequired: string;
  /** "Meet every rule under the field.". */
  passwordRulesUnmet: string;
  /** "Name your workspace.". */
  workspaceRequired: string;
  /** "Use at least 3 letters or numbers.". */
  slugTooShort: string;
  /** "Remove or fix the addresses marked in red.". */
  invitesInvalid: string;
  /** A step's error when a handler rejects without a message: "Something went wrong. Try again.". */
  unknownError: string;
  // Providers and buttons
  /** A provider button's name: "Sign up with {provider}". */
  signUpWith: string;
  /** Between the providers and the form: "Or use your email". */
  orUseEmail: string;
  /** "Back". */
  back: string;
  /** "Next". */
  next: string;
  /** The last step's button: "Finish". */
  finish: string;
  /** The last step's button with invites: "Send invites and finish". */
  sendAndFinish: string;
  /** Announced while a step is sent: "Saving…". */
  saving: string;
  // Finished
  /** The heading, from the first name ("" when there is none): "You're all set, Ada", or "You're all set". */
  allSet: (firstName: string) => string;
  /** "Your account and workspace are ready.". */
  ready: string;
  /** "Account". */
  account: string;
  /** "Workspace". */
  workspace: string;
  /** "Invites". */
  invites: string;
  /** The plan row with none picked: "None". */
  noPlan: string;
  /** The invites row with none: "None yet". */
  noInvites: string;
  /** The password field's own words: the eye button, the rules' states. */
  passwordInput: Partial<PasswordInputLabels>;
  /** The invite field's own words: "Remove {name}", what it announces. */
  chipInput: Partial<ChipInputLabels>;
}

const DEFAULT_LABELS: WorkspaceSignUpLabels = {
  accountStep: "Create your account",
  accountTitle: "Your account",
  accountBody: "Your name, your work email and a password.",
  workspaceStep: "Set up your workspace",
  workspaceTitle: "Your workspace",
  workspaceBody: "Name it after your team or company. You can change it later.",
  teamStep: "Invite your team",
  teamTitle: "Your team",
  teamBody: "Bring people in now, or skip this and do it later.",
  progress: "Progress",
  stepOf: "Step {step} of {total}: {label}",
  allDone: "All steps done",
  stepDone: ", done",
  stepCurrent: ", current step",
  stepUpcoming: ", not started",
  inviteCount: (count) => `${count} invite${count === 1 ? "" : "s"}`,
  name: "Full name",
  namePlaceholder: "Ada Okafor",
  email: "Work email",
  emailPlaceholder: "name@company.com",
  password: "Password",
  workspaceName: "Workspace name",
  workspaceNamePlaceholder: "Northwind",
  workspaceUrl: "Workspace URL",
  workspaceUrlPlaceholder: "northwind",
  workspaceUrlHint: "Lowercase letters, numbers and dashes.",
  teamSize: "Team size",
  plan: "Plan",
  inviteTeammates: "Invite teammates",
  invitePlaceholder: "name@company.com",
  inviteHint: "Optional. Paste several addresses at once; each gets an email invite.",
  nameRequired: "Enter your name.",
  emailRequired: "Enter your work email.",
  emailInvalid: "Enter a valid email address, like name@company.com.",
  passwordRequired: "Create a password.",
  passwordRulesUnmet: "Meet every rule under the field.",
  workspaceRequired: "Name your workspace.",
  slugTooShort: "Use at least 3 letters or numbers.",
  invitesInvalid: "Remove or fix the addresses marked in red.",
  unknownError: "Something went wrong. Try again.",
  signUpWith: "Sign up with {provider}",
  orUseEmail: "Or use your email",
  back: "Back",
  next: "Next",
  finish: "Finish",
  sendAndFinish: "Send invites and finish",
  saving: "Saving…",
  allSet: (firstName) => (firstName ? `You're all set, ${firstName}` : "You're all set"),
  ready: "Your account and workspace are ready.",
  account: "Account",
  workspace: "Workspace",
  invites: "Invites",
  noPlan: "None",
  noInvites: "None yet",
  passwordInput: {},
  chipInput: {},
};

export interface WorkspaceSignUpProps extends Omit<ComponentProps<"section">, "action" | "step" | "title"> {
  /** The heading, e.g. "Create your Fieldnote account". */
  title?: ReactNode;
  /** A line under the heading, e.g. "Three short steps and your workspace is ready." */
  description?: ReactNode;
  /** One control at the top right of the form, e.g. a "Sign in" link. */
  action?: ReactNode;
  /** Heading level for the title; each step's heading is one level below (default 2). */
  headingLevel?: HeadingLevel;
  /** Your mark and name in the rail, e.g. `<><Logo /> Fieldnote</>`. */
  brand?: ReactNode;
  /** The domain workspace URLs end in, e.g. "fieldnote.app" (northwind.fieldnote.app). */
  domain?: string;
  /** Team sizes to pick from, e.g. ["Just me", "2–10", "11–50", "51+"]. */
  teamSizes?: string[];
  /** Plans for the last step. Leave out to only invite people there. */
  plans?: WorkspaceSignUpPlan[];
  /** Sign-up providers on the first step, e.g. `[{ id: "github", name: "GitHub", icon: <GitHubLogo /> }]`. */
  providers?: WorkspaceSignUpProvider[];
  /** Called when someone picks a provider. */
  onProviderSelect?: (provider: WorkspaceSignUpProvider) => void;
  /** Rules the password must meet, shown live under it. Defaults to 8+ characters with a number or symbol. */
  passwordRules?: PasswordRule[];
  /** Values to start from, e.g. an email from an invite link. */
  defaultValues?: Partial<{ account: Partial<WorkspaceSignUpAccount>; workspace: Partial<WorkspaceSignUpWorkspace>; plan: string; invites: string[] }>;
  /** The current step, when you control it. */
  step?: WorkspaceSignUpStep;
  /** The step to start on (default "account"). */
  defaultStep?: WorkspaceSignUpStep;
  /** Called when the step changes. */
  onStepChange?: (step: WorkspaceSignUpStep) => void;
  /**
   * Called when a valid step is finished, before moving on, e.g. to check the email is free. Return a promise to show
   * the pending state; if it rejects, its message shows on the step and the step stays.
   */
  onStepSubmit?: (step: WorkspaceSignUpStep, values: WorkspaceSignUpValues) => void | Promise<unknown>;
  /** Called with everything on the last step. Return a promise to show the pending state; a rejection shows its message. */
  onComplete?: (values: WorkspaceSignUpValues) => void | Promise<unknown>;
  /** The finished state's button, e.g. "Go to your workspace". */
  continueLabel?: string;
  /** Where the finished state's button goes, e.g. "/app". */
  continueHref?: string;
  /** Called by the finished state's button when there is no href. */
  onContinue?: () => void;
  /** The words it writes itself, e.g. `{ next: "Weiter", back: "Zurück" }`. See `WorkspaceSignUpLabels`. */
  labels?: Partial<WorkspaceSignUpLabels>;
}

const STEPS: { id: WorkspaceSignUpStep }[] = [{ id: "account" }, { id: "workspace" }, { id: "team" }];

/** A step's name in the rail, its heading and its line. */
const stepWords = (t: WorkspaceSignUpLabels, step: WorkspaceSignUpStep) => ({
  label: t[`${step}Step`],
  title: t[`${step}Title`],
  body: t[`${step}Body`],
});

const DEFAULT_RULES: PasswordRule[] = [
  { label: "At least 8 characters", test: (v) => v.length >= 8 },
  { label: "One number or symbol", test: (v) => /[\d\W_]/.test(v) },
];

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2";

export function WorkspaceSignUp({
  title = "Create your account",
  description = "Three short steps and your workspace is ready.",
  action,
  headingLevel = 2,
  brand,
  domain = "example.app",
  teamSizes = ["Just me", "2–10", "11–50", "51+"],
  plans = [],
  providers = [],
  onProviderSelect,
  passwordRules = DEFAULT_RULES,
  defaultValues,
  step: stepProp,
  defaultStep = "account",
  onStepChange,
  onStepSubmit,
  onComplete,
  continueLabel = "Go to your workspace",
  continueHref,
  onContinue,
  labels,
  className = "",
  ...rest
}: WorkspaceSignUpProps) {
  const t = { ...DEFAULT_LABELS, ...labels };
  const Heading = `h${headingLevel}` as const;
  const StepHeading = `h${Math.min(headingLevel + 1, 6)}` as "h3" | "h4" | "h5";
  const id = useId();
  const reduce = useReduceMotion();
  const [step, setStep] = useControllableState(stepProp, defaultStep, onStepChange);
  const [account, setAccount] = useState<WorkspaceSignUpAccount>({ name: "", email: "", password: "", ...defaultValues?.account });
  const [workspace, setWorkspace] = useState<WorkspaceSignUpWorkspace>({ name: "", slug: "", size: teamSizes[1] ?? teamSizes[0] ?? "", ...defaultValues?.workspace });
  const [plan, setPlan] = useState(defaultValues?.plan ?? plans[0]?.value);
  const [invites, setInvites] = useState<string[]>(defaultValues?.invites ?? []);
  // The URL follows the name until someone edits it by hand.
  const [slugTouched, setSlugTouched] = useState(Boolean(defaultValues?.workspace?.slug));
  // Messages show once a step has been submitted, then clear as each field is fixed.
  const [tried, setTried] = useState<Record<WorkspaceSignUpStep, boolean>>({ account: false, workspace: false, team: false });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  // How far someone has got: finished steps can be revisited from the rail.
  const [reached, setReached] = useState(STEPS.findIndex((s) => s.id === step));
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const index = STEPS.findIndex((s) => s.id === step);
  const current = { ...STEPS[Math.max(0, index)], ...stepWords(t, STEPS[Math.max(0, index)].id) };
  const values: WorkspaceSignUpValues = { account, workspace, plan: plans.length ? plan : undefined, invites };
  const domainSuffix = `.${domain}`;

  const errors = {
    name: account.name.trim() ? "" : t.nameRequired,
    email: !account.email.trim() ? t.emailRequired : looksLikeEmail(account.email) ? "" : t.emailInvalid,
    password: passwordRules.every((r) => r.test(account.password)) ? "" : account.password ? t.passwordRulesUnmet : t.passwordRequired,
    workspace: workspace.name.trim() ? "" : t.workspaceRequired,
    slug: workspace.slug.length >= 3 ? "" : t.slugTooShort,
    invites: invites.every(looksLikeEmail) ? "" : t.invitesInvalid,
  };
  const stepErrors: Record<WorkspaceSignUpStep, string[]> = {
    account: [errors.name, errors.email, errors.password],
    workspace: [errors.workspace, errors.slug],
    team: [errors.invites],
  };
  const show = (key: keyof typeof errors, at: WorkspaceSignUpStep) => (tried[at] && errors[key] ? errors[key] : undefined);

  // After a move, focus the new step's heading as it mounts (once the old step has slid out), so keyboard and screen
  // reader users land on it. Not on first render.
  const moved = useRef(false);
  const heading = useCallback((el: HTMLHeadingElement | null) => {
    if (el && moved.current) el.focus({ preventScroll: true });
  }, []);

  const go = (to: WorkspaceSignUpStep) => {
    moved.current = true;
    setError(null);
    setStep(to);
  };

  const run = async (work: void | Promise<unknown>, then: () => void) => {
    if (!work || typeof (work as Promise<unknown>).then !== "function") return then();
    setPending(true);
    try {
      await work;
      if (mounted.current) then();
    } catch (reason) {
      if (mounted.current) setError(authErrorMessage(reason instanceof Error ? reason : null, t.unknownError));
    } finally {
      if (mounted.current) setPending(false);
    }
  };

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    setTried((t) => ({ ...t, [current.id]: true }));
    setError(null);
    if (stepErrors[current.id].some(Boolean)) {
      // After the messages render, focus the first field that has one.
      const form = event.currentTarget;
      requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    const last = index === STEPS.length - 1;
    void run(onStepSubmit?.(current.id, values), () => {
      if (!last) {
        const next = STEPS[index + 1].id;
        setReached((r) => Math.max(r, index + 1));
        go(next);
        return;
      }
      void run(onComplete?.(values), () => {
        moved.current = true;
        setDone(true);
      });
    });
  };

  const summaries: Record<WorkspaceSignUpStep, string> = {
    account: [account.name.trim(), account.email.trim()].filter(Boolean).join(" · "),
    workspace: workspace.slug ? `${workspace.slug}${domainSuffix}` : workspace.name.trim(),
    team: [plans.find((p) => p.value === plan)?.label, invites.length ? t.inviteCount(invites.length) : ""].filter(Boolean).join(" · "),
  };

  const slide = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0, transition: { duration: 0 } } }
    : { initial: { opacity: 0, x: 16 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -16, transition: { duration: 0.12 } } };

  return (
    <section {...rest} aria-labelledby={`${id}-title`} className={`@container w-full ${className}`}>
      <div className="grid w-full overflow-hidden rounded-panel-lg bg-panel text-ink shadow-resting @3xl:min-h-[620px] @3xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        {/* The rail: brand, heading and progress on the dark spotlight band. A header with a step bar when narrow. */}
        <div className="m-2.5 mb-0 flex flex-col rounded-panel bg-spotlight ring-1 ring-inset ring-on-spotlight/10 px-5 py-5 text-on-spotlight @3xl:mb-2.5 @3xl:px-8 @3xl:py-9">
          {brand && <div className="flex min-w-0 items-center gap-2 text-body font-semibold leading-5">{brand}</div>}
          <Heading id={`${id}-title`} className={`text-title font-semibold leading-7 tracking-[-0.01em] @3xl:text-heading @3xl:leading-8 ${brand ? "mt-4 @3xl:mt-10" : ""}`}>
            {title}
          </Heading>
          {description && <p className="mt-1.5 max-w-[340px] text-body leading-5 text-on-spotlight/75">{description}</p>}

          {/* Narrow: "Step 2 of 3" and a three-part bar. */}
          <div className="mt-4 @3xl:hidden">
            <p className="text-label leading-5 text-on-spotlight/75">
              {done ? t.allDone : fillLabel(t.stepOf, { step: index + 1, total: STEPS.length, label: current.label })}
            </p>
            <div aria-hidden className="mt-2 grid grid-cols-3 gap-1.5">
              {STEPS.map((s, i) => (
                <span key={s.id} className={`h-1 rounded-full transition-colors ${done || i <= index ? "bg-on-spotlight" : "bg-on-spotlight/20"}`} />
              ))}
            </div>
          </div>

          {/* Wide: the steps, each finished one with what was entered. Finished steps can be revisited. */}
          <ol aria-label={t.progress} className="mt-10 hidden flex-col gap-2 @3xl:flex">
            {STEPS.map((s, i) => {
              const state = done || i < index ? "done" : i === index ? "current" : "upcoming";
              const canVisit = !done && !pending && i !== index && i <= reached;
              const inner = (
                <>
                  <span
                    aria-hidden
                    className={`grid size-6 shrink-0 place-items-center rounded-full text-caption font-semibold tabular-nums ${
                      state === "current" ? "bg-spotlight text-on-spotlight" : state === "done" ? "bg-on-spotlight text-spotlight" : "bg-on-spotlight/15"
                    }`}
                  >
                    {state === "done" ? <Check size={14} strokeWidth={2.5} /> : i + 1}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-body font-medium leading-5">{t[`${s.id}Step`]}</span>
                    {state === "done" && summaries[s.id] && (
                      <span className={`truncate text-label leading-5 ${state === "done" ? "text-on-spotlight/70" : ""}`}>{summaries[s.id]}</span>
                    )}
                  </span>
                  <span className="sr-only">{state === "done" ? t.stepDone : state === "current" ? t.stepCurrent : t.stepUpcoming}</span>
                </>
              );
              const look = `flex min-h-14 w-full items-center gap-3 rounded-control px-3.5 py-2.5 text-start transition-colors ${
                state === "current" ? "bg-on-spotlight text-spotlight" : state === "done" ? "bg-on-spotlight/10" : "bg-on-spotlight/5 text-on-spotlight/70"
              }`;
              return (
                <li key={s.id}>
                  {canVisit ? (
                    <button type="button" onClick={() => go(s.id)} className={`${look} hover:bg-on-spotlight/15 ${focusRing} focus-visible:ring-offset-spotlight`}>
                      {inner}
                    </button>
                  ) : (
                    <div aria-current={state === "current" ? "step" : undefined} className={look}>
                      {inner}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </div>

        {/* The form for the current step. */}
        <div className="flex min-w-0 flex-col px-5 pb-6 pt-6 @md:px-10 @3xl:py-9">
          {action && <div className="mb-6 flex justify-end text-label leading-5 text-ink-muted">{action}</div>}
          <div className="mx-auto flex w-full max-w-[440px] flex-1 flex-col @3xl:justify-center">
            <AnimatePresence mode="wait" initial={false}>
              {done ? (
                <motion.div key="done" {...slide} transition={springs.glide} className="flex flex-col">
                  <span className="mb-5 grid size-12 place-items-center rounded-full bg-positive-wash text-positive-ink">
                    <Check aria-hidden size={22} strokeWidth={2.25} />
                  </span>
                  <StepHeading ref={heading} tabIndex={-1} className="rounded-chip text-title font-semibold leading-7 tracking-[-0.01em] outline-none">
                    {t.allSet(account.name.trim() ? account.name.trim().split(/\s+/)[0] : "")}
                  </StepHeading>
                  <p className="mt-1.5 text-body leading-5 text-ink-muted">{t.ready}</p>
                  <dl className="mt-6 divide-y divide-line-faint rounded-nested bg-inset px-4">
                    <Summary label={t.account} value={summaries.account} />
                    <Summary label={t.workspace} value={`${workspace.name.trim()} · ${workspace.slug}${domainSuffix}`} />
                    <Summary label={t.teamSize} value={workspace.size} />
                    {plans.length > 0 && <Summary label={t.plan} value={plans.find((p) => p.value === plan)?.label ?? t.noPlan} />}
                    <Summary label={t.invites} value={invites.length ? invites.join(", ") : t.noInvites} />
                  </dl>
                  {continueHref ? (
                    <a
                      href={continueHref}
                      className={`mt-6 inline-flex h-10 w-full items-center justify-center rounded-control bg-[image:var(--kiln-button-primary-fill)] px-4 text-body-lg font-medium leading-5 text-on-contrast shadow-button-primary ${focusRing} focus-visible:ring-offset-panel`}
                    >
                      {continueLabel}
                    </a>
                  ) : (
                    <Button size="lg" shape="rounded" className="mt-6 w-full" onClick={onContinue}>
                      {continueLabel}
                    </Button>
                  )}
                </motion.div>
              ) : (
                <motion.div key={current.id} {...slide} transition={springs.glide} className="flex flex-col">
                  <StepHeading ref={heading} tabIndex={-1} className="rounded-chip text-title font-semibold leading-7 tracking-[-0.01em] outline-none">
                    {current.title}
                  </StepHeading>
                  <p className="mt-1 text-body leading-5 text-ink-muted">{current.body}</p>

                  {current.id === "account" && providers.length > 0 && (
                    <>
                      <ul className="mt-6 grid grid-cols-1 gap-2.5 @sm:auto-cols-fr @sm:grid-flow-col">
                        {providers.map((provider) => (
                          <li key={provider.id} className="min-w-0">
                            <Button
                              variant="secondary"
                              shape="rounded"
                              aria-label={fillLabel(t.signUpWith, { provider: provider.name })}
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
                      <div className="mt-6 flex items-center gap-3 text-caption leading-4 text-ink-muted">
                        <span aria-hidden className="h-px flex-1 bg-line" />
                        {t.orUseEmail}
                        <span aria-hidden className="h-px flex-1 bg-line" />
                      </div>
                    </>
                  )}

                  <form noValidate onSubmit={submit} aria-describedby={error ? `${id}-error` : undefined} className="mt-6 flex flex-col gap-4">
                    {current.id === "account" && (
                      <>
                        <Input label={t.name} name="name" autoComplete="name" placeholder={t.namePlaceholder} value={account.name} onValueChange={(name) => setAccount({ ...account, name })} error={show("name", "account")} />
                        <Input
                          label={t.email}
                          type="email"
                          name="email"
                          autoComplete="email"
                          inputMode="email"
                          placeholder={t.emailPlaceholder}
                          value={account.email}
                          onValueChange={(email) => setAccount({ ...account, email })}
                          error={show("email", "account")}
                        />
                        <PasswordInput
                          label={t.password}
                          name="new-password"
                          labels={t.passwordInput}
                          rules={passwordRules}
                          value={account.password}
                          onValueChange={(password) => setAccount({ ...account, password })}
                          error={show("password", "account")}
                        />
                      </>
                    )}

                    {current.id === "workspace" && (
                      <>
                        <Input
                          label={t.workspaceName}
                          name="workspace"
                          autoComplete="organization"
                          placeholder={t.workspaceNamePlaceholder}
                          value={workspace.name}
                          onValueChange={(name) => setWorkspace({ ...workspace, name, slug: slugTouched ? workspace.slug : slugify(name) })}
                          error={show("workspace", "workspace")}
                        />
                        <Input
                          label={t.workspaceUrl}
                          name="slug"
                          placeholder={t.workspaceUrlPlaceholder}
                          spellCheck={false}
                          autoCapitalize="off"
                          suffix={domainSuffix}
                          value={workspace.slug}
                          onValueChange={(slug) => {
                            setSlugTouched(true);
                            setWorkspace({ ...workspace, slug: slugify(slug) });
                          }}
                          hint={show("slug", "workspace") ? undefined : t.workspaceUrlHint}
                          error={show("slug", "workspace")}
                        />
                        {teamSizes.length > 0 && (
                          <RadioGroup
                            label={t.teamSize}
                            size="sm"
                            orientation="horizontal"
                            name="team-size"
                            options={teamSizes.map((s) => ({ value: s, label: s }))}
                            value={workspace.size}
                            onValueChange={(size) => setWorkspace({ ...workspace, size })}
                          />
                        )}
                      </>
                    )}

                    {current.id === "team" && (
                      <>
                        {plans.length > 0 && (
                          <RadioGroup
                            label={t.plan}
                            layout="cards"
                            size="sm"
                            name="plan"
                            options={plans.map((p) => ({ value: p.value, label: p.label, description: p.description, meta: p.price }))}
                            value={plan}
                            onValueChange={setPlan}
                          />
                        )}
                        <ChipInput
                          label={t.inviteTeammates}
                          placeholder={t.invitePlaceholder}
                          labels={t.chipInput}
                          value={invites}
                          onValueChange={setInvites}
                          hint={t.inviteHint}
                          error={show("invites", "team")}
                        />
                      </>
                    )}

                    <AnimatePresence initial={false}>
                      {error && (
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
                            <span className="min-w-0">{error}</span>
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div className="mt-2 flex gap-3">
                      {index > 0 && (
                        <Button type="button" variant="secondary" size="lg" shape="rounded" leadingIcon={<ArrowLeft strokeWidth={1.75} />} disabled={pending} onClick={() => go(STEPS[index - 1].id)}>
                          {t.back}
                        </Button>
                      )}
                      <Button type="submit" size="lg" shape="rounded" loading={pending} className="flex-1">
                        {index === STEPS.length - 1 ? (invites.length ? t.sendAndFinish : t.finish) : t.next}
                      </Button>
                    </div>
                    <span role="status" className="sr-only">
                      {pending ? t.saving : ""}
                    </span>
                  </form>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

function Summary({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5">
      <dt className="shrink-0 text-label leading-5 text-ink-muted">{label}</dt>
      <dd className="min-w-0 truncate text-end text-label font-medium leading-5 text-ink">{value}</dd>
    </div>
  );
}
