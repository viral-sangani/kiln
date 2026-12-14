# Dialog

Liquid Glass theme · Overlays · component · ported from Arc (MIT)

A modal window with a title, a scrolling body and footer actions, for a focused task such as a short form.

```tsx
import { Dialog } from "@kiln/ui/glass";
```

Search words: modal, dialog, popup window, lightbox, form dialog, radix dialog, showModal.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button, Popover } from "@kiln/ui/glass";
import { useState } from "react";
import { Dialog } from "@kiln/ui/glass";
import { Input, RadioGroup } from "@kiln/ui/glass";
import { UserPlus } from "lucide-react";
import { useRef } from "react";

/* Dialog: invite people to a workspace. The email field takes focus, a Popover inside sets the link expiry, and Send
   closes the dialog through the footer's `close`. */
const INVITE_ROLES = [
  { value: "member", label: "Member", description: "Creates and edits projects." },
  { value: "viewer", label: "Viewer", description: "Comments, but can't edit." },
  { value: "admin", label: "Admin", description: "Also manages billing and people." },
];

const INVITE_EXPIRY = [
  { id: "1d", label: "1 day" },
  { id: "7d", label: "7 days" },
  { id: "30d", label: "30 days" },
];

export default function DialogDemo() {
  const [emails, setEmails] = useState("");
  const [role, setRole] = useState("member");
  const [expiry, setExpiry] = useState(INVITE_EXPIRY[1]!);
  const [sent, setSent] = useState("");
  const emailField = useRef<HTMLInputElement>(null);
  const count = emails.split(",").filter((e) => e.trim()).length;
  return (
    <div className="flex flex-col items-center gap-3">
      <Dialog
        trigger={<Button leadingIcon={<UserPlus />}>Invite people</Button>}
        title="Invite people"
        description="They get an email with a link to join the Northwind workspace."
        initialFocus={emailField}
        footer={({ close }) => (
          <>
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button
              disabled={count === 0}
              onClick={() => {
                setSent(`Sent ${count} ${count === 1 ? "invite" : "invites"} as ${role}, valid for ${expiry.label}.`);
                setEmails("");
                close();
              }}
            >
              Send invites
            </Button>
          </>
        )}
      >
        <div className="flex flex-col gap-5">
          <Input ref={emailField} label="Email addresses" placeholder="name@company.com" hint="Separate addresses with commas." value={emails} onValueChange={setEmails} />
          <RadioGroup label="Role" options={INVITE_ROLES} value={role} onValueChange={setRole} />
          <div className="flex items-center justify-between gap-3 rounded-control bg-inset py-2 pl-3 pr-2">
            <p className="text-label text-ink-muted">Invite links expire after {expiry.label}.</p>
            <Popover portal align="end" width={220} padding="sm" title="Link expiry" trigger={<Button size="xs" variant="ghost">Change</Button>}>
              {({ close }) => (
                <ul className="flex flex-col gap-0.5">
                  {INVITE_EXPIRY.map((option) => (
                    <li key={option.id}>
                      <button
                        type="button"
                        aria-current={option.id === expiry.id || undefined}
                        onClick={() => {
                          setExpiry(option);
                          close();
                        }}
                        className="flex h-9 w-full items-center rounded-control-sm px-2.5 text-left text-body text-ink outline-none transition-colors hover:bg-tint focus-visible:ring-2 focus-visible:ring-signal aria-[current]:font-medium"
                      >
                        {option.label}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Popover>
          </div>
        </div>
      </Dialog>
      <p aria-live="polite" className="text-center text-label text-ink-muted">
        {sent || "No invites sent yet."}
      </p>
    </div>
  );
}
```

## API

### Dialog

`Dialog(props: DialogProps)`. Defaults: `size = "md"`, `defaultOpen = false`, `dismissOnEscape = true`, `dismissOnBackdrop = true`, `showClose = true`, `closeLabel = "Close"`, `role = "dialog"`, `className = ""`.

```ts
export interface DialogProps extends NativeDialog {
  /** The button that opens it, e.g. `<Button>Edit profile</Button>`. Leave it out and drive `open` yourself. */
  trigger?: ModalTrigger;
  /** The heading, which also names the dialog, e.g. "Edit profile". */
  title: ReactNode;
  /** A sentence under the title that screen readers announce with it, e.g. "Changes show on your public page." */
  description?: ReactNode;
  /** The body. It scrolls when it is taller than the screen while the header and footer stay put. Pass a function to get `close`. */
  children?: ReactNode | ((api: DialogApi) => ReactNode);
  /** Actions along the bottom, right-aligned (stacked on phones), e.g. Cancel and Save buttons. Pass a function to get `close`. */
  footer?: ReactNode | ((api: DialogApi) => ReactNode);
  /** Panel width: sm 384 px, md 448 px, lg 640 px, never wider than the screen minus 32 px. */
  size?: DialogSize;
  /** Controlled open state, e.g. to open it from a menu item. */
  open?: boolean;
  /** Open on first render, uncontrolled. */
  defaultOpen?: boolean;
  /** Called with false when Escape, the backdrop, the close button or `close` closes it, and with true when the trigger opens it. */
  onOpenChange?: (open: boolean) => void;
  /** Where focus lands when it opens, e.g. the first field. Defaults to the first control in the body, then the footer. */
  initialFocus?: RefObject<HTMLElement | null>;
  /** Escape closes it. Turn it off while a step must not be lost by accident. */
  dismissOnEscape?: boolean;
  /** A press on the dimmed page around the panel closes it. */
  dismissOnBackdrop?: boolean;
  /** The round close button in the top corner. */
  showClose?: boolean;
  /** Names the close button, e.g. "Close" or a translation. */
  closeLabel?: string;
  /** "alertdialog" for a confirmation that interrupts the task; Alert dialog sets it for you. */
  role?: "dialog" | "alertdialog";
  /** The <dialog> element (a full-viewport box). Other props, such as `aria-*` and `data-*`, go on it too. */
  ref?: Ref<HTMLDialogElement>;
  /** Classes for the panel. */
  className?: string;
}
```

### Types

```ts
export type DialogSize = "sm" | "md" | "lg";

export interface DialogApi {
  /** Closes the dialog; focus goes back to whatever opened it. */
  close: () => void;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/overlays/dialog.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/overlays/dialog` in the playground.
