# Treemap

Liquid Glass theme · Charts · component · ported from Arc (MIT)

Nested values as tiles sized by their share, with detail on hover and focus and zooming into a branch.

```tsx
import { Treemap } from "@kiln/ui/glass";
```

Search words: tree map, hierarchy chart, nested rectangles, part to whole, breakdown, drill down, squarified.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Treemap, type TreemapItem } from "@kiln/ui/glass";

const usdShort = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 });

// Treemap: revenue by region and country for the year.
const REVENUE_BY_REGION: TreemapItem[] = [
  {
    label: "Americas",
    children: [
      { label: "United States", value: 1_842_000 },
      { label: "Canada", value: 412_000 },
      { label: "Brazil", value: 236_000 },
      { label: "Mexico", value: 158_000 },
    ],
  },
  {
    label: "Europe",
    children: [
      { label: "Germany", value: 624_000 },
      { label: "United Kingdom", value: 581_000 },
      { label: "France", value: 347_000 },
      { label: "Netherlands", value: 214_000 },
      { label: "Spain", value: 129_000 },
    ],
  },
  {
    label: "Asia Pacific",
    children: [
      { label: "Japan", value: 498_000 },
      { label: "Australia", value: 302_000 },
      { label: "Singapore", value: 176_000 },
      { label: "India", value: 141_000 },
    ],
  },
  {
    label: "Middle East and Africa",
    children: [
      { label: "United Arab Emirates", value: 118_000 },
      { label: "South Africa", value: 74_000 },
    ],
  },
];

export default function TreemapExample() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <Treemap title="Revenue by region" description="Fiscal year 2026" rootLabel="All regions" items={REVENUE_BY_REGION} format={(v) => usdShort.format(v)} height={300} />
    </div>
  );
}
```

## API

### Treemap

`Treemap(props: TreemapProps)`. Defaults: `rootLabel = "All"`, `height = 320`, `drill = true`, `defaultZoom = []`, `emptyLabel = "No data yet"`, `locale = "en-US"`, `className = ""`.

```ts
export interface TreemapProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** The top-level items. */
  items: TreemapItem[];
  /** Names the chart for screen readers, e.g. "Revenue by region". Defaults to the title. */
  label?: string;
  /** Heading above the chart, e.g. "Revenue by region". */
  title?: string;
  /** Under the title, e.g. "Fiscal year 2026". */
  description?: string;
  /** The first breadcrumb, naming the whole (default "All"). */
  rootLabel?: string;
  /** Formats sizes, e.g. "$1.2M". */
  format?: (value: number) => string;
  /** Tile area height in px (default 320). The width follows the container. */
  height?: number;
  /** Branches zoom in on click or Enter (default true). */
  drill?: boolean;
  /** The ids from the top to the branch that fills the view; [] is the top. */
  zoom?: string[];
  defaultZoom?: string[];
  onZoomChange?: (path: string[]) => void;
  /** Shown when there is nothing to draw (default "No data yet"). */
  emptyLabel?: string;
  /** Locale for the default number and percent formats, e.g. "de-DE" (default "en-US"). */
  locale?: string;
}
```

### Types

```ts
export interface TreemapItem {
  /** Unique among its siblings, used in the zoom path. Defaults to the label. */
  id?: string;
  /** The tile's name, e.g. "Europe". */
  label: string;
  /** A leaf's size, e.g. 182000. A branch's size is the sum of its children. */
  value?: number;
  /** Nested items, drawn inside this tile when there is room. */
  children?: TreemapItem[];
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/treemap.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/charts/treemap` in the playground.
