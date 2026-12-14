# Image compare

Liquid Glass theme · Data display · component · ported from Arc (MIT)

Two images stacked with a divider you drag, or move with the arrow keys, to compare before and after.

```tsx
import { ImageCompare } from "@kiln/ui/glass";
```

Search words: before after, comparison slider, image slider, reveal, diff, juxtapose.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { ImageCompare } from "@kiln/ui/glass";

/* Pictures for the media demos, drawn in SVG as data URIs instead of photos: a sky, a sun and three ridges. */
function landscape(sky: number, land: number, width = 1200, height = 800, grey = false) {
  const tone = (l: number, c: number, h: number) => `oklch(${l} ${grey ? 0 : c} ${h})`;
  const ridge = (y: number, rise: number, shift: number) =>
    `M0 ${y} C ${width * (0.2 + shift)} ${y - rise} ${width * (0.4 + shift)} ${y + rise * 0.6} ${width * 0.6} ${y - rise * 0.3} S ${width * 0.9} ${y - rise} ${width} ${y} V ${height} H 0 Z`;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">` +
    `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tone(0.78, 0.09, sky)}"/><stop offset="1" stop-color="${tone(0.94, 0.05, sky + 40)}"/></linearGradient></defs>` +
    `<rect width="${width}" height="${height}" fill="url(#sky)"/>` +
    `<circle cx="${width * 0.7}" cy="${height * 0.32}" r="${Math.min(width, height) * 0.08}" fill="${tone(0.97, 0.06, 85)}"/>` +
    `<path d="${ridge(height * 0.58, height * 0.12, 0)}" fill="${tone(0.66, 0.08, land)}"/>` +
    `<path d="${ridge(height * 0.7, height * 0.1, 0.08)}" fill="${tone(0.5, 0.08, land + 15)}"/>` +
    `<path d="${ridge(height * 0.82, height * 0.08, -0.06)}" fill="${tone(0.36, 0.06, land + 30)}"/>` +
    `</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/* Image compare: a photo before and after a colour grade. */
export default function ImageCompareDemo() {
  return (
    <ImageCompare
      label="Colour grade"
      captions={["Original", "Graded"]}
      before={<img src={landscape(230, 150, 1200, 800, true)} alt="The valley photo, ungraded" />}
      after={<img src={landscape(230, 150)} alt="The valley photo, colour graded" />}
      hint
      className="max-w-md"
    />
  );
}
```

## API

### ImageCompare

Before and after, split by a divider. Drag anywhere to move it: the handle follows 1:1, rubber-bands past the edges
and stays where it is let go. A press on the image springs the divider there; on touch the press waits for a
sideways drag so the page still scrolls. Arrow keys step 1% (Shift 10%), Home and End show one side whole, and a
double-click on the handle springs it back to the middle.

`ImageCompare(props: ImageCompareProps)`. Defaults: `defaultValue = 50`, `orientation = "horizontal"`, `captions = ["Before", "After"]`, `label = "Before and after"`, `aspectRatio = "3 / 2"`, `hint = false`, `disabled = false`, `className = ""`.

```ts
export interface ImageCompareProps extends NativeDiv {
  /** The original, on the left (or top). Pass an image with its own alt text; it is sized to cover the frame. */
  before: ReactNode;
  /** The result, on the right (or bottom), the same size as `before`. */
  after: ReactNode;
  /** Where the divider sits, in percent of the frame from the left (or top): how much of `before` shows. Controlled. */
  value?: number;
  /** Where the divider starts, uncontrolled, e.g. 50. */
  defaultValue?: number;
  /** Called with the divider's new place, in percent, as it moves. */
  onValueChange?: (value: number) => void;
  /** "vertical" stacks the images top and bottom. Changing it swings the divider a quarter turn. */
  orientation?: ImageCompareOrientation;
  /** Captions over each side, e.g. ["Original", "Retouched"]. They fade as the divider reaches them. False hides them. */
  captions?: [string, string] | false;
  /** Names the divider for screen readers, e.g. "Retouch comparison". */
  label?: string;
  /** The frame's proportions, as a CSS aspect-ratio, e.g. "16 / 9". */
  aspectRatio?: string;
  /** Sweeps the divider once, a little each way, when the frame first scrolls into view, to show that it moves. Off with reduced motion. */
  hint?: boolean;
  /** Locks the divider and dims the frame. */
  disabled?: boolean;
  /** The frame. */
  ref?: Ref<HTMLDivElement>;
}
```

### Types

```ts
export type ImageCompareOrientation = "horizontal" | "vertical";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/image-compare.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/data-display/image-compare` in the playground.
