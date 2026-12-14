# Click burst

Liquid Glass theme · Effects · component · ported from beUI (MIT)

Wraps any control and throws a small burst of stars and dots from where it was clicked.

```tsx
import { ClickBurst } from "@kiln/ui/glass";
```

Search words: sparkle, particle burst, celebration, delight, pop effect, click effect, confetti pop.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Checkbox, ClickBurst } from "@kiln/ui/glass";
import { useState } from "react";

// ─── Click burst ────────────────────────────────────────────────────────────────────────────────
const TASKS = [
  { id: "t1", label: "Send the Q3 invoices" },
  { id: "t2", label: "Reply to Juniper Labs" },
  { id: "t3", label: "Book the team offsite" },
];

export default function ClickBurstDemo() {
  const [done, setDone] = useState<Record<string, boolean>>({ t2: true });
  return (
    <ul className="flex flex-col gap-3">
      {TASKS.map((task) => (
        <li key={task.id}>
          {/* Bursts when a task is checked, not when it is unchecked. */}
          <ClickBurst enabled={!done[task.id]}>
            <Checkbox label={task.label} checked={done[task.id] ?? false} onCheckedChange={(next) => setDone((current) => ({ ...current, [task.id]: next }))} />
          </ClickBurst>
        </li>
      ))}
    </ul>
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

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/click-burst.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/effects/click-burst` in the playground.
