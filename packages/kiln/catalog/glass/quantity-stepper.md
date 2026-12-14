# Quantity stepper

Liquid Glass theme · Choice · component · ported from UI Stacks (MIT)

Plus and minus buttons for a count, where minus becomes remove at the lowest value.

```tsx
import { QuantityStepper } from "@kiln/ui/glass";
```

Search words: quantity, stepper, cart, plus minus, counter, remove item.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button, QuantityStepper } from "@kiln/ui/glass";
import { Undo2 } from "lucide-react";
import { useState } from "react";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/* Quantity stepper: cart lines whose minus turns into remove at a quantity of one. */
const CART = [
  { id: "throw", name: "Linen throw", detail: "Oat, 130 × 170 cm", price: 68 },
  { id: "mugs", name: "Stoneware mugs, set of 2", detail: "Speckled sand", price: 34 },
  { id: "candle", name: "Beeswax candle", detail: "Unscented, 40 hour burn", price: 18 },
];

export default function QuantityStepperDemo() {
  const [qty, setQty] = useState<Record<string, number>>({ throw: 1, mugs: 2, candle: 3 });
  const lines = CART.filter((item) => qty[item.id] > 0);
  const removed = CART.length - lines.length;
  const subtotal = lines.reduce((sum, item) => sum + item.price * qty[item.id], 0);
  return (
    <div className="flex w-full max-w-sm flex-col">
      {lines.length > 0 ? (
        <ul className="flex flex-col divide-y divide-line">
          {lines.map((item) => (
            <li key={item.id} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-body font-medium text-ink">{item.name}</p>
                <p className="truncate text-label text-ink-muted">{item.detail}</p>
              </div>
              <QuantityStepper
                size="sm"
                min={1}
                max={10}
                value={qty[item.id]}
                onValueChange={(n) => setQty((q) => ({ ...q, [item.id]: n }))}
                onRemove={() => setQty((q) => ({ ...q, [item.id]: 0 }))}
                aria-label={`Quantity, ${item.name}`}
              />
              <p className="w-16 shrink-0 text-right text-body tabular-nums text-ink">{usd.format(item.price * qty[item.id])}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-6 text-center text-body text-ink-muted">Your cart is empty.</p>
      )}
      <div className="flex min-h-11 items-center justify-between gap-3 border-t border-line pt-3">
        {removed > 0 ? (
          <Button
            size="xs"
            variant="ghost"
            leadingIcon={<Undo2 />}
            onClick={() => setQty((q) => Object.fromEntries(CART.map((item) => [item.id, q[item.id] || 1])))}
          >
            Put back {removed} {removed === 1 ? "item" : "items"}
          </Button>
        ) : (
          <span className="text-label text-ink-muted">Ships in 2 to 3 days</span>
        )}
        <p className="text-body text-ink-muted">
          Subtotal <span className="font-medium tabular-nums text-ink">{usd.format(subtotal)}</span>
        </p>
      </div>
    </div>
  );
}
```

## API

### QuantityStepper

`QuantityStepper(props: QuantityStepperProps)`. Defaults: `defaultValue = 1`, `min = 0`, `max = 99`, `step = 1`, `size = "md"`, `disabled = false`, `"aria-label" = "Quantity"`, `className = ""`.

```ts
export interface QuantityStepperProps {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  size?: QuantityStepperSize;
  /** At the minimum, the minus button turns into a remove button that calls this (a cart line). */
  onRemove?: () => void;
  disabled?: boolean;
  /** Names the value for screen readers, e.g. "Quantity, Linen throw". */
  "aria-label"?: string;
  className?: string;
}
```

### Types

```ts
export type QuantityStepperSize = "sm" | "md";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/choice/quantity-stepper.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/choice/quantity-stepper` in the playground.
