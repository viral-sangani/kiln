# Tilt card

Liquid Glass theme · Effects · component · ported from beUI (MIT)

Leans a card toward the pointer in 3D with a soft glare; use it for a ticket, pass or product card worth picking up.

```tsx
import { TiltCard } from "@kilnui/react/glass";
```

Search words: tilt, 3D card, parallax card, hover tilt, glare, ticket card.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
import { Badge, TiltCard } from "@kilnui/react/glass";
import { Telescope } from "lucide-react";

/* Tilt card: a member's season pass that leans toward the pointer. */
export default function TiltCardDemo() {
  return (
    <TiltCard className="w-full max-w-xs p-5">
      <div className="flex items-center justify-between">
        <Badge tone="accent">Member</Badge>
        <Telescope aria-hidden className="size-5 text-ink-muted" />
      </div>
      <p className="mt-6 text-caption uppercase tracking-wide text-ink-muted">Kestrel Ridge Observatory · 2027 season</p>
      <p className="mt-1 text-title font-medium text-ink">Noor Haddad</p>
      <p className="text-body text-ink-muted">Pass 0217 · every open night</p>
    </TiltCard>
  );
}
```

## API

### TiltCard

A card that leans toward the pointer in 3D, with a soft glare that follows it. Decorative: it never moves on touch screens or with reduced motion.

`TiltCard(props: TiltCardProps)`. Defaults: `max = 12`, `glare = true`, `surface = true`, `className = ""`.

```ts
export interface TiltCardProps extends NativeDiv {
  /** What tilts: a product shot, a pass, a pricing card. */
  children: ReactNode;
  /** The tilt range edge to edge, in degrees, e.g. 12, so each edge leans half of it. */
  max?: number;
  /** A soft highlight that follows the pointer. */
  glare?: boolean;
  /** Liquid Glass's card look (a panel with a soft shadow and a card's corners). Turn it off to tilt your own surface. */
  surface?: boolean;
  ref?: Ref<HTMLDivElement>;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/effects/tilt-card. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/tilt-card.tsx`.
