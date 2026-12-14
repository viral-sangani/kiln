# Parallax

Liquid Glass theme · Effects · component · ported from beUI (MIT)

Content that drifts at its own pace as the page scrolls, for depth in a hero or between sections.

```tsx
import { Parallax } from "@kiln/ui/glass";
```

Search words: parallax scroll, scroll effect, depth, drift, layered background, scroll-linked animation.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { useRef } from "react";
import { Parallax } from "@kiln/ui/glass";

const scrollBox = "relative h-72 overflow-y-auto rounded-panel bg-panel shadow-resting outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

// ─── Parallax ───────────────────────────────────────────────────────────────────────────────────
export default function ParallaxDemo() {
  const box = useRef<HTMLDivElement>(null);
  return (
    <div ref={box} role="region" aria-label="Parallax preview" tabIndex={0} className={scrollBox}>
      <div className="h-24" />
      <div className="relative mx-5 h-64 overflow-hidden rounded-nested bg-inset">
        <Parallax container={box} speed={-0.4} className="absolute inset-x-6 top-10 h-28 rounded-nested bg-signal-wash" aria-hidden />
        <Parallax container={box} speed={0.35} className="absolute right-8 top-28 size-20 rounded-full bg-ai-wash" aria-hidden />
        <div className="relative flex h-full flex-col justify-end gap-1 p-5">
          <p className="text-title font-semibold leading-7 text-ink">Depth without a 3D engine</p>
          <p className="text-body leading-5 text-ink-muted">The shapes behind this text drift at their own pace.</p>
        </div>
      </div>
      <div className="h-48" />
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

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/parallax.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/effects/parallax` in the playground.
