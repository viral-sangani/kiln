# Sign up card

Liquid Glass theme · Blocks · block · ported from Arc (MIT)

A one-card registration form with name, email and password checks, a terms box and a welcome state once the account exists.

```tsx
import { SignUpCard } from "@kiln/ui/glass/blocks";
```

Search words: register, create account, signup form, registration, onboarding, password strength, auth.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { SignUpCard, type SignUpCardProvider } from "@kiln/ui/glass/blocks";
import { Anchor, Building2 } from "lucide-react";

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

// ─── Sign up card ───────────────────────────────────────────────────────────────────────────────
const SIGN_UP_PROVIDERS: SignUpCardProvider[] = [SSO_PROVIDER];

export default function SignUpCardDemo() {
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
```

## API

### SignUpCard

A sign-up card: providers first, then name, work email and a password with a live strength meter, an optional
confirm field, product updates and terms boxes, and a welcome step once the account exists.

`SignUpCard(props: SignUpCardProps)`. Defaults: `title = "Create your account"`, `description = "Start with your work email. You can invite your team after."`, `headingLevel = 2`, `passwordRules = DEFAULT_RULES`, `confirmPassword = false`, `updatesLabel = "Email me product updates"`, `providers = []`, `submitLabel = "Create account"`, `defaultStep = "form"`, `continueLabel = "Get started"`, `className = ""`.

```ts
export interface SignUpCardProps extends Omit<ComponentProps<"section">, "title" | "children" | "onSubmit"> {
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
  values?: SignUpCardValues;
  /** Values to start from when uncontrolled, e.g. `{ email: "mira@northwind.example" }` from an invite link. */
  defaultValues?: Partial<SignUpCardValues>;
  /** Called with every value whenever one changes. */
  onValuesChange?: (values: SignUpCardValues) => void;
  /** Your own rules on top of the built-in ones, e.g. `(v) => v.email.endsWith("@gmail.com") ? { email: "Use your work email." } : {}`. */
  validate?: (values: SignUpCardValues) => SignUpCardErrors;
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
  providers?: SignUpCardProvider[];
  /** Called when someone picks a provider. Return a promise to show it pending; resolve to their name and email to finish here. */
  onProviderSelect?: (provider: SignUpCardProvider) => void | Partial<Pick<SignUpCardValues, "name" | "email">> | PromiseLike<void | Partial<Pick<SignUpCardValues, "name" | "email">>>;
  /**
   * Called with the values once every rule passes, e.g. `(values) => api.signUp(values)`. Return a promise to show the
   * pending state; a rejection's message shows above the button, e.g. "That email already has an account."
   */
  onSubmit?: (values: SignUpCardValues) => void | PromiseLike<unknown>;
  /** A message for the whole form from your server, e.g. "Sign-ups are paused for maintenance." */
  error?: ReactNode;
  /** The submit button (default "Create account"). */
  submitLabel?: string;
  /** The current step, when you control it. */
  step?: SignUpCardStep;
  /** The step to start on (default "form"). */
  defaultStep?: SignUpCardStep;
  /** Called when the step changes. */
  onStepChange?: (step: SignUpCardStep) => void;
  /** The welcome step's button (default "Get started"). Shows with an href or a handler. */
  continueLabel?: string;
  /** Where the welcome step's button goes, e.g. "/onboarding". */
  continueHref?: string;
  /** Called by the welcome step's button when there is no href. */
  onContinue?: () => void;
  /** A bar under the card, beside the status line, e.g. "Have an account? Sign in". */
  footer?: ReactNode;
  className?: string;
}
```

### Types

```ts
export type SignUpCardStep = "form" | "done";

export interface SignUpCardValues {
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

export type SignUpCardField = "name" | "email" | "password" | "confirmPassword" | "terms";

export type SignUpCardErrors = Partial<Record<SignUpCardField, string>>;

export interface SignUpCardProvider {
  /** Passed back to `onProviderSelect`, e.g. "github". */
  id: string;
  /** Shown on the button, e.g. "GitHub". Its accessible name is "Sign up with GitHub". */
  name: string;
  /** Your logo for it. Kiln ships no brand logos: without one it shows a letter tile. */
  icon?: ReactNode;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/sign-up-card.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/blocks/sign-up-card` in the playground.
