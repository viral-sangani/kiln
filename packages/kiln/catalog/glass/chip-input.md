# Chip input

Liquid Glass theme · Text entry · component · ported from UI Stacks (MIT)

Turns typed or pasted emails into removable chips, suggests teammates as you type and marks bad addresses in red.

```tsx
import { ChipInput } from "@kiln/ui/glass";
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

const TEAMMATES: ChipInputSuggestion[] = [
  { value: "maya.ortiz@example.com", label: "Maya Ortiz" },
  { value: "dana.whitfield@example.com", label: "Dana Whitfield" },
  { value: "marco.ruiz@example.com", label: "Marco Ruiz" },
  { value: "priya.raman@example.com", label: "Priya Raman" },
  { value: "lena.okafor@example.com", label: "Lena Okafor" },
  { value: "tomas.berg@example.com", label: "Tomás Berg" },
];

export default function ChipInputDemo() {
  const [people, setPeople] = useState(["maya.ortiz@example.com", "marco.ruiz@example.com"]);
  const [sent, setSent] = useState(0);
  const bad = people.filter((p) => !EMAIL.test(p)).length;
  return (
    <div className="flex w-full max-w-[360px] flex-col gap-3">
      <ChipInput
        label="Invite to Q3 planning"
        value={people}
        onValueChange={(next) => {
          setPeople(next);
          setSent(0);
        }}
        suggestions={TEAMMATES}
        placeholder="Name or email"
        hint="Press Enter or a comma after each one, or paste a list."
        error={bad > 0 ? `Fix or remove ${bad === 1 ? "the address" : "the addresses"} in red.` : undefined}
      />
      <div className="flex items-center justify-between gap-3">
        <p role="status" className="text-label text-ink-muted">
          {sent > 0 ? `Sent ${count(sent, "invite", "invites")}` : `${count(people.length, "person", "people")} will be invited`}
        </p>
        <Button
          size="sm"
          disabled={people.length === 0 || bad > 0}
          onClick={() => {
            setSent(people.length);
            setPeople([]);
          }}
        >
          Send invites
        </Button>
      </div>
    </div>
  );
}
```

## API

### ChipInput

`ChipInput(props: ChipInputProps)`. Defaults: `suggestions = []`, `avatars = true`, `placeholder = "Add an email…"`, `disabled = false`, `className = ""`.

```ts
export interface ChipInputProps {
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
  /** Names the field when there is no label. */
  "aria-label"?: string;
  className?: string;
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
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/text-entry/chip-input.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/text-entry/chip-input` in the playground.
