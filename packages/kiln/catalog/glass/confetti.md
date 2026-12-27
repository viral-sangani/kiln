# Confetti

Liquid Glass theme · Effects · component · ported from UI Stacks (MIT)

Throws confetti from a button or the corners of its box; use it once, for a real milestone such as a booking or a first sale.

```tsx
import { Confetti, useConfetti, fireConfetti, clearConfetti, CONFETTI_COLORS } from "@kiln/ui/glass";
```

Search words: celebration, confetti, success animation, party, delight, fireworks.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button, Confetti } from "@kiln/ui/glass";
import { Check, Ticket } from "lucide-react";
import { useState } from "react";

/* Confetti: a burst from the button that books the seats, kept inside the booking card. */
export default function ConfettiDemo() {
  // Confetti fires each time this goes up, so nothing falls until the booking goes through.
  const [booked, setBooked] = useState(0);
  return (
    // `contained` keeps the pieces inside this positioned card instead of over the whole page.
    <div className="relative flex w-full max-w-sm flex-col gap-4 overflow-hidden rounded-panel bg-panel p-5 shadow-resting">
      <div>
        <p className="text-caption font-medium uppercase leading-4 tracking-wide text-ink-muted">Open night · Saturday 14 March</p>
        <p className="mt-1 text-lead font-medium leading-6 text-ink">Saturn at the 40 cm telescope</p>
        <p className="mt-1 text-body leading-5 text-ink-muted">Doors at 20:30. Two seats, £16 in total.</p>
      </div>
      <Confetti fire={booked} contained>
        <Button className="w-full" leadingIcon={booked ? <Check /> : <Ticket />} disabled={booked > 0} onClick={() => setBooked((n) => n + 1)}>
          {booked ? "Seats booked" : "Book 2 seats"}
        </Button>
      </Confetti>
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

/** The kit's calm set: the accent, a lighter blue, plum, green, amber and two greys. */
const CONFETTI_COLORS = ["var(--kiln-signal)", "var(--kiln-viz-1)", "var(--kiln-viz-5)", "var(--kiln-positive)", "var(--kiln-caution)", "var(--kiln-ink-faint)", "var(--kiln-rail-strong)"]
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

Live demo: https://kiln.sidemaxx.ing/glass/effects/confetti. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/confetti.tsx`.
