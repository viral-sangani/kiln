# Sign up

Liquid Glass theme · Blocks · block · ported from Arc (MIT)

A one-card registration form with name, email and password checks, a terms box and a welcome state once the account exists.

```tsx
import { SignUp } from "@kilnui/react/glass/blocks";
```

Search words: register, create account, signup form, registration, onboarding, password strength, auth.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { SignUp, type SignUpProvider } from "@kilnui/react/glass/blocks";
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

function SorrelBrand() {
  return (
    <>
      <span aria-hidden className="grid size-7 place-items-center rounded-chip bg-contrast text-on-contrast">
        <Anchor size={15} strokeWidth={2} />
      </span>
      Sorrel
    </>
  );
}

const SSO_PROVIDER = { id: "sso", name: "SSO", icon: <Building2 size={16} strokeWidth={1.75} /> };

// ─── Sign up ───────────────────────────────────────────────────────────────────────────────
const SIGN_UP_PROVIDERS: SignUpProvider[] = [SSO_PROVIDER];

export default function SignUpDemo() {
  return (
    <div className="grid w-full place-items-center">
      <SignUp
        brand={<SorrelBrand />}
        description="Free for teams of up to five. No card needed."
        providers={SIGN_UP_PROVIDERS}
        termsLabel="I agree to the Terms of Service and Privacy Policy"
        continueHref="#workspace"
        onProviderSelect={async () => {
          await wait(900);
          return { name: "Priya Raman", email: "priya.raman@gmail.com" };
        }}
        onSubmit={async (values) => {
          await wait(900);
          if (values.email.toLowerCase() === "taken@sorrel.kitchen") throw new Error("An account with that email already exists. Sign in instead.");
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

### SignUp

A sign-up card: providers first, then name, work email and a password with a live strength meter, an optional
confirm field, product updates and terms boxes, and a welcome step once the account exists.

`SignUp(props: SignUpProps)`. Defaults: `title = "Create your account"`, `description = "Start with your work email. You can invite your team after."`, `headingLevel = 2`, `passwordRules = DEFAULT_RULES`, `confirmPassword = false`, `updatesLabel = "Email me product updates"`, `providers = []`, `submitLabel = "Create account"`, `defaultStep = "form"`, `continueLabel = "Get started"`, `className = ""`.

```ts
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
```

### Types

```ts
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
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/sign-up. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/sign-up.tsx`.
