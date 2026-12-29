# Text reveal

Liquid Glass theme · Effects · recipe · ported from Arc (MIT)

Brings a heading in word by word or letter by letter out of a soft blur; use it for the opening line of a page or section.

```tsx
import { TextReveal } from "@kilnui/react/glass";
```

Search words: text animation, split text, word reveal, blur in, hero headline, staggered text, animated heading.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { TextReveal } from "@kilnui/react/glass";

/* Text reveal: an observatory's landing headline that rises in word by word when it scrolls into view. */
export default function TextRevealDemo() {
  return (
    <div className="flex w-full max-w-md flex-col items-start gap-3 rounded-panel bg-panel p-6 shadow-resting">
      <p className="text-caption font-medium uppercase leading-4 tracking-wide text-ink-muted">Kestrel Ridge Observatory</p>
      <TextReveal as="h2" startOnView text={"Saturn's rings, from\nour dome to your eyes"} className="max-w-[20ch] text-display-sm font-semibold leading-9 tracking-tight text-ink" />
      <TextReveal
        as="p"
        startOnView
        delay={0.35}
        text="Every clear Friday our volunteers open the 40 cm telescope to anyone who books a seat."
        className="max-w-[46ch] text-body leading-6 text-ink-muted"
      />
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

Live demo: https://kiln.sidemaxx.ing/glass/effects/text-reveal. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/text-reveal.tsx`.
