# Hold to confirm

Liquid Glass theme · Actions · component · ported from Arc (MIT)

Commits only after it is pressed and held, with a fill that rewinds if let go early; no question asked.

```tsx
import { HoldToConfirm } from "@kilnui/react/glass";
```

Search words: press and hold, long press, hold button, destructive confirm, hold to delete, safety button.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button, HoldToConfirm } from "@kilnui/react/glass";
import { useState } from "react";

export default function HoldToConfirmDemo() {
  const [cleared, setCleared] = useState(false);
  return (
    <div className="flex w-full max-w-xs flex-col gap-3 rounded-panel bg-panel p-4 shadow-resting">
      <div>
        <p className="text-body font-medium text-ink">Shopping list</p>
        <p className="text-caption text-ink-muted">{cleared ? "Empty. Add ingredients from any recipe." : "23 items from 4 recipes"}</p>
      </div>
      <div className="flex items-center justify-between gap-2">
        <HoldToConfirm label="Hold to clear list" holdingLabel="Keep holding" confirmedLabel="List cleared" tone="danger" confirmed={cleared} onConfirmedChange={setCleared} />
        <Button size="sm" variant="ghost" disabled={!cleared} onClick={() => setCleared(false)}>
          Undo
        </Button>
      </div>
    </div>
  );
}
```

## API

### HoldToConfirm

A button that commits only after it is held, for destructive or hard-to-undo actions where a stray tap must not
count. A fill tracks the hold on a steady timeline; letting go early rewinds it, and finishing turns the icon into a
check and the label into the done state. Space and Enter can be held too. When people need to read the consequences
first, use a confirmation dialog instead.

`HoldToConfirm(props: HoldToConfirmProps)`. Defaults: `confirmedLabel = "Done"`, `duration = 1200`, `icon = <Trash2 strokeWidth={1.75} />`, `tone = "accent"`, `direction = "horizontal"`, `defaultConfirmed = false`, `className = ""`, `locale = "en-US"`.

```ts
export interface HoldToConfirmProps extends Native {
  /** The instruction and the action, e.g. "Hold to delete project". */
  label: string;
  /** Shown while it is held, e.g. "Keep holding". Leave it out to keep `label`. */
  holdingLabel?: string;
  /** Shown once the hold completes, e.g. "Deleted". */
  confirmedLabel?: string;
  /** Called once when a hold completes, e.g. () => deleteProject(id). */
  onConfirm?: () => void;
  /** Hold length in ms, e.g. 1600. */
  duration?: number;
  /** Before the label, e.g. <Archive />. A bin by default. */
  icon?: ReactNode;
  /** Accent fills with the accent; Danger for an action that can't be undone; Neutral fills with the contrast colour. */
  tone?: HoldToConfirmTone;
  /** The fill sweeps in from the start, or rises from the bottom. */
  direction?: HoldToConfirmDirection;
  /** Controlled done state; set it back to false to reset the button, e.g. confirmed={deleted}. */
  confirmed?: boolean;
  /** Starting done state when uncontrolled. */
  defaultConfirmed?: boolean;
  /** Called when the done state changes, e.g. setDeleted. */
  onConfirmedChange?: (confirmed: boolean) => void;
  /** Called when a hold starts and ends, e.g. to show a hint beside it. */
  onHoldChange?: (holding: boolean) => void;
  /** Replaces the words it tells screen readers, e.g. `{ hint: "Halten Sie {seconds} lang gedrückt." }`. */
  labels?: Partial<HoldToConfirmLabels>;
  /** The locale the hold's length is written in, e.g. "de-DE". Default "en-US". */
  locale?: string;
}
```

### Also exported

```ts
/** What it tells screen readers about the hold. `{seconds}` is filled in, e.g. "1.2 seconds". */
const holdToConfirmLabels = {
  hint: "Press and hold for {seconds} to confirm. With a keyboard, hold Space or Enter.",
  second: "second",
  seconds: "seconds",
}
```

### Types

```ts
export type HoldToConfirmTone = "accent" | "danger" | "neutral";

export type HoldToConfirmDirection = "horizontal" | "vertical";

export type HoldToConfirmLabels = typeof holdToConfirmLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/actions/hold-to-confirm. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/hold-to-confirm.tsx`.
