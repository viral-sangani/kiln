# Button

Liquid Glass theme · Actions · component · ported from UI Stacks (MIT)

The everyday button: primary, secondary, outline, ghost, danger or metallic, in five sizes, with icons, a loading state, or as a link.

```tsx
import { Button } from "@kilnui/react/glass";
```

Search words: button, CTA, primary action, submit, loading button, keyboard shortcut, variants, ripple, material ripple, press feedback.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button } from "@kilnui/react/glass";
import { CalendarPlus, ChefHat, ExternalLink, Printer } from "lucide-react";
import { useState } from "react";

const RECIPE = { title: "Brown butter gnocchi", by: "Ines Duarte", time: "35 min", serves: 4 };

export default function ButtonDemo() {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const save = () => {
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      setSaved(true);
    }, 1400);
  };

  return (
    <div className="flex w-full max-w-[460px] flex-col gap-3">
      <article className="rounded-panel bg-panel p-4 shadow-resting">
        <p className="text-caption text-ink-muted">
          {RECIPE.time} · serves {RECIPE.serves}
        </p>
        <h3 className="text-body-lg font-medium text-ink">{RECIPE.title}</h3>
        <p className="text-label text-ink-muted">by {RECIPE.by}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button leadingIcon={<ChefHat />}>Start cooking</Button>
          <Button variant="secondary" leadingIcon={<CalendarPlus />}>
            Add to week
          </Button>
          <Button variant="outline" leadingIcon={<Printer />} shortcut={["⌘", "P"]}>
            Print
          </Button>
          <Button variant="ghost" href="https://en.wikipedia.org/wiki/Gnocchi" target="_blank" trailingIcon={<ExternalLink />}>
            About gnocchi
          </Button>
        </div>
      </article>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-panel bg-panel px-4 py-3 shadow-resting">
        <Button variant="danger" size="sm">
          Delete recipe
        </Button>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm">
            Discard edits
          </Button>
          <Button size="sm" loading={saving} disabled={saved} onClick={save}>
            {saving ? "Saving" : saved ? "Saved" : "Save recipe"}
          </Button>
        </div>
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
  /** One Primary per view. Danger is for actions that delete or can't be undone. Metallic is a chrome rim for one
   *  premium call to action, such as an upgrade. */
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
  /** Makes it a link that looks like a button, e.g. "/pricing". It renders an `<a>`: the ref and handlers get the
   *  anchor, and `disabled` or `loading` take the address away until they end. */
  href?: string;
  /** With `href`, where the link opens, e.g. "_blank". */
  target?: string;
  /** With `href`, the link's relationship, e.g. "noopener noreferrer". */
  rel?: string;
  /** With `href`, downloads the address instead of opening it, under this file name if one is given. */
  download?: boolean | string;
}
```

### Types

```ts
/** `destructive` is the old name of `danger` and still works. */
export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "metallic" | "destructive";

export type ButtonSize = "xs" | "sm" | "md" | "lg" | "xl";

export type ButtonShape = "pill" | "rounded";
```

Live demo: https://kiln.sidemaxx.ing/glass/actions/button. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/button.tsx`.
