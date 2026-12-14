# Metallic button

Liquid Glass theme · Actions · component · ported from beUI (MIT)

A button with a polished chrome rim that drifts and catches a sweep of light on hover, for a premium call to action.

```tsx
import { MetallicButton } from "@kiln/ui/glass";
```

Search words: chrome button, shiny button, premium CTA, upgrade button, shimmer, glossy.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { MetallicButton } from "@kiln/ui/glass";
import { Sparkles } from "lucide-react";

export default function MetallicButtonDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <MetallicButton size="lg" leadingIcon={<Sparkles />}>
        Upgrade to Pro
      </MetallicButton>
      <MetallicButton shape="rounded">Request access</MetallicButton>
    </div>
  );
}
```

## API

### MetallicButton

A button with a polished chrome rim that drifts slowly and catches a sweep of light on hover. For one premium call
to action, such as an upgrade; use Button everywhere else.

`MetallicButton(props: MetallicButtonProps)`. Defaults: `paused = false`, `size = "md"`, `shape = "pill"`, `className = ""`.

```ts
export interface MetallicButtonProps extends Omit<ButtonProps, "variant" | "loading" | "ripple"> {
  /** Stops the slow drift of the rim and the sweep on hover, keeping the chrome itself, e.g. in a dense toolbar. */
  paused?: boolean;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/metallic-button.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/actions/metallic-button` in the playground.
