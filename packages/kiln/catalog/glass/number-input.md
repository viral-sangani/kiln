# Number input

Liquid Glass theme · Text entry · component · ported from UI Stacks (MIT)

A number field with steppers on both sides or at the end, limits, a unit and press-and-hold repeat.

```tsx
import { NumberInput } from "@kiln/ui/glass";
```

Search words: number field, stepper, numeric input, spin button, increment, quantity.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { NumberInput } from "@kiln/ui/glass";
import { useState } from "react";

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const usd = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });

const SEAT_PRICE = 18;

const GB_PRICE = 0.05;

export default function NumberInputDemo() {
  const [seats, setSeats] = useState(12);
  const [storage, setStorage] = useState(100);
  const total = seats * SEAT_PRICE + storage * GB_PRICE;
  return (
    <div className="flex w-full max-w-[380px] flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        <NumberInput label="Seats" value={seats} onValueChange={setSeats} min={1} max={50} hint={`${usd(SEAT_PRICE)} each`} />
        <NumberInput
          label="Extra storage"
          variant="end"
          value={storage}
          onValueChange={setStorage}
          min={0}
          max={1000}
          step={50}
          unit="GB"
          hint={`${usd(GB_PRICE)} per GB`}
        />
      </div>
      <div className="flex items-baseline justify-between gap-3 border-t border-line pt-3">
        <span className="text-label text-ink-muted">
          {count(seats, "seat", "seats")} and {storage} GB
        </span>
        <span className="text-body font-medium tabular-nums text-ink">{usd(total)} a month</span>
      </div>
    </div>
  );
}
```

## API

### NumberInput

`NumberInput(props: NumberInputProps)`. Defaults: `min = -Infinity`, `max = Infinity`, `step = 1`, `locale = "en-US"`, `variant = "split"`, `size = "md"`, `disabled = false`, `className = ""`.

```ts
export interface NumberInputProps {
  value?: number;
  defaultValue?: number;
  /** Called with the clamped, rounded number: on each step, and when typing is committed (Enter or blur). */
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  /** One press of a stepper or an arrow key. Shift, Page Up and Page Down move ten steps. */
  step?: number;
  /** Text after the number, e.g. "seats", "%" or "kg". */
  unit?: ReactNode;
  /** Text before the number, e.g. "$". */
  prefix?: ReactNode;
  /** How the number reads when not being typed. Defaults to en-US grouping (1,250) with the step's decimals. */
  formatOptions?: Intl.NumberFormatOptions;
  locale?: string;
  variant?: NumberInputVariant;
  size?: NumberInputSize;
  label?: ReactNode;
  /** Helper text under the field. An error takes its place. */
  hint?: ReactNode;
  /** Error text under the field; turns the edge red. */
  error?: ReactNode;
  disabled?: boolean;
  /** Adds a hidden input so the number posts with a form. */
  name?: string;
  id?: string;
  /** Names the field when there is no label. */
  "aria-label"?: string;
  className?: string;
}
```

### Types

```ts
export type NumberInputSize = "sm" | "md";

/** split: − value +, with the value centred. end: the value on the left and both steppers on the right. */
export type NumberInputVariant = "split" | "end";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/text-entry/number-input.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/text-entry/number-input` in the playground.
