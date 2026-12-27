# Chip input

Liquid Glass theme · Text entry · component · ported from UI Stacks (MIT)

Turns typed or pasted emails into removable chips, suggests teammates as you type and marks bad addresses in red.

```tsx
import { ChipInput, chipInputLabels } from "@kiln/ui/glass";
```

Search words: tags input, multiple emails, recipients, token input, invite people, chips.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button, ChipInput, type ChipInputSuggestion } from "@kiln/ui/glass";
import { useState } from "react";

const EMAIL = /^[^\s@,;<>]+@[^\s@,;<>]+\.[a-z]{2,}$/i;

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const CUSTOMERS: ChipInputSuggestion[] = [
  { value: "ines.duarte@example.com", label: "Ines Duarte" },
  { value: "oskar.lind@example.com", label: "Oskar Lind" },
  { value: "amara.obi@example.com", label: "Amara Obi" },
  { value: "theo.marchetti@example.com", label: "Theo Marchetti" },
  { value: "yuki.sato@example.com", label: "Yuki Sato" },
  { value: "noor.haddad@example.com", label: "Noor Haddad" },
];

export default function ChipInputDemo() {
  const [people, setPeople] = useState(["ines.duarte@example.com", "oskar.lind@example.com"]);
  const [sent, setSent] = useState(0);
  const bad = people.filter((p) => !EMAIL.test(p)).length;
  return (
    <div className="flex w-full max-w-[360px] flex-col gap-3">
      <ChipInput
        label="Tell when the bikes are ready"
        value={people}
        onValueChange={(next) => {
          setPeople(next);
          setSent(0);
        }}
        suggestions={CUSTOMERS}
        placeholder="Customer name or email"
        hint="Press Enter or a comma after each one, or paste a list."
        error={bad > 0 ? `Fix or remove ${bad === 1 ? "the address" : "the addresses"} in red.` : undefined}
      />
      <div className="flex items-center justify-between gap-3">
        <p role="status" className="text-label text-ink-muted">
          {sent > 0 ? `Sent ${count(sent, "pickup email", "pickup emails")}` : `${count(people.length, "customer", "customers")} will be told`}
        </p>
        <Button
          size="sm"
          disabled={people.length === 0 || bad > 0}
          onClick={() => {
            setSent(people.length);
            setPeople([]);
          }}
        >
          Send
        </Button>
      </div>
    </div>
  );
}
```

## API

### ChipInput

`ChipInput(props: ChipInputProps)`. Defaults: `suggestions = []`, `avatars = true`, `disabled = false`, `size = "lg"`, `className = ""`.

```ts
export interface ChipInputProps extends Omit<ComponentProps<"input">, "value" | "defaultValue" | "size" | "type" | "name" | "form" | "required"> {
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** People or tags offered while typing; the text matches their label and value. */
  suggestions?: ChipInputSuggestion[];
  /** Return false to mark a chip invalid (red). Defaults to an email check; pass null to accept any text, for tags. */
  validate?: ((value: string) => boolean) | null;
  /** The one-letter avatar on chips and in the menu (default true). */
  avatars?: boolean;
  label?: ReactNode;
  placeholder?: string;
  /** Helper text under the field. */
  hint?: ReactNode;
  /** Error text under the field. It replaces the hint and turns the edge red. */
  error?: ReactNode;
  disabled?: boolean;
  /** The name every chip posts under, one value each, e.g. "cc". */
  name?: string;
  /** The id of the form it posts with, when it sits outside it. */
  form?: string;
  /** Stops the form from sending while there are no chips. */
  required?: boolean;
  /** 32, 36 or 40 px tall with one row of chips, as Input. Default lg. */
  size?: ChipInputSize;
  /** Replace any word, e.g. for another language. */
  labels?: Partial<ChipInputLabels>;
  /** Names the field when there is no label. */
  "aria-label"?: string;
  /** Class for the wrapper that holds the label, the field and the message. */
  className?: string;
}
```

### Also exported

```ts
/** Every word the field shows or says. `{name}` is filled in. */
const chipInputLabels = {
  placeholder: "Add an email…",
  remove: "Remove {name}",
  suggestions: "Suggestions",
  invalidEmail: "not a valid email",
  invalid: "not valid",
  added: "Added {name}",
  removed: "Removed {name}",
  duplicate: "{name} is already added",
  selected: "{name} selected. Press Backspace to remove.",
}
```

### Types

```ts
export interface ChipInputSuggestion {
  /** What the chip stores, e.g. an email address. */
  value: string;
  /** The name on the chip and in the menu, e.g. "Maya Ortiz". */
  label?: string;
  /** Muted second line in the menu, e.g. the email or a team. */
  description?: string;
}

export type ChipInputSize = "sm" | "md" | "lg";

export type ChipInputLabels = typeof chipInputLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/text-entry/chip-input. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/text-entry/chip-input.tsx`.
