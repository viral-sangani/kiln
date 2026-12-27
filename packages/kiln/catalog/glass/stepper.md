# Stepper

Liquid Glass theme · Navigation · component · ported from Arc (MIT)

Numbered steps joined by a line that fills as you go, for a checkout or setup flow, with finished steps you can go back to.

```tsx
import { Stepper } from "@kilnui/react/glass";
```

Search words: steps, progress steps, wizard, multi-step form, checkout progress, step indicator, breadcrumb steps.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button, Stepper, type StepperStep } from "@kilnui/react/glass";
import { useState } from "react";

/* Stepper: a four-step checkout, with Back and Next; finished steps can be revisited. */
const CHECKOUT: StepperStep[] = [
  { id: "basket", label: "Basket", description: "3 items" },
  { id: "delivery", label: "Delivery", description: "Address and timing" },
  { id: "payment", label: "Payment", description: "Card or invoice" },
  { id: "review", label: "Review", description: "Check and place order" },
];

export default function StepperDemo() {
  const [step, setStep] = useState(1);
  return (
    <div className="grid w-full gap-6">
      <Stepper steps={CHECKOUT} value={step} onValueChange={setStep} navigable label="Checkout" />
      <div className="flex justify-end gap-2">
        <Button variant="secondary" disabled={step === 0} onClick={() => setStep(step - 1)}>
          Back
        </Button>
        <Button disabled={step === CHECKOUT.length} onClick={() => setStep(step + 1)}>
          {step >= CHECKOUT.length - 1 ? "Place order" : "Next"}
        </Button>
      </div>
    </div>
  );
}
```

## API

### Stepper

A steps indicator for onboarding, checkout and setup flows. Put it above (horizontal) or beside (vertical) the step
content and move it on with `value`; set `value` to `steps.length` once everything is done. With `navigable`,
people can go back to a completed step by click or arrow keys.

`Stepper(props: StepperProps)`. Defaults: `defaultValue = 0`, `navigable = false`, `orientation = "horizontal"`, `details = "all"`, `compact = false`, `label = "Progress"`, `completeLabel = "All steps complete"`, `className = ""`.

```ts
export interface StepperProps extends NativeDiv {
  /** The steps in order, e.g. [{ id: "account", label: "Account" }, { id: "plan", label: "Plan" }]. */
  steps: StepperStep[];
  /** Controlled: the step in progress, by position. `steps.length` marks the whole flow complete. */
  value?: number;
  /** Uncontrolled: the step in progress at first. */
  defaultValue?: number;
  /** Called with a completed step's position when someone goes back to it (with `navigable`). */
  onValueChange?: (index: number) => void;
  /** Lets people go back to a completed step by click or keyboard. Off: a read-only indicator. */
  navigable?: boolean;
  /** Above the step content (horizontal) or beside it (vertical). */
  orientation?: StepperOrientation;
  /** "current" shows only the current step's description, for tight spaces. Errors always show. */
  details?: "all" | "current";
  /** Markers only, with the current step named underneath. A horizontal stepper folds like this on its own below 30rem. */
  compact?: boolean;
  /** The stepper's accessible name, e.g. "Checkout progress". */
  label?: string;
  /** Announced, and shown in the caption, once every step is complete, e.g. "Order placed". */
  completeLabel?: string;
  /** The other words it writes itself, e.g. { position: (n, count, label) => `Étape ${n} sur ${count} : ${label}` }. */
  labels?: Partial<StepperLabels>;
  /** The root: a <nav> when navigable, else a <div>. */
  ref?: Ref<HTMLElement>;
}
```

### Types

```ts
export type StepperOrientation = "horizontal" | "vertical";

export type StepperStatus = "complete" | "current" | "upcoming" | "error";

export interface StepperStep {
  /** Stable key, so each step keeps its own motion when the list changes, e.g. "billing". */
  id: string;
  /** The step's name, e.g. "Billing". */
  label: string;
  /** A short hint under the label, e.g. "Card or invoice". */
  description?: string;
  /** Marks the step as failed: the marker turns into an alert and this replaces the description, e.g. "Card declined". */
  error?: string;
}

/** The words Stepper writes itself, besides `label` and `completeLabel`. */
export interface StepperLabels {
  /** Read after a completed step's name. */
  complete: string;
  /** Read after a step not reached yet. */
  upcoming: string;
  /** Read after a step with an error. */
  error: string;
  /** Announced when the step in progress changes, e.g. (n, count, label) => `Step ${n} of ${count}: ${label}`. */
  position: (n: number, count: number, label: string) => string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/navigation/stepper. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/navigation/stepper.tsx`.
