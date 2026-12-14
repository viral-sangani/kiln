# Slide to confirm

Liquid Glass theme · Actions · component · ported from beUI (MIT)

A track with a handle to drag to the end, for an action that should take a deliberate gesture, like paying.

```tsx
import { SlideToConfirm } from "@kiln/ui/glass";
```

Search words: slide to unlock, swipe button, swipe to confirm, drag to pay, slider button, gesture confirm.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { SlideToConfirm } from "@kiln/ui/glass";
import { useState } from "react";

export default function SlideToConfirmDemo() {
  const [paid, setPaid] = useState(0);
  return (
    <div className="flex flex-col items-center gap-3">
      <SlideToConfirm label="Slide to pay $48.00" completeLabel="Paid" onComplete={() => setPaid((n) => n + 1)} />
      <p className="text-caption text-ink-muted">{paid === 0 ? "No payments yet" : `${paid} payment${paid === 1 ? "" : "s"} sent`}</p>
    </div>
  );
}
```

## API

### SlideToConfirm

A track with a handle to drag to the end, for an action that should take a deliberate gesture, such as paying or
unlocking. A fill trails the handle, the instruction fades as it goes, and the chevron bends into a check. Let go
early and it springs back. With a keyboard, Enter or Space on the handle completes it.

`SlideToConfirm(props: SlideToConfirmProps)`. Defaults: `completeLabel = "Confirmed"`, `threshold = 0.82`, `resetDelay = 1200`, `defaultCompleted = false`, `disabled = false`, `className = ""`.

```ts
export interface SlideToConfirmProps extends Omit<ComponentProps<"div">, "children"> {
  /** The instruction on the track, and the handle's name, e.g. "Slide to pay". */
  label: string;
  /** Shown once it completes, e.g. "Paid". */
  completeLabel?: string;
  /** How far along the track (0 to 1) the handle must pass to complete, e.g. 0.9. */
  threshold?: number;
  /** Ms before the handle slides back after completing. 0 keeps it complete until `completed` turns false. */
  resetDelay?: number;
  /** Called when the handle is let go past the threshold, or on Enter or Space, e.g. () => pay(). */
  onComplete?: () => void;
  /** Controlled completed state, e.g. completed={paid}. */
  completed?: boolean;
  /** Starting completed state when uncontrolled. */
  defaultCompleted?: boolean;
  /** Called when it completes or resets, e.g. setPaid. */
  onCompletedChange?: (completed: boolean) => void;
  /** Dims it and stops the handle. */
  disabled?: boolean;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/slide-to-confirm.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/actions/slide-to-confirm` in the playground.
