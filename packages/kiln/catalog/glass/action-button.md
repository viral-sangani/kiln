# Action button

Liquid Glass theme · Actions · primitive · ported from Arc (MIT)

Runs one async task, like Save or Publish, and reports it in place: working, then done or failed, then back to rest.

```tsx
import { ActionButton } from "@kilnui/react/glass";
```

Search words: async button, stateful button, submit button, save button, loading state, success state, status button, mutation button.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { ActionButton } from "@kilnui/react/glass";
import { BookmarkPlus, Link2 } from "lucide-react";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export default function ActionButtonDemo() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <div className="flex items-center justify-between gap-3 rounded-panel bg-panel p-4 shadow-resting">
        <div className="min-w-0">
          <p className="text-body font-medium text-ink">Charred leeks with romesco</p>
          <p className="text-caption text-ink-muted">Saves to Sunday lunches</p>
        </div>
        <ActionButton size="sm" label="Save" pendingLabel="Saving" successLabel="Saved" icon={<BookmarkPlus />} onAction={() => wait(1000)} />
      </div>
      {/* A rejected promise shows the error label, then the button is ready to try again. */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-panel bg-panel p-4 shadow-resting">
        <div className="min-w-0 max-w-full flex-[1_0_12rem]">
          <p className="wrap-anywhere font-mono text-caption text-ink">bakery.example/rye-sourdough</p>
          <p className="text-caption text-ink-muted">This site blocks importing</p>
        </div>
        <ActionButton
          size="sm"
          variant="secondary"
          label="Import"
          pendingLabel="Importing"
          successLabel="Imported"
          errorLabel="Couldn’t import"
          icon={<Link2 />}
          effect="cascade"
          onAction={() => wait(1100).then(() => Promise.reject(new Error("Blocked by the site")))}
        />
      </div>
    </div>
  );
}
```

## API

### ActionButton

A button that runs an action and answers in place: its label morphs to "Saving" with a spinner, then "Saved" with a
tick that draws itself (or "Try again" if it failed), and it returns to rest on its own. The label keeps the width of
the longest of its words, so nothing around it jumps. Pass `onAction` and it drives itself, or control `status`.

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

Live demo: https://kiln.sidemaxx.ing/glass/actions/action-button. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/action-button.tsx`.
