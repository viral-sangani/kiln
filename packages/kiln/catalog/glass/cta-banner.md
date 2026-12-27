# CTA banner

Liquid Glass theme · Marketing · component · based on UI Stacks (MIT)

The closing call to action of a page, on a card with a soft light travelling around its edge, aligned to the start or centred.

```tsx
import { CtaBanner } from "@kilnui/react/glass";
```

Search words: call to action, CTA, signup section, footer CTA, conversion, banner, centered CTA, closing section.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { CtaBanner, SegmentedControl } from "@kilnui/react/glass";
import { useState } from "react";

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
        eyebrow="Baked on Saturday morning"
        title="Order by Friday, collect it warm"
        description="Sourdough, rye and cinnamon knots, waiting at the shop with your name on the bag."
        primary={{ label: "Order for Saturday", onClick: () => setNote("Your basket is open. Orders close on Friday at 6 pm.") }}
        secondary={{ label: "See this week's bread", onClick: () => setNote("This week: white sourdough, dark rye, spelt and seeds.") }}
        note={align === "center" ? "Collection from 8 am at the shop on Mill Lane" : undefined}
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
export interface CtaBannerProps extends Omit<ComponentProps<"section">, "title" | "children"> {
  /** A short line above the headline. */
  eyebrow?: ReactNode;
  /** The headline. */
  title: ReactNode;
  /** One line under the headline. */
  description?: ReactNode;
  /** The main action, drawn dark with an arrow. */
  primary: CtaAction;
  /** A quieter action next to it. */
  secondary?: CtaAction;
  /** Holds the light where it is (also stopped under reduced motion). */
  paused?: boolean;
  /** One lap of the light around the edge, in ms. Default 9000. */
  lapDuration?: number;
  /** Heading level of the headline. Default 2. */
  headingLevel?: 2 | 3;
  /** "start": the copy and buttons side by side (default). "center": a centered closing section, the buttons under the copy. */
  align?: "start" | "center";
  /** Fine print under the buttons, e.g. "Orders close at 6 pm for next-day baking". */
  note?: ReactNode;
}
```

### Types

```ts
export interface CtaAction {
  /** The button's words. */
  label: ReactNode;
  /** Renders a link; without it the action is a button. */
  href?: string;
  /** Runs on click. */
  onClick?: (event: MouseEvent<HTMLElement>) => void;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/marketing/cta-banner. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/marketing/cta-banner.tsx`.
