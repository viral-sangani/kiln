# Workspace sign up

Liquid Glass theme · Blocks · block · ported from Panelo UI (MIT)

A three-step sign-up: the account, the workspace and its URL, then a plan and teammate invites, with a progress rail and a summary.

```tsx
import { WorkspaceSignUp } from "@kilnui/react/glass/blocks";
```

Search words: register, team signup, onboarding, create workspace, signup wizard, multi-step form, stepper, invite teammates.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { WorkspaceSignUp, type WorkspaceSignUpPlan } from "@kilnui/react/glass/blocks";
import { Feather } from "lucide-react";

const authPause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function CartographBrand() {
  return (
    <>
      <span aria-hidden className="grid size-7 place-items-center rounded-chip bg-contrast text-on-contrast">
        <Feather size={15} strokeWidth={2} />
      </span>
      Cartograph
    </>
  );
}

const SIGN_UP_PLANS: WorkspaceSignUpPlan[] = [
  { value: "free", label: "Free", description: "Up to 3 projects and 5 members", price: "$0" },
  { value: "team", label: "Team", description: "Unlimited projects and shared views", price: "$12 / seat" },
  { value: "business", label: "Business", description: "SSO, audit log and priority support", price: "$24 / seat" },
];

export default function WorkspaceSignUpDemo() {
  return (
    <WorkspaceSignUp
      headingLevel={3}
      title="Create your Cartograph account"
      brand={<CartographBrand />}
      domain="cartograph.app"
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

### WorkspaceSignUp

`WorkspaceSignUp(props: WorkspaceSignUpProps)`. Defaults: `title = "Create your account"`, `description = "Three short steps and your workspace is ready."`, `headingLevel = 2`, `domain = "example.app"`, `teamSizes = ["Just me", "2–10", "11–50", "51+"]`, `plans = []`, `providers = []`, `passwordRules = DEFAULT_RULES`, `defaultStep = "account"`, `continueLabel = "Go to your workspace"`, `className = ""`.

```ts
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
```

### Types

```ts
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
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/workspace-sign-up. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/workspace-sign-up.tsx`.
