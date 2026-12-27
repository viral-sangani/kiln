# Password input

Liquid Glass theme · Text entry · component · ported from UI Stacks (MIT)

A password field with an animated show toggle, a four-step strength meter and rules that tick off as you type.

```tsx
import { PasswordInput, passwordInputLabels, DEFAULT_PASSWORD_RULES } from "@kiln/ui/glass";
```

Search words: password, show password, strength meter, sign up, password rules, password strength, password reveal, eye toggle.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import {
  Button,
  PasswordInput,
  DEFAULT_PASSWORD_RULES,
  type PasswordRule,
  type PasswordStrength,
} from "@kiln/ui/glass";
import { useState } from "react";

/* The default rules, with a count of the characters still missing beside the length rule. */
const SIGN_UP_RULES: PasswordRule[] = [
  { label: "At least 12 characters", test: (v) => v.length >= 12, remaining: (v) => Math.max(0, 12 - v.length) },
  ...DEFAULT_PASSWORD_RULES.slice(1),
];

export default function PasswordInputDemo() {
  const [strength, setStrength] = useState<PasswordStrength>("empty");
  const [created, setCreated] = useState(false);
  const ready = strength === "good" || strength === "strong";
  return (
    <form
      className="flex w-full max-w-[320px] flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) setCreated(true);
      }}
    >
      <PasswordInput
        label="Create a password"
        name="new-password"
        eye="lids"
        rules={SIGN_UP_RULES}
        onStrengthChange={(s) => {
          setStrength(s);
          setCreated(false);
        }}
      />
      <Button type="submit" disabled={!ready}>
        Create account
      </Button>
      <p role="status" className="text-label text-positive-ink">
        {created ? "Account created. You can now track your repairs online." : ""}
      </p>
    </form>
  );
}
```

## API

### PasswordInput

`PasswordInput(props: PasswordInputProps)`. Defaults: `rules = DEFAULT_PASSWORD_RULES`, `meter = true`, `defaultVisible = false`, `eye = "slash"`, `className = ""`, `size = "md"`.

```ts
export interface PasswordInputProps extends Omit<ComponentProps<"input">, "type" | "size" | "value" | "defaultValue"> {
  label?: ReactNode;
  /** Helper text under the field. An error message takes its place. */
  hint?: ReactNode;
  /** Error message under the field. Setting it turns the field red. */
  error?: ReactNode;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Live rules under the meter. Defaults to 12+ characters, a number or symbol, and not a common password. */
  rules?: PasswordRule[];
  /** Show the 4-step meter and the rules. Turn it off on a sign-in form. */
  meter?: boolean;
  /** Called whenever the strength level changes. */
  onStrengthChange?: (strength: PasswordStrength) => void;
  /** Start with the password shown. */
  defaultVisible?: boolean;
  /** The show toggle's eye. "slash": a slash draws across it while the password shows. "lids": the lids shut with
   *  lashes while it is hidden, and open, the pupil follows the caret. */
  eye?: "slash" | "lids";
  /** 32, 36 or 40 px tall, as Input. */
  size?: PasswordInputSize;
  /** The words it shows and says; see `passwordInputLabels`. */
  labels?: Partial<PasswordInputLabels>;
  /** Class for the wrapper that holds the label, the field, the meter and the rules. */
  className?: string;
}
```

### Also exported

```ts
/** Every word PasswordInput shows or says, in English by default. Rules bring their own words (`rules`). */
const passwordInputLabels = {
  placeholder: "Create a password",
  /** The eye's name; `aria-pressed` says whether the password shows. */
  show: "Show password",
  strength: "Password strength",
  /** Read in place of a level while the field is empty. */
  none: "None yet",
  weak: "Weak",
  fair: "Fair",
  good: "Good",
  strong: "Strong",
  met: ", met",
  unmet: ", not met yet",
  /** Beside a rule that counts what it still needs. */
  more: (count: number) => `${count} more`,
}

const DEFAULT_PASSWORD_RULES: PasswordRule[] = [
  { label: "At least 12 characters", test: (v) => v.length >= 12 },
  { label: "One number or symbol", test: (v) => /[\d\W_]/.test(v) },
  {
    label: "Not a common password",
    test: (v) => {
      const s = v.toLowerCase();
      return v.length >= 8 && !COMMON.some((c) => s.includes(c)) && !/^(.)\1+$/.test(s);
    },
  },
]
```

### Types

```ts
export type PasswordStrength = "empty" | "weak" | "fair" | "good" | "strong";

export interface PasswordRule {
  label: string;
  test: (value: string) => boolean;
  /** Characters still missing, shown beside the rule while it is unmet, e.g. (v) => Math.max(0, 12 - v.length). */
  remaining?: (value: string) => number;
}

export type PasswordInputLabels = typeof passwordInputLabels;

export type PasswordInputSize = "sm" | "md" | "lg";
```

Live demo: https://kiln.sidemaxx.ing/glass/text-entry/password-input. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/text-entry/password-input.tsx`.
