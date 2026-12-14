# Action button

Liquid Glass theme · Actions · component · ported from Arc (MIT)

A button that runs an async action and shows its progress in place: pending, then success or an error, then back to rest.

```tsx
import { ActionButton } from "@kiln/ui/glass";
```

Search words: async button, stateful button, submit button, save button, loading state, success state, status button, mutation button.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { ActionButton } from "@kiln/ui/glass";
import { ArrowRight } from "lucide-react";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export default function ActionButtonDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <ActionButton label="Publish post" pendingLabel="Publishing" successLabel="Published" icon={<ArrowRight />} onAction={() => wait(1200)} />
      <ActionButton
        variant="secondary"
        label="Sync calendar"
        pendingLabel="Syncing"
        successLabel="Synced"
        errorLabel="Couldn’t sync"
        effect="cascade"
        onAction={() => wait(1000).then(() => Promise.reject(new Error("Offline")))}
      />
    </div>
  );
}
```

## API

### ActionButton

A button that runs an action and answers in place: its label morphs to "Saving" with a spinner, then "Saved" with a
tick that draws itself (or "Try again" if it failed), and it returns to rest on its own. The width follows each
label on a spring, so nothing around it jumps. Pass `onAction` and it drives itself, or control `status`.

`ActionButton(props: ActionButtonProps)`. Defaults: `pendingLabel = "Saving"`, `successLabel = "Saved"`, `errorLabel = "Try again"`, `defaultStatus = "idle"`, `resetAfter = 2400`, `effect = "morph"`, `size = "md"`.

```ts
export interface ActionButtonProps extends Omit<ButtonProps, "children" | "loading" | "trailingIcon" | "shortcut"> {
  /** The resting label, a verb for what happens, e.g. "Save changes". */
  label: string;
  /** Shown while the action runs, e.g. "Saving". */
  pendingLabel?: string;
  /** Shown once it worked, e.g. "Saved". */
  successLabel?: string;
  /** Shown when it failed, e.g. "Try again". */
  errorLabel?: string;
  /** A trailing icon at rest, e.g. <ArrowRight />. It leaves in the direction of the action and comes back from behind. */
  icon?: ReactNode;
  /** Runs on press, e.g. () => api.save(draft). Return a promise: the button shows pending until it settles, then
   *  success, or error if it rejects. Leave it out to drive `status` yourself. */
  onAction?: () => void | PromiseLike<unknown>;
  /** Called with the rejection when `onAction` fails, e.g. (error) => toast.error(String(error)). */
  onActionError?: (error: unknown) => void;
  /** Controlled status, e.g. from a mutation: isPending ? "pending" : isSuccess ? "success" : "idle". */
  status?: ActionButtonStatus;
  /** Starting status when uncontrolled. */
  defaultStatus?: ActionButtonStatus;
  /** Called when the status changes, including the return to idle after `resetAfter`. */
  onStatusChange?: (status: ActionButtonStatus) => void;
  /** Milliseconds a success or error stays before the button returns to idle; 0 keeps it. */
  resetAfter?: number;
  /** How the label changes: "morph" keeps shared letters ("Save" to "Saved"), "cascade" rolls letter by letter. */
  effect?: ActionSwapEffect;
}
```

### Types

```ts
/** Where the button is: resting, running its action, done, or failed. */
export type ActionButtonStatus = "idle" | "pending" | "success" | "error";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/action-button.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/actions/action-button` in the playground.
