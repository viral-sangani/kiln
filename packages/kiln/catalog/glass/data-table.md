# Data table

Liquid Glass theme · Data display · component · ported from Arc (MIT)

A table of records to read, sort and select a page at a time, with a sticky header, columns that drop out on narrow screens, and loading, empty and error states.

```tsx
import { DataTable, dataTableValue, dataTableCellText, sortDataTableRows } from "@kiln/ui/glass";
```

Search words: table, data grid, datagrid, sortable table, TanStack table, records, rows, select rows.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { useState } from "react";
import {
  Badge,
  DataTable,
  Pagination,
  SegmentedControl,
  sortDataTableRows,
  type DataTableColumn,
  type DataTableSort,
} from "@kiln/ui/glass";

// ─── Data table: the seed library's loans ───────────────────────────────────────────────────────
interface Loan {
  id: string;
  variety: string;
  borrower: string;
  status: "out" | "returned" | "overdue" | "reserved";
  /** ISO date the seed is due back, after the harvest. */
  due: string;
  packets: number;
}

const LOANS: Loan[] = [
  { id: "L-0418", variety: "Cherokee Purple tomato", borrower: "Wren Adeyemi", status: "out", due: "2026-10-15", packets: 2 },
  { id: "L-0419", variety: "Painted Mountain corn", borrower: "Bastien Morel", status: "returned", due: "2026-10-01", packets: 1 },
  { id: "L-0421", variety: "Ojo de Cabra bean", borrower: "Kalani Akana", status: "overdue", due: "2026-09-20", packets: 3 },
  { id: "L-0422", variety: "Lemon cucumber", borrower: "Ffion Pritchard", status: "out", due: "2026-10-15", packets: 1 },
  { id: "L-0425", variety: "Gete-okosomin squash", borrower: "Dalia Esperanza Villalobos-Ríos", status: "reserved", due: "2026-11-01", packets: 1 },
  { id: "L-0427", variety: "Red Russian kale", borrower: "Tamsin Okoro", status: "returned", due: "2026-08-30", packets: 2 },
  { id: "L-0430", variety: "Moon and Stars watermelon", borrower: "Yusuf Demir", status: "out", due: "2026-10-30", packets: 1 },
  { id: "L-0431", variety: "Tongues of Fire bean", borrower: "Wren Adeyemi", status: "overdue", due: "2026-09-12", packets: 2 },
  { id: "L-0433", variety: "Mammoth Grey Stripe sunflower", borrower: "Ingrid Solberg", status: "out", due: "2026-10-20", packets: 4 },
  { id: "L-0436", variety: "Amish Paste tomato", borrower: "Pedro Alcântara", status: "reserved", due: "2026-11-01", packets: 1 },
  { id: "L-0438", variety: "Dragon Tongue bean", borrower: "Mirela Popescu", status: "out", due: "2026-10-15", packets: 2 },
];

const LOAN_STATUS = {
  out: { label: "Out", tone: "neutral" },
  returned: { label: "Returned", tone: "success" },
  overdue: { label: "Overdue", tone: "danger" },
  reserved: { label: "Reserved", tone: "neutral" },
} as const;

const shortDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

const LOAN_COLUMNS: DataTableColumn<Loan>[] = [
  { key: "variety", header: "Variety", sortable: true },
  { key: "borrower", header: "Borrower", sortable: true, hideBelow: 480 },
  {
    key: "status",
    header: "Status",
    width: 120,
    text: (row) => LOAN_STATUS[row.status].label,
    cell: (row) => (
      <Badge tone={LOAN_STATUS[row.status].tone} size="sm" dot>
        {LOAN_STATUS[row.status].label}
      </Badge>
    ),
  },
  { key: "due", header: "Due back", sortable: true, width: 112, hideBelow: 640, cell: (row) => shortDate.format(new Date(`${row.due}T12:00`)) },
  { key: "packets", header: "Packets", sortable: true, numeric: true, width: 96 },
];

const STATES = [
  { value: "loans", label: "Loans" },
  { value: "loading", label: "Loading" },
  { value: "none", label: "None" },
  { value: "error", label: "Error" },
];

export default function DataTableDemo() {
  const pageSize = 5;
  const [state, setState] = useState("loans");
  const [sort, setSort] = useState<DataTableSort | null>({ key: "due", direction: "asc" });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [opened, setOpened] = useState<Loan | null>(null);
  const loans = state === "loans" ? LOANS : [];
  // Sort every loan, then show one page; `manualSort` tells the table the rows arrive in order.
  const rows = sortDataTableRows(loans, LOAN_COLUMNS, sort).slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="flex w-full flex-col gap-3">
      <SegmentedControl aria-label="Table state" size="sm" options={STATES} value={state} onValueChange={setState} className="self-start" />
      <DataTable
        label="Seed loans"
        rows={rows}
        columns={LOAN_COLUMNS}
        manualSort
        sort={sort}
        onSortChange={(next) => {
          setSort(next);
          setPage(1);
        }}
        selectable
        selected={selected}
        onSelectedChange={setSelected}
        onRowActivate={setOpened}
        loading={state === "loading"}
        error={state === "error" ? "The loan ledger didn’t load. Check the connection and try again." : undefined}
        minWidth={480}
        footer={
          loans.length > pageSize ? <Pagination total={loans.length} page={page} onPageChange={setPage} pageSize={pageSize} variant="compact" itemLabel="loans" /> : undefined
        }
      />
      <p className="text-label leading-5 text-ink-muted">
        {selected.length} selected · {opened ? `${opened.variety}, lent to ${opened.borrower}` : "Open a loan to see who has it"}
      </p>
    </div>
  );
}
```

## API

### DataTable

A table of records to read, sort and select: one page at a time, with a sticky header and a footer for paging.

`DataTable<T>(props: DataTableProps<T>)`. Defaults: `defaultSort = null`, `manualSort = false`, `selectable = false`, `defaultSelected = []`, `density = "comfortable"`, `variant = "card"`, `minWidth = 560`, `loading = false`, `loadingRows = 5`, `locale = "en-US"`, `className = ""`.

```ts
export interface DataTableProps<T> extends Omit<ComponentProps<"div">, "children"> {
  /** The rows, in their natural order. */
  rows: T[];
  /** The columns, left to right. The first one names each row. */
  columns: DataTableColumn<T>[];
  /**
   * Each row's stable id: a field name, or a function such as `(row) => row.sku`. Rows with an `id` are keyed by it; for
   * any other rows it is required, or ticking one row would tick them all.
   */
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
  /** The rows failed to load: true or a message shows an error, announced, in their place; or your own node, e.g. `<EmptyState variant="error">` with a retry. */
  error?: ReactNode;
  /** Under the table, e.g. a `<Pagination>`. */
  footer?: ReactNode;
  /** BCP 47 locale for numbers the table formats itself, e.g. "de-DE". */
  locale?: string;
  /** Replace any built-in string, e.g. for another language. */
  labels?: Partial<DataTableLabels>;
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

/** Every string the table shows or announces. `{column}`, `{count}` and the rest are filled in. */
const dataTableLabels = {
  selectAll: "Select all rows",
  selectRow: "Select {row}",
  sorted: "Sorted by {column}, {direction}",
  ascending: "ascending",
  descending: "descending",
  unsorted: "Sort cleared",
  selected: "{count} of {total} selected",
  cleared: "Selection cleared",
  loading: "Loading {label}",
  empty: "No rows to show",
  error: "Couldn’t load the rows",
}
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

export type DataTableLabels = typeof dataTableLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/data-display/data-table. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/data-table.tsx`.
