# Text scramble

Liquid Glass theme · Effects · component · ported from beUI (MIT)

Text that scrambles through random characters and resolves letter by letter when it changes, mounts or is pointed at.

```tsx
import { TextScramble } from "@kiln/ui/glass";
```

Search words: scramble text, decrypt effect, hacker text, glitch text, shuffle letters, matrix text.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { useState } from "react";
import { Button } from "@kiln/ui/glass";
import { TextScramble } from "@kiln/ui/glass";
import { KeyRound } from "lucide-react";

const tile = "w-full rounded-panel bg-panel p-5 shadow-resting";

// ─── Text scramble ──────────────────────────────────────────────────────────────────────────────
const INVITE_CODES = ["KILN-7Q4M-2XRT", "KILN-H8ZD-5NWA", "KILN-3PCV-9LKE"];

const NAV_ITEMS = ["Work", "About", "Journal", "Contact"];

export default function TextScrambleDemo() {
  const [index, setIndex] = useState(0);
  return (
    <div className={`${tile} flex flex-col gap-5`}>
      <nav aria-label="Studio" className="flex flex-wrap gap-1">
        {NAV_ITEMS.map((item) => (
          <button
            key={item}
            type="button"
            className="inline-flex h-8 items-center rounded-control-sm px-3 text-label font-medium text-ink-muted outline-none transition-colors hover:bg-tint hover:text-ink focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel"
          >
            <TextScramble text={item} playOnHover />
          </button>
        ))}
      </nav>
      <div className="flex flex-col gap-2">
        <p className="text-label leading-5 text-ink-muted">Your invite code</p>
        <div className="flex flex-wrap items-center gap-3">
          <TextScramble text={INVITE_CODES[index]!} className="font-mono text-title-sm font-medium leading-7 tracking-wide text-ink" />
          <Button size="xs" variant="secondary" leadingIcon={<KeyRound />} onClick={() => setIndex((i) => (i + 1) % INVITE_CODES.length)}>
            New code
          </Button>
        </div>
      </div>
    </div>
  );
}
```

## API

### TextScramble

Text that scrambles through random characters and resolves letter by letter, left to right, when it changes. The
line keeps the final text's width throughout, and screen readers read only the final text.

`TextScramble(props: TextScrambleProps)`. Defaults: `glyphs = TEXT_EFFECTS_SCRAMBLE_GLYPHS`, `playOnMount = false`, `playOnHover = false`, `className = ""`.

```ts
export interface TextScrambleProps extends Omit<ComponentProps<"span">, "children"> {
  /** The text it resolves to, e.g. "Access granted". A new value scrambles into place. */
  text: string;
  /** Milliseconds the scramble takes, e.g. 900. By default it grows with the text, from 420 to 760. */
  duration?: number;
  /** The characters unresolved letters cycle through, e.g. "01" for a binary look. */
  glyphs?: string;
  /** Scramble once as it mounts, e.g. for a hero tag line. */
  playOnMount?: boolean;
  /** Scramble again when pointed at or focused, e.g. for a nav item. Inside a link or button, the link or button is what
   *  is pointed at and focused. */
  playOnHover?: boolean;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/text-scramble.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/effects/text-scramble` in the playground.
