import {
  EmptyScenes,
  NotFound,
  PaintedLogin,
  PasskeyLogin,
  SignInSteps,
  SignUpCard,
  type EmptyScenesScene,
  type NotFoundVariant,
  type PasskeyLoginLink,
  type PasskeyLoginProvider,
  type SignInStepsDetail,
  type SignInStepsProvider,
  type SignUpCardProvider,
} from "@kiln/ui/porcelain/blocks";
import { SegmentedControl } from "@kiln/ui/porcelain";
import { Anchor, Building2, Sprout } from "lucide-react";
import { useState } from "react";
import type { Demo } from "../types";

// Stands in for a network call in these examples. A signal lets a cancelled passkey prompt stop waiting.
const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(new Error("Cancelled"));
      },
      { once: true },
    );
  });

const DEMO_CODE = "123456";
const linkClass =
  "rounded-chip font-medium text-ink underline underline-offset-4 decoration-rail-strong hover:decoration-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal";

function HarborBrand() {
  return (
    <>
      <span aria-hidden className="grid size-7 place-items-center rounded-chip bg-contrast text-on-contrast">
        <Anchor size={15} strokeWidth={2} />
      </span>
      Harbor
    </>
  );
}

const SSO_PROVIDER = { id: "sso", name: "SSO", icon: <Building2 size={16} strokeWidth={1.75} /> };

// ─── Sign in steps ──────────────────────────────────────────────────────────────────────────────

const SIGN_IN_PROVIDERS: SignInStepsProvider[] = [SSO_PROVIDER];
const SIGN_IN_DETAILS: SignInStepsDetail[] = [
  { label: "Workspace", value: "Harbor Studio" },
  { label: "Role", value: "Editor" },
];

function SignInStepsDemo() {
  return (
    <div className="grid w-full place-items-center">
      <SignInSteps
        brand={<HarborBrand />}
        title="Sign in to Harbor"
        description="Enter your work email and we'll send you a code."
        providers={SIGN_IN_PROVIDERS}
        details={SIGN_IN_DETAILS}
        codeHint={`For this demo, the code is ${DEMO_CODE}.`}
        continueLabel="Open Harbor"
        continueHref="#workspace"
        // The block goes back to its first step; an app would end the session here too.
        onSignOut={() => {}}
        onEmailSubmit={() => wait(700)}
        onCodeSubmit={async (code, email) => {
          await wait(700);
          if (code !== DEMO_CODE) throw new Error("That code isn't right. Check the email and try again.");
          return { email };
        }}
        onResend={() => wait(500)}
        onPasskey={async () => {
          await wait(900);
          return { email: "mira.chen@harbor.dev", name: "Mira Chen" };
        }}
        onProviderSelect={async () => {
          await wait(900);
          return { email: "mira.chen@harbor.dev", name: "Mira Chen" };
        }}
      />
    </div>
  );
}

// ─── Passkey login ──────────────────────────────────────────────────────────────────────────────

const PASSKEY_PROVIDERS: PasskeyLoginProvider[] = [SSO_PROVIDER];
const PASSKEY_LEGAL: PasskeyLoginLink[] = [
  { label: "Terms", href: "#terms" },
  { label: "Privacy", href: "#privacy" },
];

function PasskeyLoginDemo() {
  return (
    <PasskeyLogin
      brand={<HarborBrand />}
      providers={PASSKEY_PROVIDERS}
      legalLinks={PASSKEY_LEGAL}
      codeHint={`For this demo, the code is ${DEMO_CODE}.`}
      continueLabel="Open Harbor"
      continueHref="#workspace"
      onSignOut={() => {}}
      onPasskey={async (signal) => {
        await wait(1400, signal);
        return { email: "mira.chen@harbor.dev", name: "Mira Chen" };
      }}
      onEmailSubmit={() => wait(700)}
      onCodeSubmit={async (code) => {
        await wait(700);
        if (code !== DEMO_CODE) throw new Error("That code isn't right. Check the email and try again.");
      }}
      onResend={() => wait(500)}
      onProviderSelect={async () => {
        await wait(900);
        return { email: "mira.chen@harbor.dev", name: "Mira Chen" };
      }}
    />
  );
}

// ─── Sign up card ───────────────────────────────────────────────────────────────────────────────

const SIGN_UP_PROVIDERS: SignUpCardProvider[] = [SSO_PROVIDER];

function SignUpCardDemo() {
  return (
    <div className="grid w-full place-items-center">
      <SignUpCard
        brand={<HarborBrand />}
        description="Free for teams of up to five. No card needed."
        providers={SIGN_UP_PROVIDERS}
        termsLabel="I agree to the Terms of Service and Privacy Policy"
        continueHref="#workspace"
        onProviderSelect={async () => {
          await wait(900);
          return { name: "Mira Chen", email: "mira.chen@harbor.dev" };
        }}
        onSubmit={async (values) => {
          await wait(900);
          if (values.email.toLowerCase() === "taken@harbor.dev") throw new Error("An account with that email already exists. Sign in instead.");
        }}
        footer={
          <>
            Already have an account?{" "}
            <a href="#sign-in" className={linkClass}>
              Sign in
            </a>
          </>
        }
      />
    </div>
  );
}

// ─── Painted login ──────────────────────────────────────────────────────────────────────────────

function PaintedLoginDemo() {
  return (
    <PaintedLogin
      eyebrow="Log in to"
      title="Where your field notes take root"
      backHref="#home"
      brand={
        <>
          <Sprout aria-hidden size={26} strokeWidth={1.75} />
          Fernleaf
        </>
      }
      tagline="Shared notebooks for people who study the outdoors."
      onSubmit={async ({ password }) => {
        await wait(900);
        if (password.length < 8) throw new Error("That email and password don't match. Any password of 8 or more characters works here.");
      }}
      footer={
        <>
          Don't have an account?{" "}
          <a href="#sign-up" className={linkClass}>
            Sign up
          </a>
        </>
      }
    />
  );
}

// ─── Empty scenes ───────────────────────────────────────────────────────────────────────────────

const EMPTY_SCENES: EmptyScenesScene[] = [
  {
    id: "search",
    label: "No results",
    idle: { title: "No results for “tide tables”", description: "Two filters are on: owner is you and status is archived.", actionLabel: "Clear filters" },
    done: { title: "14 results for “tide tables”", description: "Filters cleared. Showing matches from every owner and status.", actionLabel: "Restore filters" },
  },
  {
    id: "offline",
    label: "Offline",
    idle: { title: "You’re offline", description: "Edits stay on this device and sync when the connection returns.", actionLabel: "Try again" },
    done: { title: "Back online", description: "Three edits synced to Harbor Studio just now.", actionLabel: "Go offline" },
    loading: "Reaching sync.harbor.dev…",
    onAction: (phase) => (phase === "idle" ? wait(1400) : "idle"),
  },
  {
    id: "inbox",
    label: "Caught up",
    idle: { title: "All caught up", description: "You’ve read every message in Inbox. New mail lands here first.", actionLabel: "Check for mail" },
    done: { title: "Still all caught up", description: "Checked just now. Nothing new since 8:30 this morning.", actionLabel: "Check again" },
    loading: "Checking for new mail…",
    onAction: () => wait(1100),
  },
  {
    id: "map",
    label: "Not found",
    idle: { title: "Page not found", description: "The link to /projects/harbor-2025 is broken, or the page has moved.", actionLabel: "Find the page" },
    done: { title: "Found it in Archive", description: "Harbor 2025 roadmap moved to /archive/harbor-2025 in March.", actionLabel: "Show broken link" },
    loading: "Searching the workspace for Harbor 2025…",
    onAction: (phase) => (phase === "idle" ? wait(1200) : "idle"),
  },
];

// ─── Not found ──────────────────────────────────────────────────────────────────────────────────

const NOT_FOUND_VARIANTS: { value: NotFoundVariant; label: string }[] = [
  { value: "glitch", label: "Glitch" },
  { value: "magnetic", label: "Magnetic" },
  { value: "spotlight", label: "Spotlight" },
  { value: "stacked", label: "Stacked" },
  { value: "terminal", label: "Terminal" },
];

function NotFoundDemo() {
  const [variant, setVariant] = useState<NotFoundVariant>("glitch");
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <div className="max-w-full overflow-x-auto p-1">
        <div className="mx-auto w-max">
          <SegmentedControl
            size="sm"
            aria-label="Not found style"
            options={NOT_FOUND_VARIANTS}
            value={variant}
            onValueChange={(value) => setVariant(value as NotFoundVariant)}
          />
        </div>
      </div>
      {/* The key replays the entrance (the scramble, the typing) when the style changes. */}
      <NotFound
        key={variant}
        variant={variant}
        path="/guides/tide-tables"
        cwd="~/harbor"
        secondaryAction={{ label: "Search the docs", href: "#docs" }}
      />
    </div>
  );
}

export const authStatesDemos: Demo[] = [
  {
    slug: "sign-in-steps",
    name: "Sign in steps",
    category: "blocks",
    origin: "ported",
    summary: "A passwordless sign-in card that asks for an email, then a one-time code, then welcomes the person back, with passkey and SSO shortcuts.",
    keywords: ["login", "magic code", "otp", "passwordless", "email code", "two-step sign in", "verify email", "auth"],
    span: "wide",
    render: () => <SignInStepsDemo />,
  },
  {
    slug: "passkey-login",
    name: "Passkey login",
    category: "blocks",
    origin: "ported",
    summary: "A centred login page that leads with a passkey, falls back to an emailed code or SSO, and switches between sign in and sign up.",
    keywords: ["webauthn", "face id", "touch id", "passwordless", "login page", "biometric", "auth", "sign up"],
    span: "full",
    render: () => <PasskeyLoginDemo />,
  },
  {
    slug: "sign-up-card",
    name: "Sign up card",
    category: "blocks",
    origin: "ported",
    summary: "A one-card registration form with name, email and password checks, a terms box and a welcome state once the account exists.",
    keywords: ["register", "create account", "signup form", "registration", "onboarding", "password strength", "auth"],
    span: "wide",
    render: () => <SignUpCardDemo />,
  },
  {
    slug: "painted-login",
    name: "Painted login",
    category: "blocks",
    origin: "ported",
    summary: "An editorial login card over a generated painting, with a large serif headline, two quiet fields and an arrow that appears once both are filled.",
    keywords: ["login page", "sign in", "editorial", "artistic", "split login", "hero login", "auth"],
    span: "full",
    render: () => <PaintedLoginDemo />,
  },
  {
    slug: "empty-scenes",
    name: "Empty scenes",
    category: "blocks",
    origin: "ported",
    summary: "One animated drawing for four empty states, no results, offline, caught up and not found, whose shapes morph as the scene or its action changes.",
    keywords: ["empty state", "zero state", "no results", "offline", "inbox zero", "illustration", "blank slate", "morph"],
    span: "wide",
    render: () => <EmptyScenes scenes={EMPTY_SCENES} />,
  },
  {
    slug: "not-found",
    name: "Not found",
    category: "blocks",
    origin: "ported",
    summary: "A 404 page with the code drawn five ways, scrambling, magnetic, spotlight, a fanned deck or a terminal, plus a title and ways back.",
    keywords: ["404", "page not found", "error page", "missing page", "broken link", "glitch", "terminal"],
    span: "wide",
    render: () => <NotFoundDemo />,
  },
];
