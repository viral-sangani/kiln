# Confetti

Liquid Glass theme · Effects · component · ported from UI Stacks (MIT)

A burst from a button or two cannons from the corners, kept inside its box; a quiet sparkle under reduced motion.

```tsx
import { Confetti, useConfetti, fireConfetti, clearConfetti, CONFETTI_COLORS } from "@kiln/ui/glass";
```

Search words: celebration, confetti, success animation, party, delight, fireworks.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button, Confetti } from "@kiln/ui/glass";
import { PartyPopper } from "lucide-react";
import { useState } from "react";

// ─── Confetti ───────────────────────────────────────────────────────────────────────────────────
export default function ConfettiDemo() {
  // Each counter fires its confetti when it goes up, so nothing falls until a button is pressed.
  const [burst, setBurst] = useState(0);
  const [cannons, setCannons] = useState(0);
  return (
    // `contained` keeps the pieces inside this positioned box instead of over the whole page.
    <div className="relative flex min-h-56 w-full flex-col items-center justify-center gap-4 overflow-hidden rounded-panel bg-inset p-6 text-center">
      <div>
        <p className="text-lead font-medium leading-6 text-ink">Invoice INV-2048 is paid</p>
        <p className="mt-1 text-body leading-5 text-ink-muted">$2,400.00 received from Larkfield Studio.</p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Confetti fire={burst} contained>
          <Button leadingIcon={<PartyPopper />} onClick={() => setBurst((n) => n + 1)}>
            Celebrate
          </Button>
        </Confetti>
        <Button variant="secondary" onClick={() => setCannons((n) => n + 1)}>
          Fire cannons
        </Button>
      </div>
      <Confetti fire={cannons} mode="cannons" contained />
    </div>
  );
}
```

## API

### Confetti

The declarative way: `<Confetti fire={n} />` fires whenever n goes up.

`Confetti(props: ConfettiProps)`. Defaults: `fire = 0`, `contained = false`, `className = ""`.

```ts
export interface ConfettiProps extends Omit<ConfettiOptions, "container" | "element"> {
  /** Fires each time this number changes to a new value above 0 (a counter you bump). */
  fire?: number;
  /** The element for origin "element". When the component wraps children, it defaults to them. */
  target?: RefObject<HTMLElement | null>;
  /** Keeps the confetti inside the nearest positioned parent instead of over the whole viewport. */
  contained?: boolean;
  /** Optional: what it wraps (and bursts from, with origin "element"). */
  children?: ReactNode;
  className?: string;
}
```

### Also exported

```ts
/**
 * The imperative way: attach `ref` to the element it should come from (a button, a check mark) and call `fire()`.
 * `defaults` apply to every fire; options passed to `fire` win.
 */
function useConfetti<T extends HTMLElement = HTMLElement>(defaults: ConfettiOptions = {})

/** Fires once. Safe to call from any event handler; does nothing on the server. */
function fireConfetti(options: ConfettiOptions = {})

/** Removes every piece from a host (the viewport by default) right away. */
function clearConfetti(container?: HTMLElement | null)

/** The kit's calm set: select blue, a lighter blue, violet, mint, amber and two greys. */
const CONFETTI_COLORS = ["var(--kiln-signal)", "var(--kiln-viz-1)", "var(--kiln-ai)", "var(--kiln-positive)", "var(--kiln-caution)", "var(--kiln-ink-faint)", "var(--kiln-rail-strong)"]
```

### Types

```ts
export type ConfettiShape = "rect" | "circle" | "ribbon";

export type ConfettiOrigin = "center" | "top" | "element" | { x: number; y: number };

export interface ConfettiOptions {
  /** Burst from the origin, or two cannons firing up and in from the bottom corners of the host. */
  mode?: "burst" | "cannons";
  /** Burst only. Center of the host, a shower from its top edge, the centre of `element`, or { x, y } as 0–1 of the host. */
  origin?: ConfettiOrigin;
  /** The element the burst comes from when origin is "element" (or when no origin is given). */
  element?: HTMLElement | null;
  /** Pieces per burst; per side for cannons (default 110 burst, 80 per side). */
  count?: number;
  /** Width of the cone in degrees (default 70; 50 per cannon). */
  spread?: number;
  /** Direction of the cone in degrees, 90 is straight up (default 90). */
  angle?: number;
  /** Launch speed multiplier (1). */
  velocity?: number;
  /** Any CSS colours, including var(--token) values, read from the host. Default: the kit's calm set. */
  colors?: string[];
  /** Which pieces to mix (all three by default). */
  shapes?: ConfettiShape[];
  /** Gravity multiplier (1). */
  gravity?: number;
  /** Air drag from 0 (none) to 1 (default 0.08). Ribbons always get a little more. */
  drag?: number;
  /** A steady push sideways, e.g. 1 to the right or -1 to the left; the gentle gusts come on top (default 0). */
  wind?: number;
  /** Piece size multiplier (1). */
  scalar?: number;
  /** Where the canvas lives: the viewport (default) or this element, which needs position relative or similar. */
  container?: HTMLElement | null;
  /** z-index of the canvas (100 on the viewport, 1 in a container). */
  zIndex?: number;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/confetti.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/effects/confetti` in the playground.
