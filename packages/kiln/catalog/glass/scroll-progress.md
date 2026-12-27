# Scroll progress

Liquid Glass theme · Effects · component · ported from beUI (MIT)

Shows how far the reader is through a page or article as a thin bar or a small ring; use it on long reads and guides.

```tsx
import { ScrollProgress } from "@kilnui/react/glass";
```

Search words: reading progress, progress bar, scroll indicator, scroll bar, read time, article progress.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { ScrollProgress } from "@kilnui/react/glass";
import { useRef } from "react";

/* Scroll progress: how far a visitor is through an observing guide, as a bar along the top and a ring in its header. */
const GUIDE = [
  "Start with Cassiopeia, the W of five bright stars on the far side of the Pole Star from the Plough.",
  "The right-hand V of the W points down and to the left. Follow it about three times its own length.",
  "There, in binoculars, is a long smudge of light: the Andromeda Galaxy, 2.5 million light years away.",
  "It is wider than six full Moons, but only its bright middle shows. Look a little to one side of it and it grows.",
  "On our 40 cm telescope you can also pick out its two small companions, M32 and M110.",
];

export default function ScrollProgressDemo() {
  const box = useRef<HTMLDivElement>(null);
  return (
    <div className="relative w-full max-w-md">
      <ScrollProgress container={box} fixed={false} className="rounded-t-panel" />
      <div
        ref={box}
        role="region"
        aria-label="Observing guide"
        tabIndex={0}
        className="relative h-72 overflow-y-auto rounded-panel bg-panel shadow-resting outline-none focus-visible:ring-2 focus-visible:ring-signal"
      >
        <div className="sticky top-0 flex items-center justify-between gap-3 bg-panel px-5 py-3 shadow-[0_1px_0_var(--kiln-line-soft)]">
          <p className="truncate text-body font-medium leading-5 text-ink">Finding the Andromeda Galaxy</p>
          <ScrollProgress variant="circle" container={box} size={24} />
        </div>
        <div className="flex flex-col gap-4 px-5 py-4 text-body leading-6 text-ink-muted">
          {GUIDE.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </div>
    </div>
  );
}
```

## API

### ScrollProgress

How far the reader is through the page, a scroll box or one article: a thin accent bar along the top, or a ring. It
is decoration, hidden from screen readers, and with reduced motion it follows the scroll exactly.

`ScrollProgress(props: ScrollProgressProps)`. Defaults: `variant = "bar"`, `smooth = true`, `position = "top"`, `fixed = true`, `size = 28`, `className = ""`.

```ts
export interface ScrollProgressProps extends NativeDiv {
  /** A thin bar along an edge (default), or a ring, e.g. beside an article's title. */
  variant?: ScrollProgressVariant;
  /** A scrolling box to follow instead of the page, e.g. a reader panel's ref. */
  container?: RefObject<HTMLElement | null>;
  /** Follow the reader's way through one element, e.g. the article's ref: empty at its top, full at its end. */
  target?: RefObject<HTMLElement | null>;
  /** Trail the scroll on a soft spring (default), or follow it exactly. */
  smooth?: boolean;
  /** The bar's edge, e.g. "bottom". */
  position?: "top" | "bottom";
  /** Pin the bar to the window (default), or to its positioned parent with false, e.g. inside a scrolling panel. */
  fixed?: boolean;
  /** The bar's height or the ring's stroke, in px, e.g. 3. */
  thickness?: number;
  /** The ring's size, in px, e.g. 32. */
  size?: number;
  ref?: Ref<HTMLDivElement>;
}
```

### Types

```ts
export type ScrollProgressVariant = "bar" | "circle";
```

Live demo: https://kiln.sidemaxx.ing/glass/effects/scroll-progress. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/scroll-progress.tsx`.
