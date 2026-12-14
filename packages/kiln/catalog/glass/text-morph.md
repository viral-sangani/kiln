# Text morph

Liquid Glass theme · Effects · component · ported from Arc (MIT)

A short word or label that morphs into the next one in place, keeping the letters they share and gliding to its new width.

```tsx
import { TextMorph } from "@kiln/ui/glass";
```

Search words: morphing text, animated label, text transition, status text, magic move, letter animation.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { useEffect, useState } from "react";
import { Button } from "@kiln/ui/glass";
import { TextMorph } from "@kiln/ui/glass";
import { Check, Send } from "lucide-react";

const tile = "w-full rounded-panel bg-panel p-5 shadow-resting";

// ─── Text morph ─────────────────────────────────────────────────────────────────────────────────
const PUBLISH_LABELS = { draft: "Publish", busy: "Publishing", done: "Published" } as const;

export default function TextMorphDemo() {
  const [step, setStep] = useState<keyof typeof PUBLISH_LABELS>("draft");
  useEffect(() => {
    if (step !== "busy") return;
    const id = window.setTimeout(() => setStep("done"), 1400);
    return () => window.clearTimeout(id);
  }, [step]);
  return (
    <div className={`${tile} flex flex-col gap-4`}>
      <div>
        <p className="text-body font-medium leading-5 text-ink">Pricing page refresh</p>
        <p className="text-label leading-5 text-ink-muted">
          Status: <TextMorph text={step === "draft" ? "Draft" : step === "busy" ? "Going live" : "Live"} className="font-medium text-ink" />
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" leadingIcon={step === "done" ? <Check /> : <Send />} disabled={step === "busy"} onClick={() => setStep(step === "done" ? "draft" : "busy")}>
          <TextMorph text={step === "done" ? "Unpublish" : PUBLISH_LABELS[step]} />
        </Button>
      </div>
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

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/text-morph.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/effects/text-morph` in the playground.
