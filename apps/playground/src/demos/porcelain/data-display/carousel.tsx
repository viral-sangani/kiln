"use client";

import { Carousel, SegmentedControl, type CarouselLayout } from "@kilnui/react/porcelain";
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
