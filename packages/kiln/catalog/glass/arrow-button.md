# Arrow button

Liquid Glass theme · Actions · component · ported from beUI (MIT)

A large pill call to action whose knob of chevrons stretches across it on hover or focus.

```tsx
import { ArrowButton } from "@kiln/ui/glass";
```

Search words: CTA, hero button, get started, expanding arrow, animated button, landing page button.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { ArrowButton } from "@kiln/ui/glass";

export default function ArrowButtonDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <ArrowButton>Start building</ArrowButton>
      <ArrowButton variant="secondary" size="md">
        Book a demo
      </ArrowButton>
    </div>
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

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/arrow-button.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/actions/arrow-button` in the playground.
