# Aspect ratio

Liquid Glass theme · Data display · component · ported from beUI (MIT)

A frame that holds its content to a width-to-height ratio and glides when the ratio changes.

```tsx
import { AspectRatio, AspectRatioImage } from "@kiln/ui/glass";
```

Search words: aspect ratio, ratio box, media frame, 16:9, image container, responsive embed.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { AspectRatio, SegmentedControl, type SegmentedControlOption } from "@kiln/ui/glass";
import { useState } from "react";

/* Aspect ratio: one frame that glides between common ratios. */
const RATIOS: SegmentedControlOption[] = [
  { value: "1", label: "1:1" },
  { value: "1.333", label: "4:3" },
  { value: "1.778", label: "16:9" },
  { value: "2.333", label: "21:9" },
];

export default function AspectRatioDemo() {
  const [ratio, setRatio] = useState("1.778");
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-3">
      <SegmentedControl aria-label="Frame ratio" size="sm" options={RATIOS} value={ratio} onValueChange={setRatio} />
      <AspectRatio ratio={Number(ratio)} shape="panel" className="w-full">
        <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Hills under a low sun" className="size-full">
          <rect width="320" height="180" className="fill-signal-wash" />
          <circle cx="230" cy="70" r="26" className="fill-viz-4" />
          <path d="M0 130 C60 95 110 100 170 125 S270 110 320 120 V180 H0 Z" className="fill-viz-3" opacity="0.55" />
          <path d="M0 150 C80 125 150 135 220 150 S300 140 320 145 V180 H0 Z" className="fill-signal" opacity="0.7" />
        </svg>
      </AspectRatio>
    </div>
  );
}
```

## API

### AspectRatio

A frame that keeps a width-to-height ratio at any width, and morphs smoothly when the ratio changes.

`AspectRatio(props: AspectRatioProps)`. Defaults: `ratio = 1`, `animated = true`, `shape = "nested"`, `className = ""`, `contentClassName = ""`.

```ts
export interface AspectRatioProps extends NativeDiv {
  /** What fills the frame: an AspectRatioImage, a video, a map, a chart. It is laid over the frame edge to edge. */
  children?: ReactNode;
  /** Width divided by height, e.g. `16 / 9`, `4 / 3` or `1`. Change it and the frame morphs to the new shape. */
  ratio?: number;
  /** Morph to a new ratio on a spring. Reduced motion always changes at once. */
  animated?: boolean;
  /** Corner radius: "panel" (a card's), "nested" (inside a card) or "square". */
  shape?: AspectRatioShape;
  /** Classes for the layer that holds the content, e.g. "grid place-items-center" to centre a placeholder. */
  contentClassName?: string;
  ref?: Ref<HTMLDivElement>;
}
```

### AspectRatioImage

An image that covers its AspectRatio frame. Its box keeps the source's own ratio, so while the frame morphs the
picture scales evenly instead of stretching.

`AspectRatioImage(props: AspectRatioImageProps)`. Defaults: `className = ""`, `draggable = false`.

```ts
export interface AspectRatioImageProps extends NativeImg {
  /** Describes the image for screen readers, e.g. "Harbour at dusk". Pass "" when it is decorative. */
  alt: string;
  /** The source's own width in px, e.g. 1600, so the crop is reserved before it loads. */
  width: number;
  /** The source's own height in px, e.g. 1067. Keep both accurate for the source. */
  height: number;
  ref?: Ref<HTMLImageElement>;
}
```

### Types

```ts
export type AspectRatioShape = "panel" | "nested" | "square";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/aspect-ratio.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/data-display/aspect-ratio` in the playground.
