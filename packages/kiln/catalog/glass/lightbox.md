# Lightbox

Liquid Glass theme · Overlays · recipe · ported from beUI (MIT)

A grid of thumbnails that grow into a full-screen viewer with captions, paging, swipes and zoom.

```tsx
import { Lightbox } from "@kilnui/react/glass";
```

Search words: image viewer, gallery, photo viewer, fullscreen image, zoom, fancybox.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
import { Lightbox, type LightboxImage } from "@kilnui/react/glass";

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

/* Lightbox: photos from a trip that open into a full-screen viewer. */
const TRIP_PHOTOS: LightboxImage[] = [
  { id: "p1", src: landscape(230, 150, 1200, 800), alt: "Saltmarsh under a pale sky", width: 1200, height: 800, caption: "Saltmarsh · Day 1" },
  { id: "p2", src: landscape(250, 40, 800, 1100), alt: "Granite ridge in the afternoon", width: 800, height: 1100, caption: "Granite ridge · Day 2" },
  { id: "p3", src: landscape(200, 110, 1200, 900), alt: "A drove road between green hills", width: 1200, height: 900, caption: "The old drove road · Day 3" },
  { id: "p4", src: landscape(280, 170, 1000, 1000), alt: "A loch below a mountain pass", width: 1000, height: 1000, caption: "Loch below the pass · Day 4" },
  { id: "p5", src: landscape(60, 90, 1200, 800), alt: "Birch woods in evening light", width: 1200, height: 800, caption: "Birchwood descent · Day 5" },
  { id: "p6", src: landscape(20, 220, 900, 1200), alt: "A harbour at sunset", width: 900, height: 1200, caption: "Harbour · Day 6" },
];

export default function LightboxDemo() {
  return <Lightbox label="Trip photos" images={TRIP_PHOTOS} columns={3} className="max-w-2xl" thumbnailClassName="aspect-[4/3] [&_img]:h-full [&_img]:object-cover" />;
}
```

## API

### Lightbox

`Lightbox(props: LightboxProps)`. Defaults: `defaultValue = null`, `label = "Image gallery"`, `columns = 3`, `thumbnailClassName = ""`, `className = ""`.

```ts
export interface LightboxProps extends NativeSection {
  /** The images, in order. Each needs a unique `id` and positive `width` and `height`. */
  images: LightboxImage[];
  /** The open image's id, or null when closed. Controlled. */
  value?: string | null;
  /** The image open at first, uncontrolled. */
  defaultValue?: string | null;
  /** Called with an image's id when it opens or the viewer moves to it, and with null when it closes. */
  onValueChange?: (id: string | null) => void;
  /** Names the gallery and the viewer, e.g. "Trip photos". */
  label?: string;
  /** Thumbnails per row at the widest; the grid drops to fewer in a narrow column. */
  columns?: LightboxColumns;
  /** Renders the open image's caption, e.g. with a date beside it. Defaults to its `caption`, then its alt text. */
  renderCaption?: (image: LightboxImage) => ReactNode;
  /** Classes for each thumbnail button. */
  thumbnailClassName?: string;
  /** The words it writes itself, e.g. { close: "Fermer" }. */
  labels?: Partial<LightboxLabels>;
  /** The gallery's <section>. */
  ref?: Ref<HTMLElement>;
}
```

### Types

```ts
export interface LightboxImage {
  /** Unique key, also the open `value`. */
  id: string;
  /** The image's URL, for the thumbnail and the open view. */
  src: string;
  /** Alt text; also the caption when there is none. */
  alt: string;
  /** Intrinsic width in px. With `height`, it keeps the image's shape through the morph from its thumbnail. */
  width: number;
  /** Intrinsic height in px. */
  height: number;
  /** Text under the open image, e.g. "Harbour at dusk · Lisbon". Defaults to the alt text. */
  caption?: ReactNode;
}

export type LightboxColumns = 2 | 3 | 4;

/** The words Lightbox writes itself. */
export interface LightboxLabels {
  /** Names a thumbnail, from its image's alt text, e.g. (alt) => `Open ${alt}`. */
  open: (alt: string) => string;
  /** Names the viewer's close button. */
  close: string;
  /** Names the arrow to the previous image. */
  previous: string;
  /** Names the arrow to the next image. */
  next: string;
  /** Read before the caption, e.g. (n, count) => `Image ${n} of ${count}: `. */
  position: (n: number, count: number) => string;
  /** Names the zoom button while the image fits. */
  zoomIn: string;
  /** Names the zoom button while the image is zoomed. */
  zoomOut: string;
  /** How to pan a zoomed image, read with the zoom button. */
  panHelp: string;
  /** Shown in place of an image that failed to load: "This image couldn't be loaded." */
  failed: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/overlays/lightbox. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/overlays/lightbox.tsx`.
