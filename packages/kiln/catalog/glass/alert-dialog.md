# Alert dialog

Liquid Glass theme · Overlays · component · original Kiln work

A confirmation that interrupts before a destructive or important action, with a spinner while it runs.

```tsx
import { AlertDialog } from "@kiln/ui/glass";
```

Search words: confirm dialog, are you sure, destructive confirmation, delete confirmation, alertdialog, confirm modal.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button } from "@kiln/ui/glass";
import { useState } from "react";
import { AlertDialog } from "@kiln/ui/glass";
import { Badge } from "@kiln/ui/glass";
import { LogOut, Monitor, Smartphone } from "lucide-react";

/* Alert dialog: sign out of every other device. Confirming waits on the request, with a spinner on the button. */
const SESSIONS = [
  { id: "mac", device: "MacBook Pro", where: "Lisbon · This device", current: true },
  { id: "phone", device: "iPhone 16", where: "Lisbon · 2 hours ago", current: false },
  { id: "pc", device: "Windows PC", where: "Porto · 3 days ago", current: false },
];

export default function AlertDialogDemo() {
  const [sessions, setSessions] = useState(SESSIONS);
  const others = sessions.filter((s) => !s.current).length;
  return (
    <div className="w-full max-w-sm rounded-panel bg-panel p-4 shadow-resting">
      <ul className="flex flex-col gap-3">
        {sessions.map((s) => (
          <li key={s.id} className="flex items-center gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-tint text-ink-muted [&_svg]:size-4">{s.id === "phone" ? <Smartphone /> : <Monitor />}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-body font-medium text-ink">{s.device}</p>
              <p className="truncate text-label text-ink-muted">{s.where}</p>
            </div>
            {s.current && <Badge tone="success" size="sm">Active</Badge>}
          </li>
        ))}
      </ul>
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-line-soft pt-4">
        <p aria-live="polite" className="text-label text-ink-muted">
          {others ? `${others} other ${others === 1 ? "device" : "devices"}` : "Signed out everywhere else."}
        </p>
        <AlertDialog
          trigger={
            <Button size="sm" variant="secondary" leadingIcon={<LogOut />}>
              Sign out others
            </Button>
          }
          tone="danger"
          title="Sign out of other devices?"
          description="You stay signed in here. Everywhere else needs your password again."
          confirmLabel="Sign out"
          cancelLabel="Stay signed in"
          onConfirm={() =>
            new Promise<void>((resolve) =>
              setTimeout(() => {
                setSessions((all) => all.filter((s) => s.current));
                resolve();
              }, 1200),
            )
          }
        />
      </div>
    </div>
  );
}
```

## API

### AlertDialog

`AlertDialog(props: AlertDialogProps)`. Defaults: `confirmLabel = "Confirm"`, `cancelLabel = "Cancel"`, `tone = "neutral"`, `defaultOpen = false`, `className = ""`.

```ts
/** Other props, such as `id`, `data-*` and handlers, go on the <dialog> element, as on Dialog. */
export interface AlertDialogProps extends NativeDialog {
  /** The button that opens it, e.g. `<Button variant="destructive">Delete collection</Button>`. Leave it out and drive `open` yourself. */
  trigger?: ModalTrigger;
  /** The question, which also names the dialog, e.g. "Delete this project?". */
  title: ReactNode;
  /** What happens if they go ahead, e.g. "Its 12 deploys and 3 domains are removed. This can't be undone." */
  description?: ReactNode;
  /** Extra detail between the text and the buttons, e.g. a list of what gets removed. */
  children?: ReactNode;
  /** The confirm button's label, e.g. "Delete project". Name the action; avoid "OK". */
  confirmLabel?: string;
  /** The cancel button's label, e.g. "Keep project". */
  cancelLabel?: string;
  /** Danger turns the confirm button red, for actions that delete or can't be undone. */
  tone?: AlertDialogTone;
  /** Runs on confirm. Return a promise to show a spinner on the button until it settles: it closes when the promise
   *  resolves and stays open when it rejects, so you can say what went wrong. */
  onConfirm?: () => void | Promise<unknown>;
  /** Runs when they back out: the cancel button or Escape. */
  onCancel?: () => void;
  /** Controlled open state. */
  open?: boolean;
  /** Open on first render, uncontrolled. */
  defaultOpen?: boolean;
  /** Called with false when it closes (confirmed or cancelled), and with true when the trigger opens it. */
  onOpenChange?: (open: boolean) => void;
  /** The <dialog> element (a full-viewport box). */
  ref?: Ref<HTMLDialogElement>;
  /** Classes for the panel. */
  className?: string;
}
```

### Types

```ts
export type AlertDialogTone = "neutral" | "danger";
```

Live demo: https://kiln.sidemaxx.ing/glass/overlays/alert-dialog. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/overlays/alert-dialog.tsx`.
