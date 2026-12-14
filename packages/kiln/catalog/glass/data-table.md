# Data table

Liquid Glass theme · Data display · component · ported from Arc (MIT)

A table of records with sortable columns, row selection, a sticky header, loading and empty states, and a footer for pagination.

```tsx
import { DataTable, dataTableValue, dataTableCellText, sortDataTableRows } from "@kiln/ui/glass";
```

Search words: table, data grid, datagrid, sortable table, TanStack table, records, rows, select rows.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Badge } from "@kiln/ui/glass";
import { useState } from "react";
import {
  DataTable,
  Pagination,
  sortDataTableRows,
  type DataTableColumn,
  type DataTableSort,
} from "@kiln/ui/glass";

const usd0 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

// ─── Data table ─────────────────────────────────────────────────────────────────────────────────
interface Invoice {
  id: string;
  customer: string;
  status: "paid" | "due" | "overdue" | "draft";
  /** ISO date */
  issued: string;
  amount: number;
}

const INVOICES: Invoice[] = [
  { id: "INV-2041", customer: "Brightwell Studio", status: "paid", issued: "2026-11-03", amount: 4200 },
  { id: "INV-2042", customer: "Okafor & Lindqvist", status: "paid", issued: "2026-11-05", amount: 12850 },
  { id: "INV-2043", customer: "Harbour Row Bakery", status: "overdue", issued: "2026-11-08", amount: 640 },
  { id: "INV-2044", customer: "Quillbase", status: "paid", issued: "2026-11-12", amount: 9300 },
  { id: "INV-2045", customer: "Ferncrest Supply", status: "due", issued: "2026-11-15", amount: 2275 },
  { id: "INV-2046", customer: "Tidewater Clinic", status: "overdue", issued: "2026-11-18", amount: 5120 },
  { id: "INV-2047", customer: "Northfield Cycles", status: "due", issued: "2026-11-22", amount: 1480 },
  { id: "INV-2048", customer: "Brightwell Studio", status: "due", issued: "2026-11-26", amount: 3900 },
  { id: "INV-2049", customer: "Marlow Analytics", status: "draft", issued: "2026-12-01", amount: 18600 },
  { id: "INV-2050", customer: "Quillbase", status: "due", issued: "2026-12-03", amount: 7450 },
  { id: "INV-2051", customer: "Alder & Finch", status: "draft", issued: "2026-12-06", amount: 860 },
  { id: "INV-2052", customer: "Ferncrest Supply", status: "due", issued: "2026-12-08", amount: 3310 },
];

const INVOICE_STATUS = {
  paid: { label: "Paid", tone: "success" },
  due: { label: "Due", tone: "neutral" },
  overdue: { label: "Overdue", tone: "danger" },
  draft: { label: "Draft", tone: "neutral" },
} as const;

const shortDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

const INVOICE_COLUMNS: DataTableColumn<Invoice>[] = [
  { key: "id", header: "Invoice", sortable: true, width: 120 },
  { key: "customer", header: "Customer", sortable: true },
  {
    key: "status",
    header: "Status",
    width: 120,
    hideBelow: 520,
    text: (row) => INVOICE_STATUS[row.status].label,
    cell: (row) => (
      <Badge tone={INVOICE_STATUS[row.status].tone} size="sm" dot>
        {INVOICE_STATUS[row.status].label}
      </Badge>
    ),
  },
  { key: "issued", header: "Issued", sortable: true, width: 136, hideBelow: 640, cell: (row) => shortDate.format(new Date(`${row.issued}T12:00`)) },
  { key: "amount", header: "Amount", sortable: true, numeric: true, width: 112, cell: (row) => usd0.format(row.amount) },
];

export default function DataTableDemo() {
  const pageSize = 5;
  const [sort, setSort] = useState<DataTableSort | null>({ key: "issued", direction: "desc" });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [opened, setOpened] = useState<string | null>(null);
  // Sort every invoice, then show one page; `manualSort` tells the table the rows arrive in order.
  const rows = sortDataTableRows(INVOICES, INVOICE_COLUMNS, sort).slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="flex w-full flex-col gap-3">
      <DataTable
        label="Invoices"
        rows={rows}
        columns={INVOICE_COLUMNS}
        manualSort
        sort={sort}
        onSortChange={(next) => {
          setSort(next);
          setPage(1);
        }}
        selectable
        selected={selected}
        onSelectedChange={setSelected}
        onRowActivate={(row) => setOpened(row.id)}
        minWidth={440}
        footer={<Pagination total={INVOICES.length} page={page} onPageChange={setPage} pageSize={pageSize} variant="compact" itemLabel="invoices" />}
      />
      <p className="text-label leading-5 text-ink-muted">
        {selected.length} selected · {opened ? `Opened ${opened}` : "Click a row to open it"}
      </p>
    </div>
  );
}
```

## API

### DataTable

`DataTable<T>(props: DataTableProps<T>)`. Defaults: `rowKey = "id" as keyof T`, `defaultSort = null`, `manualSort = false`, `selectable = false`, `defaultSelected = []`, `density = "comfortable"`, `variant = "card"`, `minWidth = 560`, `loading = false`, `loadingRows = 5`, `locale = "en-US"`, `className = ""`.

```ts
export interface DataTableProps<T> extends Omit<ComponentProps<"div">, "children"> {
  /** The rows, in their natural order. */
  rows: T[];
  /** The columns, left to right. The first one names each row. */
  columns: DataTableColumn<T>[];
  /** Each row's stable id: a field name, or a function such as `(row) => row.invoiceNumber`. Default "id". */
  rowKey?: keyof T | ((row: T) => string);
  /** Names the table and its scroll region for screen readers, e.g. "Invoices". */
  label: string;
  /** The sort, e.g. `{ key: "amount", direction: "desc" }`, or null for the rows' own order. */
  sort?: DataTableSort | null;
  defaultSort?: DataTableSort | null;
  onSortChange?: (sort: DataTableSort | null) => void;
  /** The rows arrive sorted (by your server, or before you slice a page): the table shows the sort but keeps their order. */
  manualSort?: boolean;
  /** Adds a checkbox column with select all. Shift-click a box to select a range. */
  selectable?: boolean;
  /** Ids of the selected rows. Ids not on the current page are kept. */
  selected?: string[];
  defaultSelected?: string[];
  onSelectedChange?: (ids: string[]) => void;
  /** Called when a row is clicked, or its first cell gets Enter or Space. Makes each row's first cell a button. */
  onRowActivate?: (row: T) => void;
  /** Comfortable rows are 48 px; compact 36 px. */
  density?: DataTableDensity;
  /** Card draws the table on its own panel; plain draws no frame, for a table inside a card or block. */
  variant?: DataTableVariant;
  /** Caps the height (px or a CSS length); the body scrolls under the sticky header. */
  maxHeight?: number | string;
  /** The narrowest the table gets before it scrolls sideways, in px. */
  minWidth?: number;
  /** Shows placeholder rows while the rows load. */
  loading?: boolean;
  /** How many placeholder rows to show. */
  loadingRows?: number;
  /** Shown when there are no rows, e.g. `<EmptyState variant="no-results" title="No invoices match" />`. */
  empty?: ReactNode;
  /** Under the table, e.g. a `<Pagination>`. */
  footer?: ReactNode;
  /** BCP 47 locale for numbers the table formats itself, e.g. "de-DE". */
  locale?: string;
  className?: string;
}
```

### Also exported

```ts
/** The value at a column's key, read off any row shape. */
function dataTableValue<T>(row: T, key: string): unknown

/** A cell as plain text, for search and CSV: the column's `text`, else its value at `key`. */
function dataTableCellText<T, C>(column: DataTableColumn<T, C>, row: T): string

/** Sorts rows the way the table does, e.g. to sort every row before you slice out one page for `manualSort`. */
function sortDataTableRows<T, C>(rows: readonly T[], columns: readonly DataTableColumn<T, C>[], sort: DataTableSort | null | undefined): T[]
```

### Types

```ts
export type DataTableAlign = "start" | "center" | "end";

export type DataTableDensity = "comfortable" | "compact";

export type DataTableVariant = "card" | "plain";

export type DataTableSortDirection = "asc" | "desc";

/** The sort on one column. */
export interface DataTableSort {
  /** The column's key, e.g. "amount". */
  key: string;
  direction: DataTableSortDirection;
}

/** What a cell renderer gets besides its row. */
export interface DataTableCellContext {
  /** The row's place in the sorted rows, from 0. */
  index: number;
  /** The row is selected. */
  selected: boolean;
}

/** One column. Tree table takes the same model, with its own cell context. */
export interface DataTableColumn<T, C = DataTableCellContext> {
  /** The field the column reads, and its id, e.g. "amount". */
  key: string;
  /** Header text, e.g. "Amount". It also names the column's cells for screen readers. */
  header: string;
  /** Draws a cell, e.g. `(row) => <Badge tone="success">{row.status}</Badge>`. Defaults to the value at `key`. */
  cell?: (row: T, context: C) => ReactNode;
  /** Cell alignment. Numeric columns default to "end". */
  align?: DataTableAlign;
  /** Width in px, or a CSS length such as "30%". Tree table also takes a grid track, e.g. "minmax(0, 2fr)". */
  width?: number | string;
  /** The header sorts the rows: ascending, then descending, then back to the original order. */
  sortable?: boolean;
  /** Numbers: right-aligned with tabular figures, and compared as numbers. */
  numeric?: boolean;
  /** What sorting compares, e.g. `(row) => row.dueDate`. Defaults to the value at `key`. */
  sortValue?: (row: T) => unknown;
  /** Plain text for search, CSV and the row's checkbox name, e.g. `(row) => row.owner.name`. Defaults to the value at `key`. */
  text?: (row: T) => string;
  /** Hides the header text visually (screen readers still get it), e.g. for a column of row actions. */
  hideHeader?: boolean;
  /** Hides the whole column while the table is narrower than this many px, e.g. 640. */
  hideBelow?: number;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/data-table.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/data-display/data-table` in the playground.
