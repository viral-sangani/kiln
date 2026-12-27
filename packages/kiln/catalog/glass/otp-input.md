# OTP input

Liquid Glass theme · Text entry · component · ported from UI Stacks (MIT)

One cell per character for a one-time code, with paste support, a split layout and a shake when it is wrong.

```tsx
import { OtpInput, otpInputLabels } from "@kiln/ui/glass";
```

Search words: OTP, verification code, 2FA, PIN, one-time password, code input.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { OtpInput } from "@kiln/ui/glass";
import { useState } from "react";

const DEMO_CODE = "428193";

export default function OtpInputDemo() {
  const [code, setCode] = useState("");
  const [result, setResult] = useState<"pending" | "wrong" | "verified">("pending");
  return (
    <div className="flex flex-col items-center gap-3">
      <OtpInput
        label="Verification code"
        split
        value={code}
        onValueChange={(v) => {
          setCode(v);
          setResult("pending");
        }}
        onComplete={(c) => setResult(c === DEMO_CODE ? "verified" : "wrong")}
        error={result === "wrong" ? "That code didn’t match. Try again." : undefined}
        hint="We texted it to the number ending 4567, to confirm the pickup."
      />
      <p role="status" className={`text-label ${result === "verified" ? "text-positive-ink" : "text-ink-muted"}`}>
        {result === "verified" ? "Verified. Your bike is at the counter." : `Demo code: ${DEMO_CODE}`}
      </p>
    </div>
  );
}
```

## API

### OtpInput

`OtpInput(props: OtpInputProps)`. Defaults: `length = 6`, `defaultValue = ""`, `mode = "numeric"`, `split = false`, `mask = false`, `disabled = false`, `autoFocus = false`, `size = "xl"`, `className = ""`.

```ts
export interface OtpInputProps extends Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "children"> {
  /** Number of cells. */
  length?: number;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Called once every cell is filled, with the full code. */
  onComplete?: (code: string) => void;
  /** Numeric takes digits only; alphanumeric takes letters and digits (upper-cased). */
  mode?: OtpInputMode;
  /** Split the cells into two halves with a short dash, e.g. 3 · 3. */
  split?: boolean;
  /** Show dots instead of the characters. */
  mask?: boolean;
  label?: ReactNode;
  /** Helper text under the cells. An error message takes its place. */
  hint?: ReactNode;
  /** Error message under the cells. Setting it turns the cells red and shakes them once. */
  error?: ReactNode;
  disabled?: boolean;
  autoFocus?: boolean;
  /** The name the joined code posts under, e.g. "code". Nothing posts while disabled. */
  name?: string;
  /** The id of the form it posts with, when it sits outside it. */
  form?: string;
  /** Stops the form from sending until every cell is filled. */
  required?: boolean;
  /** The cells' height, as Input's sizes. Default xl (48 px). */
  size?: OtpInputSize;
  /** Replace any word, e.g. for another language. */
  labels?: Partial<OtpInputLabels>;
  "aria-label"?: string;
  className?: string;
}
```

### Also exported

```ts
/** Every word the field says. `{index}` and `{length}` are filled in. */
const otpInputLabels = {
  /** Names the group when there is no label or `aria-label`. */
  group: "Verification code",
  cell: "Character {index} of {length}",
}
```

### Types

```ts
export type OtpInputMode = "numeric" | "alphanumeric";

/** The cells' height: 32, 36, 40 or 48 px, as Input's sizes. */
export type OtpInputSize = "sm" | "md" | "lg" | "xl";

export type OtpInputLabels = typeof otpInputLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/text-entry/otp-input. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/text-entry/otp-input.tsx`.
