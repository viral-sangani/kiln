# Scroll progress

Liquid Glass theme · Effects · component · ported from beUI (MIT)

How far the reader is through the page or an article, as a thin accent bar along the top or a small ring.

```tsx
import { ScrollProgress } from "@kiln/ui/glass";
```

Search words: reading progress, progress bar, scroll indicator, scroll bar, read time, article progress.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { useRef } from "react";
import { ScrollProgress } from "@kiln/ui/glass";

const scrollBox = "relative h-72 overflow-y-auto rounded-panel bg-panel shadow-resting outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

// ─── Scroll progress ────────────────────────────────────────────────────────────────────────────
const ARTICLE = [
  "Release notes are the one document every customer reads. They are also the one most teams write last, in a hurry, from memory.",
  "We started drafting ours from merged pull requests instead. Each one already says what changed and why; the draft only has to group them and drop the internal ones.",
  "The first week saved us about two hours. The second week, the notes got better, because the review was about wording rather than recall.",
  "Three habits made it stick: titles written for customers, one label per change, and a reviewer who was not on the project.",
  "None of this needs a tool. A shared template and fifteen minutes on Friday will take you most of the way.",
];

export default function ScrollProgressDemo() {
  const box = useRef<HTMLDivElement>(null);
  return (
    <div className="relative w-full">
      <ScrollProgress container={box} fixed={false} className="rounded-t-panel" />
      <div ref={box} role="region" aria-label="Article" tabIndex={0} className={scrollBox}>
        <div className="sticky top-0 flex items-center justify-between gap-3 bg-panel px-5 py-3 shadow-[0_1px_0_var(--kiln-line-soft)]">
          <p className="truncate text-body font-medium leading-5 text-ink">Writing release notes in fifteen minutes</p>
          <ScrollProgress variant="circle" container={box} size={24} />
        </div>
        <div className="flex flex-col gap-4 px-5 py-4 text-body leading-6 text-ink-muted">
          {ARTICLE.map((paragraph) => (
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

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/scroll-progress.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/effects/scroll-progress` in the playground.
