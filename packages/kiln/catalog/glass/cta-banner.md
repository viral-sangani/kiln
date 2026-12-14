# CTA banner

Liquid Glass theme · Marketing · component · ported from UI Stacks (MIT)

The closing call to action of a page, on a card with a soft light travelling around its edge, aligned to the start or centred.

```tsx
import { CtaBanner } from "@kiln/ui/glass";
```

Search words: call to action, CTA, signup section, footer CTA, conversion, banner, centered CTA, closing section.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { CtaBanner, SegmentedControl } from "@kiln/ui/glass";
import { useState } from "react";

// ─── CTA banner ─────────────────────────────────────────────────────────────────────────────────
const CTA_ALIGNS = [
  { value: "start", label: "Start" },
  { value: "center", label: "Center" },
];

export default function CtaBannerDemo() {
  const [align, setAlign] = useState<"start" | "center">("start");
  const [note, setNote] = useState("");
  return (
    <div className="flex w-full flex-col gap-3">
      <SegmentedControl className="self-start" aria-label="Banner alignment" size="sm" options={CTA_ALIGNS} value={align} onValueChange={(next) => setAlign(next as "start" | "center")} />
      <CtaBanner
        align={align}
        eyebrow="Kiln for teams"
        title="Ship your next screen in an afternoon"
        description="Every component in Light and Dark, wired to one set of tokens."
        primary={{ label: "Start free trial", onClick: () => setNote("Workspace created. Your 14-day team trial has started.") }}
        secondary={{ label: "Book a demo", onClick: () => setNote("Thanks. We'll email you a time within one working day.") }}
        note={align === "center" ? "No credit card required" : undefined}
      />
      <p role="status" className="min-h-5 px-1 text-label leading-5 text-ink-muted">
        {note}
      </p>
    </div>
  );
}
```

## API

### CtaBanner

The closing call to action of a page: headline, one line and two buttons on a card whose 1 px edge carries a soft
light that travels slowly around it. The light is three stacked dashes of the same edge path (narrow and bright
over wide and faint, plus a blurred glow), centred on one point, so its ends fade instead of stopping hard.

`CtaBanner(props: CtaBannerProps)`. Defaults: `paused = false`, `lapDuration = 9000`, `headingLevel = 2`, `align = "start"`, `className = ""`.

```ts
export interface CtaBannerProps {
  /** A short line above the headline. */
  eyebrow?: ReactNode;
  title: ReactNode;
  /** One line under the headline. */
  description?: ReactNode;
  primary: CtaAction;
  secondary?: CtaAction;
  /** Holds the light where it is (also stopped under reduced motion). */
  paused?: boolean;
  /** One lap of the light around the edge, in ms. Default 9000. */
  lapDuration?: number;
  /** Heading level of the headline. Default 2. */
  headingLevel?: 2 | 3;
  /** "start": the copy and buttons side by side (default). "center": a centered closing section, the buttons under the copy. */
  align?: "start" | "center";
  /** Fine print under the buttons, e.g. "No credit card required". */
  note?: ReactNode;
  className?: string;
}
```

### Types

```ts
export interface CtaAction {
  label: ReactNode;
  /** Renders a link; without it the action is a button. */
  href?: string;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/marketing/cta-banner.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/marketing/cta-banner` in the playground.
