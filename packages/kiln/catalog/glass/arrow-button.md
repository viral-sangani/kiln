# Arrow button

Liquid Glass theme · Actions · component · ported from beUI (MIT)

A large pill call to action whose knob of chevrons stretches across it on hover or focus.

```tsx
import { ArrowButton } from "@kilnui/react/glass";
```

Search words: CTA, hero button, get started, expanding arrow, animated button, landing page button.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { ArrowButton } from "@kilnui/react/glass";

export default function ArrowButtonDemo() {
  return (
    <section className="flex w-full max-w-md flex-col items-center gap-4 text-center">
      <h2 className="text-title font-medium text-ink">Dinner, decided in a minute</h2>
      <p className="text-body text-ink-muted">Tell us what is in the fridge and we will suggest three recipes you can cook tonight.</p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <ArrowButton>Find a recipe</ArrowButton>
        <ArrowButton variant="secondary" size="md">
          Browse the collection
        </ArrowButton>
      </div>
    </section>
  );
}
```

## API

### ArrowButton

A large pill call to action whose round knob of dotted chevrons stretches across the button on hover or keyboard
focus, trailing fainter chevrons toward the end, while the label slides out of its way. For one hero action, such
as starting a sign-up; use Button everywhere else.

`ArrowButton(props: ArrowButtonProps)`. Defaults: `variant = "primary"`, `size = "md"`, `type = "button"`, `className = ""`.

```ts
export interface ArrowButtonProps extends Native {
  /** The call to action, e.g. "Start building". */
  children: ReactNode;
  /** Primary is the dark pill with a light knob; Secondary is the light pill with a dark knob. */
  variant?: ArrowButtonVariant;
  /** 48 or 56 px tall. */
  size?: ArrowButtonSize;
}
```

### Types

```ts
export type ArrowButtonVariant = "primary" | "secondary";

export type ArrowButtonSize = "md" | "lg";
```

Live demo: https://kiln.sidemaxx.ing/glass/actions/arrow-button. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/arrow-button.tsx`.
