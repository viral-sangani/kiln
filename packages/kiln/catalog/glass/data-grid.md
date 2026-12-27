# Data grid

Liquid Glass theme · Data display · component · ported from beUI (MIT)

A spreadsheet-like table that draws only the rows in view and loads more as you scroll, with editable cells, renamable, resizable and reorderable columns, and row and column menus; Data table is lighter for a page of records.

```tsx
import { DataGrid } from "@kilnui/react/glass";
```

Search words: virtualized table, spreadsheet, editable table, infinite scroll table, virtual list, ag grid, tanstack table, inline edit grid, resize columns, reorder columns.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Badge, DataGrid, type DataGridColumn, type DataGridInsertPosition } from "@kilnui/react/glass";
import { useRef, useState } from "react";

interface Plant {
  id: string;
  plant: string;
  variety: string;
  pot: string;
  bench: string;
  stock: number;
  [extra: string]: string | number;
}

const PLANTS: [string, string[]][] = [
  ["Salvia nemorosa", ["Caradonna", "Ostfriesland", "Schneehügel"]],
  ["Geranium", ["Rozanne", "Johnson’s Blue", "Sanguineum Album"]],
  ["Echinacea purpurea", ["Magnus", "White Swan", "Green Twister"]],
  ["Nepeta × faassenii", ["Six Hills Giant", "Walker’s Low"]],
  ["Lavandula angustifolia", ["Hidcote", "Munstead", "Folgate"]],
  ["Heuchera", ["Palace Purple", "Lime Marmalade", "Obsidian"]],
  ["Hosta", ["June", "Sum and Substance", "Halcyon"]],
  ["Digitalis purpurea", ["Pam’s Choice", "Alba", "Sutton’s Apricot"]],
  ["Thymus vulgaris", ["Silver Posie", "Compactus"]],
  ["Persicaria amplexicaulis", ["Firetail", "Alba", "Blackfield"]],
];

const POTS = ["9 cm", "P9", "1 L", "2 L", "3 L"];

const PAGE = 100;

const MAX_ROWS = 1000;

/** A small seeded generator, so every load makes the same rows. */
function makePlants(from: number, count: number): Plant[] {
  return Array.from({ length: count }, (_, k) => {
    const i = from + k;
    const seed = (i * 9301 + 49297) % 233280;
    const [plant, varieties] = PLANTS[seed % PLANTS.length]!;
    return {
      id: `lot-${String(i + 1).padStart(4, "0")}`,
      plant,
      variety: varieties[(seed >> 3) % varieties.length]!,
      pot: POTS[(seed >> 5) % POTS.length]!,
      bench: `House ${1 + (seed % 3)}, bench ${1 + ((seed >> 2) % 12)}`,
      stock: (seed >> 4) % 7 === 0 ? 0 : 4 + ((seed >> 1) % 140),
    };
  });
}

const GRID_COLUMNS: DataGridColumn<Plant>[] = [
  { key: "id", header: "Lot", sortable: true, width: 96 },
  { key: "plant", header: "Plant", editable: true, sortable: true, width: 180 },
  { key: "variety", header: "Variety", editable: true, sortable: true, width: 140 },
  { key: "pot", header: "Pot", sortable: true, width: 80 },
  { key: "bench", header: "Bench", editable: true, sortable: true, width: 150 },
  {
    key: "stock",
    header: "Stock",
    sortable: true,
    align: "end",
    width: 120,
    cell: (row) => (row.stock === 0 ? <Badge size="sm" tone="danger">Sold out</Badge> : row.stock < 12 ? <Badge size="sm" tone="warning">{row.stock} left</Badge> : row.stock),
  },
];

export default function DataGridDemo() {
  const [rows, setRows] = useState(() => makePlants(0, 200));
  const [columns, setColumns] = useState(GRID_COLUMNS);
  const [loading, setLoading] = useState(false);
  const next = useRef(200);
  const added = useRef(0);
  const loadMore = () => {
    if (next.current >= MAX_ROWS) return;
    setLoading(true);
    setTimeout(() => {
      setRows((list) => [...list, ...makePlants(next.current, PAGE)]);
      next.current += PAGE;
      setLoading(false);
    }, 700);
  };
  const insertRow = (key: string, position: DataGridInsertPosition) =>
    setRows((list) => {
      const at = list.findIndex((row) => row.id === key) + (position === "after" ? 1 : 0);
      const fresh: Plant = { id: `new-${++added.current}`, plant: "", variety: "", pot: "9 cm", bench: "", stock: 0 };
      return [...list.slice(0, at), fresh, ...list.slice(at)];
    });
  const insertColumn = (key: string, position: DataGridInsertPosition) =>
    setColumns((list) => {
      const at = list.findIndex((column) => column.key === key) + (position === "after" ? 1 : 0);
      const fresh: DataGridColumn<Plant> = { key: `notes-${++added.current}`, header: "Notes", editable: true };
      return [...list.slice(0, at), fresh, ...list.slice(at)];
    });
  return (
    <DataGrid
      label="Nursery stock"
      rows={rows}
      columns={columns}
      selectable
      resizable
      reorderable
      height={420}
      loading={loading}
      onEndReached={loadMore}
      onCellEdit={(rowKey, columnKey, value) => setRows((list) => list.map((row) => (row.id === rowKey ? { ...row, [columnKey]: value } : row)))}
      onColumnRename={(key, header) => setColumns((list) => list.map((column) => (column.key === key ? { ...column, header } : column)))}
      onInsertColumn={insertColumn}
      onDeleteColumn={(key) => setColumns((list) => list.filter((column) => column.key !== key))}
      onInsertRow={insertRow}
      onDeleteRow={(key) => setRows((list) => list.filter((row) => row.id !== key))}
    />
  );
}
```

## API

### DataGrid

A spreadsheet-like table for long or growing data. Only the rows in view are drawn, so thousands stay fast, and it
can load more at the bottom. Cells, column names, widths and order can be edited, and rows and columns added or
removed. The body is one Tab stop: arrow keys move between cells, Enter or typing edits, Escape cancels. Data table
is lighter for a page of records you read and select.

`DataGrid<T>(props: DataGridProps<T>)`. Defaults: `defaultSort = null`, `manualSort = false`, `selectable = false`, `defaultSelected = []`, `resizable = false`, `minColumnWidth = 72`, `reorderable = false`, `rowHeight = 44`, `height = 440`, `overscan = 8`, `loading = false`, `loadingRows = 3`, `className = ""`.

```ts
export interface DataGridProps<T> extends Omit<ComponentProps<"div">, "children" | "defaultValue"> {
  /** The rows, one object per row. For a long list pass them all: only the rows in view are drawn. */
  rows: T[];
  /** The columns, in their starting order. */
  columns: DataGridColumn<T>[];
  /**
   * A stable key per row, e.g. `(row) => row.sku`. Selection, edits and row actions use it. Rows with an `id` are keyed
   * by it; for any other rows it is required, as an index would hand a deleted row's selection to the next one.
   */
  rowKey?: (row: T, index: number) => string;
  /** Names the grid for screen readers, e.g. "Seed stock". */
  label: string;
  /** The sort, when you control it, e.g. `{ key: "name", direction: "asc" }`; null for none. */
  sort?: DataGridSort | null;
  /** The starting sort, uncontrolled. */
  defaultSort?: DataGridSort | null;
  /** Called with the next sort when a header is pressed. */
  onSortChange?: (sort: DataGridSort | null) => void;
  /** The rows arrive sorted (e.g. by your server): headers report the sort without reordering. */
  manualSort?: boolean;
  /** Adds a checkbox column, with select all in the header. */
  selectable?: boolean;
  /** Keys of the selected rows, when you control them. */
  selected?: string[];
  /** Keys of the rows selected at first, uncontrolled. */
  defaultSelected?: string[];
  /** Called with the selected keys when the selection changes. */
  onSelectedChange?: (keys: string[]) => void;
  /** Lets a header's edge resize its column, by drag or with the arrow keys. */
  resizable?: boolean;
  /** The narrowest a column can be resized to, in px (default 72). */
  minColumnWidth?: number;
  /** Called with the column key and its width in px once a resize ends. */
  onColumnResize?: (key: string, width: number) => void;
  /** Lets a header's grip reorder its column, by drag or with the left and right arrow keys. */
  reorderable?: boolean;
  /** Called with the column keys in their new order. */
  onColumnOrderChange?: (keys: string[]) => void;
  /** Called when an editable cell saves: the row's key, the column's key and the new text. */
  onCellEdit?: (rowKey: string, columnKey: string, value: string) => void;
  /** Adds Rename to the column menu; called with the column's key and its new name. */
  onColumnRename?: (columnKey: string, header: string) => void;
  /** Adds the insert rows to the column menu; called with the column it was opened from and the side. */
  onInsertColumn?: (columnKey: string, position: DataGridInsertPosition) => void;
  /** Adds Delete to the column menu. */
  onDeleteColumn?: (columnKey: string) => void;
  /** Adds a row menu with insert above and below; called with the row's key, the side and its index in `rows`. */
  onInsertRow?: (rowKey: string, position: DataGridInsertPosition, index: number) => void;
  /** Adds Delete to the row menu; called with the row's key and its index in `rows`. */
  onDeleteRow?: (rowKey: string, index: number) => void;
  /** Every row's height in px; the windowing needs it fixed (default 44). */
  rowHeight?: number;
  /** The grid's height in px, header included (default 440). */
  height?: number;
  /** Rows drawn beyond each edge of the view, so a fast scroll shows no gap (default 8). */
  overscan?: number;
  /** Called once when the view nears the bottom: load the next page here. */
  onEndReached?: () => void;
  /** Rows are on the way: shows skeleton rows (all of the view when there are none yet) and pauses `onEndReached`. */
  loading?: boolean;
  /** How many skeleton rows follow the rows while more load (default 3). */
  loadingRows?: number;
  /** Shown when there are no rows (default an Empty state). */
  empty?: ReactNode;
  /** The rows failed to load: true or a message shows an error, announced, in their place; or your own node, e.g. `<EmptyState variant="error">` with a retry. */
  error?: ReactNode;
  /** Replace any built-in string, e.g. for another language. */
  labels?: Partial<DataGridLabels>;
}
```

### Also exported

```ts
/** Every string the grid shows or announces. `{row}`, `{column}` and the rest are filled in. */
const dataGridLabels // 27 keys
```

### Types

```ts
export type DataGridAlign = "start" | "center" | "end";

export type DataGridInsertPosition = "before" | "after";

export type DataGridSort = TableSort;

export interface DataGridColumn<T> {
  /** Unique key; also the row property read for the cell and its sort value, e.g. "email". */
  key: string;
  /** The column's name in the header, e.g. "Email". */
  header: string;
  /** Your own cell, e.g. `(row) => <Badge>{row.plan}</Badge>`. Without it the cell shows `row[key]`. */
  cell?: (row: T, context: { index: number; selected: boolean }) => ReactNode;
  /** Lets the cells be edited: Enter, F2, a double click or typing opens a field that saves on Enter or blur (ignored with `cell`). */
  editable?: boolean;
  /** Lets the header sort the rows: ascending, descending, then off. */
  sortable?: boolean;
  /** The value to sort by when it differs from `row[key]`, e.g. `(row) => row.createdAt.getTime()`. */
  sortValue?: (row: T) => unknown;
  /** Text alignment; numbers read best at "end" (default "start"). */
  align?: DataGridAlign;
  /** Width in px, e.g. 160. Without one the column shares the space left over. */
  width?: number;
}

export type DataGridLabels = typeof dataGridLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/data-display/data-grid. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/data-grid.tsx`.
