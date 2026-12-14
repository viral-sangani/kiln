# Phone input

Liquid Glass theme · Text entry · component · ported from UI Stacks (MIT)

A phone field that formats the number for the chosen country and reports it in E.164 form.

```tsx
import { PhoneInput, flagOf, PHONE_COUNTRIES } from "@kiln/ui/glass";
```

Search words: phone number, telephone, country code, E.164, mobile number.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button, PhoneInput } from "@kiln/ui/glass";
import { useState } from "react";

export default function PhoneInputDemo() {
  const [phone, setPhone] = useState("+14155550132");
  const [valid, setValid] = useState(true);
  const [sentTo, setSentTo] = useState<string | null>(null);
  return (
    <div className="flex w-full max-w-[340px] flex-col gap-3">
      <PhoneInput
        label="Mobile number"
        value={phone}
        onValueChange={(v, details) => {
          setPhone(v);
          setValid(details.valid);
          setSentTo(null);
        }}
        hint="We’ll text you when a payout lands."
      />
      <div className="flex items-center justify-between gap-3">
        <p role="status" className="min-w-0 text-label text-ink-muted">
          {sentTo ? `Test text sent to ${sentTo}` : valid ? `Saved as ${phone}` : "Enter the full number."}
        </p>
        <Button size="sm" variant="secondary" disabled={!valid} onClick={() => setSentTo(phone)}>
          Send test text
        </Button>
      </div>
    </div>
  );
}
```

## API

### PhoneInput

`PhoneInput(props: PhoneInputProps)`. Defaults: `defaultValue = ""`, `defaultCountry = "US"`, `countries = PHONE_COUNTRIES`, `size = "md"`, `disabled = false`, `"aria-label" = "Phone number"`, `className = ""`.

```ts
export interface PhoneInputProps {
  /** The number in E.164 form ("+14155550132"), or "" when empty. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, details: PhoneDetails) => void;
  /** The ISO code of the picked country. A pasted or typed "+44 …" switches it. */
  country?: string;
  defaultCountry?: string;
  onCountryChange?: (country: string) => void;
  /** The countries in the list, in this order. Defaults to a short built-in list. */
  countries?: PhoneCountry[];
  size?: PhoneInputSize;
  label?: ReactNode;
  /** Helper text under the field. An error takes its place. */
  hint?: ReactNode;
  /** Error text under the field. Without it, a number left too short shows a length note after blur. */
  error?: ReactNode;
  disabled?: boolean;
  required?: boolean;
  /** Adds a hidden input so the E.164 number posts with a form. */
  name?: string;
  id?: string;
  /** Names the number field when there is no label. */
  "aria-label"?: string;
  ref?: Ref<PhoneInputHandle>;
  className?: string;
}
```

### Also exported

```ts
/** "US" → 🇺🇸 (two regional indicator letters). */
function flagOf(code: string)

/** A short list with real national formats. Pass `countries` for your own. */
const PHONE_COUNTRIES: PhoneCountry[] // 18 entries
```

### Types

```ts
export interface PhoneCountry {
  /** ISO 3166 code, e.g. "US". It also draws the flag emoji. */
  code: string;
  name: string;
  /** The calling code without the plus, e.g. "44". */
  dial: string;
  /** How the national number reads: each # is a digit, anything else is drawn between them. */
  format: string;
  /** Valid digit counts. Defaults to the number of # in `format`. */
  lengths?: number[];
}

/** What `onValueChange` reports next to the E.164 string. */
export interface PhoneDetails {
  country: string;
  /** The national digits only, e.g. "4155550132". */
  national: string;
  /** True when the digit count fits the country. */
  valid: boolean;
}

export interface PhoneInputHandle {
  focus: () => void;
  /** Opens or closes the country list without moving focus (handy for demos and tours). */
  setOpen: (open: boolean) => void;
  /** Types into the country search. */
  setQuery: (query: string) => void;
}

export type PhoneInputSize = "sm" | "md";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/text-entry/phone-input.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/text-entry/phone-input` in the playground.
