# Hold to confirm

Liquid Glass theme · Actions · component · ported from Arc (MIT)

A button that commits only after it is held, with a fill that tracks the hold and rewinds if let go early.

```tsx
import { HoldToConfirm } from "@kiln/ui/glass";
```

Search words: press and hold, long press, hold button, destructive confirm, hold to delete, safety button.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button, HoldToConfirm } from "@kiln/ui/glass";
import { Send } from "lucide-react";
import { useState } from "react";

export default function HoldToConfirmDemo() {
  const [deleted, setDeleted] = useState(false);
  return (
    <div className="flex flex-col items-center gap-3">
      <HoldToConfirm label="Hold to delete project" holdingLabel="Keep holding" confirmedLabel="Project deleted" tone="danger" confirmed={deleted} onConfirmedChange={setDeleted} />
      <HoldToConfirm label="Hold to publish" confirmedLabel="Published" icon={<Send />} direction="vertical" duration={900} />
      <Button size="sm" variant="ghost" disabled={!deleted} onClick={() => setDeleted(false)}>
        Reset
      </Button>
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

`HoldToConfirm(props: HoldToConfirmProps)`. Defaults: `confirmedLabel = "Done"`, `duration = 1200`, `icon = <Trash2 strokeWidth={1.75} />`, `tone = "accent"`, `direction = "horizontal"`, `defaultConfirmed = false`, `className = ""`.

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
}
```

### Types

```ts
export type HoldToConfirmTone = "accent" | "danger" | "neutral";

export type HoldToConfirmDirection = "horizontal" | "vertical";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/hold-to-confirm.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/actions/hold-to-confirm` in the playground.
