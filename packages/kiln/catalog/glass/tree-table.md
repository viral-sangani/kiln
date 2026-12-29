# Tree table

Liquid Glass theme · Data display · primitive · ported from Arc (MIT)

A table whose rows nest, with expand and collapse, indentation guides, sorting within each level and selection that cascades.

```tsx
import { TreeTable } from "@kilnui/react/glass";
```

Search words: treegrid, tree grid, nested table, hierarchical table, expandable rows, folder table, outline.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { useState } from "react";
import { TreeTable, type TreeTableColumn, type TreeTableRow } from "@kilnui/react/glass";

// ─── Tree table: the seed library's collection, by family and crop ─────────────────────────────
interface Holding {
  name: string;
  curator: string;
  /** Packets on the shelf. */
  packets: number;
  /** Share of seeds that sprouted in the last germination test, 0 to 1. */
  germination: number;
}

const variety = (id: string, name: string, curator: string, packets: number, germination: number): TreeTableRow<Holding> => ({
  id,
  data: { name, curator, packets, germination },
});

/** A family or crop: its packets add up, and its germination is the average weighted by packets. */
function group(id: string, name: string, curator: string, children: TreeTableRow<Holding>[]): TreeTableRow<Holding> {
  const packets = children.reduce((sum, child) => sum + child.data.packets, 0);
  const germination = children.reduce((sum, child) => sum + child.data.germination * child.data.packets, 0) / packets;
  return { id, data: { name, curator, packets, germination }, children };
}

const COLLECTION: TreeTableRow<Holding>[] = [
  group("solanaceae", "Nightshades", "Wren Adeyemi", [
    group("tomatoes", "Tomatoes", "Wren Adeyemi", [
      variety("cherokee-purple", "Cherokee Purple", "Wren Adeyemi", 64, 0.92),
      variety("amish-paste", "Amish Paste", "Pedro Alcântara", 41, 0.88),
      variety("black-krim", "Black Krim", "Wren Adeyemi", 23, 0.79),
    ]),
    group("peppers", "Peppers", "Yusuf Demir", [
      variety("jimmy-nardello", "Jimmy Nardello", "Yusuf Demir", 30, 0.71),
      variety("fish-pepper", "Fish pepper", "Yusuf Demir", 12, 0.64),
    ]),
  ]),
  group("fabaceae", "Legumes", "Kalani Akana", [
    group("beans", "Beans", "Kalani Akana", [
      variety("ojo-de-cabra", "Ojo de Cabra", "Kalani Akana", 88, 0.95),
      variety("tongues-of-fire", "Tongues of Fire", "Mirela Popescu", 52, 0.9),
      variety("dragon-tongue", "Dragon Tongue", "Mirela Popescu", 37, 0.86),
    ]),
    variety("golden-sweet-pea", "Golden Sweet pea", "Ffion Pritchard", 19, 0.81),
  ]),
  group("cucurbitaceae", "Squash and cucumbers", "Dalia Villalobos", [
    variety("gete-okosomin", "Gete-okosomin squash", "Dalia Villalobos", 9, 0.67),
    variety("long-island-cheese", "Long Island Cheese pumpkin", "Tamsin Okoro", 26, 0.84),
    variety("lemon-cucumber", "Lemon cucumber", "Ffion Pritchard", 33, 0.89),
  ]),
  variety("grey-stripe", "Mammoth Grey Stripe sunflower", "Ingrid Solberg", 71, 0.93),
];

const percent = new Intl.NumberFormat("en-US", { style: "percent" });

const COLLECTION_COLUMNS: TreeTableColumn<Holding>[] = [
  { key: "name", header: "Crop", sortable: true, width: "minmax(200px, 2fr)" },
  { key: "curator", header: "Curator", hideBelow: 600 },
  { key: "packets", header: "Packets", numeric: true, sortable: true, width: 116, hideBelow: 420 },
  {
    key: "germination",
    header: "Sprouted",
    numeric: true,
    sortable: true,
    width: 124,
    hideBelow: 540,
    cell: (row) => <span className={row.germination < 0.7 ? "text-critical-ink" : "text-ink-muted"}>{percent.format(row.germination)}</span>,
  },
];

export default function TreeTableDemo() {
  const [selected, setSelected] = useState<string[]>([]);

  return (
    <div className="flex w-full flex-col gap-3">
      <TreeTable
        label="Seed collection"
        rows={COLLECTION}
        columns={COLLECTION_COLUMNS}
        defaultExpanded={["solanaceae", "tomatoes"]}
        selectable
        selected={selected}
        onSelectedChange={setSelected}
        minWidth={260}
      />
      <p className="text-label leading-5 text-ink-muted">
        {selected.length ? `${selected.length} crops marked for a germination test` : "Mark the crops to test this winter. Arrow keys move and open rows."}
      </p>
    </div>
  );
}
```

## API

### TreeTable

`TreeTable<T>(props: TreeTableProps<T>)`. Defaults: `defaultExpanded = []`, `selectable = false`, `defaultSelected = []`, `defaultSort = null`, `density = "comfortable"`, `variant = "card"`, `minWidth = 560`, `guides = true`, `locale = "en-US"`, `className = ""`.

```ts
export interface TreeTableProps<T> extends Omit<ComponentProps<"div">, "children"> {
  /** The top-level rows; each may nest more under `children`. */
  rows: TreeTableRow<T>[];
  /** The columns, left to right. The first one holds the tree and names each row. */
  columns: TreeTableColumn<T>[];
  /** Names the tree grid for screen readers, e.g. "Project files". */
  label: string;
  /** Ids of the open rows. */
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: (ids: string[]) => void;
  /** Adds checkboxes. Checking a parent checks everything under it; a parent with some rows checked shows a dash. */
  selectable?: boolean;
  /** Ids of the selected rows, parents included once all their rows are. */
  selected?: string[];
  defaultSelected?: string[];
  onSelectedChange?: (ids: string[]) => void;
  /** The sort. Rows sort among their siblings, so the hierarchy stays intact. */
  sort?: DataTableSort | null;
  defaultSort?: DataTableSort | null;
  onSortChange?: (sort: DataTableSort | null) => void;
  /** Called when a row without children is clicked or gets Enter. Rows with children open and close instead. */
  onRowActivate?: (row: TreeTableRow<T>) => void;
  /** Comfortable rows are 44 px; compact 36 px. */
  density?: DataTableDensity;
  /** Card draws the tree on its own panel; plain draws no frame, for a tree inside a card or block. */
  variant?: DataTableVariant;
  /** Caps the height (px or a CSS length); the body scrolls under the sticky header. */
  maxHeight?: number | string;
  /** The narrowest the grid gets before it scrolls sideways, in px. */
  minWidth?: number;
  /** Lines down from each open row to its children. */
  guides?: boolean;
  /** Shown when there are no rows. */
  empty?: ReactNode;
  /** The rows failed to load: true or a message shows an error, announced, in their place; or your own node, e.g. `<EmptyState variant="error">` with a retry. */
  error?: ReactNode;
  /** BCP 47 locale for numbers the table formats itself. */
  locale?: string;
  /** Replace any built-in string, e.g. for another language. */
  labels?: Partial<TreeTableLabels>;
  className?: string;
}
```

### Also exported

```ts
/** Every string the tree shows or announces. `{row}`, `{count}` and the rest are filled in. */
const treeTableLabels // 15 keys
```

### Types

```ts
/** One row, holding its fields in `data` and any rows nested under it. */
export interface TreeTableRow<T> {
  /** A stable id, unique across the whole tree, e.g. "src/app". */
  id: string;
  /** The row's fields, which the columns read. */
  data: T;
  /** Rows nested under this one. A row with children expands and collapses. */
  children?: TreeTableRow<T>[];
}

/** What a cell renderer gets besides the row's data. */
export interface TreeTableCellContext<T> {
  /** The row being drawn. */
  row: TreeTableRow<T>;
  /** 1 for top-level rows. */
  depth: number;
  /** The row is open. */
  expanded: boolean;
  /** The row is selected. */
  selected: boolean;
}

/** Data table's column model, with the tree's cell context. The first column holds the tree. */
export type TreeTableColumn<T> = DataTableColumn<T, TreeTableCellContext<T>>;

export type TreeTableLabels = typeof treeTableLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/data-display/tree-table. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/tree-table.tsx`.
