# Lock toggle

Liquid Glass theme · Actions · component · ported from beUI (MIT)

A lock toggle whose shackle lifts and swings open, for locking a record, layer or setting.

```tsx
import { LockToggle } from "@kiln/ui/glass";
```

Search words: padlock, lock button, unlock, read only, protect, freeze, aspect ratio lock.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { LockToggle } from "@kiln/ui/glass";
import { useState } from "react";

// ─── Lock toggle ────────────────────────────────────────────────────────────────────────────────
export default function LockToggleDemo() {
  const [locked, setLocked] = useState(true);
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center gap-2">
        <LockToggle locked={locked} onLockedChange={setLocked} label="Lock budget" lockedLabel="Budget locked" unlockedLabel="Budget unlocked" />
        <LockToggle showLabel={false} variant="ghost" defaultLocked={false} label="Lock aspect ratio" />
      </div>
      <p className="text-caption text-ink-muted">{locked ? "Only owners can edit the budget" : "Everyone on the team can edit"}</p>
    </div>
  );
}
```

## API

### LockToggle

A padlock toggle. Locking swings the shackle back over the body and drops it in with a knock, then the body fills
solid around a cut-out keyhole and the key turns. Unlocking turns the key back, drains the fill and pops the shackle
up and open, while the label rolls between Locked and Unlocked. With reduced motion the padlock changes in place.

`LockToggle(props: LockToggleProps)`. Defaults: `defaultLocked = true`, `label = "Lock"`, `lockedLabel = "Locked"`, `unlockedLabel = "Unlocked"`, `showLabel = true`, `variant = "outline"`, `size = "md"`, `type = "button"`, `className = ""`.

```ts
export interface LockToggleProps extends NativeButton {
  /** Whether it is locked, for controlled use, e.g. `locked={field.readOnly}`. */
  locked?: boolean;
  /** Whether it starts locked when uncontrolled. */
  defaultLocked?: boolean;
  /** Called with the new state on every press, e.g. `(locked) => setReadOnly(locked)`. */
  onLockedChange?: (locked: boolean) => void;
  /** The button's name unless `aria-label` says more; it stays put while aria-pressed says whether it is locked, e.g. "Lock layer". */
  label?: string;
  /** The word shown while locked, e.g. "Private". */
  lockedLabel?: string;
  /** The word shown while unlocked, e.g. "Public". */
  unlockedLabel?: string;
  /** Shows the word next to the padlock. Without it the toggle is a round icon with a tooltip. */
  showLabel?: boolean;
  /** Outline for a toggle on its own, ghost for a toolbar or a row. */
  variant?: LockToggleVariant;
  /** 32, 36 or 40 px tall. */
  size?: LockToggleSize;
  /** The button's name, e.g. "Lock aspect ratio". */
  "aria-label"?: string;
}
```

### Types

```ts
export type LockToggleSize = "sm" | "md" | "lg";

export type LockToggleVariant = "outline" | "ghost";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/lock-toggle.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/actions/lock-toggle` in the playground.
