# Clap button

Liquid Glass theme · Actions · component · ported from beUI (MIT)

Applause one reader can give many times, by pressing or holding, up to a cap, with a running total.

```tsx
import { ClapButton } from "@kilnui/react/glass";
```

Search words: applause, clap, kudos, medium style claps, reaction counter, hold to repeat.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { ClapButton } from "@kilnui/react/glass";
import { useState } from "react";

export default function ClapButtonDemo() {
  const [claps, setClaps] = useState(0);
  return (
    <article className="flex w-full max-w-sm flex-col gap-3 rounded-panel bg-panel p-4 shadow-resting">
      <p className="text-caption text-ink-muted">From the journal · 6 min read</p>
      <h3 className="text-body-lg font-medium text-ink">Why your rice goes mushy, and the three-finger rule that fixes it</h3>
      <div className="flex items-center gap-3 border-t border-line pt-3">
        {/* Press for one clap, or hold for a stream of them. */}
        <ClapButton defaultCount={1204} claps={claps} onClapsChange={setClaps} maxClaps={50} aria-label="Clap for this article" />
        <p className="text-caption text-ink-muted">{claps === 0 ? "Press, or hold to keep clapping" : `You clapped ${claps} of 50 times`}</p>
      </div>
    </article>
  );
}
```

## API

### ClapButton

A clap button with a running total. Each tap pops the hands, fans out a few lines and floats a +N bubble with this
streak's claps while the total rolls up. Holding the button claps at a steady rate. At the cap the hands shake and the
bubble shows the cap instead. With reduced motion only the numbers change.

`ClapButton(props: ClapButtonProps)`. Defaults: `defaultCount = 0`, `defaultClaps = 0`, `maxClaps = 50`, `locale = "en-US"`, `formatCount = (n: number) => microActionsFormatCount(n, locale)`, `variant = "outline"`, `size = "md"`, `type = "button"`, `className = ""`.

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
  /** The locale numbers are written in, e.g. "de-DE". Default "en-US", so a page built on a server matches. */
  locale?: string;
  /** Turns the total into text, e.g. `(n) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n))`. Default: 1,284. */
  formatCount?: (count: number) => string;
  /** Reads the claps to screen readers as the button's description, e.g. `(count, mine) => `${count} claps, ${mine} yours``. */
  describeCount?: (count: number, claps: number) => string;
  /** Announced once when the viewer reaches the cap, e.g. `(max) => `That’s the most you can give: ${max}``. */
  maxLabel?: (max: number) => string;
  /** Outline for a button on its own, ghost for a row of post actions. */
  variant?: ClapButtonVariant;
  /** The words it writes itself, to translate them, e.g. `{ clap: "Applaudieren", max: "Mehr geht nicht: {max}" }`. */
  labels?: Partial<ClapButtonLabels>;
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

/** Every word Clap button writes itself. */
export interface ClapButtonLabels {
  /** The button's name when there is no `aria-label`: "Clap". */
  clap: string;
  /** The claps, as the button's description; gets the numbers and how they are written: "1,284 claps, 3 from you". */
  count: (total: number, mine: number, totalText: string, mineText: string) => string;
  /** Announced once at the cap; `{max}` is the cap: "You’ve given the most claps you can, {max}". */
  max: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/actions/clap-button. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/clap-button.tsx`.
