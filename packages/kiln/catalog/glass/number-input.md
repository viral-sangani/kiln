# Number input

Liquid Glass theme · Text entry · component · ported from UI Stacks (MIT)

A number field with steppers, limits and a unit that reads numbers in the locale's own way; its pill look is a cart line's quantity.

```tsx
import { NumberInput, numberInputLabels } from "@kiln/ui/glass";
```

Search words: number field, stepper, numeric input, spin button, increment, quantity stepper, cart quantity, plus minus, percent input.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { NumberInput } from "@kiln/ui/glass";
import { useState } from "react";

const eur = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });

const HOURLY = 48;

/* A repair ticket at the counter: hours of labour, and the parts going on the bike. */
const PARTS = [
  { id: "chain", name: "11-speed chain", price: 34.5 },
  { id: "pads", name: "Disc brake pads, pair", price: 18 },
  { id: "tube", name: "Inner tube 700×28c", price: 7.9 },
];

export default function NumberInputDemo() {
  const [hours, setHours] = useState<number | null>(1.5);
  const [qty, setQty] = useState<Record<string, number>>({ chain: 1, pads: 2, tube: 1 });
  const lines = PARTS.filter((part) => qty[part.id] > 0);
  const total = (hours ?? 0) * HOURLY + lines.reduce((sum, part) => sum + part.price * qty[part.id], 0);
  return (
    <div className="flex w-full max-w-[380px] flex-col gap-3">
      <NumberInput
        label="Labour"
        variant="end"
        value={hours}
        onValueChange={setHours}
        min={0}
        max={12}
        step={0.5}
        unit="h"
        hint={`${eur.format(HOURLY)} an hour`}
      />
      <ul className="flex flex-col divide-y divide-line">
        {lines.map((part) => (
          <li key={part.id} className="flex items-center gap-3 py-2">
            <span className="min-w-0 flex-1 truncate text-body text-ink">{part.name}</span>
            <NumberInput
              variant="pill"
              size="sm"
              min={1}
              max={10}
              value={qty[part.id]}
              onValueChange={(n) => setQty((q) => ({ ...q, [part.id]: n ?? 1 }))}
              onRemove={() => setQty((q) => ({ ...q, [part.id]: 0 }))}
              aria-label={`Quantity, ${part.name}`}
            />
            <span className="w-16 shrink-0 text-end text-body tabular-nums text-ink">{eur.format(part.price * qty[part.id])}</span>
          </li>
        ))}
      </ul>
      <p className="flex items-baseline justify-between gap-3 border-t border-line pt-3">
        <span className="text-label text-ink-muted">Estimate</span>
        <span className="text-body font-medium tabular-nums text-ink">{eur.format(total)}</span>
      </p>
    </div>
  );
}
```

## API

### NumberInput

`NumberInput(props: NumberInputProps)`. Defaults: `min = -Infinity`, `max = Infinity`, `locale = "en-US"`, `variant = "split"`, `size = "md"`, `disabled = false`, `className = ""`.

```ts
export interface NumberInputProps extends NativeInput {
  /** The number, when you control it; null when the field is empty. */
  value?: number | null;
  /** The number it starts with, e.g. 2. Null starts empty. Default: 0, or `min` when that is above 0. */
  defaultValue?: number | null;
  /** Called with the clamped, rounded number, or null once the field is emptied: on each step, and when typing is
   *  committed (Enter or leaving the field). */
  onValueChange?: (value: number | null) => void;
  /** The lowest number, e.g. 0. */
  min?: number;
  /** The highest number, e.g. 12. */
  max?: number;
  /** One press of a stepper or an arrow key, e.g. 0.5. Shift, Page Up and Page Down move ten steps. Default 1, or 0.01
   *  (one percent) in a percent field. */
  step?: number;
  /** Text after the number, e.g. "bikes", "%" or "kg". */
  unit?: ReactNode;
  /** Text before the number, e.g. "$". */
  prefix?: ReactNode;
  /** How the number reads when not being typed, e.g. `{ style: "percent" }`, where 0.6 shows 60% and typing 60 gives 0.6.
   *  Defaults to the locale's grouping with the step's decimals. */
  formatOptions?: Intl.NumberFormatOptions;
  /** The locale that writes and reads the number, e.g. "de-DE" for 1.250,5. Default "en-US". */
  locale?: string;
  variant?: NumberInputVariant;
  /** 32, 36 or 40 px tall, as Input. */
  size?: NumberInputSize;
  label?: ReactNode;
  /** Helper text under the field. An error takes its place. */
  hint?: ReactNode;
  /** Error text under the field; turns the edge red. */
  error?: ReactNode;
  disabled?: boolean;
  /** The name the plain number posts under, e.g. "quantity". */
  name?: string;
  /** The id of the form it posts with, when it sits outside it. */
  form?: string;
  /** Stops the form from sending while the field is empty. */
  required?: boolean;
  /** At the minimum, the minus turns into a remove button that calls this, as on a cart line. */
  onRemove?: () => void;
  /** Replace any word, e.g. for another language. */
  labels?: Partial<NumberInputLabels>;
  /** Class for the wrapper that holds the label, the field and the message. */
  className?: string;
}
```

### Also exported

```ts
/** Every word the field says. `{name}` is filled in. */
const numberInputLabels = {
  increase: "Increase",
  decrease: "Decrease",
  /** The minus button at the minimum when `onRemove` is set. `{name}` is the field's name, or "item". */
  remove: "Remove {name}",
  item: "item",
}
```

### Types

```ts
export type NumberInputSize = "sm" | "md" | "lg";

/** split: − value +, with the value centred. end: the value at the start and both steppers at the end. pill: a compact
 *  rounded control for a cart line or a guest count. */
export type NumberInputVariant = "split" | "end" | "pill";

export type NumberInputLabels = typeof numberInputLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/text-entry/number-input. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/text-entry/number-input.tsx`.
