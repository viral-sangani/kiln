# Back to top

Liquid Glass theme · Actions · component · ported from beUI (MIT)

A round scroll-to-top button with a progress ring that shows once the reader is partway down.

```tsx
import { BackToTop } from "@kilnui/react/glass";
```

Search words: scroll to top, go to top, scroll progress, reading progress, jump to top, floating button.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { BackToTop } from "@kilnui/react/glass";
import { useRef } from "react";

const STEPS = [
  "Boil 800 g floury potatoes in their skins until a knife slides through, about 25 minutes.",
  "Peel them while still hot and pass them through a ricer onto a floured board. Let the steam escape for five minutes.",
  "Sprinkle over 200 g of 00 flour and a pinch of salt, add one beaten egg yolk and bring it together with your fingertips.",
  "Knead for no more than a minute: the dough should feel soft and only just stop sticking.",
  "Roll into ropes as thick as your thumb and cut into 2 cm pillows. Roll each over a fork if you like ridges.",
  "Melt 90 g butter in a wide pan until it smells of hazelnuts and the solids turn brown. Add a handful of sage leaves.",
  "Boil the gnocchi in batches; lift them out a minute after they float and toss them straight into the butter.",
];

export default function BackToTopDemo() {
  const method = useRef<HTMLDivElement>(null);
  return (
    <div className="relative w-full max-w-sm">
      {/* A scroll box needs a name and a tab stop so keyboard users can scroll it. */}
      <div ref={method} tabIndex={0} role="region" aria-label="Method" className="h-64 overflow-y-auto rounded-panel bg-panel p-4 pb-12 shadow-resting outline-none focus-visible:ring-2 focus-visible:ring-signal">
        <h3 className="mb-3 text-body font-medium text-ink">Method</h3>
        <ol className="flex flex-col gap-4">
          {STEPS.map((step, i) => (
            <li key={step} className="flex gap-3">
              <span className="w-5 shrink-0 text-label font-medium tabular-nums text-ink-muted">{i + 1}</span>
              <p className="text-body leading-6 text-ink">{step}</p>
            </li>
          ))}
        </ol>
      </div>
      {/* Not fixed: place it over its scroll box, or with `fixed end-6 bottom-6` for the page. */}
      <BackToTop target={method} threshold={120} label="Back to the first step" className="absolute end-3 bottom-3" />
    </div>
  );
}
```

## API

### BackToTop

A round back-to-top button whose ring fills as the page, or a scroll box, is read. It rises in once the reader is
`threshold` px down and sinks away above that. Pressing it launches the arrow up and scrolls smoothly to the top; at
the very end the ring closes and the arrow turns to the accent and hops. It is not fixed: place it with `className`,
which goes on a wrapper around the button, e.g. `fixed end-6 bottom-6`.

`BackToTop(props: BackToTopProps)`. Defaults: `threshold = 300`, `className = ""`.

```ts
export interface BackToTopProps extends NativeButton {
  /** The scroll box to watch and scroll back, e.g. a chat log's ref. Leave it out for the page itself. */
  target?: RefObject<HTMLElement | null>;
  /** How far down, in px, the reader must be before the button shows, e.g. 600. */
  threshold?: number;
  /** The button's name and its tooltip, e.g. "Back to the latest messages". */
  label?: string;
  /** Where the tooltip opens, or false for none, e.g. "top" for a button in a page's footer. */
  tooltip?: TooltipSide | false;
  /** 32, 36 or 40 px across. */
  size?: BackToTopSize;
  /** Places it: the classes go on the wrapper around the button and its tooltip, e.g. "fixed end-6 bottom-6". */
  className?: string;
}
```

### Types

```ts
export type BackToTopSize = "sm" | "md" | "lg";
```

Live demo: https://kiln.sidemaxx.ing/glass/actions/back-to-top. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/back-to-top.tsx`.
