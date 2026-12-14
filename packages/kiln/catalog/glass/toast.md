# Toast

Liquid Glass theme · Feedback · component · ported from Arc (MIT)

Short, non-blocking messages about what just happened, stacked in a corner, with an action such as Undo and a promise mode for work in progress.

```tsx
import { Toaster, toast } from "@kiln/ui/glass";
```

Search words: toast, snackbar, notification, sonner, flash message, growl, undo, toaster.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button } from "@kiln/ui/glass";
import { useState } from "react";
import { Toaster, toast } from "@kiln/ui/glass";

/** The card most of these demos sit on, the way they would in an app. */
const card = "w-full rounded-panel bg-panel shadow-resting";

const panel = `${card} p-4`;

// ─── Toast ──────────────────────────────────────────────────────────────────────────────────────
const DRAFT_TITLES = ["Q3 planning notes", "Hiring plan, design team", "Offsite agenda"];

/** A pretend export that takes a couple of seconds, then hands back the file it made. */
const exportContacts = () => new Promise<string>((resolve) => window.setTimeout(() => resolve("contacts-2026-12-10.csv"), 1800));

export default function ToastDemo() {
  const [archived, setArchived] = useState(0);
  const archive = () => {
    const title = DRAFT_TITLES[archived % DRAFT_TITLES.length];
    setArchived((n) => n + 1);
    // Undo turns the same toast into its result instead of stacking a second one.
    toast(`“${title}” archived`, {
      description: "Find it under Archive for 30 days.",
      action: { label: "Undo", onClick: (id) => toast.success("Draft restored", { id, description: `“${title}” is back in Drafts.` }) },
    });
  };
  return (
    <div className={`${panel} flex flex-col gap-4`}>
      <div className="flex flex-col gap-1">
        <p className="text-body font-medium leading-5 text-ink">Workspace actions</p>
        <p className="text-label leading-5 text-ink-muted">Each button reports back with a toast. Hover the stack to fan it out, swipe one away, or press F8.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" onClick={() => toast.success("Profile saved", { description: "Your new display name is live." })}>
          Save profile
        </Button>
        <Button size="sm" variant="secondary" onClick={archive}>
          Archive draft
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() =>
            toast.promise(exportContacts, {
              loading: { title: "Exporting contacts", description: "1,284 rows" },
              success: (file) => ({ title: "Export ready", description: `${file} is in your downloads.` }),
              error: "Export failed",
            })
          }
        >
          Export contacts
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() =>
            toast.error("Payment failed", {
              description: "The card ending 0119 was declined.",
              action: { label: "Update card", onClick: () => toast.info("Opening billing settings") },
            })
          }
        >
          Charge card
        </Button>
      </div>
      {/* Mount one Toaster near the root of the app; toast() works from anywhere after that. */}
      <Toaster position="bottom-right" />
    </div>
  );
}
```

## API

### Toaster

The region toasts appear in. Mount it once near the root of the app, then call `toast()` from anywhere. One that
unmounts and mounts again, in a layout a route change replaces, carries on where it stopped: toasts still showing keep
their place and the time they had left, and nothing is read out twice. New toasts rise from the edge and older ones
tuck behind; hovering or focusing the stack fans it out. Timers pause while the stack is open, while a toast is
dragged and while the window is in the background. Swipe toward the edge, press the close button or press Escape on a
focused toast to close it; F8 moves focus to the toasts.

`Toaster(props: ToasterProps)`. Defaults: `position = "bottom-right"`, `visibleToasts = 3`, `duration = 5000`, `hotkey = "F8"`, `closeButton = true`, `label = "Notifications"`, `className = ""`.

```ts
export interface ToasterProps extends Omit<ComponentProps<"section">, "children" | "popover"> {
  /** Where the stack sits (default bottom-right). On phones it spans the width at that edge. */
  position?: ToastPosition;
  /** How many toasts show at once (default 3). Older ones wait behind and return as the front ones close. */
  visibleToasts?: number;
  /** Base lifetime in milliseconds (default 5000). Warnings and errors stay 1.6 times longer; loading toasts wait for an update. */
  duration?: number;
  /** The key that moves focus to the toasts (default "F8", as in Radix and Sonner); false turns it off. */
  hotkey?: string | false;
  /** Shows a close button on each toast (default true). */
  closeButton?: boolean;
  /** Accessible name of the region (default "Notifications"); the hotkey is added in brackets. */
  label?: string;
}
```

### Also exported

```ts
/** Shows toasts from anywhere: `toast("Saved")`, `toast.success(...)`, `toast.promise(...)`. Mount one `<Toaster />` to see them. */
const toast: ToastFunction
```

### Types

```ts
export type ToastTone = "neutral" | "accent" | "success" | "warning" | "danger";

export type ToastPosition = "top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right";

export interface ToastAction {
  /** The button's text, e.g. "Undo". */
  label: string;
  /** Runs the action. The toast closes afterwards, unless the handler updates it (pass its id back to `toast`), so an Undo can turn into its result. */
  onClick: (id: string) => void;
}

export interface ToastOptions {
  /** Reuse an id to update a toast in place instead of stacking a new one, e.g. the id `toast.loading` returned. */
  id?: string;
  /** The main line, e.g. "Invoice sent". */
  title: string;
  /** A second line in muted text, e.g. "Acme Corp will get it in a minute." */
  description?: string;
  /** Neutral (default), accent for information, success, warning or danger. Sets the icon and how it is announced. */
  tone?: ToastTone;
  /** Shows a spinner and keeps the toast until it is updated or dismissed. */
  loading?: boolean;
  /** Replaces the tone's icon, e.g. `<Archive />`. */
  icon?: ReactNode;
  /** One button beside the copy: `{ label: "Undo", onClick: restore }`. */
  action?: ToastAction;
  /** Milliseconds before it closes itself. Defaults to the Toaster's `duration` (warnings and errors stay 1.6 times longer); Infinity keeps it. */
  duration?: number;
  /** False hides the close button and turns off swipe and Escape, for a toast that must be answered by its action. */
  dismissible?: boolean;
  /** Called with the id once the toast closes, by the timer, a swipe, a button or `toast.dismiss`. */
  onDismiss?: (id: string) => void;
}

/** Options for the tone helpers: everything but the title and tone. */
export type ToastMessageOptions = Omit<ToastOptions, "title" | "tone">;

/** What a promise toast says at each stage: a title, full options, or a function of the result or error. */
export type ToastPromiseMessage<V> = string | Omit<ToastOptions, "id" | "loading"> | ((value: V) => string | Omit<ToastOptions, "id" | "loading">);

export interface ToastPromiseMessages<T> {
  /** While it runs, e.g. "Uploading 3 files". */
  loading: string | Omit<ToastOptions, "id" | "loading" | "tone">;
  /** Once it resolves, e.g. `(files) => `${files.length} files uploaded``. */
  success: ToastPromiseMessage<T>;
  /** If it rejects, e.g. `(error) => error.message`. */
  error: ToastPromiseMessage<unknown>;
}

export interface ToastFunction {
  /** Shows a toast and returns its id: `toast("Link copied")` or `toast({ title, description, action })`. */
  (title: string, options?: Omit<ToastOptions, "title">): string;
  (options: ToastOptions): string;
  /** A green check: `toast.success("Changes saved")`. */
  success: (title: string, options?: ToastMessageOptions) => string;
  /** A red cross, announced at once: `toast.error("Payment failed", { description: "The card was declined." })`. */
  error: (title: string, options?: ToastMessageOptions) => string;
  /** An amber warning, announced at once: `toast.warning("Storage almost full")`. */
  warning: (title: string, options?: ToastMessageOptions) => string;
  /** An accent info icon: `toast.info("New version available")`. */
  info: (title: string, options?: ToastMessageOptions) => string;
  /** A spinner that stays until you update the toast by its id: `const id = toast.loading("Exporting")`. */
  loading: (title: string, options?: ToastMessageOptions) => string;
  /** Loading, then success or error as the promise settles. Returns the toast's id; it never rethrows. */
  promise: <T>(promise: Promise<T> | (() => Promise<T>), messages: ToastPromiseMessages<T>) => string;
  /** Closes one toast, or every toast without an id. */
  dismiss: (id?: string) => void;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/feedback/toast.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/feedback/toast` in the playground.
