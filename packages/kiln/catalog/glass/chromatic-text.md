# Chromatic text

Liquid Glass theme · Effects · component · ported from beUI (MIT)

Cycles the last word of a headline through several words behind an edge of colour; use it for a hero that names several audiences or uses.

```tsx
import { ChromaticText } from "@kiln/ui/glass";
```

Search words: rotating words, gradient text, rainbow text, word rotator, typewriter alternative, hero headline, color sweep.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { ChromaticText } from "@kiln/ui/glass";

/* Chromatic text: a headline whose last word is swept in by an edge of colour, one sight after another, resting on the last. */
export default function ChromaticTextDemo() {
  return (
    <div className="flex w-full flex-col items-start gap-3 rounded-panel bg-panel p-6 shadow-resting">
      <h2 className="m-0 text-display-sm font-semibold leading-9 tracking-tight text-ink">
        <ChromaticText prefix="Tonight, see" words={["Jupiter's moons", "the Orion Nebula", "the Pleiades", "Saturn's rings"]} hold={0.6} duration={1.1} />
      </h2>
      <p className="max-w-[44ch] text-body leading-6 text-ink-muted">Clear skies from nine. Our guides will point the big telescope at whatever is highest.</p>
    </div>
  );
}
```

## API

### ChromaticText

A line whose last word is revealed by a moving edge of colour, then settles in ink; with several words it reveals
them one after another in the same place, so the words before never shift. Screen readers read the phrase with the
word on screen.

`ChromaticText(props: ChromaticTextProps)`. Defaults: `palette = "viz"`, `duration = 1.2`, `delay = 0`, `hold = 1.2`, `loop = false`, `paused = false`, `startOnView = true`, `className = ""`.

```ts
export interface ChromaticTextProps extends Omit<ComponentProps<"span">, "children"> {
  /** The words that stay put before the changing one, e.g. "Built for". Leave it out to reveal the words alone. */
  prefix?: string;
  /** The words revealed one after another, e.g. ["designers", "engineers", "everyone"]. One word reveals once. */
  words: string[];
  /** Which tokens colour the moving edge: the chart hues ("viz"), the accent family ("signal") or the AI accent ("ai"). */
  palette?: ChromaticTextPalette;
  /** Seconds the colour takes to sweep across a word, e.g. 1.6. */
  duration?: number;
  /** Seconds to wait before the first sweep, e.g. 0.3. */
  delay?: number;
  /** Seconds a revealed word rests before the next one, e.g. 1.2. */
  hold?: number;
  /** Start over after the last word. Off by default: it plays through once and rests on the last word. A loop pauses
   *  while pointed at; give people a way to stop it with `paused` too. */
  loop?: boolean;
  /** Hold on the current word, e.g. from a Pause button next to a looping headline. */
  paused?: boolean;
  /** Wait until it scrolls into view before the first sweep (default). */
  startOnView?: boolean;
}
```

### Types

```ts
export type ChromaticTextPalette = "viz" | "signal" | "ai";
```

Live demo: https://kiln.sidemaxx.ing/glass/effects/chromatic-text. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/chromatic-text.tsx`.
