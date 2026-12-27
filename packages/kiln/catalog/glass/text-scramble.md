# Text scramble

Liquid Glass theme · Effects · component · ported from beUI (MIT)

Scrambles text through random letters before it settles; use it for codes, keys and short nav labels that should feel technical.

```tsx
import { TextScramble } from "@kilnui/react/glass";
```

Search words: scramble text, decrypt effect, hacker text, glitch text, shuffle letters, matrix text.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button, TextScramble } from "@kilnui/react/glass";
import { RefreshCw } from "lucide-react";
import { useState } from "react";

/* Text scramble: a site's nav that scrambles on hover, and a door code that decodes when a new one is issued. */
const NAV = ["Tonight", "Telescopes", "Events", "Visit"];
const CODES = ["ORION-4417", "LYRA-0923", "CYGNUS-2286"];

export default function TextScrambleDemo() {
  const [code, setCode] = useState(0);
  return (
    <div className="flex w-full max-w-sm flex-col gap-5 rounded-panel bg-panel p-5 shadow-resting">
      <nav aria-label="Observatory" className="-mx-2 flex flex-wrap gap-1">
        {NAV.map((item) => (
          <a
            key={item}
            href={`#${item.toLowerCase()}`}
            className="inline-flex h-8 items-center rounded-control-sm px-2 text-label font-medium text-ink-muted outline-none transition-colors hover:bg-tint hover:text-ink focus-visible:ring-2 focus-visible:ring-signal"
          >
            <TextScramble text={item} playOnHover />
          </a>
        ))}
      </nav>
      <div className="flex flex-col gap-1">
        <p className="text-label leading-5 text-ink-muted">Late-entry door code</p>
        <div className="flex flex-wrap items-center gap-3">
          <TextScramble text={CODES[code]!} className="font-mono text-title-sm font-medium leading-7 tracking-wide text-ink" />
          <Button size="xs" variant="secondary" leadingIcon={<RefreshCw />} onClick={() => setCode((i) => (i + 1) % CODES.length)}>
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

Live demo: https://kiln.sidemaxx.ing/glass/effects/text-scramble. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/text-scramble.tsx`.
