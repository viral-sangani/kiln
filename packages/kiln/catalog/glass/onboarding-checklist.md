# Onboarding checklist

Liquid Glass theme · Feedback · component · ported from Arc (MIT)

A getting-started checklist with a progress ring, steps that strike through and fold into a completed group, and step actions that can fail.

```tsx
import { OnboardingChecklist, onboardingChecklistNext, onboardingChecklistLabels } from "@kiln/ui/glass";
```

Search words: setup checklist, getting started, todo list, progress tracker, first run, product tour, activation.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { OnboardingChecklist, type OnboardingChecklistStep } from "@kiln/ui/glass";

/* Onboarding checklist: the bakery setting up its online shop. One step fails once, to show the error. */
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

let payoutTries = 0;

const SETUP_STEPS: OnboardingChecklistStep[] = [
  { id: "shop", title: "Name your shop" },
  {
    id: "menu",
    title: "Add this week's bread",
    description: "Each loaf gets a price, a weight and what goes into it. You can copy last week's list.",
    actionLabel: "Import from last week",
    onAction: () => wait(900),
  },
  {
    id: "payouts",
    title: "Connect your bank",
    description: "Card payments arrive in your account two working days after collection.",
    actionLabel: "Connect bank",
    onAction: async () => {
      await wait(900);
      payoutTries += 1;
      if (payoutTries % 2 === 1) throw new Error("The bank didn’t answer in time. Try again.");
    },
  },
  { id: "hours", title: "Set collection hours", description: "Saturday from 8 to 11 is the usual. Check it off when it looks right." },
  {
    id: "open",
    title: "Open the shop",
    description: "Your shop goes live at its own address, and you can close it any week you're not baking.",
    actionLabel: "Open shop",
    onAction: () => wait(700),
  },
];

export default function OnboardingChecklistExample() {
  return <OnboardingChecklist title="Set up your online shop" doneTitle="Your shop is open" steps={SETUP_STEPS} defaultCompleted={["shop"]} />;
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
  /** Replace any built-in word, e.g. for another language. */
  labels?: Partial<OnboardingChecklistLabels>;
}
```

### Also exported

```ts
/** The step that opens once `from` is done: the next unfinished one after it, wrapping to the top. */
function onboardingChecklistNext(order: string[], done: string[], from: string): string | null

/** Every word the checklist shows or reads out. `{done}`, `{total}`, `{count}` and `{step}` are filled in. */
const onboardingChecklistLabels // 14 keys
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

export type OnboardingChecklistLabels = typeof onboardingChecklistLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/feedback/onboarding-checklist. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/feedback/onboarding-checklist.tsx`.
