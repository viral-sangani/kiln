# Parallax

Liquid Glass theme · Effects · recipe · ported from beUI (MIT)

Moves layers at different speeds as the page scrolls; use it for depth in a hero image or between sections.

```tsx
import { Parallax } from "@kilnui/react/glass";
```

Search words: parallax scroll, scroll effect, depth, drift, layered background, scroll-linked animation.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Parallax } from "@kilnui/react/glass";
import { useRef } from "react";

// Where the stars sit in the sky, as percentages across and down.
const STARS = [
  [8, 22, 2],
  [17, 58, 1],
  [26, 14, 1],
  [34, 40, 2],
  [47, 18, 1],
  [55, 52, 1],
  [63, 30, 2],
  [72, 62, 1],
  [81, 12, 1],
  [90, 44, 2],
  [12, 74, 1],
  [40, 70, 1],
] as const;

/* Parallax: an observatory page's header. As the page scrolls, the stars lag the most, the moon a little less and the
   ridge with its dome almost keeps up, so the sky reads as far away. */
export default function ParallaxDemo() {
  const box = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={box}
      role="region"
      aria-label="Observatory page"
      tabIndex={0}
      className="relative h-80 w-full max-w-2xl overflow-y-auto rounded-panel bg-panel shadow-resting outline-none focus-visible:ring-2 focus-visible:ring-signal"
    >
      <header className="relative h-56 overflow-hidden text-on-contrast dark:text-ink">
        {/* The sky stops above the header's foot, so none of it shows past the ridge's edge as the ridge drifts. */}
        <div className="absolute inset-x-0 top-0 bottom-6 bg-contrast dark:bg-page" />
        <Parallax container={box} speed={-0.4} className="absolute inset-0" aria-hidden>
          {STARS.map(([x, y, size]) => (
            <span
              key={`${x}-${y}`}
              className="absolute rounded-full bg-on-contrast opacity-70 dark:bg-ink"
              style={{ insetInlineStart: `${x}%`, top: `${y}%`, width: size + 1, height: size + 1 }}
            />
          ))}
        </Parallax>
        <Parallax container={box} speed={-0.3} className="absolute end-5 top-6 size-9 rounded-full bg-on-contrast dark:bg-ink" aria-hidden />
        <Parallax container={box} speed={-0.1} className="absolute inset-x-0 -bottom-6 h-24" aria-hidden>
          <svg viewBox="0 0 400 96" preserveAspectRatio="none" className="absolute inset-0 size-full fill-sheet">
            <path d="M0 58 C60 40 110 36 160 44 S260 30 310 38 S380 52 400 48 V96 H0 Z" />
          </svg>
          <svg viewBox="0 0 48 30" className="absolute start-[22%] top-0 h-8 w-12 fill-sheet">
            <path d="M4 30 V18 A20 18 0 0 1 44 18 V30 Z" />
            <rect x="21" y="2" width="6" height="16" rx="2" className="fill-rail-strong" />
          </svg>
        </Parallax>
        <div className="relative flex flex-col gap-1 p-5 pe-16">
          <p className="text-title font-semibold leading-7">Kestrel Ridge Observatory</p>
          <p className="text-body leading-5 opacity-80">412 m up, 40 km from the nearest city lights.</p>
        </div>
      </header>
      <div className="flex flex-col gap-3 bg-sheet px-5 pb-5 pt-2 text-body leading-6 text-ink-muted">
        <p>We run open nights every clear Friday and Saturday, all year round.</p>
        <p>Bring warm clothes: the dome is open to the sky and as cold as the night outside.</p>
        <p>Time at the telescopes comes with every ticket. Book a seat to be sure of a place.</p>
      </div>
    </div>
  );
}
```

## API

### Parallax

Content that drifts at its own pace as it scrolls past, for depth in a hero or between sections. It only decorates:
layout, focus and clicks are untouched, and with reduced motion it stays in place.

`Parallax(props: ParallaxProps)`. Defaults: `speed = 0.3`, `axis = "y"`, `smooth = true`.

```ts
export interface ParallaxProps extends NativeDiv {
  /** What drifts, e.g. a hero image. Leave it out for a shape styled through `className`, e.g. a soft blob behind a heading. */
  children?: ReactNode;
  /** How far it drifts as it crosses the view, as a share of 100 px each way, e.g. 0.5. Positive runs ahead of the page
   *  (it seems nearer); negative lags behind it (it seems farther away). 0.1 to 0.5 reads best. */
  speed?: number;
  /** Drift up and down (default) or sideways as the page scrolls. */
  axis?: "x" | "y";
  /** A scrolling box to follow instead of the page, e.g. a panel's ref. */
  container?: RefObject<HTMLElement | null>;
  /** Trail the scroll on a soft spring (default), or follow it exactly. */
  smooth?: boolean;
  ref?: Ref<HTMLDivElement>;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/effects/parallax. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/parallax.tsx`.
