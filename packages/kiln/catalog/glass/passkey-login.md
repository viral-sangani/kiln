# Passkey login

Liquid Glass theme · Blocks · block · ported from Arc (MIT)

A centred login page that leads with a passkey, falls back to an emailed code or SSO, and switches between sign in and sign up.

```tsx
import { PasskeyLogin } from "@kiln/ui/glass/blocks";
```

Search words: webauthn, face id, touch id, passwordless, login page, biometric, auth, sign up.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { PasskeyLogin, type PasskeyLoginLink, type PasskeyLoginProvider } from "@kiln/ui/glass/blocks";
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

// ─── Passkey login ──────────────────────────────────────────────────────────────────────────────
const PASSKEY_PROVIDERS: PasskeyLoginProvider[] = [SSO_PROVIDER];

const PASSKEY_LEGAL: PasskeyLoginLink[] = [
  { label: "Terms", href: "#terms" },
  { label: "Privacy", href: "#privacy" },
];

export default function PasskeyLoginDemo() {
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
```

## API

### PasskeyLogin

A centred login that leads with a passkey: one press asks the device, with email and a one-time code as the way
round it and providers under a divider. The top bar switches to creating an account, the bottom bar holds the status
line and legal links, and quiet rings behind the card lean away from the mouse.

`PasskeyLogin(props: PasskeyLoginProps)`. Defaults: `title = "Sign in"`, `description = "Use the passkey saved on this device. No password needed."`, `headingLevel = 2`, `defaultMode = "sign-in"`, `providers = []`, `codeLength = 6`, `resendAfter = 30`, `details = []`, `continueLabel = "Continue"`, `legalLinks = []`, `backdrop = true`, `fullScreen = false`, `className = ""`.

```ts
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
```

### Types

```ts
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
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/passkey-login.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/blocks/passkey-login` in the playground.
