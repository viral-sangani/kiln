# Data grid

Liquid Glass theme · Data display · component · ported from beUI (MIT)

A spreadsheet-like table that draws only the rows in view and loads more as you scroll, with editable cells, renamable, resizable and reorderable columns, and row and column menus; Data table is lighter for a page of records.

```tsx
import { DataGrid, dataGridLabels } from "@kiln/ui/glass";
```

Search words: virtualized table, spreadsheet, editable table, infinite scroll table, virtual list, ag grid, tanstack table, inline edit grid, resize columns, reorder columns.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Badge, DataGrid, type DataGridColumn, type DataGridInsertPosition } from "@kiln/ui/glass";
import { useRef, useState } from "react";

interface Account {
  id: string;
  name: string;
  email: string;
  company: string;
  plan: "Free" | "Team" | "Business";
  seats: number;
  [extra: string]: string | number;
}

const FIRST = ["Ada", "Bram", "Cleo", "Dev", "Esme", "Femi", "Gus", "Hana", "Ivo", "Juno", "Kai", "Lena", "Milo", "Nia", "Oren", "Pia"];

const LAST = ["Brennan", "Castillo", "Dahl", "Eze", "Fontaine", "Grieg", "Hale", "Iqbal", "Jansen", "Kowal", "Lund", "Moreau"];

const COMPANIES = ["Northwind", "Bluebird Labs", "Cobalt & Co", "Driftwood", "Elm Street Studio", "Fernhill", "Granite Works", "Harbor Mill"];

const PLANS: Account["plan"][] = ["Free", "Team", "Business"];

const PAGE = 40;

const MAX_ROWS = 400;

/** A small seeded generator, so every load makes the same rows. */
function makeAccounts(from: number, count: number): Account[] {
  return Array.from({ length: count }, (_, k) => {
    const i = from + k;
    const seed = (i * 9301 + 49297) % 233280;
    const first = FIRST[seed % FIRST.length]!;
    const last = LAST[(seed >> 3) % LAST.length]!;
    return {
      id: `acc-${i + 1}`,
      name: `${first} ${last}`,
      email: `${first}.${last}@example.com`.toLowerCase(),
      company: COMPANIES[(seed >> 5) % COMPANIES.length]!,
      plan: PLANS[seed % 3]!,
      seats: 1 + (seed % 48),
    };
  });
}

const GRID_COLUMNS: DataGridColumn<Account>[] = [
  { key: "name", header: "Name", editable: true, sortable: true, width: 170 },
  { key: "email", header: "Email", editable: true, sortable: true, width: 210 },
  { key: "company", header: "Company", editable: true, sortable: true, width: 150 },
  { key: "plan", header: "Plan", sortable: true, width: 110, cell: (row) => <Badge size="sm" tone={row.plan === "Business" ? "accent" : row.plan === "Team" ? "success" : "neutral"}>{row.plan}</Badge> },
  { key: "seats", header: "Seats", sortable: true, align: "end", width: 120 },
];

export default function DataGridDemo() {
  const [rows, setRows] = useState(() => makeAccounts(0, 60));
  const [columns, setColumns] = useState(GRID_COLUMNS);
  const [loading, setLoading] = useState(false);
  const next = useRef(60);
  const added = useRef(0);
  const loadMore = () => {
    if (next.current >= MAX_ROWS) return;
    setLoading(true);
    setTimeout(() => {
      setRows((list) => [...list, ...makeAccounts(next.current, PAGE)]);
      next.current += PAGE;
      setLoading(false);
    }, 700);
  };
  const insertRow = (key: string, position: DataGridInsertPosition) =>
    setRows((list) => {
      const at = list.findIndex((row) => row.id === key) + (position === "after" ? 1 : 0);
      const fresh: Account = { id: `new-${++added.current}`, name: "", email: "", company: "", plan: "Free", seats: 1 };
      return [...list.slice(0, at), fresh, ...list.slice(at)];
    });
  const insertColumn = (key: string, position: DataGridInsertPosition) =>
    setColumns((list) => {
      const at = list.findIndex((column) => column.key === key) + (position === "after" ? 1 : 0);
      const fresh: DataGridColumn<Account> = { key: `notes-${++added.current}`, header: "Notes", editable: true };
      return [...list.slice(0, at), fresh, ...list.slice(at)];
    });
  return (
    <DataGrid
      label="Accounts"
      rows={rows}
      columns={columns}
      rowKey={(row) => row.id}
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
removed. Data table is lighter for a page of records you read and select.

`DataGrid<T>(props: DataGridProps<T>)`. Defaults: `defaultSort = null`, `manualSort = false`, `selectable = false`, `defaultSelected = []`, `resizable = false`, `minColumnWidth = 72`, `reorderable = false`, `rowHeight = 44`, `height = 440`, `overscan = 8`, `loading = false`, `loadingRows = 3`, `className = ""`.

```ts
export interface DataGridProps<T> extends Omit<ComponentProps<"div">, "children" | "defaultValue"> {
  /** The rows, one object per row. For a long list pass them all: only the rows in view are drawn. */
  rows: T[];
  /** The columns, in their starting order. */
  columns: DataGridColumn<T>[];
  /** A stable key per row, e.g. `(row) => row.id`. Selection, edits and row actions use it (default the index). */
  rowKey?: (row: T, index: number) => string;
  /** Names the grid for screen readers, e.g. "Customers". */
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
  /** Replace any built-in string, e.g. for another language. */
  labels?: Partial<DataGridLabels>;
}
```

### Also exported

```ts
/** Every string the grid shows or announces. `{row}`, `{column}` and the rest are filled in. */
const dataGridLabels // 24 keys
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
  /** Makes the cells text fields that save on Enter or blur (ignored with `cell`). */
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

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/data-grid.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/data-display/data-grid` in the playground.
