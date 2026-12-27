# Alert banner

Liquid Glass theme · Feedback · component · based on UI Stacks (MIT)

A full-width notice that can carry an action, switch tone as things resolve, and fold away when dismissed.

```tsx
import { AlertBanner } from "@kilnui/react/glass";
```

Search words: alert, banner, notice, callout, warning, announcement bar, system message.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { AlertBanner, Button } from "@kilnui/react/glass";
import { useState } from "react";

export default function AlertBannerDemo() {
  const [open, setOpen] = useState(true);
  const [updated, setUpdated] = useState(false);
  return (
    <div className="flex w-full flex-col gap-3">
      <AlertBanner variant="info" title="Collection starts at 9:00 this Saturday">
        The village market is on Mill Lane until 9, so we open an hour later. Orders close at the usual time.
      </AlertBanner>
      <AlertBanner
        variant={updated ? "success" : "danger"}
        title={updated ? "Card updated" : "Your weekly order wasn't paid"}
        action={updated ? undefined : { label: "Update card", onClick: () => setUpdated(true) }}
        dismissible
        dismissLabel="Dismiss payment alert"
        open={open}
        onOpenChange={setOpen}
      >
        {updated
          ? "Your dark rye is paid and will be ready on Saturday."
          : "The card ending 4821 was declined. Update it by Friday at 6 pm to keep Saturday's loaf."}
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
            Show the payment alert again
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
export interface AlertBannerProps extends NativeDiv {
  /** Info and success are polite status messages; warning and danger are announced at once (role alert). */
  variant?: AlertBannerVariant;
  /** The message, one short sentence. */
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
  /** Shown or closed, when you control it. */
  open?: boolean;
  /** Shown at first, when the banner controls itself. Default true. */
  defaultOpen?: boolean;
  /** Called with false when someone closes the banner. */
  onOpenChange?: (open: boolean) => void;
}
```

### Types

```ts
export type AlertBannerVariant = "info" | "success" | "warning" | "danger";

export interface AlertBannerAction {
  /** The button's words. */
  label: string;
  /** Runs on click. */
  onClick?: () => void;
  /** Renders the action as a link. */
  href?: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/feedback/alert-banner. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/feedback/alert-banner.tsx`.
