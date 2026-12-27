# Shader background

Liquid Glass theme · Effects · component · original Kiln work

Draws a quiet animated WebGL background of colour, ribbons or dots from the theme; use it behind a hero or a banner, with a way to pause it.

```tsx
import { ShaderBackground } from "@kiln/ui/glass";
```

Search words: shader, WebGL background, mesh gradient, animated gradient, hero background, aurora.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button, IconButton, SegmentedControl, ShaderBackground, type ShaderBackgroundVariant } from "@kiln/ui/glass";
import { Pause, Play } from "lucide-react";
import { useState } from "react";

/* Shader background: a quiet moving band behind an observatory's open-night banner, with a way to hold it still. */
const STYLES: { value: ShaderBackgroundVariant; label: string }[] = [
  { value: "mesh", label: "Mesh" },
  { value: "waves", label: "Waves" },
  { value: "dots", label: "Dots" },
];

export default function ShaderBackgroundDemo() {
  const [variant, setVariant] = useState<ShaderBackgroundVariant>("mesh");
  // Motion that runs longer than five seconds needs a way to stop it.
  const [paused, setPaused] = useState(false);
  return (
    <div className="flex w-full flex-col gap-3">
      <ShaderBackground variant={variant} speed={paused ? 0 : 1} className="rounded-panel-lg shadow-resting">
        <div className="flex flex-col items-start gap-3 px-6 py-10 sm:px-10">
          <p className="text-caption font-medium uppercase leading-4 tracking-wide text-ink-muted">Every clear Friday</p>
          <h3 className="max-w-md text-display font-semibold leading-tight tracking-[-0.02em] text-ink">Open nights at Kestrel Ridge</h3>
          <p className="max-w-md text-body-lg text-ink-muted">Three telescopes, a guide for every group, and hot chocolate in the warm room.</p>
          <div className="flex gap-2">
            <Button>Book a seat</Button>
            <Button variant="secondary">What you&rsquo;ll see</Button>
          </div>
        </div>
      </ShaderBackground>
      <div className="flex items-center justify-center gap-2">
        <SegmentedControl aria-label="Background style" size="sm" options={STYLES} value={variant} onValueChange={(v) => setVariant(v as ShaderBackgroundVariant)} />
        <IconButton size="sm" variant="ghost" aria-label={paused ? "Play the background" : "Pause the background"} onClick={() => setPaused((p) => !p)}>
          {paused ? <Play /> : <Pause />}
        </IconButton>
      </div>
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

Live demo: https://kiln.sidemaxx.ing/glass/effects/shader-background. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/effects/shader-background.tsx`.
