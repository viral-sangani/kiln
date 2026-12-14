# Clap button

Liquid Glass theme · Actions · component · ported from beUI (MIT)

Applause you can press or hold, with a running total, a bubble of your own claps and a per-person cap.

```tsx
import { ClapButton } from "@kiln/ui/glass";
```

Search words: applause, clap, kudos, medium style claps, reaction counter, hold to repeat.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { ClapButton } from "@kiln/ui/glass";
import { useState } from "react";

// ─── Clap button ────────────────────────────────────────────────────────────────────────────────
export default function ClapButtonDemo() {
  const [claps, setClaps] = useState(0);
  return (
    <div className="flex flex-col items-center gap-3">
      {/* Press for one clap, or hold for a stream of them. */}
      <ClapButton
        defaultCount={1204}
        claps={claps}
        onClapsChange={setClaps}
        maxClaps={50}
        describeCount={(count, mine) => `${count} claps, ${mine} from you`}
        aria-label="Clap for this story"
      />
      <p className="text-caption text-ink-muted">{claps === 0 ? "Press, or hold to keep clapping" : `You clapped ${claps} of 50 times`}</p>
    </div>
  );
}
```

## API

### ClapButton

A clap button with a running total. Each tap pops the hands, fans out a few lines and floats a +N bubble with this
streak's claps while the total rolls up. Holding the button claps at a steady rate. At the cap the hands shake and the
bubble shows the cap instead. With reduced motion only the numbers change.

`ClapButton(props: ClapButtonProps)`. Defaults: `defaultCount = 0`, `defaultClaps = 0`, `maxClaps = 50`, `formatCount = microActionsFormatCount`, `` describeCount = (total, mine) => `${microActionsFormatCount(total)} ${total === 1 ? "clap" : "claps"}${mine > 0 ? `, ${microActionsFormatCount(mine)} from you` : ""}` ``, `` maxLabel = (max) => `You’ve given the most claps you can, ${microActionsFormatCount(max)}` ``, `variant = "outline"`, `size = "md"`, `"aria-label" = "Clap"`, `type = "button"`, `className = ""`.

```ts
export interface ClapButtonProps extends NativeButton {
  /** Claps from everyone, the viewer's included, for controlled use, e.g. `count={post.claps}`. */
  count?: number;
  /** Claps from everyone it starts with when uncontrolled, e.g. 1204. */
  defaultCount?: number;
  /** Called with the new total after each clap, e.g. `setCount`. */
  onCountChange?: (count: number) => void;
  /** Claps from this viewer, for controlled use, e.g. `claps={post.myClaps}`. */
  claps?: number;
  /** Claps from this viewer it starts with when uncontrolled. */
  defaultClaps?: number;
  /** Called with the viewer's new clap count after each clap, e.g. `(claps) => saveClaps(post.id, claps)`. */
  onClapsChange?: (claps: number) => void;
  /** Most claps one viewer can give; at the cap a press shakes the hands instead, e.g. 50. */
  maxClaps?: number;
  /** Turns the total into text, e.g. `(n) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n))`. Default: 1,284. */
  formatCount?: (count: number) => string;
  /** Reads the claps to screen readers as the button's description, e.g. `(count, mine) => `${count} claps, ${mine} yours``. */
  describeCount?: (count: number, claps: number) => string;
  /** Announced once when the viewer reaches the cap, e.g. `(max) => `That’s the most you can give: ${max}``. */
  maxLabel?: (max: number) => string;
  /** Outline for a button on its own, ghost for a row of post actions. */
  variant?: ClapButtonVariant;
  /** 32, 36 or 40 px tall. */
  size?: ClapButtonSize;
  /** The button's name, e.g. "Clap for this story". */
  "aria-label"?: string;
}
```

### Types

```ts
export type ClapButtonSize = "sm" | "md" | "lg";

export type ClapButtonVariant = "outline" | "ghost";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/clap-button.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/actions/clap-button` in the playground.
