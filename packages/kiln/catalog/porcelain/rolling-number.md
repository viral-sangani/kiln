# Rolling number

Porcelain theme · Data display · component · ported from UI Stacks (MIT)

A figure that counts to its new value when it changes, with a chip showing the change in green or red.

```tsx
import { RollingNumber } from "@kiln/ui/porcelain";
```

Search words: animated number, counter, odometer, number ticker, count up, delta chip.

## Example

```tsx
"use client";

import { Button, RollingNumber } from "@kiln/ui/porcelain";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { useState } from "react";

/** The card most of these demos sit on, the way they would in an app. */
const panel = "w-full rounded-panel bg-panel p-4 shadow-resting";

// ─── Rolling number ─────────────────────────────────────────────────────────────────────────────
export default function RollingNumberDemo() {
  // Whole cents, so every sum stays exact.
  const [balance, setBalance] = useState(1_248_035);
  const [tickets, setTickets] = useState(42);
  return (
    <div className={`${panel} flex flex-col gap-5`}>
      <div className="flex flex-col gap-1">
        <p className="text-label leading-5 text-ink-muted">Available balance</p>
        <RollingNumber value={balance / 100} label="Available balance" />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" leadingIcon={<ArrowDownLeft />} onClick={() => setBalance((b) => b + 128_460)}>
            Receive $1,284.60
          </Button>
          <Button size="sm" variant="secondary" leadingIcon={<ArrowUpRight />} disabled={balance < 48_000} onClick={() => setBalance((b) => b - 48_000)}>
            Pay $480.00
          </Button>
        </div>
      </div>
      <div className="flex flex-col gap-1 border-t border-line pt-4">
        <p className="text-label leading-5 text-ink-muted">Open support tickets</p>
        {/* Fewer tickets is the good news here, so a drop shows green. */}
        <RollingNumber
          value={tickets}
          size="md"
          format={(v) => Math.round(v).toLocaleString("en-US")}
          goodDirection="down"
          label="Open support tickets"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="xs" variant="secondary" disabled={tickets === 0} onClick={() => setTickets((t) => Math.max(0, t - 5))}>
            Resolve 5
          </Button>
          <Button size="xs" variant="ghost" onClick={() => setTickets((t) => t + 2)}>
            2 new tickets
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
down in red.

`RollingNumber(props: RollingNumberProps)`. Defaults: `format = formatUsd`, `size = "lg"`, `goodDirection = "up"`, `announce = true`, `className = ""`.

```ts
export interface RollingNumberProps {
  /** The number to show. When it changes, it counts from the last shown value to the new one, in place. */
  value: number;
  /** Turns the number into text, on every frame of the count; currency, separators and units stay put. Default: US dollars with cents. */
  format?: (value: number) => string;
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
  /** No longer used: the whole number counts at once, so there is nothing to stagger. Still accepted, so older code keeps working. */
  stagger?: number;
  /** Reads the final value out once each count lands, in a polite live region (default true). Turn it off for numbers that change every second. */
  announce?: boolean;
  /** Spoken before the value in the announcement, e.g. "Available balance". */
  label?: string;
  className?: string;
}
```

### Types

```ts
export type RollingNumberSize = "md" | "lg";

export type RollingNumberDirection = "up" | "down";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/rolling-number.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=porcelain#/data-display/rolling-number` in the playground.
