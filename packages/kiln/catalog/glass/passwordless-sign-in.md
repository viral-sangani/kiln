# Passwordless sign in

Liquid Glass theme · Blocks · block · ported from Arc (MIT)

Sign in without a password: an email, then a one-time code, or a passkey or SSO straight away, then a welcome back.

```tsx
import { PasswordlessSignIn } from "@kiln/ui/glass/blocks";
```

Search words: login, magic code, otp, passwordless, passkey, webauthn, face id, email code, verify email, auth.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { PasswordlessSignIn, type PasswordlessSignInDetail, type PasswordlessSignInProvider } from "@kiln/ui/glass/blocks";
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

const DEMO_CODE = "123456";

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

// ─── Passwordless sign in ──────────────────────────────────────────────────────────────────────────────
const SIGN_IN_PROVIDERS: PasswordlessSignInProvider[] = [SSO_PROVIDER];

const SIGN_IN_DETAILS: PasswordlessSignInDetail[] = [
  { label: "Workspace", value: "Harbor Studio" },
  { label: "Role", value: "Editor" },
];

export default function PasswordlessSignInDemo() {
  return (
    <div className="grid w-full place-items-center">
      <PasswordlessSignIn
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
          return { email: "dana.whitfield@harbor.dev", name: "Dana Whitfield" };
        }}
        onProviderSelect={async () => {
          await wait(900);
          return { email: "dana.whitfield@harbor.dev", name: "Dana Whitfield" };
        }}
      />
    </div>
  );
}
```

## API

### PasswordlessSignIn

Sign in without a password: an email step sends a one-time code, a code step checks it with a resend timer, and a
signed-in step greets the person with their avatar. A passkey and providers can skip the code. Every step's work
comes in as a handler, so the block owns only the UI.

`PasswordlessSignIn(props: PasswordlessSignInProps)`. Defaults: `title = "Sign in"`, `headingLevel = 2`, `defaultStep = "email"`, `defaultEmail = ""`, `providers = []`, `codeLength = 6`, `resendAfter = 30`, `suggestFixes = true`, `details = []`, `continueLabel = "Continue"`, `className = ""`.

```ts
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
```

### Types

```ts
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
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/passwordless-sign-in. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/passwordless-sign-in.tsx`.
