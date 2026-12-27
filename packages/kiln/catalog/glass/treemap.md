# Treemap

Liquid Glass theme · Charts · component · ported from Arc (MIT)

Nested values as tiles sized by their share, with detail on hover and focus and zooming into a branch.

```tsx
import { Treemap } from "@kilnui/react/glass";
```

Search words: tree map, hierarchy chart, nested rectangles, part to whole, breakdown, drill down, squarified.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Treemap, type TreemapItem } from "@kilnui/react/glass";

// Treemap: where does the Severn's water come from? Average flow from each tributary, grouped by where it rises, in
// cubic metres a second. The Welsh hills give the most, though they cover the least ground.
const TRIBUTARIES: TreemapItem[] = [
  {
    label: "Welsh hills",
    children: [
      { label: "Upper Severn", value: 21.4 },
      { label: "Vyrnwy", value: 18.6 },
      { label: "Tanat", value: 7.9 },
      { label: "Clywedog", value: 4.1 },
    ],
  },
  {
    label: "Shropshire and the Marches",
    children: [
      { label: "Teme", value: 18.2 },
      { label: "Tern", value: 6.4 },
      { label: "Perry", value: 2.3 },
      { label: "Rea Brook", value: 1.6 },
    ],
  },
  {
    label: "Midlands",
    children: [
      { label: "Warwickshire Avon", value: 15.8 },
      { label: "Stour", value: 4.7 },
      { label: "Salwarpe", value: 2.1 },
    ],
  },
  {
    label: "Cotswolds and the Vale",
    children: [
      { label: "Leadon", value: 2.6 },
      { label: "Frome", value: 1.9 },
      { label: "Cam", value: 0.8 },
    ],
  },
];

export default function SevernSources() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <Treemap
        title="Where the Severn's water comes from"
        description="Average flow by tributary · m³/s"
        labels={{ root: "Whole river" }}
        items={TRIBUTARIES}
        format={(v) => `${v.toFixed(1)} m³/s`}
        height={300}
      />
    </div>
  );
}
```

## API

### Treemap

`Treemap(props: TreemapProps)`. Defaults: `height = 320`, `drill = true`, `defaultZoom = []`, `locale = "en-US"`, `className = ""`.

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
  /** Replaces any of the words the chart writes, e.g. `{ root: "All rivers" }`. */
  labels?: Partial<TreemapLabels>;
  /** Locale for the default number and percent formats, e.g. "de-DE" (default "en-US"). */
  locale?: string;
}
```

### Also exported

```ts
/** Every word Treemap writes or reads out. `{percent}`, `{count}` and the rest are filled in. */
const treemapLabels // 13 keys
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

export type TreemapLabels = typeof treemapLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/charts/treemap. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/charts/treemap.tsx`.
