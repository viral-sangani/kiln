# Magnetic

Liquid Glass theme · Effects · component · ported from beUI (MIT)

Pulls a button a little toward the pointer and springs it back; use it on the one call to action of a landing page.

```tsx
import { Magnetic } from "@kilnui/react/glass";
```

Search words: magnetic button, cursor follow, hover attraction, playful CTA, pointer pull.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button, Magnetic } from "@kilnui/react/glass";
import { ArrowRight } from "lucide-react";

/* Magnetic: the one call to action of an observatory's home page leans toward the pointer. */
export default function MagneticDemo() {
  return (
    <div className="flex flex-col items-center gap-4 px-4 py-6 text-center">
      <div>
        <p className="text-title font-semibold leading-7 tracking-[-0.01em] text-ink">Look through a real telescope</p>
        <p className="mt-1 text-body leading-5 text-ink-muted">Open nights every Friday and Saturday, from £8.</p>
      </div>
      <Magnetic strength={0.3}>
        <Button size="lg" trailingIcon={<ArrowRight />}>
          Book a night
        </Button>
      </Magnetic>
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

Live demo: https://kiln.sidemaxx.ing/glass/effects/magnetic. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/magnetic.tsx`.
