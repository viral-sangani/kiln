# Click burst

Liquid Glass theme · Effects · component · ported from beUI (MIT)

Pops a small burst of sparks from a control as it is clicked; use it for small wins like ticking off a task or liking a post.

```tsx
import { ClickBurst } from "@kilnui/react/glass";
```

Search words: sparkle, particle burst, celebration, delight, pop effect, click effect, confetti pop.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Checkbox, ClickBurst } from "@kilnui/react/glass";
import { useState } from "react";

/* Click burst: tonight's observing list, where ticking off an object you have seen gives a small burst. */
const TARGETS = [
  { id: "m42", label: "Orion Nebula (M42)" },
  { id: "jupiter", label: "Jupiter and its four moons" },
  { id: "m45", label: "The Pleiades (M45)" },
  { id: "m31", label: "Andromeda Galaxy (M31)" },
];

export default function ClickBurstDemo() {
  const [seen, setSeen] = useState<Record<string, boolean>>({ m42: true });
  const count = Object.values(seen).filter(Boolean).length;
  return (
    <div className="w-full max-w-xs rounded-panel bg-panel p-4 shadow-resting">
      <p className="text-body font-medium leading-5 text-ink">Tonight&rsquo;s list</p>
      <p className="mb-3 text-label leading-5 text-ink-muted">
        {count} of {TARGETS.length} seen
      </p>
      <ul className="flex flex-col gap-2.5">
        {TARGETS.map((target) => (
          <li key={target.id}>
            {/* It bursts when an object is ticked, not when it is unticked. */}
            <ClickBurst enabled={!seen[target.id]}>
              <Checkbox label={target.label} checked={seen[target.id] ?? false} onCheckedChange={(next) => setSeen((current) => ({ ...current, [target.id]: next }))} />
            </ClickBurst>
          </li>
        ))}
      </ul>
    </div>
  );
}
```

## API

### ClickBurst

Wraps any clickable control and throws a small burst of stars and dots from the point you click: a moment of delight
on a check, a like or a save. The control keeps its own behaviour; the burst is drawn on top, takes no pointer events
and is hidden from assistive technology. With reduced motion nothing is drawn. For a page-wide celebration use
Confetti instead.

`ClickBurst(props: ClickBurstProps)`. Defaults: `enabled = true`, `origin = "pointer"`, `count = 12`, `spread = 34`, `colors = CONFETTI_COLORS`, `className = ""`.

```ts
export interface ClickBurstProps extends Omit<ComponentProps<"span">, "children"> {
  /** The control to burst from, e.g. a checkbox, a like button or a card. Its own clicks still work. */
  children: ReactNode;
  /** Whether a click bursts right now, e.g. `!done` so checking a task bursts and unchecking it does not. */
  enabled?: boolean;
  /** Where the burst starts: the click point, or the wrapper's centre. A click from the keyboard always uses the centre. */
  origin?: ClickBurstOrigin;
  /** How many pieces fly out, e.g. 16. */
  count?: number;
  /** How far the pieces fly, in px, e.g. 48. */
  spread?: number;
  /** Piece colours, any CSS colour, e.g. ["var(--kiln-signal)", "var(--kiln-positive)"]. Confetti's by default. */
  colors?: readonly string[];
}
```

### Types

```ts
export type ClickBurstOrigin = "pointer" | "center";
```

Live demo: https://kiln.sidemaxx.ing/glass/effects/click-burst. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/click-burst.tsx`.
