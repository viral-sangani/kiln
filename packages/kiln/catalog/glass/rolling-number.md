# Rolling number

Liquid Glass theme · Data display · component · ported from UI Stacks (MIT)

A figure that counts or rolls its digits to a new value, counts up in view, can hide behind dots, and shows the change in a chip.

```tsx
import { RollingNumber } from "@kiln/ui/glass";
```

Search words: animated number, counter, odometer, number ticker, count up, delta chip, digit roll, animated counter, hide balance, masked number.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button, RollingNumber } from "@kiln/ui/glass";
import { ArrowDownLeft, ArrowUpRight, Eye } from "lucide-react";
import { useState } from "react";
import { IconButton } from "@kiln/ui/glass";
import { EyeOff } from "lucide-react";

/** The card most of these demos sit on, the way they would in an app. */
const panel = "w-full rounded-panel bg-panel p-4 shadow-resting";

// ─── Rolling number: the seed library fund, overdue packets and the plant fair gate ────────────
export default function RollingNumberDemo() {
  // Whole cents, so every sum stays exact.
  const [balance, setBalance] = useState(84_215);
  const [hidden, setHidden] = useState(false);
  const [tickets, setTickets] = useState(17);
  const [visitors, setVisitors] = useState(1_386);
  return (
    <div className={`${panel} flex flex-col gap-5`}>
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-1">
          <p className="text-label leading-5 text-ink-muted">Seed library fund</p>
          <IconButton
            size="xs"
            variant="ghost"
            aria-label={hidden ? "Show the fund" : "Hide the fund"}
            aria-pressed={hidden}
            onClick={() => setHidden((h) => !h)}
          >
            {hidden ? <EyeOff /> : <Eye />}
          </IconButton>
        </div>
        {/* Masked, the digits turn to dots and the chip hides; screen readers hear the mask label instead. */}
        <RollingNumber value={balance / 100} currency="GBP" locale="en-GB" label="Seed library fund" masked={hidden} maskLabel="Fund hidden" />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" leadingIcon={<ArrowDownLeft />} onClick={() => setBalance((b) => b + 2_500)}>
            Donation of £25.00
          </Button>
          <Button size="sm" variant="secondary" leadingIcon={<ArrowUpRight />} disabled={balance < 1_240} onClick={() => setBalance((b) => b - 1_240)}>
            Envelopes, £12.40
          </Button>
        </div>
      </div>
      <div className="flex flex-col gap-1 border-t border-line pt-4">
        <p className="text-label leading-5 text-ink-muted">Packets overdue</p>
        {/* Fewer overdue packets is the good news here, so a drop shows green. */}
        <RollingNumber
          value={tickets}
          size="md"
          format={(v) => Math.round(v).toLocaleString("en-US")}
          goodDirection="down"
          label="Packets overdue"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="xs" variant="secondary" disabled={tickets === 0} onClick={() => setTickets((t) => Math.max(0, t - 3))}>
            3 come back
          </Button>
          <Button size="xs" variant="ghost" onClick={() => setTickets((t) => t + 1)}>
            1 more late
          </Button>
        </div>
      </div>
      <div className="flex flex-col gap-1 border-t border-line pt-4">
        <p className="text-label leading-5 text-ink-muted">At the spring plant fair now</p>
        {/* Each digit rolls on its own reel, the first time in view and on every change after. */}
        <RollingNumber
          value={visitors}
          size="md"
          animation="roll"
          startOnView
          delta={false}
          announce={false}
          format={(v) => Math.round(v).toLocaleString("en-US")}
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="xs" variant="secondary" onClick={() => setVisitors((v) => v + 38)}>
            A coach of 38 arrives
          </Button>
          <Button size="xs" variant="ghost" disabled={visitors < 90} onClick={() => setVisitors((v) => v - 90)}>
            90 head home
          </Button>
        </div>
      </div>
    </div>
  );
}
```

## API

### RollingNumber

A number that counts from the last shown value to the new one in place, with a chip for the change: up in green,
down in red. It can roll its digits like an odometer instead, count up as it scrolls into view, and hide its digits
behind dots.

`RollingNumber(props: RollingNumberProps)`. Defaults: `locale = "en-US"`, `currency = "USD"`, `size = "lg"`, `goodDirection = "up"`, `animation = "count"`, `stagger = 0.04`, `startOnView = false`, `masked = false`, `maskLabel = "Hidden"`, `announce = true`, `className = ""`.

```ts
export interface RollingNumberProps extends Omit<ComponentProps<"span">, "children"> {
  /** The number to show. When it changes, it counts from the last shown value to the new one, in place. */
  value: number;
  /** Turns the number into text, on every frame of the count; currency, separators and units stay put. Default: `currency` with cents in `locale`. */
  format?: (value: number) => string;
  /** BCP 47 locale for the default format, e.g. "de-DE" (default "en-US"). */
  locale?: string;
  /** ISO 4217 currency for the default format, e.g. "EUR" (default "USD"). */
  currency?: string;
  /** md: 20 px figures with a 20 px chip. lg: 36 px figures with a 24 px chip (default). */
  size?: RollingNumberSize;
  /**
   * The chip after the number. Leave it out and it shows the last change once the value moves
   * (+$1,284.60); pass a number to show that change instead; false hides it.
   */
  delta?: number | false;
  /** Formats the chip's amount, without its sign. Defaults to `format`. */
  formatDelta?: (amount: number) => string;
  /** Which way is good news: up (default) shows a rise in green and a fall in red; down swaps them. */
  goodDirection?: RollingNumberDirection;
  /**
   * How a change plays: "count" (default) runs the whole number from the old value to the new one; "roll" turns each
   * digit on its own reel, like an odometer, in the direction the number moved, e.g. for a live visitor count.
   */
  animation?: RollingNumberAnimation;
  /** Seconds between digits as they land, left to right, when they roll in on entry or out of `masked`, e.g. 0.06. */
  stagger?: number;
  /** Count (or roll) up from zero the first time it scrolls into view, e.g. for a row of stats on a landing page. */
  startOnView?: boolean;
  /** Shows a dot in place of each digit, e.g. to hide a balance until asked; turning it off rolls the digits in. The chip hides too. */
  masked?: boolean;
  /** What screen readers hear in place of the value while it is masked, e.g. "Balance hidden". */
  maskLabel?: string;
  /** Reads the final value out once each count lands, in a polite live region (default true). Turn it off for numbers that change every second. */
  announce?: boolean;
  /** Spoken before the value in the announcement, e.g. "Available balance". */
  label?: string;
}
```

### Types

```ts
export type RollingNumberSize = "md" | "lg";

export type RollingNumberDirection = "up" | "down";

export type RollingNumberAnimation = "count" | "roll";
```

Live demo: https://kiln.sidemaxx.ing/glass/data-display/rolling-number. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/rolling-number.tsx`.
