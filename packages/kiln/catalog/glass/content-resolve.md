# Content resolve

Liquid Glass theme · Effects · component · ported from UI Stacks (MIT)

Holds generated content as skeleton bars in its real layout, then wipes each piece in; use it when an AI writes or refreshes a section.

```tsx
import { ContentResolve } from "@kilnui/react/glass";
```

Search words: loading reveal, skeleton, AI generating, shimmer, content placeholder, streaming reveal.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button, ContentResolve } from "@kilnui/react/glass";
import { RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";

/* Content resolve: an assistant writes tonight's sky summary; its pieces show as bars in their places, then resolve in. */
const FORECASTS = [
  {
    title: "Clear from 21:00, best after the Moon sets",
    body: "Cloud breaks up by nine and stays below 10% until dawn. The Moon sets at 22:40, so faint galaxies are worth waiting for.",
    tags: ["Seeing 4 of 5", "Moonset 22:40", "Wind 8 km/h"],
  },
  {
    title: "Patchy cloud, good gaps around midnight",
    body: "A band of high cloud crosses before 23:00. Jupiter and the Moon will show through it; leave the Andromeda Galaxy for later.",
    tags: ["Seeing 3 of 5", "Gaps at 23:30", "Dew likely"],
  },
];

export default function ContentResolveDemo() {
  const [round, setRound] = useState(0);
  const [writing, setWriting] = useState(false);
  const forecast = FORECASTS[round % FORECASTS.length]!;

  // A stand-in for the model call: the new summary is written for a moment, then resolves in.
  useEffect(() => {
    if (!writing) return;
    const id = setTimeout(() => setWriting(false), 1400);
    return () => clearTimeout(id);
  }, [writing]);

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <ContentResolve loading={writing} label="Writing tonight's summary">
        <article className="rounded-panel bg-panel p-5 shadow-resting">
          <p className="text-caption leading-4 text-ink-muted">Tonight at Kestrel Ridge · updated 18:05</p>
          <h3 className="mt-1 text-title-sm font-medium leading-6 tracking-[-0.01em] text-ink">{forecast.title}</h3>
          <p className="mt-2 text-body leading-5 text-ink-muted">{forecast.body}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {forecast.tags.map((tag) => (
              <span key={tag} className="rounded-chip bg-tint px-2.5 py-0.5 text-caption font-medium leading-4 text-ink-muted">
                {tag}
              </span>
            ))}
          </div>
        </article>
      </ContentResolve>
      <Button
        size="sm"
        variant="secondary"
        className="self-start"
        leadingIcon={<RefreshCw />}
        loading={writing}
        onClick={() => {
          setRound((r) => r + 1);
          setWriting(true);
        }}
      >
        Check the forecast again
      </Button>
    </div>
  );
}
```

## API

### ContentResolve

Shows any content being generated: while `loading`, each line of text, image and pill is a skeleton bar in its
real place under a slow shimmer. When it turns false, a soft shadow sweeps across each bar and the real
piece wipes in behind it, in reading order, all together or at random.

`ContentResolve(props: ContentResolveProps)`. Defaults: `order = "flow"`, `speed = 1`, `seed = 7`, `label = "Generating"`, `className = ""`.

```ts
export interface ContentResolveProps extends Omit<ComponentProps<"div">, "children"> {
  /**
   * True while the content is still being made: its text, images and pills show as skeleton bars in their real
   * places. Turning it false resolves the real content in, piece by piece, under a soft light. Turning it true
   * again folds back to the skeleton.
   */
  loading: boolean;
  /**
   * The real content. It has to be rendered while loading too (with placeholder or final values): the skeleton
   * is measured from it, so the bars sit exactly where the content lands.
   */
  children: ReactNode;
  /** "flow" (reading order, the default), "together" (all at once) or "random". */
  order?: ResolveOrder;
  /** 1 is the default pace, 2 twice as fast, 0.5 half as fast. */
  speed?: number;
  /** Seed for the "random" order, so it is the same on the server and the client. */
  seed?: number;
  /** Read out while loading. Default "Generating". */
  label?: string;
  /** Called once the last piece has resolved. */
  onResolved?: () => void;
}
```

### Types

```ts
export type ResolveOrder = "flow" | "together" | "random";
```

Live demo: https://kiln.sidemaxx.ing/glass/effects/content-resolve. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/content-resolve.tsx`.
