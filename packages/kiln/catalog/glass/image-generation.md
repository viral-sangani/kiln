# Image generation

Liquid Glass theme · AI chat · component · ported from beUI (MIT)

A placeholder for an image a model is making, with a moving dot field, a status line and the prompt.

```tsx
import { ImageGeneration } from "@kilnui/react/glass";
```

Search words: ai image, generating, text to image, loading image, diffusion, placeholder.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button, ImageGeneration, type ImageGenerationStatus } from "@kilnui/react/glass";
import { useEffect, useState } from "react";

/* Pictures for the media demos, drawn in SVG as data URIs instead of photos: a sky, a sun and three ridges. */
function landscape(sky: number, land: number, width = 1200, height = 800, grey = false) {
  const tone = (l: number, c: number, h: number) => `oklch(${l} ${grey ? 0 : c} ${h})`;
  // Rounded, so the page built ahead of time and the browser write the same numbers.
  const n = (v: number) => +v.toFixed(2);
  const ridge = (y: number, rise: number, shift: number) =>
    `M0 ${n(y)} C ${n(width * (0.2 + shift))} ${n(y - rise)} ${n(width * (0.4 + shift))} ${n(y + rise * 0.6)} ${n(width * 0.6)} ${n(y - rise * 0.3)} S ${n(width * 0.9)} ${n(y - rise)} ${width} ${n(y)} V ${height} H 0 Z`;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">` +
    `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tone(0.78, 0.09, sky)}"/><stop offset="1" stop-color="${tone(0.94, 0.05, sky + 40)}"/></linearGradient></defs>` +
    `<rect width="${width}" height="${height}" fill="url(#sky)"/>` +
    `<circle cx="${n(width * 0.7)}" cy="${n(height * 0.32)}" r="${n(Math.min(width, height) * 0.08)}" fill="${tone(0.97, 0.06, 85)}"/>` +
    `<path d="${ridge(height * 0.58, height * 0.12, 0)}" fill="${tone(0.66, 0.08, land)}"/>` +
    `<path d="${ridge(height * 0.7, height * 0.1, 0.08)}" fill="${tone(0.5, 0.08, land + 15)}"/>` +
    `<path d="${ridge(height * 0.82, height * 0.08, -0.06)}" fill="${tone(0.36, 0.06, land + 30)}"/>` +
    `</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/* Image generation: a model making an image, from the queue to the finished picture. */
const STEPS: [ImageGenerationStatus, number][] = [
  ["queued", 900],
  ["generating", 2600],
  ["refining", 1600],
  ["complete", 0],
];

export default function ImageGenerationDemo() {
  const [status, setStatus] = useState<ImageGenerationStatus>("queued");
  const [run, setRun] = useState(0);
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    let at = 0;
    for (const [step, length] of STEPS) {
      timers.push(setTimeout(() => setStatus(step), at));
      at += length;
    }
    return () => timers.forEach(clearTimeout);
  }, [run]);
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <ImageGeneration status={status} prompt="Layered sea at sunset, flat colours" resolution="1024 × 1024">
        <img src={landscape(20, 220, 1024, 1024)} alt="Layers of teal and navy waves under a pale sun in a pink sky" />
      </ImageGeneration>
      <Button size="sm" variant="secondary" disabled={status !== "complete"} onClick={() => setRun((n) => n + 1)}>
        Generate again
      </Button>
    </div>
  );
}
```

## API

### ImageGeneration

A placeholder for an image a model is making: a field of dots that swells around a drifting point while the image
is queued or generating, the picture sharpening through it as it refines, and a status line with the prompt.

`ImageGeneration(props: ImageGenerationProps)`. Defaults: `status = "generating"`, `resolution = "1024 × 1024"`, `aspectRatio = "1 / 1"`, `fluid = false`, `interactive = true`, `showStatus = true`, `mediaClassName = ""`, `statusClassName = ""`, `className = ""`.

```ts
export interface ImageGenerationProps extends NativeDiv {
  /** The finished picture, e.g. an <img> with alt text, a <canvas> or a <video>. It fades in as the status nears complete. */
  children?: ReactNode;
  /** Where the generation is. Sets the dot field, the picture's blur and the status line. */
  status?: ImageGenerationStatus;
  /** Names the picture for screen readers. Defaults to the status and the prompt, e.g. "Image ready: a lighthouse at dawn". */
  label?: string;
  /** The prompt, shown in quotes under the status line, e.g. "A lighthouse at dawn, watercolour". */
  prompt?: string;
  /** The badge in the top-right corner, e.g. "1024 × 1536". Pass "" to hide it. */
  resolution?: string;
  /** The shape kept for the picture before it exists, as a CSS aspect ratio, e.g. "2 / 3". */
  aspectRatio?: CSSProperties["aspectRatio"];
  /** Fills its column. Off, it is at most 208 px wide, like a thumbnail in a chat. */
  fluid?: boolean;
  /** Lets the dense patch of dots follow a mouse over the field. */
  interactive?: boolean;
  /** Replaces the status line's text for the current status, e.g. "Upscaling". */
  statusText?: string;
  /** Shows the status line under the picture. */
  showStatus?: boolean;
  /** Called by the Try again button, which shows only when the status is "error". */
  onRetry?: () => void;
  /** Classes for the layer that holds the picture. */
  mediaClassName?: string;
  /** Classes for the status line. */
  statusClassName?: string;
  /** The words it writes itself, to translate them, e.g. `{ complete: "Bild fertig", retry: "Erneut versuchen" }`. */
  labels?: Partial<ImageGenerationLabels>;
}
```

### Types

```ts
export type ImageGenerationStatus = "queued" | "generating" | "refining" | "complete" | "error";

/** Every word Image generation writes itself. */
export interface ImageGenerationLabels {
  /** The status line while queued: "Waiting to generate". */
  queued: string;
  /** The status line while generating: "Generating image". */
  generating: string;
  /** The status line while refining: "Refining details". */
  refining: string;
  /** The status line once complete: "Image ready". */
  complete: string;
  /** The status line when it failed: "Generation failed". */
  error: string;
  /** The button that calls `onRetry`: "Try again". */
  retry: string;
  /** The prompt under the status line, in quotes: "“{prompt}”". */
  prompt: string;
  /** The picture's name with a prompt and no `label`: "{status}: {prompt}". */
  name: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/ai-chat/image-generation. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/ai-chat/image-generation.tsx`.
