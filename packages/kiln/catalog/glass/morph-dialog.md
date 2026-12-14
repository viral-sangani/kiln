# Morph dialog

Liquid Glass theme · Overlays · component · ported from beUI (MIT)

A modal whose content moves between views inside one panel that springs to each view's height, and can unfold from its centre.

```tsx
import { MorphDialog } from "@kiln/ui/glass";
```

Search words: multi-step modal, wizard dialog, morphing modal, view transition, unfold, sheet, flow in a dialog.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button, MorphDialog } from "@kiln/ui/glass";
import { Check } from "lucide-react";
import { useState } from "react";

/* Morph dialog: changing plan in three views inside one panel. */
const PLANS = [
  { id: "starter", name: "Starter", price: "Free", detail: "1 project, 2 GB of storage" },
  { id: "studio", name: "Studio", price: "$12 a month", detail: "Unlimited projects, 100 GB" },
  { id: "team", name: "Team", price: "$32 a month", detail: "Shared spaces, roles and audit log" },
];

export default function MorphDialogDemo() {
  const [plan, setPlan] = useState(PLANS[1]!);
  return (
    <MorphDialog trigger={<Button variant="secondary">Change plan</Button>} defaultView="plans">
      {({ view, setView, close }) =>
        view === "plans" ? (
          <div className="grid gap-3">
            <h2 className="pr-10 text-title-sm font-semibold leading-6 text-ink">Choose a plan</h2>
            <div className="grid gap-1.5">
              {PLANS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => {
                    setPlan(option);
                    setView("confirm");
                  }}
                  className="grid gap-0.5 rounded-control bg-tint px-3.5 py-3 text-left outline-none transition-colors hover:bg-ink/[0.08] focus-visible:ring-2 focus-visible:ring-signal"
                >
                  <span className="flex items-baseline justify-between gap-3 text-body font-medium text-ink">
                    {option.name}
                    <span className="text-label font-normal text-ink-muted">{option.price}</span>
                  </span>
                  <span className="text-label text-ink-muted">{option.detail}</span>
                </button>
              ))}
            </div>
          </div>
        ) : view === "confirm" ? (
          <div className="grid gap-4">
            <div className="grid gap-1">
              <h2 className="pr-10 text-title-sm font-semibold leading-6 text-ink">Switch to {plan.name}?</h2>
              <p className="text-body text-ink-muted">
                You’ll pay {plan.price.toLowerCase()} from your next invoice on 1 January. Your projects stay as they are.
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setView("plans")}>
                Back
              </Button>
              <Button onClick={() => setView("done")}>Switch plan</Button>
            </div>
          </div>
        ) : (
          <div className="grid justify-items-center gap-3 py-2 text-center">
            <span className="grid size-11 place-items-center rounded-full bg-positive-wash text-positive-ink">
              <Check aria-hidden size={20} />
            </span>
            <h2 className="text-title-sm font-semibold leading-6 text-ink">You’re on {plan.name}</h2>
            <p className="text-body text-ink-muted">We’ve emailed a receipt to the billing address.</p>
            <Button className="mt-1" onClick={close}>
              Done
            </Button>
          </div>
        )
      }
    </MorphDialog>
  );
}
```

## API

### MorphDialog

A modal whose content moves between views inside one panel, which springs to each view's height. It can unfold from its centre.

`MorphDialog(props: MorphDialogProps)`. Defaults: `defaultOpen = false`, `defaultView = "main"`.

```ts
export interface MorphDialogProps extends NativeDialog {
  /** The button that opens it, e.g. `<Button>Upgrade</Button>`. Leave it out and drive `open` yourself. */
  trigger?: ModalTrigger;
  /** The content. Pass a function to get `view`, `setView` and `close`, and return the current view. Start each view with a heading, which names the dialog, and leave room for the close button in its top corner (e.g. `pr-10`). */
  children?: ReactNode | ((api: MorphDialogApi) => ReactNode);
  /** The view on show (controlled), e.g. "confirm". */
  view?: string;
  /** The first view, which each opening starts from (uncontrolled), e.g. "plans". */
  defaultView?: string;
  /** Called with the new view when `setView` moves. */
  onViewChange?: (view: string) => void;
  /** Center sits in the middle of the screen; Bottom rests near the bottom edge, like a sheet. */
  placement?: "center" | "bottom";
  /** Unfold reveals the panel from its centre; Rise lifts it in, like Dialog. Reduced motion fades either way. */
  entrance?: "unfold" | "rise";
  /** Panel width: sm 384 px, md 448 px, lg 640 px, never wider than the screen minus 32 px. */
  size?: MorphDialogSize;
  /** Controlled open state, e.g. to open it from a menu item. */
  open?: boolean;
  /** Open on first render, uncontrolled. */
  defaultOpen?: boolean;
  /** Called with false when Escape, the backdrop, the close button or `close` closes it, and with true when the trigger opens it. */
  onOpenChange?: (open: boolean) => void;
  /** Where focus lands when it opens. Defaults to the first control in the view. */
  initialFocus?: RefObject<HTMLElement | null>;
  /** Escape closes it. */
  dismissOnEscape?: boolean;
  /** A press on the dimmed page around the panel closes it. */
  dismissOnBackdrop?: boolean;
  /** The round close button in the top corner. */
  showClose?: boolean;
  /** Names the close button, e.g. "Close". */
  closeLabel?: string;
  /** The <dialog> element (a full-viewport box). Other props, such as `aria-label` and `data-*`, go on it too. */
  ref?: Ref<HTMLDialogElement>;
  /** Classes for the panel. */
  className?: string;
}
```

### Types

```ts
export type MorphDialogSize = "sm" | "md" | "lg";

export interface MorphDialogApi {
  /** The view on show, e.g. "plans". */
  view: string;
  /** Moves to another view; the panel springs to its height and focus follows. */
  setView: (view: string) => void;
  /** Closes the dialog; focus goes back to whatever opened it. */
  close: () => void;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/overlays/morph-dialog.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/overlays/morph-dialog` in the playground.
