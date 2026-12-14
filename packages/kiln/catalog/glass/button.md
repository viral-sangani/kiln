# Button

Liquid Glass theme · Actions · component · ported from UI Stacks (MIT)

Five variants, five sizes, pill or rounded, with icons, a shortcut, a loading state and an optional press ripple.

```tsx
import { Button } from "@kiln/ui/glass";
```

Search words: button, CTA, primary action, submit, loading button, keyboard shortcut, variants, ripple, material ripple, press feedback.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button } from "@kiln/ui/glass";
import { ArrowRight, Plus } from "lucide-react";
import { useState } from "react";

export default function ButtonDemo() {
  const [saving, setSaving] = useState(false);
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button variant="primary" leadingIcon={<Plus />}>
          New invoice
        </Button>
        <Button variant="secondary">Export</Button>
        <Button variant="outline" trailingIcon={<ArrowRight />}>
          Continue
        </Button>
        <Button variant="ghost">Cancel</Button>
        <Button variant="destructive">Delete</Button>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button size="xs">Extra small</Button>
        <Button size="sm" shape="rounded">
          Small
        </Button>
        <Button
          size="lg"
          loading={saving}
          onClick={() => {
            setSaving(true);
            setTimeout(() => setSaving(false), 1600);
          }}
        >
          {saving ? "Saving" : "Save changes"}
        </Button>
        <Button size="lg" variant="secondary" shortcut={["⌘", "K"]}>
          Search
        </Button>
        <Button size="lg" variant="outline" ripple>
          Add to cart
        </Button>
      </div>
    </div>
  );
}
```

## API

### Button

`Button(props: ButtonProps)`. Defaults: `variant = "primary"`, `size = "md"`, `shape = "pill"`, `loading = false`, `ripple = false`, `type = "button"`, `className = ""`.

```ts
export interface ButtonProps extends NativeButton {
  /** One Primary per view. Destructive is for actions that delete or can't be undone. */
  variant?: ButtonVariant;
  /** 28, 32, 36, 40 and 48 px tall. */
  size?: ButtonSize;
  /** Pill is fully round; Rounded keeps soft corners. */
  shape?: ButtonShape;
  /** Shows a spinner and ignores clicks while keeping the width. The spinner takes the leading icon's place, or covers the label when there is no icon. */
  loading?: boolean;
  /** Before the label. Sized for you: 16 px at XS and SM, 20 px from MD. */
  leadingIcon?: ReactNode;
  /** After the label, e.g. a chevron. */
  trailingIcon?: ReactNode;
  /** Keys after the label, e.g. ["⌘", "↵"]. */
  shortcut?: string[];
  /** A soft ripple spreads from where the pointer pressed. Off by default; skipped under reduced motion. */
  ripple?: boolean;
}
```

### Types

```ts
export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "destructive";

export type ButtonSize = "xs" | "sm" | "md" | "lg" | "xl";

export type ButtonShape = "pill" | "rounded";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/button.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/actions/button` in the playground.
