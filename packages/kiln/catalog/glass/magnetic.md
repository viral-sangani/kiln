# Magnetic

Liquid Glass theme · Effects · component · ported from beUI (MIT)

A wrapper that draws a button a little toward the pointer and springs it back when the pointer leaves.

```tsx
import { Magnetic } from "@kiln/ui/glass";
```

Search words: magnetic button, cursor follow, hover attraction, playful CTA, pointer pull.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button, Magnetic } from "@kiln/ui/glass";
import { ArrowRight } from "lucide-react";
import { useState } from "react";

export default function MagneticDemo() {
  const [clicks, setClicks] = useState(0);
  return (
    <div className="flex flex-col items-center gap-3 py-4">
      <Magnetic strength={0.25}>
        <Button size="lg" trailingIcon={<ArrowRight />} onClick={() => setClicks((n) => n + 1)}>
          Get started
        </Button>
      </Magnetic>
      <p className="text-caption text-ink-muted">{clicks === 0 ? "Move the pointer near the button" : `Started ${clicks} time${clicks === 1 ? "" : "s"}`}</p>
    </div>
  );
}
```

## API

### Magnetic

Draws its content a little toward the pointer while the pointer is over it, and lets it spring back when the
pointer leaves: a playful pull for a hero call to action. It only decorates: focus, clicks and touch are untouched,
and it stays still under reduced motion.

`Magnetic(props: MagneticProps)`. Defaults: `strength = 0.3`, `disabled = false`, `className = ""`.

```ts
export interface MagneticProps extends Omit<ComponentProps<"span">, "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd"> {
  /** What follows the pointer, usually one button, e.g. <Button>Get started</Button>. */
  children: ReactNode;
  /** How far it follows: the share of the pointer's distance from its centre, e.g. 0.3 moves 3 px for every 10. */
  strength?: number;
  /** Stops the pull and lets it settle back, e.g. while a menu from the button is open. */
  disabled?: boolean;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/magnetic.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/effects/magnetic` in the playground.
