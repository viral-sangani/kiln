# Text reveal

Liquid Glass theme · Effects · component · ported from Arc (MIT)

A headline or sentence that rises into place word by word or letter by letter, sharpening out of a soft blur as it appears.

```tsx
import { TextReveal } from "@kiln/ui/glass";
```

Search words: text animation, split text, word reveal, blur in, hero headline, staggered text, animated heading.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { useState } from "react";
import { Button } from "@kiln/ui/glass";
import { TextReveal } from "@kiln/ui/glass";
import { RotateCcw } from "lucide-react";

const tile = "w-full rounded-panel bg-panel p-5 shadow-resting";

// ─── Text reveal ────────────────────────────────────────────────────────────────────────────────
export default function TextRevealDemo() {
  // A new key replays the entrance.
  const [run, setRun] = useState(0);
  return (
    <div className={`${tile} flex flex-col items-start gap-3`}>
      <p className="text-caption font-medium uppercase leading-4 tracking-wide text-ink-muted">Release 2.4</p>
      <TextReveal key={`title-${run}`} as="h2" text={"Ship the release notes\nbefore lunch"} className="max-w-[18ch] text-display-sm font-semibold leading-9 tracking-tight" />
      <TextReveal
        key={`body-${run}`}
        as="p"
        delay={0.35}
        text="Drafts write themselves from merged pull requests, so your team reviews instead of rewriting."
        className="max-w-[44ch] text-body leading-6 text-ink-muted"
      />
      <Button size="sm" variant="ghost" leadingIcon={<RotateCcw />} onClick={() => setRun((n) => n + 1)}>
        Replay
      </Button>
    </div>
  );
}
```

## API

### TextReveal

A headline or sentence that rises into place word by word (or letter by letter), each piece sharpening out of a soft
blur through its own clip. It plays as it mounts, from CSS, so it starts on first paint; change its `key` to replay
it. Screen readers read the plain text once.

`TextReveal(props: TextRevealProps)`. Defaults: `as = "h2"`, `split = "word"`, `delay = 0`, `startOnView = false`, `once = true`, `className = ""`.

```ts
export interface TextRevealProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
  /** The headline or sentence, e.g. "Ship the release notes before lunch". A "\n" starts a new line. */
  text: string;
  /** The element it renders as, e.g. "h1" for a hero. Headings take their name from the text, so it is read once. */
  as?: TextRevealElement;
  /** Rise word by word (default) or letter by letter, e.g. "char" for a short title. */
  split?: TextRevealSplit;
  /** Seconds before the first word rises, e.g. 0.2 to follow an image in. */
  delay?: number;
  /** Seconds between words or letters, e.g. 0.08 for a slower read. By default it shortens for long text, so the last word starts within 0.6 s. */
  stagger?: number;
  /** How soft each word starts, in px, e.g. 12. Default 8 for headings, 4 for body text. */
  blur?: number;
  /** Wait until it scrolls into view before playing, e.g. for a heading further down a landing page. */
  startOnView?: boolean;
  /** With `startOnView`, play only the first time (default), or every time it comes back into view. */
  once?: boolean;
  ref?: Ref<HTMLElement>;
}
```

### Types

```ts
export type TextRevealSplit = "word" | "char";

export type TextRevealElement = "h1" | "h2" | "h3" | "h4" | "p" | "span" | "div";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/text-reveal.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/effects/text-reveal` in the playground.
