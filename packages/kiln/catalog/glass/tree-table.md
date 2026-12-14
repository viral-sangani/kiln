# Tree table

Liquid Glass theme · Data display · component · ported from Arc (MIT)

A table whose rows nest, with expand and collapse, indentation guides, sorting within each level and selection that cascades.

```tsx
import { TreeTable } from "@kiln/ui/glass";
```

Search words: treegrid, tree grid, nested table, hierarchical table, expandable rows, folder table, outline.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { useState } from "react";
import { TreeTable, type TreeTableColumn, type TreeTableRow } from "@kiln/ui/glass";

const usd0 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

// ─── Tree table ─────────────────────────────────────────────────────────────────────────────────
interface BudgetLine {
  name: string;
  owner: string;
  budget: number;
  spent: number;
}

const BUDGET: TreeTableRow<BudgetLine>[] = [
  {
    id: "product",
    data: { name: "Product", owner: "Mara Okafor", budget: 184000, spent: 121500 },
    children: [
      {
        id: "design",
        data: { name: "Design", owner: "Aiko Tanaka", budget: 52000, spent: 38900 },
        children: [
          { id: "research", data: { name: "User research", owner: "Aiko Tanaka", budget: 18000, spent: 15200 } },
          { id: "design-system", data: { name: "Design system", owner: "Luis Ferreira", budget: 34000, spent: 23700 } },
        ],
      },
      {
        id: "engineering",
        data: { name: "Engineering", owner: "Jonah Weiss", budget: 132000, spent: 82600 },
        children: [
          { id: "api", data: { name: "Public API", owner: "Jonah Weiss", budget: 58000, spent: 41300 } },
          { id: "web", data: { name: "Web app", owner: "Priya Raman", budget: 46000, spent: 27900 } },
          { id: "mobile", data: { name: "Mobile app", owner: "Tomas Lindqvist", budget: 28000, spent: 13400 } },
        ],
      },
    ],
  },
  {
    id: "marketing",
    data: { name: "Marketing", owner: "Nadia Haddad", budget: 96000, spent: 71200 },
    children: [
      { id: "campaigns", data: { name: "Paid campaigns", owner: "Nadia Haddad", budget: 54000, spent: 47800 } },
      { id: "events", data: { name: "Events", owner: "Luis Ferreira", budget: 30000, spent: 18100 } },
      { id: "content", data: { name: "Content", owner: "Priya Raman", budget: 12000, spent: 5300 } },
    ],
  },
  { id: "operations", data: { name: "Operations", owner: "Tomas Lindqvist", budget: 41000, spent: 29800 } },
];

const BUDGET_COLUMNS: TreeTableColumn<BudgetLine>[] = [
  { key: "name", header: "Team", sortable: true, width: "minmax(180px, 2fr)" },
  { key: "owner", header: "Owner", hideBelow: 600 },
  { key: "budget", header: "Budget", numeric: true, sortable: true, width: 104, cell: (row) => usd0.format(row.budget) },
  { key: "spent", header: "Spent", numeric: true, sortable: true, width: 104, cell: (row) => usd0.format(row.spent) },
  {
    key: "used",
    header: "Used",
    numeric: true,
    width: 72,
    hideBelow: 480,
    sortValue: (row) => row.spent / row.budget,
    cell: (row) => <span className="text-ink-muted">{Math.round((row.spent / row.budget) * 100)}%</span>,
  },
];

export default function TreeTableDemo() {
  const [selected, setSelected] = useState<string[]>([]);

  return (
    <div className="flex w-full flex-col gap-3">
      <TreeTable
        label="Budget by team"
        rows={BUDGET}
        columns={BUDGET_COLUMNS}
        defaultExpanded={["product", "engineering"]}
        selectable
        selected={selected}
        onSelectedChange={setSelected}
        minWidth={420}
      />
      <p className="text-label leading-5 text-ink-muted">{selected.length ? `${selected.length} lines selected` : "Select lines to compare them. Arrow keys move and open rows."}</p>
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
  /** BCP 47 locale for numbers the table formats itself. */
  locale?: string;
  className?: string;
}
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
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/tree-table.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/data-display/tree-table` in the playground.
