# Icon morph

Liquid Glass theme · Effects · component · ported from Arc (MIT)

Turns one icon into another, such as menu into close or play into pause; use it on toggle buttons so the change reads as one control.

```tsx
import { IconMorph } from "@kilnui/react/glass";
```

Search words: animated icon, hamburger to close, play pause, icon transition, like animation, theme toggle icon.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { IconButton, IconMorph, type IconMorphName } from "@kilnui/react/glass";
import { useState } from "react";

/* Icon morph: the controls of the dome camera's night time-lapse. Each icon turns into its other state. */
const CONTROLS: { name: IconMorphName; off: string; on: string }[] = [
  { name: "play", off: "Play the time-lapse", on: "Pause the time-lapse" },
  { name: "bell", off: "Alert me when the sky clears", on: "Stop clear-sky alerts" },
  { name: "plus", off: "Add to my nights", on: "Remove from my nights" },
  { name: "heart", off: "Save this night", on: "Unsave this night" },
  { name: "theme", off: "Use red night mode", on: "Use day mode" },
  { name: "chevron", off: "Show camera details", on: "Hide camera details" },
];

export default function IconMorphDemo() {
  const [on, setOn] = useState<Record<string, boolean>>({ bell: true });
  return (
    <div role="toolbar" aria-label="Time-lapse" className="flex flex-wrap gap-1.5 rounded-panel bg-panel p-1.5 shadow-resting">
      {CONTROLS.map(({ name, off, on: onLabel }) => (
        <IconButton key={name} variant="ghost" aria-label={on[name] ? onLabel : off} onClick={() => setOn((s) => ({ ...s, [name]: !s[name] }))}>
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
export interface IconMorphProps extends Omit<SVGProps<SVGSVGElement>, "children" | "name"> {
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

Live demo: https://kiln.sidemaxx.ing/glass/effects/icon-morph. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/icon-morph.tsx`.
