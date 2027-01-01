# Amount

Liquid Glass theme · Data display · primitive · original Kiln work

A sum of money set large, with a small raised currency symbol and quieter cents, in any currency and locale.

```tsx
import { Amount } from "@kilnui/react/glass";
```

Search words: price, money, currency, big number, payment amount, price display, total, cents superscript.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Amount, SegmentedControl } from "@kilnui/react/glass";
import { useState } from "react";

/* An invoice, goods and delivery for the same order, in three currencies. The symbol and the cents stay small wherever
   the locale puts them. */
const PLACES = {
  us: { label: "US", currency: "USD", locale: "en-US" },
  germany: { label: "Germany", currency: "EUR", locale: "de-DE" },
  japan: { label: "Japan", currency: "JPY", locale: "ja-JP" },
};
type Place = keyof typeof PLACES;

export default function AmountDemo() {
  const [place, setPlace] = useState<Place>("us");
  const { currency, locale } = PLACES[place];
  const yen = currency === "JPY";
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-6">
      <div className="@container w-full rounded-panel bg-panel p-6 text-center text-ink shadow-resting">
        <p className="text-label text-ink-muted">Invoice 2207, due today</p>
        <Amount className="mt-3" size="xl" accent value={yen ? 48200 : 312.5} currency={currency} locale={locale} />
        <div className="mt-6 flex items-end justify-between border-t border-line pt-4 text-start">
          <div>
            <p className="mb-1.5 text-label text-ink-muted">Goods</p>
            <Amount size="md" value={yen ? 44000 : 285} currency={currency} locale={locale} trimZeros />
          </div>
          <div className="text-end">
            <p className="mb-1.5 text-label text-ink-muted">Delivery</p>
            <Amount size="md" value={yen ? 4200 : 27.5} currency={currency} locale={locale} />
          </div>
        </div>
      </div>
      <SegmentedControl aria-label="Country" size="sm" value={place} onValueChange={(next) => setPlace(next as Place)} options={Object.entries(PLACES).map(([value, { label }]) => ({ value, label }))} />
    </div>
  );
}
```

## API

### Amount

A sum of money as the headline of a card or a sheet, such as a payment to approve. The whole figure is large; the
symbol and the cents are small, raised and quieter. Screen readers hear the sum once, as the locale writes it.

`Amount(props: AmountProps)`. Defaults: `currency = "USD"`, `locale = "en-US"`, `size = "lg"`, `trimZeros = false`, `accent = false`, `className = ""`.

```ts
export interface AmountProps extends Omit<ComponentProps<"span">, "children"> {
  /** The sum, in the currency's main unit, e.g. 312.5 for $312.50. */
  value: number;
  /** ISO 4217 currency, e.g. "EUR" (default "USD"). */
  currency?: string;
  /** BCP 47 locale, which also decides where the symbol sits, e.g. "de-DE" for 312,50 € (default "en-US"). */
  locale?: string;
  /** 28, 48 and up to 72 px figures (default lg). The largest size adapts to a narrow query container. */
  size?: AmountSize;
  /** Leaves the cents out when they are zero, e.g. $48 rather than $48.00. Default false. */
  trimZeros?: boolean;
  /** Paints the symbol in the accent, for the one sum on screen that waits for a decision. Default false. */
  accent?: boolean;
}
```

### Types

```ts
export type AmountSize = "md" | "lg" | "xl";
```

Live demo: https://kiln.sidemaxx.ing/glass/data-display/amount. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/amount.tsx`.
