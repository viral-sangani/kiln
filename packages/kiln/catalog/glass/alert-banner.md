# Alert banner

Liquid Glass theme · Feedback · component · ported from UI Stacks (MIT)

A full-width notice that can carry an action, switch tone as things resolve, and fold away when dismissed.

```tsx
import { AlertBanner } from "@kiln/ui/glass";
```

Search words: alert, banner, notice, callout, warning, announcement bar, system message.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { AlertBanner, Button } from "@kiln/ui/glass";
import { useState } from "react";

// ─── Alert banner ───────────────────────────────────────────────────────────────────────────────
export default function AlertBannerDemo() {
  const [open, setOpen] = useState(true);
  const [updated, setUpdated] = useState(false);
  return (
    <div className="flex w-full flex-col gap-3">
      <AlertBanner variant="info" title="Maintenance on Sunday, 02:00 to 03:00 UTC">
        Exports pause during the window. Scheduled invoices still go out on time.
      </AlertBanner>
      <AlertBanner
        variant={updated ? "success" : "danger"}
        title={updated ? "Card updated" : "Payment failed"}
        action={updated ? undefined : { label: "Update card", onClick: () => setUpdated(true) }}
        dismissible
        dismissLabel="Dismiss billing alert"
        open={open}
        onOpenChange={setOpen}
      >
        {updated
          ? "The card ending 0193 will be charged $48.00 on Dec 14."
          : "The card ending 4821 was declined. Update it by Dec 14 to keep your Pro plan."}
      </AlertBanner>
      {(!open || updated) && (
        <div className="flex justify-center">
          <Button
            size="xs"
            variant="ghost"
            onClick={() => {
              setUpdated(false);
              setOpen(true);
            }}
          >
            Reset billing alert
          </Button>
        </div>
      )}
    </div>
  );
}
```

## API

### AlertBanner

`AlertBanner(props: AlertBannerProps)`. Defaults: `variant = "info"`, `dismissible = false`, `dismissLabel = "Dismiss"`, `defaultOpen = true`, `className = ""`.

```ts
export interface AlertBannerProps {
  /** Info and success are polite status messages; warning and danger are announced at once (role alert). */
  variant?: AlertBannerVariant;
  title: ReactNode;
  /** One or two lines under the title. */
  children?: ReactNode;
  /** Replaces the variant's icon; `false` hides it. */
  icon?: ReactNode | false;
  /** A small white pill: “Update card”, “View report”. */
  action?: AlertBannerAction;
  /** Shows the close button. The banner folds its height away when closed. */
  dismissible?: boolean;
  /** Accessible name of the close button. */
  dismissLabel?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
}
```

### Types

```ts
export type AlertBannerVariant = "info" | "success" | "warning" | "danger";

export interface AlertBannerAction {
  label: string;
  onClick?: () => void;
  /** Renders the action as a link. */
  href?: string;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/feedback/alert-banner.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/feedback/alert-banner` in the playground.
