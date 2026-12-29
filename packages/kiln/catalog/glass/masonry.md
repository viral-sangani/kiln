# Masonry

Liquid Glass theme · Data display · primitive · ported from beUI (MIT)

A feed of cards in columns that loads more as you near the end, with loading, error and empty states.

```tsx
import { Masonry } from "@kilnui/react/glass";
```

Search words: pinterest grid, infinite scroll, waterfall, feed, masonry grid, load more.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Masonry } from "@kilnui/react/glass";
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
```

## API

### Masonry

A feed of cards in columns, each card dropping into the shortest column, that asks for more as the reader nears the
end. Shows placeholder cards while a page loads, a note with Try again when one fails, and an empty state.

`Masonry<T>(props: MasonryProps<T>)`. Defaults: `hasMore = false`, `loading = false`, `minColumnWidth = 208`, `maxColumns = 4`, `gap = 12`, `prefetch = 480`, `animateItems = true`, `label = "Feed"`, `className = ""`.

```ts
export interface MasonryProps<T> extends NativeDiv {
  /** The cards loaded so far, in feed order. */
  items: readonly T[];
  /** A stable, unique key for a card, e.g. `(item) => item.id`. */
  getItemKey: (item: T, index: number) => MasonryKey;
  /** Renders one card. Give it a heading, so the feed can name the article after it. */
  renderItem: (item: T, index: number) => ReactNode;
  /** Names each card's article, e.g. `(item) => item.title`. Without it the article is named by its content. */
  getItemLabel?: (item: T, index: number) => string;
  /** Asks for the next page as the reader nears the end. Return a promise to hold further requests until it settles. */
  onLoadMore?: () => void | Promise<void>;
  /** Whether more cards can load. False shows `end` under the last card. */
  hasMore?: boolean;
  /** Shows placeholder cards at the end while the next page loads. */
  loading?: boolean;
  /** Shown in a note under the cards when a page fails, e.g. "The server timed out." Pauses loading while set. */
  error?: ReactNode;
  /** Called by the error note's Try again button, which shows only when this is set. */
  onRetry?: () => void;
  /** Renders a placeholder card while the next page loads. Defaults to Skeleton lines in a panel. */
  renderLoadingItem?: (index: number) => ReactNode;
  /** Shown when there are no cards and nothing more to load. Defaults to an Empty state. */
  empty?: ReactNode;
  /** Shown under the last card once `hasMore` is false, e.g. "You're all caught up". */
  end?: ReactNode;
  /** The narrowest a column may get, in px, before one is dropped. */
  minColumnWidth?: number;
  /** The most columns at any width. */
  maxColumns?: number;
  /** Space between cards, in px. */
  gap?: number;
  /** How far before the end, in px, the next page is asked for. */
  prefetch?: number;
  /** Fades and lifts in cards added after the first render. Off with reduced motion. */
  animateItems?: boolean;
  /** Names the feed, e.g. "Inspiration board". */
  label?: string;
  /** Every word the feed writes itself, e.g. `{ retry: "Réessayer", loadingMore: "Chargement" }`. */
  labels?: Partial<MasonryLabels>;
  /** The scrolling <div>. Give it a height, e.g. `className="h-[32rem]"`, to scroll inside it; without one the page scrolls. */
  ref?: Ref<HTMLDivElement>;
}
```

### Types

```ts
export type MasonryKey = string | number;

/** Every word Masonry writes itself. */
export interface MasonryLabels {
  /** "Nothing here yet": the empty state's title. */
  emptyTitle: string;
  /** "New cards will show up here as they're added.": the empty state's description. */
  emptyDescription: string;
  /** "Couldn't load more": the error note, also announced. */
  loadFailed: string;
  /** "Try again": the error note's button. */
  retry: string;
  /** "Loading more": announced while a page loads. */
  loadingMore: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/data-display/masonry. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/masonry.tsx`.
