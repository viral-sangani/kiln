# Onboarding checklist

Liquid Glass theme · Feedback · component · ported from Arc (MIT)

A getting-started checklist with a progress ring, steps that strike through and fold into a completed group, and step actions that can fail.

```tsx
import { OnboardingChecklist, onboardingChecklistNext } from "@kiln/ui/glass";
```

Search words: setup checklist, getting started, todo list, progress tracker, first run, product tour, activation.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { OnboardingChecklist, type OnboardingChecklistStep } from "@kiln/ui/glass";

/* Onboarding checklist: setting up a new workspace. One action fails once, to show the error. */
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

let calendarTries = 0;

const SETUP_STEPS: OnboardingChecklistStep[] = [
  { id: "workspace", title: "Create your workspace" },
  {
    id: "invite",
    title: "Invite your team",
    description: "Teammates see the projects you share with them and can comment straight away.",
    actionLabel: "Send invites",
    onAction: () => wait(900),
  },
  {
    id: "calendar",
    title: "Connect a calendar",
    description: "Deadlines and reviews show up next to your meetings.",
    actionLabel: "Connect calendar",
    onAction: async () => {
      await wait(900);
      calendarTries += 1;
      if (calendarTries % 2 === 1) throw new Error("The calendar didn’t answer in time. Try again.");
    },
  },
  { id: "theme", title: "Pick a colour theme", description: "Light, dark or the system’s. Check it off when you’re happy." },
  {
    id: "publish",
    title: "Publish your first page",
    description: "A page goes live at your workspace address and can be unpublished any time.",
    actionLabel: "Publish page",
    onAction: () => wait(700),
  },
];

export default function OnboardingChecklistExample() {
  return <OnboardingChecklist title="Set up your workspace" steps={SETUP_STEPS} defaultCompleted={["workspace"]} />;
}
```

## API

### OnboardingChecklist

A getting-started checklist for a new account or workspace. The ring and count follow every check; finished steps
strike through and fold into a completed group that opens again; the next step opens and takes focus. Use it for a
short, one-time setup of three to eight steps; use a Stepper when the order is strict.

`OnboardingChecklist(props: OnboardingChecklistProps)`. Defaults: `doneTitle = "You’re all set"`, `defaultHidden = false`, `headingLevel = 3`, `className = ""`.

```ts
export interface OnboardingChecklistProps extends Omit<ComponentProps<"section">, "title" | "children"> {
  /** The checklist's title, e.g. "Set up your workspace". */
  title: string;
  /** The title once every step is done, e.g. "You're all set". */
  doneTitle?: string;
  /** Three to eight steps, in order. */
  steps: OnboardingChecklistStep[];
  /** The ids of the finished steps (controlled), e.g. ["profile"]. */
  completed?: string[];
  /** The finished steps on first render (uncontrolled). */
  defaultCompleted?: string[];
  /** Called with every finished id, in step order, whenever a step is checked or unchecked. */
  onCompletedChange?: (completed: string[]) => void;
  /** Whether the list is folded away under its header (controlled). */
  hidden?: boolean;
  /** Folded away on first render (uncontrolled). */
  defaultHidden?: boolean;
  /** Called when Hide or Show is pressed. */
  onHiddenChange?: (hidden: boolean) => void;
  /** The title's heading level, to fit the page's outline, e.g. 2. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
}
```

### Also exported

```ts
/** The step that opens once `from` is done: the next unfinished one after it, wrapping to the top. */
function onboardingChecklistNext(order: string[], done: string[], from: string): string | null
```

### Types

```ts
export interface OnboardingChecklistStep {
  /** Stable identity, kept in `completed`, e.g. "invite". */
  id: string;
  /** What to do, e.g. "Invite your team". */
  title: string;
  /** One or two sentences under the open step, e.g. "Teammates see the projects you share with them." */
  description?: string;
  /** The label of the button that does the step, e.g. "Send invites". Without it the step is checked off by hand. */
  actionLabel?: string;
  /** Does the step. Resolve to check it off; throw an Error to keep it open and show the error's message. */
  onAction?: () => void | Promise<void>;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/feedback/onboarding-checklist.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/feedback/onboarding-checklist` in the playground.
