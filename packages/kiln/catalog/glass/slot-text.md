# Slot text

Liquid Glass theme · Effects · component · ported from Arc (MIT)

Rolls prices, counts and short words to their new value on reels; use it where a value changes after a choice, such as a ticket price.

```tsx
import { SlotText } from "@kilnui/react/glass";
```

Search words: slot machine, odometer, flip text, rolling text, price change, text cascade, reel.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button, SegmentedControl, SlotText } from "@kilnui/react/glass";
import { RefreshCw } from "lucide-react";
import { useState } from "react";

/* Slot text: a ticket price that spins to its new value, and a dome status that rolls letter by letter. */
const PRICES = { adult: 8, child: 4, member: 0 } as const;
type Visitor = keyof typeof PRICES;
const DOME = ["Closed", "Opening", "Open"];

const pounds = (n: number) => (n === 0 ? "Free" : `£${n}`);

export default function SlotTextDemo() {
  const [visitor, setVisitor] = useState<Visitor>("adult");
  const [dome, setDome] = useState(0);
  const [seats, setSeats] = useState(38);
  return (
    <div className="flex w-full max-w-md flex-col gap-5 rounded-panel bg-panel p-5 shadow-resting">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-label leading-5 text-ink-muted">Friday open night</p>
          <p className="flex items-baseline gap-1.5 text-ink">
            <SlotText value={PRICES[visitor]} format={pounds} announce className="text-display font-semibold" />
            <span className="text-body leading-5 text-ink-muted">a seat</span>
          </p>
        </div>
        <SegmentedControl
          size="sm"
          aria-label="Ticket"
          value={visitor}
          onValueChange={(v) => setVisitor(v as Visitor)}
          options={[
            { value: "adult", label: "Adult" },
            { value: "child", label: "Child" },
            { value: "member", label: "Member" },
          ]}
        />
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-line pt-4 text-body leading-6 text-ink-muted">
        <p>
          Seats left: <SlotText value={seats} className="font-medium text-ink" />
        </p>
        <Button size="xs" variant="secondary" leadingIcon={<RefreshCw />} onClick={() => setSeats((s) => Math.max(0, s - 3))}>
          Refresh
        </Button>
        <p>
          Dome: <SlotText value={DOME[dome]!} effect="cascade" className="font-medium text-ink" />
        </p>
        <Button size="xs" variant="ghost" onClick={() => setDome((d) => (d + 1) % DOME.length)}>
          Next
        </Button>
      </div>
    </div>
  );
}
```

## API

### SlotText

Text and numbers that spin into a new value like slot-machine reels: digits count through the wheel in the
direction the number moved, letters shuffle through the alphabet, and the reels stop one after another, left to
right, with a soft landing. Or, as a cascade, the letters roll over one by one. Screen readers read the value.

`SlotText(props: SlotTextProps)`. Defaults: `effect = "reel"`, `duration = 0.9`, `stagger = 0.07`, `spins = 1`, `announce = false`, `className = ""`.

```ts
export interface SlotTextProps extends Omit<ComponentProps<"span">, "children"> {
  /** What to show, e.g. 12480 or "Launching". Numbers pass through `format`; a new value spins into place. */
  value: string | number;
  /** Turns a number into text, e.g. (n) => `$${n.toFixed(2)}`. Defaults to en-US grouping, so 12480 reads 12,480. */
  format?: (value: number) => string;
  /** "reel": every character spins on its own reel, digits counting the way the number moved and letters shuffling,
   *  landing left to right. "cascade": the old letters drop away as the new ones roll in, one after another. */
  effect?: SlotTextEffect;
  /** Seconds the first reel spins, e.g. 1.2; later reels add `stagger`. */
  duration?: number;
  /** Seconds between reels landing, left to right, e.g. 0.1. */
  stagger?: number;
  /** Extra full turns a digit makes before it lands, e.g. 2; 0 rolls straight to the new digit. */
  spins?: number;
  /** Which end the reels line up from when the length changes. Numbers default to "end", so 999 to 1,000 grows on the left. */
  align?: "start" | "end";
  /** Read each new value out politely, e.g. for a price that changes while someone reads. */
  announce?: boolean;
}
```

### Types

```ts
export type SlotTextEffect = "reel" | "cascade";
```

Live demo: https://kiln.sidemaxx.ing/glass/effects/slot-text. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/slot-text.tsx`.
