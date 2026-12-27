# Dialog

Liquid Glass theme · Overlays · component · ported from Arc (MIT)

A modal window with a title, a scrolling body and footer actions, for a focused task such as a short form or a few steps in one panel.

```tsx
import { Dialog } from "@kilnui/react/glass";
```

Search words: modal, dialog, popup window, form dialog, radix dialog, showModal, multi-step modal, wizard, morph dialog.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button, Dialog, Input, RadioGroup } from "@kilnui/react/glass";
import { Check, Printer } from "lucide-react";
import { useRef, useState } from "react";

/* Dialog: ordering a print of a photograph from the archive, in three views inside one panel. The title and footer
   follow the view, the panel springs to each view's height, and focus moves to the new view's first control. */
const SIZES = [
  { value: "a4", label: "A4, 21 × 30 cm", description: "Archival paper, unframed. £28." },
  { value: "a3", label: "A3, 30 × 42 cm", description: "Archival paper, unframed. £45." },
  { value: "a2", label: "A2, 42 × 59 cm", description: "Printed to order from the full-size scan. £80." },
];

export default function DialogDemo() {
  const [size, setSize] = useState("a3");
  const [email, setEmail] = useState("");
  const [ordered, setOrdered] = useState("");
  const emailField = useRef<HTMLInputElement>(null);
  const chosen = SIZES.find((s) => s.value === size)!;
  return (
    <div className="flex flex-col items-center gap-3">
      <Dialog
        trigger={
          <Button variant="secondary" leadingIcon={<Printer />}>
            Order a print
          </Button>
        }
        defaultView="size"
        title={({ view }) => (view === "size" ? "Order a print" : view === "confirm" ? "Check your order" : "Order placed")}
        description="Harbour at dawn, plate 1912-041"
        size="sm"
        initialFocus={emailField}
        footer={({ view, setView, close }) =>
          view === "size" ? (
            <>
              <Button variant="secondary" onClick={close}>
                Cancel
              </Button>
              <Button disabled={!email.includes("@")} onClick={() => setView("confirm")}>
                Continue
              </Button>
            </>
          ) : view === "confirm" ? (
            <>
              <Button variant="secondary" onClick={() => setView("size")}>
                Back
              </Button>
              <Button
                onClick={() => {
                  setOrdered(`${chosen.label.split(",")[0]} print ordered. A receipt went to ${email}.`);
                  setView("done");
                }}
              >
                Place order
              </Button>
            </>
          ) : (
            <Button onClick={close}>Done</Button>
          )
        }
      >
        {({ view }) =>
          view === "size" ? (
            <div className="flex flex-col gap-5">
              <RadioGroup label="Size" options={SIZES} value={size} onValueChange={setSize} />
              <Input ref={emailField} type="email" label="Email for the receipt" placeholder="you@example.com" value={email} onValueChange={setEmail} />
            </div>
          ) : view === "confirm" ? (
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-control bg-inset p-4 text-body">
              <dt className="text-ink-muted">Print</dt>
              <dd className="text-ink">{chosen.label}</dd>
              <dt className="text-ink-muted">Paper</dt>
              <dd className="text-ink">Hahnemühle Photo Rag, 308 gsm</dd>
              <dt className="text-ink-muted">Receipt</dt>
              <dd className="truncate text-ink">{email}</dd>
            </dl>
          ) : (
            <div className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-positive-wash text-positive-ink">
                <Check aria-hidden size={18} />
              </span>
              <p className="text-body text-ink-muted">Prints leave the studio in about ten working days. We&apos;ll email you when yours is on its way.</p>
            </div>
          )
        }
      </Dialog>
      <p aria-live="polite" className="text-center text-label text-ink-muted">
        {ordered || "No prints ordered yet."}
      </p>
    </div>
  );
}
```

## API

### Dialog

`Dialog(props: DialogProps)`. Defaults: `size = "md"`, `defaultOpen = false`, `defaultView = "main"`, `entrance = "rise"`, `dismissOnEscape = true`, `dismissOnBackdrop = true`, `showClose = true`, `role = "dialog"`, `className = ""`.

```ts
export interface DialogProps extends NativeDialog {
  /** The button that opens it, e.g. `<Button>Edit profile</Button>`. Leave it out and drive `open` yourself. */
  trigger?: ModalTrigger;
  /** The heading, which also names the dialog, e.g. "Edit profile". Pass a function to title each view. */
  title: ReactNode | ((api: DialogApi) => ReactNode);
  /** A sentence under the title that screen readers announce with it, e.g. "Changes show on your public page." */
  description?: ReactNode;
  /** The body. It scrolls when it is taller than the screen while the header and footer stay put. Pass a function to
   *  get `close`, or `view` and `setView` for a flow of several steps in one dialog. */
  children?: ReactNode | ((api: DialogApi) => ReactNode);
  /** Actions along the bottom, at the end (stacked on phones), e.g. Cancel and Save buttons. Pass a function to get `close` or the view. */
  footer?: ReactNode | ((api: DialogApi) => ReactNode);
  /** The view on show (controlled), e.g. "confirm". */
  view?: string;
  /** The first view, which each opening starts from (uncontrolled), e.g. "plans". */
  defaultView?: string;
  /** Called with the new view when `setView` moves. */
  onViewChange?: (view: string) => void;
  /** How it opens: "rise" lifts the panel in; "unfold" reveals it from its centre. Reduced motion fades either way. */
  entrance?: DialogEntrance;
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
  /** The words it writes itself, e.g. { close: "Fermer" }. */
  labels?: Partial<DialogLabels>;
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

/** The words Dialog writes itself. */
export interface DialogLabels {
  /** Names the close button. */
  close: string;
}

/** How it opens: "rise" lifts and scales the panel in; "unfold" reveals it from its centre. */
export type DialogEntrance = "rise" | "unfold";

export interface DialogApi {
  /** Closes the dialog; focus goes back to whatever opened it. */
  close: () => void;
  /** The view on show, e.g. "plans". */
  view: string;
  /** Moves to another view: the body cross-fades, the panel springs to its height, and focus follows. */
  setView: (view: string) => void;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/overlays/dialog. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/overlays/dialog.tsx`.
