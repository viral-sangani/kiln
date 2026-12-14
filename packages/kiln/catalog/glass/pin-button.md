# Pin button

Liquid Glass theme · Actions · component · ported from beUI (MIT)

A pin toggle whose pin lifts and drops into place, for keeping a note, chat or item at the top.

```tsx
import { PinButton } from "@kiln/ui/glass";
```

Search words: pin to top, sticky, keep on top, favourite, pushpin, pin toggle.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { PinButton } from "@kiln/ui/glass";
import { useState } from "react";

// ─── Pin button ─────────────────────────────────────────────────────────────────────────────────
const NOTES = [
  { id: "n1", title: "Launch checklist" },
  { id: "n2", title: "Interview questions" },
];

export default function PinButtonDemo() {
  const [pinned, setPinned] = useState<Record<string, boolean>>({ n1: true });
  return (
    <div className="flex w-full max-w-xs flex-col gap-4">
      <PinButton className="self-center" label="Pin to top" pinnedLabel="Pinned to top" />
      <ul className="flex flex-col divide-y divide-line-soft rounded-panel bg-panel shadow-resting">
        {NOTES.map((note) => (
          <li key={note.id} className="flex items-center justify-between gap-3 py-2 pr-2 pl-4">
            <span className="text-body leading-5 text-ink">{note.title}</span>
            <PinButton
              showLabel={false}
              variant="ghost"
              size="sm"
              aria-label={`Pin ${note.title}`}
              pinned={pinned[note.id] ?? false}
              onPinnedChange={(next) => setPinned((current) => ({ ...current, [note.id]: next }))}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
```

## API

### PinButton

A pin toggle. Pinning lifts the pin and leans it back, then drops it straight into place with a small bounce while a
ring pulses at its tip and the head fills. Unpinning pops it up and back to the outline, faster, while the label
rolls between Pin and Pinned. With reduced motion the head simply fills.

`PinButton(props: PinButtonProps)`. Defaults: `defaultPinned = false`, `label = "Pin"`, `pinnedLabel = "Pinned"`, `showLabel = true`, `variant = "outline"`, `size = "md"`, `type = "button"`, `className = ""`.

```ts
export interface PinButtonProps extends NativeButton {
  /** Whether the item is pinned, for controlled use, e.g. `pinned={note.pinned}`. */
  pinned?: boolean;
  /** Whether it starts pinned when uncontrolled. */
  defaultPinned?: boolean;
  /** Called with the new state on every press, e.g. `(pinned) => pinNote(note.id, pinned)`. */
  onPinnedChange?: (pinned: boolean) => void;
  /** The word before pinning, and the button's name unless `aria-label` says more, e.g. "Pin to top". */
  label?: string;
  /** The word once pinned, e.g. "Pinned to top". */
  pinnedLabel?: string;
  /** Shows the word next to the pin. Without it the button is a round icon with a tooltip. */
  showLabel?: boolean;
  /** Outline for a button on its own, ghost for a row of item actions. */
  variant?: PinButtonVariant;
  /** 32, 36 or 40 px tall. */
  size?: PinButtonSize;
  /** The button's name, steady while aria-pressed says whether it is pinned, e.g. "Pin Launch checklist". */
  "aria-label"?: string;
}
```

### Types

```ts
export type PinButtonSize = "sm" | "md" | "lg";

export type PinButtonVariant = "outline" | "ghost";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/pin-button.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/actions/pin-button` in the playground.
