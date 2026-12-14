# Sign up

Liquid Glass theme · Blocks · block · ported from Panelo UI (MIT)

A three-step sign-up: the account, the workspace and its URL, then a plan and teammate invites, with a progress rail and a summary.

```tsx
import { SignUp } from "@kiln/ui/glass/blocks";
```

Search words: register, registration, onboarding, create account, signup wizard, multi-step form, stepper.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { SignUp, type SignUpPlan } from "@kiln/ui/glass/blocks";
import { Feather } from "lucide-react";

const authPause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function FieldnoteBrand() {
  return (
    <>
      <span aria-hidden className="grid size-7 place-items-center rounded-chip bg-contrast text-on-contrast">
        <Feather size={15} strokeWidth={2} />
      </span>
      Fieldnote
    </>
  );
}

const SIGN_UP_PLANS: SignUpPlan[] = [
  { value: "free", label: "Free", description: "Up to 3 projects and 5 members", price: "$0" },
  { value: "team", label: "Team", description: "Unlimited projects and shared views", price: "$12 / seat" },
  { value: "business", label: "Business", description: "SSO, audit log and priority support", price: "$24 / seat" },
];

export default function SignUpDemo() {
  return (
    <SignUp
      headingLevel={3}
      title="Create your Fieldnote account"
      brand={<FieldnoteBrand />}
      domain="fieldnote.app"
      plans={SIGN_UP_PLANS}
      defaultValues={{ plan: "team" }}
      onStepSubmit={(step) => (step === "account" ? authPause(700) : undefined)}
      onComplete={() => authPause(900)}
      continueHref="#workspace"
    />
  );
}
```

## API

### SignUp

`SignUp(props: SignUpProps)`. Defaults: `title = "Create your account"`, `description = "Three short steps and your workspace is ready."`, `headingLevel = 2`, `domain = "example.app"`, `teamSizes = ["Just me", "2–10", "11–50", "51+"]`, `plans = []`, `providers = []`, `passwordRules = DEFAULT_RULES`, `defaultStep = "account"`, `continueLabel = "Go to your workspace"`, `className = ""`.

```ts
export interface SignUpProps {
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
  plans?: SignUpPlan[];
  /** Sign-up providers on the first step, e.g. `[{ id: "github", name: "GitHub", icon: <GitHubLogo /> }]`. */
  providers?: SignUpProvider[];
  /** Called when someone picks a provider. */
  onProviderSelect?: (provider: SignUpProvider) => void;
  /** Rules the password must meet, shown live under it. Defaults to 8+ characters with a number or symbol. */
  passwordRules?: PasswordRule[];
  /** Values to start from, e.g. an email from an invite link. */
  defaultValues?: Partial<{ account: Partial<SignUpAccount>; workspace: Partial<SignUpWorkspace>; plan: string; invites: string[] }>;
  /** The current step, when you control it. */
  step?: SignUpStep;
  /** The step to start on (default "account"). */
  defaultStep?: SignUpStep;
  /** Called when the step changes. */
  onStepChange?: (step: SignUpStep) => void;
  /**
   * Called when a valid step is finished, before moving on, e.g. to check the email is free. Return a promise to show
   * the pending state; if it rejects, its message shows on the step and the step stays.
   */
  onStepSubmit?: (step: SignUpStep, values: SignUpValues) => void | Promise<unknown>;
  /** Called with everything on the last step. Return a promise to show the pending state; a rejection shows its message. */
  onComplete?: (values: SignUpValues) => void | Promise<unknown>;
  /** The finished state's button, e.g. "Go to your workspace". */
  continueLabel?: string;
  /** Where the finished state's button goes, e.g. "/app". */
  continueHref?: string;
  /** Called by the finished state's button when there is no href. */
  onContinue?: () => void;
  className?: string;
}
```

### Types

```ts
export type SignUpStep = "account" | "workspace" | "team";

export interface SignUpAccount {
  name: string;
  email: string;
  password: string;
}

export interface SignUpWorkspace {
  name: string;
  /** The URL part, e.g. "northwind" for northwind.fieldnote.app. */
  slug: string;
  /** One of `teamSizes`. */
  size: string;
}

export interface SignUpValues {
  account: SignUpAccount;
  workspace: SignUpWorkspace;
  /** The chosen plan's value, when `plans` are given. */
  plan?: string;
  /** Teammates' email addresses to invite. */
  invites: string[];
}

export interface SignUpPlan {
  /** e.g. "team". */
  value: string;
  /** e.g. "Team". */
  label: string;
  /** e.g. "Unlimited projects and shared views". */
  description?: ReactNode;
  /** Right side of the card, e.g. "$12 / seat". */
  price?: ReactNode;
}

export interface SignUpProvider {
  /** Passed back to `onProviderSelect`, e.g. "github". */
  id: string;
  /** Shown on the button, e.g. "GitHub". */
  name: string;
  /** Your logo for it. Kiln ships no brand logos: without one it shows a letter tile. */
  icon?: ReactNode;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/sign-up.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/blocks/sign-up` in the playground.
