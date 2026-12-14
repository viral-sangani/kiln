# Currency input

Liquid Glass theme · Text entry · component · ported from UI Stacks (MIT)

An amount field that groups digits as you type, with a currency menu that switches the symbol and decimals.

```tsx
import { CurrencyInput, CURRENCIES } from "@kiln/ui/glass";
```

Search words: money input, price, amount, currency, payments, formatted number.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { CurrencyInput } from "@kiln/ui/glass";
import { useState } from "react";

export default function CurrencyInputDemo() {
  const [amount, setAmount] = useState<number | null>(1240);
  const [currency, setCurrency] = useState("USD");
  const money = (n: number) => n.toLocaleString("en-US", { style: "currency", currency });
  return (
    <CurrencyInput
      label="Monthly budget"
      value={amount}
      onValueChange={setAmount}
      currency={currency}
      onCurrencyChange={setCurrency}
      error={amount === 0 ? "Enter an amount above zero." : undefined}
      hint={amount === null ? "What the team plans to spend each month." : `That’s ${money(amount * 12)} a year.`}
    />
  );
}
```

## API

### CurrencyInput

`CurrencyInput(props: CurrencyInputProps)`. Defaults: `defaultValue = null`, `locale = "en-US"`, `currencies = CURRENCIES`, `className = ""`.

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
  /** Class for the wrapper that holds the label, the field and the message. */
  className?: string;
}
```

### Also exported

```ts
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
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/text-entry/currency-input.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/text-entry/currency-input` in the playground.
