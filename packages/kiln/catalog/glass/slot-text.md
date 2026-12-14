# Slot text

Liquid Glass theme · Effects · component · ported from Arc (MIT)

Text and numbers that spin into a new value on slot-machine reels, or roll over letter by letter, landing left to right.

```tsx
import { SlotText } from "@kiln/ui/glass";
```

Search words: slot machine, odometer, flip text, rolling text, price change, text cascade, reel.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { useState } from "react";
import { Button, SegmentedControl } from "@kiln/ui/glass";
import { SlotText } from "@kiln/ui/glass";
import { Rocket } from "lucide-react";

const tile = "w-full rounded-panel bg-panel p-5 shadow-resting";

// ─── Slot text ──────────────────────────────────────────────────────────────────────────────────
const PRICES = { monthly: 24, yearly: 19 };

const LAUNCH_STATES = ["Ready", "Launching", "Live"];

const formatPrice = (n: number) => `$${n}`;

export default function SlotTextDemo() {
  const [period, setPeriod] = useState<"monthly" | "yearly">("monthly");
  const [launch, setLaunch] = useState(0);
  const [visitors, setVisitors] = useState(12_480);
  return (
    <div className={`${tile} flex flex-col gap-5`}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-label leading-5 text-ink-muted">Team plan</p>
          <p className="flex items-baseline gap-1 text-ink">
            <SlotText value={PRICES[period]} format={formatPrice} announce className="text-display font-semibold" />
            <span className="text-body leading-5 text-ink-muted">per seat / month</span>
          </p>
        </div>
        <SegmentedControl
          size="sm"
          aria-label="Billing period"
          value={period}
          onValueChange={(v) => setPeriod(v as "monthly" | "yearly")}
          options={[
            { value: "monthly", label: "Monthly" },
            { value: "yearly", label: "Yearly" },
          ]}
        />
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line pt-4">
        <p className="text-body leading-6 text-ink-muted">
          Visitors today: <SlotText value={visitors} className="font-medium text-ink" />
        </p>
        <Button size="xs" variant="secondary" onClick={() => setVisitors((v) => v + 137)}>
          Refresh
        </Button>
        <p className="text-body leading-6 text-ink-muted">
          Status: <SlotText value={LAUNCH_STATES[launch]!} effect="cascade" className="font-medium text-ink" />
        </p>
        <Button size="xs" variant="ghost" leadingIcon={<Rocket />} onClick={() => setLaunch((l) => (l + 1) % LAUNCH_STATES.length)}>
          Next step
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

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/slot-text.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/effects/slot-text` in the playground.
