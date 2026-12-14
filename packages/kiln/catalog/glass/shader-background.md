# Shader background

Liquid Glass theme · Effects · component · original Kiln work

A quiet animated WebGL background of drifting colour, ribbons or dots, coloured from the theme for hero sections.

```tsx
import { ShaderBackground } from "@kiln/ui/glass";
```

Search words: shader, WebGL background, mesh gradient, animated gradient, hero background, aurora.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import {
  Badge,
  Button,
  SegmentedControl,
  ShaderBackground,
  type SegmentedControlOption,
  type ShaderBackgroundVariant,
} from "@kiln/ui/glass";
import { useState } from "react";

/* Shader background: a hero band over a slow token-coloured shader. */
const SHADER_STYLES: SegmentedControlOption[] = [
  { value: "mesh", label: "Mesh" },
  { value: "waves", label: "Waves" },
  { value: "dots", label: "Dots" },
];

export default function ShaderBackgroundDemo() {
  const [variant, setVariant] = useState<ShaderBackgroundVariant>("mesh");
  return (
    <div className="flex w-full flex-col gap-3">
      <ShaderBackground variant={variant} className="rounded-panel-lg shadow-resting">
        <div className="flex flex-col items-start gap-3 px-6 py-10 sm:px-10">
          <Badge tone="accent">New in 3.8</Badge>
          <h3 className="max-w-md text-display font-semibold leading-tight tracking-[-0.02em] text-ink">Ship every release with confidence</h3>
          <p className="max-w-md text-body-lg text-ink-muted">Preview builds, staged rollouts and one-click rollback, in one place.</p>
          <div className="flex gap-2">
            <Button>Start free</Button>
            <Button variant="secondary">See pricing</Button>
          </div>
        </div>
      </ShaderBackground>
      <SegmentedControl aria-label="Background style" size="sm" className="self-center" options={SHADER_STYLES} value={variant} onValueChange={(v) => setVariant(v as ShaderBackgroundVariant)} />
    </div>
  );
}
```

## API

### ShaderBackground

A quiet, slowly moving background drawn by a small WebGL shader: drifting colour blobs, swaying ribbons or a dot
grid. Its colours come from the theme's tokens, so it follows Light and Dark and the accent dial. It is decoration
only (hidden from screen readers), pauses off screen and in background tabs, holds a still frame under reduced
motion, and falls back to a token gradient without WebGL. Content goes in as children, on top.

`ShaderBackground(props: ShaderBackgroundProps)`. Defaults: `variant = "mesh"`, `palette = "signal"`, `intensity = 0.22`, `speed = 1`, `className = ""`.

```ts
export interface ShaderBackgroundProps extends Omit<ComponentProps<"div">, "ref"> {
  /** What it draws: soft drifting blobs of colour ("mesh"), ribbons that sway across ("waves"), or a grid of dots swelling in a travelling wave ("dots"). */
  variant?: ShaderBackgroundVariant;
  /** Which tokens colour it: the accent family ("signal"), the AI accent ("ai"), or the first chart hues ("viz"). It follows Light and Dark and the accent dial. */
  palette?: ShaderBackgroundPalette;
  /** How strongly the colour shows over the panel, 0 to 1, e.g. 0.35. The default, 0.22, keeps secondary text at 4.5:1 over the strongest colour in both modes; go higher only behind large or bold type. */
  intensity?: number;
  /** Pace of the motion; 1 is a slow drift, 0 holds still, e.g. 0.5. Reduced motion always holds a still frame. */
  speed?: number;
  /** What sits on top of the background, e.g. a hero heading and its buttons. */
  children?: ReactNode;
  ref?: Ref<HTMLDivElement>;
}
```

### Types

```ts
export type ShaderBackgroundVariant = "mesh" | "waves" | "dots";

export type ShaderBackgroundPalette = "signal" | "ai" | "viz";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/shader-background.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/effects/shader-background` in the playground.
