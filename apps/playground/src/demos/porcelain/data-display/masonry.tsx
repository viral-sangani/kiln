"use client";

import { Masonry } from "@kilnui/react/porcelain";
import { useEffect, useRef, useState } from "react";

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

/* Masonry: a board of pins that loads a page at a time. The second page fails once, to show Try again. */
interface Pin {
  id: string;
  title: string;
  author: string;
  sky: number;
  land: number;
  ratio: number;
}

const PIN_TITLES = ["Morning ridge", "Quiet bay", "Marsh grass", "Old orchard", "Fog line", "Pine slope", "Tidal flats", "High moor", "Stone bridge", "River bend", "Cliff path", "Meadow edge"];

const PIN_AUTHORS = ["Ada Kerr", "Rui Santos", "Mei Lin", "Owen Price", "Zara Iqbal", "Tom Hale"];

const PAGE = 12;

const LAST_PAGE = 3;

function pinsFor(page: number): Pin[] {
  return Array.from({ length: PAGE }, (_, i) => {
    const n = page * PAGE + i;
    return {
      id: `pin-${n}`,
      title: `${PIN_TITLES[n % PIN_TITLES.length]} ${Math.floor(n / PIN_TITLES.length) + 1}`,
      author: PIN_AUTHORS[n % PIN_AUTHORS.length]!,
      sky: (n * 47) % 360,
      land: (n * 83 + 90) % 360,
      ratio: [0.75, 1, 1.25, 1.5, 0.66][n % 5]!,
    };
  });
}

export default function MasonryDemo() {
  const [pins, setPins] = useState(() => pinsFor(0));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const failed = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const page = pins.length / PAGE;
  const load = () => {
    setLoading(true);
    setError(null);
    timer.current = setTimeout(() => {
      setLoading(false);
      if (page === 1 && !failed.current) {
        failed.current = true;
        setError("The server took too long to answer.");
        return;
      }
      setPins((all) => [...all, ...pinsFor(page)]);
    }, 900);
  };
  return (
    <Masonry
      label="Inspiration board"
      items={pins}
      getItemKey={(pin) => pin.id}
      getItemLabel={(pin) => pin.title}
      hasMore={page < LAST_PAGE}
      loading={loading}
      error={error}
      onLoadMore={load}
      onRetry={load}
      end="You're all caught up."
      minColumnWidth={160}
      className="h-[30rem]"
      renderItem={(pin) => (
        <div className="overflow-hidden rounded-panel border border-line-soft bg-panel dark:bg-float">
          <img src={landscape(pin.sky, pin.land, 600, Math.round(600 * pin.ratio))} alt="" width={600} height={Math.round(600 * pin.ratio)} className="block h-auto w-full" />
          <div className="p-3">
            <h3 className="truncate text-body font-medium text-ink">{pin.title}</h3>
            <p className="truncate text-caption text-ink-muted">{pin.author}</p>
          </div>
        </div>
      )}
    />
  );
}
