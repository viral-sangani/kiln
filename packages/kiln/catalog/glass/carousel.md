# Carousel

Liquid Glass theme · Data display · primitive · ported from Arc (MIT)

A slideshow you can swipe, flick or step through, as a row of slides or a turning 3D cylinder, with dots and optional autoplay.

```tsx
import { Carousel } from "@kilnui/react/glass";
```

Search words: slider, slideshow, gallery, cover flow, cylinder, embla, swiper, image carousel.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Carousel, SegmentedControl, type CarouselLayout } from "@kilnui/react/glass";
import { useState } from "react";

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

/* Carousel: field notes from a walking trip, as a row of slides or a turning cylinder. */
const PLACES = [
  { title: "Saltmarsh at first light", note: "Day 1 · 14 km", sky: 230, land: 150 },
  { title: "Granite ridge", note: "Day 2 · 19 km", sky: 250, land: 40 },
  { title: "The old drove road", note: "Day 3 · 12 km", sky: 200, land: 110 },
  { title: "Loch below the pass", note: "Day 4 · 22 km", sky: 280, land: 170 },
  { title: "Birchwood descent", note: "Day 5 · 16 km", sky: 60, land: 90 },
  { title: "Harbour, journey's end", note: "Day 6 · 9 km", sky: 20, land: 220 },
];

const CAROUSEL_LAYOUTS = [
  { value: "row", label: "Row" },
  { value: "cylinder", label: "Cylinder" },
];

export default function CarouselDemo() {
  const [layout, setLayout] = useState<CarouselLayout>("row");
  return (
    <div className="flex w-full flex-col gap-4">
      <SegmentedControl aria-label="Layout" size="sm" options={CAROUSEL_LAYOUTS} value={layout} onValueChange={(v) => setLayout(v as CarouselLayout)} className="self-start" />
      <Carousel label="Field notes" layout={layout} interval={4000}>
        {PLACES.map((place) =>
          layout === "row" ? (
            <figure key={place.title} className="overflow-hidden rounded-panel border border-line-soft bg-panel dark:bg-float">
              <img src={landscape(place.sky, place.land)} alt="" draggable={false} className="block aspect-[3/2] w-full object-cover" />
              <figcaption className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 p-3">
                <span className="text-body font-medium text-ink">{place.title}</span>
                <span className="shrink-0 text-caption text-ink-muted">{place.note}</span>
              </figcaption>
            </figure>
          ) : (
            <figure key={place.title} className="relative size-full overflow-hidden rounded-panel border border-line-soft">
              <img src={landscape(place.sky, place.land, 800, 800)} alt="" draggable={false} className="block size-full object-cover" />
              <figcaption className="absolute inset-x-2 bottom-2 truncate rounded-chip bg-panel px-2 py-1 text-caption font-medium text-ink dark:bg-float">{place.title}</figcaption>
            </figure>
          ),
        )}
      </Carousel>
    </div>
  );
}
```

## API

### Carousel

`Carousel(props: CarouselProps)`. Defaults: `layout = "row"`, `defaultIndex = 0`, `slideSize = "min(80cqw, 340px)"`, `itemSize = 180`, `visibleSlides = 5`, `curve = "concave"`, `autoplay = false`, `controls = true`, `className = ""`.

```ts
export interface CarouselProps extends NativeSection {
  /** Names the carousel for screen readers, e.g. "Featured stays". */
  label: string;
  /** One child per slide, e.g. a card or an image. */
  children: ReactNode;
  /** "row": a flat strip with the current slide centred and its neighbours peeking. "cylinder": slides ride the wall of a turning drum and loop round. */
  layout?: CarouselLayout;
  /** The current slide, controlled, e.g. to sync it with a list beside it. */
  index?: number;
  /** The slide shown first, uncontrolled. */
  defaultIndex?: number;
  /** Called with the new slide's index whenever it changes, by drag, key, tab, arrow or rotation. */
  onIndexChange?: (index: number) => void;
  /** Row: the width of one slide as a CSS length; `cqw` is a share of the carousel's width, e.g. "min(80cqw, 340px)". */
  slideSize?: string;
  /** Cylinder: the largest a slide grows, in px (square), at the drum's edge. Slides shrink below it in narrow frames, e.g. 160. */
  itemSize?: number;
  /** Cylinder: how many slides sit fully in view, with one more cut by each edge, e.g. 5. */
  visibleSlides?: number;
  /** Cylinder: "concave" looks into the drum (the centre slide smallest and farthest), "convex" at its outside (the centre slide biggest). */
  curve?: CarouselCurve;
  /** Names each slide and its tab, e.g. `(i, n) => \`Stay ${i + 1} of ${n}\``. Defaults to "2 of 5". */
  slideLabel?: (index: number, count: number) => string;
  /** Milliseconds per slide. Adds a play button that steps through the slides; it pauses on hover, keyboard focus and drag, and is left out with reduced motion. */
  interval?: number;
  /** Starts stepping on mount when `interval` is set. Off by default, so motion starts with the reader. */
  autoplay?: boolean;
  /** The row of tabs and arrows under the slides. Keys, drags and swipes still work without it. */
  controls?: boolean;
  /** Every word the carousel writes; `slide` fills in `{index}` and `{count}` unless `slideLabel` is given. */
  labels?: Partial<CarouselLabels>;
  /** The <section>. */
  ref?: Ref<HTMLElement>;
}
```

### Also exported

```ts
/** The carousel's own words, in English. */
const carouselLabels: CarouselLabels = {
  slides: "Slides",
  slide: "{index} of {count}",
  chooseSlide: "Choose a slide",
  previous: "Previous slide",
  next: "Next slide",
  start: "Start slide rotation",
  pause: "Pause slide rotation",
  carousel: "carousel",
  slideRole: "slide",
}
```

### Types

```ts
export type CarouselLayout = "row" | "cylinder";

export type CarouselCurve = "concave" | "convex";

/** Every word Carousel writes itself. `{index}` and `{count}` are filled in. */
export interface CarouselLabels {
  /** "Slides": the track's name. */
  slides: string;
  /** "{index} of {count}": a slide's name and its dot. */
  slide: string;
  /** "Choose a slide": the dots' group. */
  chooseSlide: string;
  /** "Previous slide" */
  previous: string;
  /** "Next slide" */
  next: string;
  /** "Start slide rotation" */
  start: string;
  /** "Pause slide rotation" */
  pause: string;
  /** "carousel": what screen readers call the whole. */
  carousel: string;
  /** "slide": what screen readers call one slide. */
  slideRole: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/data-display/carousel. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/carousel.tsx`.
