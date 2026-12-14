# Input

Liquid Glass theme · Text entry · component · ported from UI Stacks (MIT)

A labelled text field with a hint, an icon, a prefix and suffix, a clear button and error or success states.

```tsx
import { Input } from "@kiln/ui/glass";
```

Search words: text field, input, form field, textbox, validation, label.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Input } from "@kiln/ui/glass";
import { Mail } from "lucide-react";
import { useState } from "react";

const EMAIL = /^[^\s@,;<>]+@[^\s@,;<>]+\.[a-z]{2,}$/i;

const usd = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });

export default function InputDemo() {
  const [email, setEmail] = useState("dana.whitfield@example.com");
  const [left, setLeft] = useState(false);
  const [rate, setRate] = useState("85");
  const emailOk = EMAIL.test(email);
  const hourly = Number.parseFloat(rate);
  const weekly = Number.isFinite(hourly) ? hourly * 40 : 0;
  return (
    <div className="flex w-full max-w-[340px] flex-col gap-4">
      <Input
        label="Work email"
        type="email"
        autoComplete="email"
        placeholder="name@company.com"
        leadingIcon={<Mail />}
        clearable
        value={email}
        onValueChange={setEmail}
        onBlur={() => setLeft(true)}
        validation={emailOk ? "success" : "none"}
        error={left && email.length > 0 && !emailOk ? "Enter an email like name@company.com." : undefined}
        hint="Receipts go to this address."
      />
      <Input
        label="Hourly rate"
        variant="filled"
        inputMode="decimal"
        prefix="$"
        suffix="USD"
        value={rate}
        onValueChange={(v) => setRate(v.replace(/[^\d.]/g, ""))}
        hint={`${usd(weekly)} for a 40-hour week`}
      />
    </div>
  );
}
```

## API

### Input

`Input(props: InputProps)`. Defaults: `validation = "none"`, `variant = "outline"`, `size = "md"`, `clearable = false`, `className = ""`.

```ts
export interface InputProps extends Omit<ComponentProps<"input">, "size" | "prefix"> {
  label?: ReactNode;
  /** Helper text under the field. An error message takes its place. */
  hint?: ReactNode;
  /** Error message under the field. Setting it turns the field red. */
  error?: ReactNode;
  /** Mark the field without a message. `error` wins over this. */
  validation?: InputValidation;
  /** Outline: surface with a 1 px border. Filled: a grey well that turns white on focus. */
  variant?: InputVariant;
  size?: InputSize;
  /** Icon at the start, sized for you (16 px up to md, 20 px from lg). */
  leadingIcon?: ReactNode;
  /** Muted text before the value, e.g. "$". */
  prefix?: ReactNode;
  /** Muted text after the value, e.g. "USD". */
  suffix?: ReactNode;
  /** Anything at the end: a shortcut key, a unit picker, a button. */
  trailing?: ReactNode;
  /** Show a clear button while the field has a value. */
  clearable?: boolean;
  onClear?: () => void;
  /** Called with the text on every change, and with "" on clear. */
  onValueChange?: (value: string) => void;
  /** Class for the wrapper that holds the label, the field and the message. */
  className?: string;
}
```

### Types

```ts
export type InputSize = "sm" | "md" | "lg" | "xl";

export type InputVariant = "outline" | "filled";

export type InputValidation = "none" | "error" | "success";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/text-entry/input.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/text-entry/input` in the playground.
