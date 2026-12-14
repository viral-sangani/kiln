# Icon morph

Liquid Glass theme · Effects · component · ported from Arc (MIT)

Icons that morph between two states, such as menu to close or play to pause, instead of swapping.

```tsx
import { IconMorph } from "@kiln/ui/glass";
```

Search words: animated icon, hamburger to close, play pause, icon transition, like animation, theme toggle icon.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { IconButton, IconMorph, type IconMorphName } from "@kiln/ui/glass";
import { useState } from "react";

const MORPHS: { name: IconMorphName; off: string; on: string }[] = [
  { name: "menu", off: "Open menu", on: "Close menu" },
  { name: "play", off: "Play", on: "Pause" },
  { name: "plus", off: "Add to list", on: "Added to list" },
  { name: "copy", off: "Copy code", on: "Code copied" },
  { name: "theme", off: "Dark theme", on: "Light theme" },
  { name: "chevron", off: "Show details", on: "Hide details" },
  { name: "bell", off: "Turn on alerts", on: "Turn off alerts" },
  { name: "heart", off: "Like", on: "Unlike" },
];

export default function IconMorphDemo() {
  const [on, setOn] = useState<Record<string, boolean>>({ bell: true });
  return (
    <div className="grid grid-cols-4 gap-2">
      {MORPHS.map(({ name, off, on: onLabel }) => (
        <IconButton key={name} variant="outline" aria-label={on[name] ? onLabel : off} onClick={() => setOn((s) => ({ ...s, [name]: !s[name] }))}>
          <IconMorph name={name} state={!!on[name]} />
        </IconButton>
      ))}
    </div>
  );
}
```

## API

### IconMorph

Icons that morph between two states instead of swapping: lines turn and slide into place, shapes reshape their
outlines, the bell rings when it turns on and the heart bursts when liked. Every morph rides an interruptible
spring, so quick toggles reverse from wherever the icon is. The icon is decorative: put it in a button that carries
the name and `aria-pressed` or `aria-expanded`.

`IconMorph(props: IconMorphProps)`.

```ts
export interface IconMorphProps extends Omit<SVGProps<SVGSVGElement>, "ref" | "children" | "name"> {
  /** Which icon, e.g. "menu". */
  name: IconMorphName;
  /** The second state: menu shows close, play shows pause, plus and copy show a check, theme shows the moon, the
   *  chevron turns, the bell is on (off shows it struck through) and the heart is full. e.g. state={open}. */
  state?: boolean;
  /** Size in px, e.g. 16. A parent's CSS size wins, as inside Icon button. */
  size?: number;
  /** Stroke width on the 24-unit grid, e.g. 1.5. */
  strokeWidth?: number;
  /** Degrees the chevron turns when `state` is true: 180 flips down to up, 90 turns right to down. */
  turn?: number;
  /** Where the chevron points at rest. */
  pointing?: "down" | "right";
}
```

### Types

```ts
/** The icon and its two states: menu and close, play and pause, plus and check, copy and check, sun and moon, a
 *  chevron and its turn, a bell and the bell struck through, an empty heart and a full one. */
export type IconMorphName = "menu" | "play" | "plus" | "copy" | "theme" | "chevron" | "bell" | "heart";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/icon-morph.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/effects/icon-morph` in the playground.
