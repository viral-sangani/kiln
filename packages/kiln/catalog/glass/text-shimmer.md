# Text shimmer

Liquid Glass theme · Effects · component · ported from Arc (MIT)

A soft light sweeping across a status line such as Generating summary while work goes on, settling to solid text when it is done.

```tsx
import { TextShimmer } from "@kiln/ui/glass";
```

Search words: shimmer text, loading text, shiny text, thinking, AI status, gradient sweep, skeleton text.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { useEffect, useState } from "react";
import { Button } from "@kiln/ui/glass";
import { TextShimmer } from "@kiln/ui/glass";
import { RotateCcw, Sparkles } from "lucide-react";

const tile = "w-full rounded-panel bg-panel p-5 shadow-resting";

// ─── Text shimmer ───────────────────────────────────────────────────────────────────────────────
const SUMMARY_STEPS = ["Reading 12 files", "Drafting the summary", "Checking links"];

export default function TextShimmerDemo() {
  const [step, setStep] = useState(0);
  const done = step >= SUMMARY_STEPS.length;
  useEffect(() => {
    if (done) return;
    const id = window.setTimeout(() => setStep((s) => s + 1), 1800);
    return () => window.clearTimeout(id);
  }, [step, done]);
  return (
    <div className={`${tile} flex flex-col gap-4`}>
      <div className="flex items-center gap-2">
        <Sparkles size={16} className={done ? "text-positive" : "text-ai"} aria-hidden />
        <TextShimmer text={done ? "Summary ready" : SUMMARY_STEPS[step]!} active={!done} className="text-body font-medium leading-5" />
      </div>
      <p className="text-label leading-5 text-ink-muted">{done ? "3 sections, 214 words." : "This usually takes a few seconds."}</p>
      <Button size="sm" variant="secondary" leadingIcon={<RotateCcw />} disabled={!done} onClick={() => setStep(0)}>
        Summarize again
      </Button>
    </div>
  );
}
```

## API

### TextShimmer

A calm light sweeping across a short status line, such as "Thinking" or "Generating summary", to show that work is
going on. The band is the text colour over a muted base; it pauses off screen and while the tab is hidden. When
`active` turns false the band glides off and the text settles to solid. It sets `aria-busy`; announce the result
from your own live region.

`TextShimmer(props: TextShimmerProps)`. Defaults: `active = true`, `duration = 1.8`, `as = "span"`, `className = ""`.

```ts
export interface TextShimmerProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
  /** The status line, e.g. "Generating summary". Keep it to one short line; a new text rises in place. */
  text: string;
  /** Sweep while work is going on (default). False lets a band in flight glide off and the text settle to solid. */
  active?: boolean;
  /** Seconds for one sweep across the text, e.g. 2.4 for a calmer pace. */
  duration?: number;
  /** The element it renders as, e.g. "p". */
  as?: TextShimmerElement;
  ref?: Ref<HTMLElement>;
}
```

### Types

```ts
export type TextShimmerElement = "span" | "p" | "div" | "h2" | "h3" | "h4";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/text-shimmer.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/effects/text-shimmer` in the playground.
