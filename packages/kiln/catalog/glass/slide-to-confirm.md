# Slide to confirm

Liquid Glass theme · Actions · component · ported from beUI (MIT)

Commits when its handle is dragged to the end, a deliberate gesture for touch screens, like paying.

```tsx
import { SlideToConfirm } from "@kilnui/react/glass";
```

Search words: slide to unlock, swipe button, swipe to confirm, drag to pay, slider button, gesture confirm.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { SlideToConfirm } from "@kilnui/react/glass";
import { useState } from "react";

const BASKET = [
  { item: "Gnocchi kit for two", price: "$14.50" },
  { item: "Sage, 1 bunch", price: "$2.20" },
  { item: "Parmigiano Reggiano, 200 g", price: "$9.80" },
];

export default function SlideToConfirmDemo() {
  const [ordered, setOrdered] = useState(false);
  return (
    <div className="flex w-full max-w-xs flex-col gap-3 rounded-panel bg-panel p-4 shadow-resting">
      <ul className="flex flex-col gap-1">
        {BASKET.map((b) => (
          <li key={b.item} className="flex justify-between text-label">
            <span className="text-ink">{b.item}</span>
            <span className="tabular-nums text-ink-muted">{b.price}</span>
          </li>
        ))}
      </ul>
      <p className="flex justify-between border-t border-line pt-2 text-body font-medium text-ink">
        <span>Total, delivered Thursday</span>
        <span className="tabular-nums">$26.50</span>
      </p>
      <SlideToConfirm label="Slide to order" completeLabel="Ordered" onComplete={() => setOrdered(true)} />
      <p role="status" className="min-h-4 text-caption text-ink-muted">
        {ordered ? "Order placed. We’ll text you when it’s on the way." : ""}
      </p>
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
  /** The words it writes itself, to translate them, e.g. `{ hint: "Zum Ende ziehen oder Enter drücken." }`. */
  labels?: Partial<SlideToConfirmLabels>;
}
```

### Types

```ts
/** Every word Slide to confirm writes itself. */
export interface SlideToConfirmLabels {
  /** Read after the handle's name, to say how to use it: "Drag to the end, or press Enter, to confirm." */
  hint: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/actions/slide-to-confirm. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/slide-to-confirm.tsx`.
