# Toast

Liquid Glass theme · Feedback · primitive · ported from Arc (MIT)

Short, non-blocking messages about what just happened, stacked in a corner, with an action such as Undo and a promise mode for work in progress.

```tsx
import { Toaster, toast } from "@kilnui/react/glass";
```

Search words: toast, snackbar, notification, sonner, flash message, growl, undo, toaster.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button, Toaster, toast } from "@kilnui/react/glass";
import { useState } from "react";

/* Toast: the bakery's shop admin, where each action reports back. */
const LOAVES = ["Dark rye", "Spelt and seeds", "Cinnamon knots"];

/** Stands in for building the baking list on the server: takes a moment, then hands back the file it made. */
const bakingList = () => new Promise<string>((resolve) => window.setTimeout(() => resolve("baking-list-saturday.pdf"), 1800));

export default function ToastDemo() {
  const [removed, setRemoved] = useState(0);
  const remove = () => {
    const loaf = LOAVES[removed % LOAVES.length];
    setRemoved((n) => n + 1);
    // Undo turns the same toast into its result instead of stacking a second one.
    toast(`${loaf} taken off this week`, {
      description: "Customers can't order it until you add it back.",
      action: { label: "Undo", onClick: (id) => toast.success(`${loaf} is back`, { id, description: "It shows in the shop again." }) },
    });
  };
  return (
    <>
      <div className="flex w-full flex-col gap-4 rounded-panel bg-panel p-4 shadow-resting">
        <div className="flex flex-col gap-1">
          <p className="text-body font-medium leading-5 text-ink">This week's bread</p>
          <p className="text-label leading-5 text-ink-muted">Each button reports back with a toast. Hover the stack to fan it out, swipe one away, or press F8.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => toast.success("Prices saved", { description: "The shop shows them from now on." })}>
            Save prices
          </Button>
          <Button size="sm" variant="secondary" onClick={remove}>
            Take a loaf off
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              toast.promise(bakingList, {
                loading: { title: "Making the baking list", description: "41 orders, 63 loaves" },
                success: (file) => ({ title: "Baking list ready", description: `${file} is in your downloads.` }),
                error: "The baking list couldn't be made",
              })
            }
          >
            Print baking list
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              toast.error("Joe's payment failed", {
                description: "His card was declined. We can email him a link to pay.",
                action: { label: "Email Joe", onClick: () => toast.info("Payment link sent to Joe") },
              })
            }
          >
            Take weekly payments
          </Button>
        </div>
      </div>
      {/* Mount one Toaster near the root of the app; toast() works from anywhere after that. */}
      <Toaster position="bottom-right" />
    </>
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

`Toaster(props: ToasterProps)`. Defaults: `position = "bottom-right"`, `visibleToasts = 3`, `duration = 5000`, `hotkey = "F8"`, `closeButton = true`, `className = ""`.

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
  /** Replace any built-in word, e.g. for another language: `{ region: "Benachrichtigungen", dismiss: "Schließen" }`. */
  labels?: Partial<ToasterLabels>;
}
```

### Also exported

```ts
/** Every word the Toaster shows or reads out. `{hotkey}` is filled in. */
const toasterLabels = {
  /** The region's name. */
  region: "Notifications",
  /** Added to the region's name while the hotkey is on. */
  regionHotkey: "{region} ({hotkey})",
  /** The close button on each toast. */
  dismiss: "Dismiss notification",
  /** Read before the title of a loading toast. */
  loading: "In progress",
  /** Read before the title, by tone. */
  neutral: "Notice",
  accent: "Info",
  success: "Success",
  warning: "Warning",
  danger: "Error",
}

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
  /** The main line, e.g. "Order placed". */
  title: string;
  /** A second line in muted text, e.g. "We'll email you when it's out of the oven." */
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

export type ToasterLabels = typeof toasterLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/feedback/toast. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/feedback/toast.tsx`.
