import { Lightbox, type LightboxImage } from "@kilnui/react/porcelain";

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
