# Radio group

Porcelain theme · Choice · component · ported from UI Stacks (MIT)

Exactly one pick from a short list, as plain radios or as cards with a price, stacked or in a grid.

```tsx
import { RadioGroup } from "@kiln/ui/porcelain";
```

Search words: radio buttons, single choice, option cards, plan picker, shipping options, radio cards, radio grid, theme picker.

## Example

```tsx
"use client";

import { RadioGroup, type RadioOption } from "@kiln/ui/porcelain";
import { useState } from "react";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/* Radio group: shipping cards with a price each; the order total follows the pick. */
const ITEMS_TOTAL = 186;

const SHIPPING: (RadioOption & { cost: number })[] = [
  { value: "standard", label: "Standard", description: "4 to 6 business days", cost: 0 },
  { value: "express", label: "Express", description: "2 business days", cost: 12 },
  { value: "overnight", label: "Overnight", description: "Next business day if you order by 2 PM", cost: 28 },
  { value: "courier", label: "Same day courier", description: "Not available for this address", cost: 45, disabled: true },
].map((o) => ({ ...o, meta: o.cost === 0 ? "Free" : usd.format(o.cost) }));

export default function RadioGroupDemo() {
  const [method, setMethod] = useState("express");
  const shipping = SHIPPING.find((o) => o.value === method)?.cost ?? 0;
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <RadioGroup
        label="Shipping method"
        description="Every option comes with tracking."
        layout="cards"
        options={SHIPPING}
        value={method}
        onValueChange={setMethod}
      />
      <p className="flex items-center justify-between border-t border-line pt-3 text-body">
        <span className="text-ink-muted">Order total</span>
        <span className="font-medium tabular-nums text-ink">{usd.format(ITEMS_TOTAL + shipping)}</span>
      </p>
    </div>
  );
}
```

## API

### RadioGroup

`RadioGroup(props: RadioGroupProps)`. Defaults: `validation = "none"`, `size = "md"`, `layout = "list"`, `orientation = "vertical"`, `hideLabel = false`, `disabled = false`, `className = ""`.

```ts
export interface RadioGroupProps {
  options: RadioOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** The question above the options. */
  label?: ReactNode;
  description?: ReactNode;
  /** Error message under the options. Setting it turns the radios red. */
  error?: ReactNode;
  /** Mark the group without a message. `error` wins over this. */
  validation?: "none" | "error";
  size?: "md" | "sm";
  /** List: a radio with its text. Cards: one bordered card per option. */
  layout?: "list" | "cards";
  orientation?: "vertical" | "horizontal";
  /** Up to this many columns, in a grid that wraps, e.g. 3 for theme previews. A narrow container gets fewer, so a
   *  column is never narrower than 9rem (cards) or 7rem (list). */
  columns?: number;
  /** Keep the label and description for screen readers only, when the context already says what the choice is. */
  hideLabel?: boolean;
  /** Adds a hidden input so the value posts with a form. */
  name?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  /** Name the group when there is no visible label. */
  "aria-label"?: string;
}
```

### Types

```ts
export interface RadioOption {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  /** Right side of a card, e.g. a price. */
  meta?: ReactNode;
  disabled?: boolean;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/choice/radio-group.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=porcelain#/choice/radio-group` in the playground.
