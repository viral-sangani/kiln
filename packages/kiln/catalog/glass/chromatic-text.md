# Chromatic text

Liquid Glass theme · Effects · component · ported from beUI (MIT)

A headline whose last word is revealed by a moving edge of colour, cycling through several words in the same place.

```tsx
import { ChromaticText } from "@kiln/ui/glass";
```

Search words: rotating words, gradient text, rainbow text, word rotator, typewriter alternative, hero headline, color sweep.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { useState } from "react";
import { Button } from "@kiln/ui/glass";
import { ChromaticText } from "@kiln/ui/glass";
import { RotateCcw } from "lucide-react";

const tile = "w-full rounded-panel bg-panel p-5 shadow-resting";

// ─── Chromatic text ─────────────────────────────────────────────────────────────────────────────
export default function ChromaticTextDemo() {
  const [run, setRun] = useState(0);
  return (
    <div className={`${tile} flex flex-col items-start gap-4`}>
      <h2 className="m-0 text-display-sm font-semibold leading-9 tracking-tight">
        <ChromaticText key={run} prefix="Built for" words={["designers", "engineers", "writers", "everyone"]} />
      </h2>
      <p className="max-w-[44ch] text-body leading-6 text-ink-muted">One workspace for the people who make the product, from the first sketch to the release.</p>
      <Button size="sm" variant="ghost" leadingIcon={<RotateCcw />} onClick={() => setRun((n) => n + 1)}>
        Replay
      </Button>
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

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/chromatic-text.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/effects/chromatic-text` in the playground.
