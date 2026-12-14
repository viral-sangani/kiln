# Mute toggle

Liquid Glass theme · Actions · component · ported from beUI (MIT)

A round speaker toggle whose sound waves fold away under a slash when muted.

```tsx
import { MuteToggle } from "@kiln/ui/glass";
```

Search words: sound toggle, volume button, mute button, audio on off, speaker, unmute.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { MuteToggle } from "@kiln/ui/glass";
import { useState } from "react";

// ─── Mute toggle ────────────────────────────────────────────────────────────────────────────────
export default function MuteToggleDemo() {
  const [muted, setMuted] = useState(false);
  return (
    <div className="flex items-center gap-3 rounded-full bg-panel py-1.5 pr-4 pl-1.5 shadow-resting">
      <MuteToggle muted={muted} onMutedChange={setMuted} aria-label="Mute preview" />
      <span className="text-body leading-5 text-ink">{muted ? "Preview muted" : "Preview sound on"}</span>
    </div>
  );
}
```

## API

### MuteToggle

A mute toggle. Muting recoils the speaker, folds the waves back into it from the outside in, then cuts a slash
through it with a clean gap. Unmuting lifts the slash, the speaker pumps, the waves spring back out from the inside
and a pulse ripples past them. With reduced motion the glyph changes in place.

`MuteToggle(props: MuteToggleProps)`. Defaults: `defaultMuted = false`, `variant = "outline"`, `size = "md"`, `"aria-label" = "Mute"`, `type = "button"`, `className = ""`.

```ts
export interface MuteToggleProps extends NativeButton {
  /** Whether sound is off, for controlled use, e.g. `muted={player.muted}`. */
  muted?: boolean;
  /** Whether it starts muted when uncontrolled. */
  defaultMuted?: boolean;
  /** Called with the new state on every press, e.g. `(muted) => (video.muted = muted)`. */
  onMutedChange?: (muted: boolean) => void;
  /** Outline for a toggle on its own, ghost for a player's control bar. */
  variant?: MuteToggleVariant;
  /** 32, 36 or 40 px. */
  size?: MuteToggleSize;
  /** The button's name; it stays put while aria-pressed says whether sound is off, e.g. "Mute notifications". */
  "aria-label"?: string;
}
```

### Types

```ts
export type MuteToggleSize = "sm" | "md" | "lg";

export type MuteToggleVariant = "outline" | "ghost";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/mute-toggle.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/actions/mute-toggle` in the playground.
