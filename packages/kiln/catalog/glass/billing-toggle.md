# Billing toggle

Liquid Glass theme · Choice · component · ported from Arc (MIT)

A Monthly and Yearly switch for pricing, with a savings note and a price that counts to its new amount.

```tsx
import { BillingToggle, BillingTogglePrice } from "@kilnui/react/glass";
```

Search words: pricing toggle, monthly yearly, annual billing, billing period, plan price, subscription switch.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { BillingToggle, BillingTogglePrice, Button, type BillingToggleOption } from "@kilnui/react/glass";
import { Check } from "lucide-react";
import { useState } from "react";

/* Billing toggle: a plan card whose price counts down when the yearly period is picked, with the old price struck
   through and the savings note rewording itself. */
const PERIODS: BillingToggleOption[] = [
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly", badge: "Save 20%", activeBadge: "Save $72" },
];

const STUDIO_PRICE: Record<string, { amount: number; was?: number; period: string; note: string }> = {
  monthly: { amount: 30, period: "per month", note: "Billed every month. Cancel any time." },
  yearly: { amount: 24, was: 30, period: "per month, billed yearly", note: "Billed $288 once a year." },
};

const STUDIO_FEATURES = ["Up to 5 editors", "Unlimited client workspaces", "Version history for 90 days"];

export default function BillingToggleDemo() {
  const [period, setPeriod] = useState("yearly");
  const price = STUDIO_PRICE[period];
  return (
    <div className="flex w-full max-w-sm flex-col gap-5 rounded-menu bg-panel p-5 shadow-control">
      <div className="flex flex-col gap-3">
        <div>
          <p className="text-title-sm font-medium text-ink">Studio</p>
          <p className="text-label text-ink-muted">For small teams doing client work.</p>
        </div>
        <BillingToggle fullWidth value={period} onValueChange={setPeriod} options={PERIODS} />
      </div>
      <div className="flex flex-col gap-1">
        <BillingTogglePrice amount={price.amount} was={price.was} period={price.period} />
        <p className="text-label text-ink-muted">{price.note}</p>
      </div>
      <ul className="flex flex-col gap-2">
        {STUDIO_FEATURES.map((feature) => (
          <li key={feature} className="flex items-center gap-2 text-body text-ink">
            <Check aria-hidden size={16} className="shrink-0 text-signal-ink" />
            {feature}
          </li>
        ))}
      </ul>
      <Button>Start a 14-day trial</Button>
    </div>
  );
}
```

## API

### BillingToggle

A billing period switch for pricing pages: a pill track whose thumb glides between Monthly and Yearly, with a
savings note that tints and can reword itself ("Save 20%" to "2 months free") once its period is picked. Pair it
with BillingTogglePrice, which counts to the new price. A radio group: arrow keys, Home and End move the choice.

`BillingToggle(props: BillingToggleProps)`. Defaults: `options = DEFAULT_OPTIONS`, `size = "md"`, `tone = "accent"`, `fullWidth = false`, `disabled = false`, `"aria-label" = "Billing period"`, `className = ""`.

```ts
export interface BillingToggleProps extends Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "children" | "role"> {
  /** The picked period, when you control it, e.g. "yearly". */
  value?: string;
  /** The period picked at first when uncontrolled. Defaults to the first option. */
  defaultValue?: string;
  /** Called with the new period, e.g. setPeriod. */
  onValueChange?: (value: string) => void;
  /** The periods, in order. Defaults to Monthly and Yearly with "Save 20%". */
  options?: BillingToggleOption[];
  /** 36 px (md) or 40 px (lg) tall. */
  size?: BillingToggleSize;
  /** The savings note's colour once its period is picked: the accent (default) or green. */
  tone?: "accent" | "success";
  /** Stretches across its container, the periods sharing the width. */
  fullWidth?: boolean;
  /** Posts the period with a form through a hidden input, e.g. "billing". */
  name?: string;
  /** Greys it out and ignores input. */
  disabled?: boolean;
  /** Names the group (default "Billing period"). */
  "aria-label"?: string;
}
```

### BillingTogglePrice

A plan price that counts to its new amount when the billing period changes. The struck-through earlier price and
the period ease their width, so nothing beside them jumps.

`BillingTogglePrice(props: BillingTogglePriceProps)`. Defaults: `currency = "USD"`, `locale = "en-US"`, `decimals = 0`, `announce = true`, `className = ""`.

```ts
export interface BillingTogglePriceProps extends Omit<ComponentProps<"span">, "children"> {
  /** The price for the picked period, e.g. 19 or 190. It counts to a new amount in place. */
  amount: number;
  /** ISO currency code, e.g. "EUR". */
  currency?: string;
  /** BCP 47 locale for the figures, e.g. "de-DE". */
  locale?: string;
  /** Decimal places shown, e.g. 2 for 19.99. */
  decimals?: number;
  /** Words after the price, e.g. "per month". It swaps in place when it changes. */
  period?: string;
  /** The earlier price, struck through beside the amount while it is higher, e.g. 228. */
  was?: number;
  /** Reads the new price out once it lands, in a polite live region. */
  announce?: boolean;
  /** The words it writes itself, to translate them, e.g. `{ price: "Preis", was: "Früher {price}" }`. */
  labels?: Partial<BillingTogglePriceLabels>;
}
```

### Types

```ts
export interface BillingToggleOption {
  /** The value reported when this period is picked, e.g. "yearly". */
  value: string;
  /** The period's name, e.g. "Yearly". */
  label: string;
  /** A short savings note after the label, e.g. "Save 20%". */
  badge?: string;
  /** The note once this period is picked, e.g. "2 months free". Defaults to `badge`. */
  activeBadge?: string;
}

export type BillingToggleSize = "md" | "lg";

/** Every word Billing toggle price writes itself. */
export interface BillingTogglePriceLabels {
  /** Names the price for screen readers without a `period`: "Price". */
  price: string;
  /** Names the price with a `period`: "Price {period}". */
  pricePer: string;
  /** Reads the struck-through earlier price; `{price}` is the amount: "Was {price}". */
  was: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/choice/billing-toggle. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/choice/billing-toggle.tsx`.
