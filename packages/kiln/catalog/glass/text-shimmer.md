# Text shimmer

Liquid Glass theme · Effects · component · ported from Arc (MIT)

Sweeps a soft light across a status line while work goes on, then settles to plain text; use it for thinking and generating steps.

```tsx
import { TextShimmer } from "@kilnui/react/glass";
```

Search words: shimmer text, loading text, shiny text, thinking, AI status, gradient sweep, skeleton text.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button, TextShimmer } from "@kilnui/react/glass";
import { Check, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";

/* Text shimmer: the status line of an assistant planning tonight's targets, shimmering while it works. */
const STEPS = ["Reading the cloud forecast", "Checking what is above the trees", "Ordering targets by height"];

export default function TextShimmerDemo() {
  const [step, setStep] = useState(0);
  const done = step >= STEPS.length;
  useEffect(() => {
    if (done) return;
    const id = setTimeout(() => setStep((s) => s + 1), 1300);
    return () => clearTimeout(id);
  }, [step, done]);
  return (
    <div className="flex w-full max-w-xs flex-col gap-3 rounded-panel bg-panel p-5 shadow-resting">
      <div className="flex items-center gap-2">
        {done ? <Check size={16} className="text-positive" aria-hidden /> : <Sparkles size={16} className="text-ai" aria-hidden />}
        <TextShimmer text={done ? "Plan ready: 6 targets" : STEPS[step]!} active={!done} className="text-body font-medium leading-5" />
      </div>
      <p className="text-label leading-5 text-ink-muted">{done ? "Starting with Jupiter at 21:10." : "This takes a few seconds."}</p>
      <Button size="sm" variant="secondary" className="self-start" disabled={!done} onClick={() => setStep(0)}>
        Plan again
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

Live demo: https://kiln.sidemaxx.ing/glass/effects/text-shimmer. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/text-shimmer.tsx`.
