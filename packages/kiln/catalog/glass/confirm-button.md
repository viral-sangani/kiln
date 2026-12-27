# Confirm button

Liquid Glass theme · Actions · component · ported from Arc (MIT)

Asks a yes-or-no question in place before a destructive action, then shows the result with Undo; no dialog needed.

```tsx
import { ConfirmButton } from "@kilnui/react/glass";
```

Search words: delete button, inline confirmation, are you sure, confirm morph, undo, destructive action, two-step delete.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { ConfirmButton } from "@kilnui/react/glass";
import { Trash2 } from "lucide-react";
import { useState } from "react";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const PLAN = ["Mon · Shakshuka", "Tue · Miso aubergine", "Thu · Brown butter gnocchi"];

export default function ConfirmButtonDemo() {
  const [plan, setPlan] = useState(PLAN);
  return (
    <div className="flex w-full max-w-xs flex-col gap-4">
      <ul aria-label="This week" className="flex flex-col gap-1">
        {plan.map((meal) => (
          <li key={meal} className="flex h-11 items-center justify-between rounded-control bg-panel ps-3 pe-1 text-body text-ink shadow-control">
            {meal}
            <ConfirmButton compact label={`Remove ${meal}`} prompt="Remove?" confirmLabel="Remove" pendingLabel="Removing" doneLabel="Removed" onConfirm={() => wait(600).then(() => setPlan((all) => all.filter((m) => m !== meal)))} />
          </li>
        ))}
        {plan.length === 0 && <li className="text-label text-ink-muted">Nothing planned this week.</li>}
      </ul>
      <div className="flex flex-col items-start gap-2 border-t border-line pt-4">
        <ConfirmButton label="Delete collection" icon={<Trash2 />} prompt="Delete Sunday lunches?" onConfirm={() => wait(1200)} onUndo={() => wait(600)} />
        <ConfirmButton label="Leave shared kitchen" prompt="Leave the Duarte family kitchen?" confirmLabel="Leave" pendingLabel="Leaving" doneLabel="Left" confirmMode="countdown" tone="neutral" />
      </div>
    </div>
  );
}
```

## API

### ConfirmButton

A button for destructive or important actions that asks in place. Pressing it morphs the same pill into a question
with Cancel and Confirm, then a spinner, then a result with Undo, the width springing to each face so nothing around
it jumps. Confirm can need a hold or run after a short countdown. Escape, a press outside or the timeout put it back
to rest; focus moves with it. Use it where a dialog would be heavy: deleting a project, revoking access.

`ConfirmButton(props: ConfirmButtonProps)`. Defaults: `confirmLabel = "Delete"`, `cancelLabel = "Cancel"`, `pendingLabel = "Deleting"`, `doneLabel = "Deleted"`, `errorLabel = "Couldn’t finish"`, `retryLabel = "Retry"`, `undoLabel = "Undo"`, `undoingLabel = "Restoring"`, `tone = "danger"`, `confirmMode = "press"`, `holdDuration = 1000`, `countdown = 3`, `defaultState = "idle"`, `confirmTimeout = 6000`, `resultTimeout = 5000`, `cancelOnOutsidePress = true`, `compact = false`, `disabled = false`, `className = ""`.

```ts
export interface ConfirmButtonProps extends Omit<ComponentProps<"div">, "children" | "prompt"> {
  /** The resting label, and the bin's name when `compact`, e.g. "Delete project". */
  label: string;
  /** Before the resting label, e.g. <Trash2 />. A bin when `compact`. */
  icon?: ReactNode;
  /** The question while confirming, e.g. "Delete 3 files?". The label with a question mark by default. */
  prompt?: string;
  /** The answer that goes ahead, e.g. "Delete". */
  confirmLabel?: string;
  /** The answer that backs out. */
  cancelLabel?: string;
  /** Beside the spinner while `onConfirm` runs, e.g. "Deleting". */
  pendingLabel?: string;
  /** The result, e.g. "Deleted". */
  doneLabel?: string;
  /** Shown when `onConfirm` throws or rejects. */
  errorLabel?: string;
  /** The button that runs it again after an error. */
  retryLabel?: string;
  /** The button that reverses it, shown with `onUndo`. */
  undoLabel?: string;
  /** Beside the spinner while `onUndo` runs. */
  undoingLabel?: string;
  /** Danger colours the answer red, for actions that destroy something; Neutral uses the accent, for ones that can be reversed. */
  tone?: ConfirmButtonTone;
  /** Press confirms at once; Hold asks for a press held for `holdDuration`; Countdown confirms, then counts down
   *  `countdown` seconds that Cancel or Escape can still stop. */
  confirmMode?: ConfirmButtonMode;
  /** How long Confirm must be held in hold mode, in ms. */
  holdDuration?: number;
  /** Seconds counted down in countdown mode. */
  countdown?: number;
  /** Text before the seconds in countdown mode, e.g. "Deleting in". The pending label and "in" by default. */
  countdownLabel?: string;
  /** Replaces the words it announces itself, e.g. `{ cancelled: "Abgebrochen" }`. `{action}`, `{seconds}`, `{done}` and `{undo}` are filled in. */
  labels?: Partial<ConfirmButtonLabels>;
  /** Runs on confirm, e.g. () => deleteProject(id). Return a promise to show the pending face; a rejection shows the error. */
  onConfirm?: () => unknown;
  /** Adds Undo to the result, e.g. () => restore(id). A promise shows a pending face while it runs. */
  onUndo?: () => unknown;
  /** Called when the question is backed out of. */
  onCancel?: () => void;
  /** Controlled state, e.g. state={state}. */
  state?: ConfirmButtonState;
  /** Starting state when uncontrolled. */
  defaultState?: ConfirmButtonState;
  /** Called with each new state, e.g. setState. */
  onStateChange?: (state: ConfirmButtonState) => void;
  /** Ms before an unanswered question goes back to rest; a pointer resting on it pauses the clock. 0 turns it off. */
  confirmTimeout?: number;
  /** Ms a result stays before going back to rest; a pointer resting on it pauses the clock. 0 turns it off. */
  resultTimeout?: number;
  /** A press outside cancels an open question. */
  cancelOnOutsidePress?: boolean;
  /** An icon-only bin that opens into a cross and a tick, for a row of items. */
  compact?: boolean;
  /** Ignores presses at rest. */
  disabled?: boolean;
}
```

### Also exported

```ts
const confirmButtonLabels = {
  /** After Undo ran. */
  undone: "Undone",
  /** After the question was backed out of. */
  cancelled: "Cancelled",
  /** After it finished, when Undo is offered. */
  undoAvailable: "{done}. {undo} is available.",
  /** When a hold was let go early; `{action}` is the confirm label in lower case. */
  keepHolding: "Keep holding to {action}",
  /** When the countdown starts; `{action}` is `countdownLabel`, or the pending label and "in". */
  countdown: "{action} {seconds} seconds",
  /** Joins the pending label and the seconds when there is no `countdownLabel`. */
  pendingIn: "{pending} in",
  /** How to confirm, read with the confirm button when `confirmMode` is "hold": "Press and hold". */
  pressAndHold: "Press and hold",
}
```

### Types

```ts
/** Where it is: resting, asking, working, finished or failed. */
export type ConfirmButtonState = "idle" | "confirming" | "pending" | "done" | "error";

/** How the question is answered: a press, a press held until the fill completes, or a press then a short countdown. */
export type ConfirmButtonMode = "press" | "hold" | "countdown";

export type ConfirmButtonTone = "danger" | "neutral";

export type ConfirmButtonLabels = typeof confirmButtonLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/actions/confirm-button. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/confirm-button.tsx`.
