# Input

Liquid Glass theme · Text entry · component · ported from UI Stacks (MIT)

A labelled text field with a hint, an icon, a prefix and suffix, a clear button and error or success states; shown in a small booking form that checks, posts and clears.

```tsx
import { Input } from "@kilnui/react/glass";
```

Search words: text field, input, form field, textbox, validation, label.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button, Input, Textarea } from "@kilnui/react/glass";
import { Bike, Mail } from "lucide-react";
import { useState, type FormEvent } from "react";

type Field = "name" | "email" | "bike";
type Errors = Partial<Record<Field, string>>;
type Booking = { name: string; email: string; bike: string; notes: string };

const EMAIL = /^[^\s@,;<>]+@[^\s@,;<>]+\.[a-z]{2,}$/i;

function check(data: FormData): Errors {
  const errors: Errors = {};
  const name = String(data.get("name") ?? "").trim();
  const email = String(data.get("email") ?? "").trim();
  const bike = String(data.get("bike") ?? "").trim();
  if (!name) errors.name = "Enter the name we should ask for at the counter.";
  if (!email) errors.email = "Enter an email, so we can confirm a drop-off time.";
  else if (!EMAIL.test(email)) errors.email = "Enter an email like ines@example.com.";
  if (!bike) errors.bike = "Tell us which bike is coming in.";
  return errors;
}

export default function InputDemo() {
  const [errors, setErrors] = useState<Errors>({});
  const [booked, setBooked] = useState<Booking | null>(null);

  // Checked before the action runs: a form with errors stays put and focus goes to the first one.
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    const found = check(new FormData(event.currentTarget));
    setErrors(found);
    const first = (["name", "email", "bike"] as const).find((field) => found[field]);
    if (first) {
      event.preventDefault();
      event.currentTarget.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();
    }
  };

  // What a server action would get. React clears the form afterwards, as it does after any form action.
  const book = (data: FormData) => {
    const text = (key: string) => String(data.get(key) ?? "").trim();
    setBooked({ name: text("name"), email: text("email"), bike: text("bike"), notes: text("notes") });
  };

  const clear = (field: Field) => () => setErrors((e) => ({ ...e, [field]: undefined }));

  return (
    <form
      noValidate
      aria-label="Book a service"
      onSubmit={onSubmit}
      action={book}
      onReset={() => setErrors({})}
      className="flex w-full max-w-[380px] flex-col gap-4"
    >
      <Input name="name" label="Your name" autoComplete="name" required error={errors.name} onValueChange={clear("name")} />
      <Input
        name="email"
        type="email"
        label="Email"
        autoComplete="email"
        placeholder="ines@example.com"
        leadingIcon={<Mail />}
        clearable
        required
        error={errors.email}
        onValueChange={clear("email")}
      />
      <Input
        name="bike"
        label="Bike"
        placeholder="Make and model"
        leadingIcon={<Bike />}
        required
        error={errors.bike}
        hint="e.g. Surly Long Haul Trucker, 2019"
        onValueChange={clear("bike")}
      />
      <Textarea name="notes" label="What needs doing?" placeholder="Gears skip on the small cog, front brake squeals." maxLength={280} minRows={2} />
      <div className="flex justify-end gap-2">
        <Button type="reset" variant="ghost">
          Clear
        </Button>
        <Button type="submit">Book service</Button>
      </div>
      <p role="status" className="text-label text-ink-muted empty:hidden">
        {booked ? `Booked: ${booked.bike} for ${booked.name}. We’ll email ${booked.email} with a drop-off time.` : ""}
      </p>
    </form>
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
  /** 32, 36 or 40 px tall. */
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
  /** The words it says; see `inputLabels`. */
  labels?: Partial<InputLabels>;
  /** Class for the wrapper that holds the label, the field and the message. */
  className?: string;
}
```

### Also exported

```ts
/** The words Input says, in English by default. */
const inputLabels = {
  /** The clear button's name. */
  clear: "Clear",
  /** Read with the field when `validation` is "success". */
  valid: "Valid",
}
```

### Types

```ts
export type InputSize = "sm" | "md" | "lg" | "xl";

export type InputVariant = "outline" | "filled";

export type InputValidation = "none" | "error" | "success";

export type InputLabels = typeof inputLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/text-entry/input. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/text-entry/input.tsx`.
