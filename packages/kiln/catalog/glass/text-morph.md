# Text morph

Liquid Glass theme · Effects · component · ported from Arc (MIT)

Changes a short label into the next in place, keeping the letters they share; use it for buttons and statuses that change as work goes on.

```tsx
import { TextMorph } from "@kilnui/react/glass";
```

Search words: morphing text, animated label, text transition, status text, magic move, letter animation.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button, TextMorph } from "@kilnui/react/glass";
import { useEffect, useState } from "react";

/* Text morph: the dome control's label and status morph from one word to the next as the roof opens. */
const STEPS = {
  closed: { status: "Closed", action: "Open the dome" },
  opening: { status: "Opening", action: "Opening the dome" },
  open: { status: "Open to the south", action: "Close the dome" },
} as const;
type Step = keyof typeof STEPS;

export default function TextMorphDemo() {
  const [step, setStep] = useState<Step>("closed");
  useEffect(() => {
    if (step !== "opening") return;
    const id = setTimeout(() => setStep("open"), 1400);
    return () => clearTimeout(id);
  }, [step]);
  return (
    <div className="flex w-full max-w-xs flex-col gap-4 rounded-panel bg-panel p-5 shadow-resting">
      <div>
        <p className="text-body font-medium leading-5 text-ink">Main dome</p>
        <p className="text-label leading-5 text-ink-muted">
          Roof: <TextMorph text={STEPS[step].status} className="font-medium text-ink" />
        </p>
      </div>
      <Button size="sm" className="self-start" disabled={step === "opening"} onClick={() => setStep(step === "open" ? "closed" : "opening")}>
        <TextMorph text={STEPS[step].action} />
      </Button>
    </div>
  );
}
```

## API

### TextMorph

One short line that morphs into the next in place: letters both texts share glide to their new places, new letters
rise and sharpen in one after another, and leaving ones blur away, while the width follows on a spring so the text
around it glides instead of jumping. For words that change a few letters at a time, such as Publish, Publishing and
Published. It stays on one line.

`TextMorph(props: TextMorphProps)`. Defaults: `as = "span"`, `className = ""`.

```ts
export interface TextMorphProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
  /** The text; a new value morphs from the last one, e.g. "Publishing" after "Publish". Screen readers read it as written. */
  text: string;
  /** The element it renders as, e.g. "h2" for a title that changes with a tab. */
  as?: TextMorphElement;
  ref?: Ref<HTMLElement>;
}
```

### Types

```ts
export type TextMorphElement = "span" | "div" | "p" | "strong" | "h1" | "h2" | "h3" | "h4";
```

Live demo: https://kiln.sidemaxx.ing/glass/effects/text-morph. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/text-morph.tsx`.
