# Currency input

Liquid Glass theme · Text entry · component · ported from UI Stacks (MIT)

An amount field that groups digits as you type, with a currency menu that switches the symbol and decimals.

```tsx
import { CurrencyInput, currencyInputLabels, CURRENCIES } from "@kiln/ui/glass";
```

Search words: money input, price, amount, currency, payments, formatted number.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { CurrencyInput } from "@kiln/ui/glass";
import { useState } from "react";

const PARTS = 86.4;

export default function CurrencyInputDemo() {
  const [labour, setLabour] = useState<number | null>(65);
  const [currency, setCurrency] = useState("EUR");
  const money = (n: number) => n.toLocaleString("en-IE", { style: "currency", currency });
  return (
    <CurrencyInput
      label="Labour for this repair"
      name="labour"
      currencyName="currency"
      locale="en-IE"
      value={labour}
      onValueChange={setLabour}
      currency={currency}
      onCurrencyChange={setCurrency}
      error={labour !== null && labour < 0 ? "Labour can’t be below zero. Take a discount off the total instead." : undefined}
      hint={labour === null ? "What the mechanic’s time costs, before parts." : `With ${money(PARTS)} in parts, the quote is ${money(PARTS + labour)}.`}
    />
  );
}
```

## API

### CurrencyInput

`CurrencyInput(props: CurrencyInputProps)`. Defaults: `defaultValue = null`, `locale = "en-US"`, `currencies = CURRENCIES`, `size = "md"`, `className = ""`.

```ts
export interface CurrencyInputProps extends Omit<ComponentProps<"input">, "value" | "defaultValue" | "onChange" | "size" | "prefix" | "type"> {
  /** The amount as a number; null when empty. */
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null) => void;
  /** BCP 47 locale for grouping and the decimal mark, e.g. "id-ID" to type and read 1.234,56. Default "en-US". */
  locale?: string;
  /** The currencies in the menu. Default: USD, EUR, GBP, CAD, AUD, JPY, MXN. */
  currencies?: CurrencyOption[];
  currency?: string;
  defaultCurrency?: string;
  onCurrencyChange?: (code: string) => void;
  label?: ReactNode;
  /** Helper text under the field. An error message takes its place. */
  hint?: ReactNode;
  /** Error message under the field. Setting it turns the edge red. */
  error?: ReactNode;
  /** 32, 36 or 40 px tall, as Input. */
  size?: CurrencyInputSize;
  /** The name the amount posts under, as a plain number such as 1234.50 (nothing while empty), e.g. "deposit". */
  name?: string;
  /** The name the currency code posts under, e.g. "currency". */
  currencyName?: string;
  /** Replace any word, e.g. for another language. */
  labels?: Partial<CurrencyInputLabels>;
  /** Class for the wrapper that holds the label, the field and the message. */
  className?: string;
}
```

### Also exported

```ts
/** Every word the field says. `{code}` and `{name}` are filled in. */
const currencyInputLabels = {
  /** The currency button's name. */
  currency: "Currency: {code}, {name}",
  /** The menu's name. */
  menu: "Currency",
}

const CURRENCIES: CurrencyOption[] = [
  { code: "USD", symbol: "$", name: "US dollar", region: "US" },
  { code: "EUR", symbol: "€", name: "Euro", region: "EU" },
  { code: "GBP", symbol: "£", name: "British pound", region: "GB" },
  { code: "CAD", symbol: "$", name: "Canadian dollar", region: "CA" },
  { code: "AUD", symbol: "$", name: "Australian dollar", region: "AU" },
  { code: "JPY", symbol: "¥", name: "Japanese yen", region: "JP", decimals: 0 },
  { code: "MXN", symbol: "$", name: "Mexican peso", region: "MX" },
]
```

### Types

```ts
export interface CurrencyOption {
  /** ISO code, e.g. "USD". */
  code: string;
  /** e.g. "$". */
  symbol: string;
  /** e.g. "US dollar", shown in the menu. */
  name: string;
  /** Two-letter region code, e.g. "US". US, EU, GB, CA, AU, JP and MX show a round flag; any other shows the initials. */
  region: string;
  /** Replaces the round region mark (20 px), e.g. your own flag. */
  flag?: ReactNode;
  /** Decimal places. Default 2 (JPY uses 0). */
  decimals?: number;
}

export type CurrencyInputSize = "sm" | "md" | "lg";

export type CurrencyInputLabels = typeof currencyInputLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/text-entry/currency-input. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/text-entry/currency-input.tsx`.
