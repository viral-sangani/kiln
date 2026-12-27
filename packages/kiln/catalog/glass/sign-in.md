# Sign in

Liquid Glass theme · Blocks · block · ported from Panelo UI (MIT)

A sign-in page with email and password, Remember me, Forgot password, provider buttons and an art panel beside the form.

```tsx
import { SignIn } from "@kilnui/react/glass/blocks";
```

Search words: login, log in, auth, authentication, login form, sign in page, SSO.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button } from "@kilnui/react/glass";
import { useState } from "react";
import { SignIn, type SignInProvider } from "@kilnui/react/glass/blocks";
import { Building2, Feather, Fingerprint } from "lucide-react";

const authPause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function MarlowBrand() {
  return (
    <>
      <span aria-hidden className="grid size-7 place-items-center rounded-chip bg-contrast text-on-contrast">
        <Feather size={15} strokeWidth={2} />
      </span>
      Marlow
    </>
  );
}

const SIGN_IN_PROVIDERS: SignInProvider[] = [
  { id: "sso", name: "SSO", icon: <Building2 size={16} strokeWidth={1.75} /> },
  { id: "passkey", name: "Passkey", icon: <Fingerprint size={16} strokeWidth={1.75} /> },
];

export default function SignInDemo() {
  const [user, setUser] = useState<string | null>(null);
  if (user) {
    return (
      <div className="grid min-h-[600px] place-items-center rounded-panel-lg bg-panel p-6 text-center shadow-resting">
        <div>
          <p className="text-body-lg font-semibold leading-6 text-ink">Signed in as {user}</p>
          <p className="mt-1 text-label leading-5 text-ink-muted">Any password of 8 or more characters works in this demo.</p>
          <Button className="mt-4" variant="secondary" size="sm" onClick={() => setUser(null)}>
            Sign out
          </Button>
        </div>
      </div>
    );
  }
  return (
    <SignIn
      layout="split"
      headingLevel={3}
      title="Sign in to Marlow"
      description="Welcome back. Enter your details to continue."
      brand={<MarlowBrand />}
      action={
        <a href="#sign-up" className="inline-flex min-h-6 items-center rounded-chip text-label font-medium text-ink-muted underline-offset-4 hover:text-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal">
          Create account
        </a>
      }
      providers={SIGN_IN_PROVIDERS}
      forgotPasswordHref="#reset"
      artCaption={
        <>
          <p className="text-pretty">“Month-end used to take a whole weekend. Now the books close before Monday’s delivery comes in.”</p>
          <p className="mt-2 text-caption text-ink-muted">Jonah Weiss, owner of Tern Hardware</p>
        </>
      }
      onSubmit={async ({ email, password }) => {
        await authPause(900);
        if (password.length < 8) throw new Error("That email and password don't match. Try again or reset your password.");
        setUser(email);
      }}
    />
  );
}
```

## API

### SignIn

`SignIn(props: SignInProps)`. Defaults: `title = "Sign in"`, `headingLevel = 2`, `layout = "card"`, `providers = []`, `defaultEmail = ""`, `rememberMe = true`, `defaultRemember = false`, `submitLabel = "Sign in"`, `className = ""`.

```ts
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
```

### Types

```ts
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
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/sign-in. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/sign-in.tsx`.
