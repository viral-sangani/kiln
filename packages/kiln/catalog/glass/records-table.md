# Records table

Liquid Glass theme · Blocks · block · ported from Panelo UI (MIT)

A database-style table section with saved views as tabs, search, column filters, header sort, bulk actions on selected rows and CSV export.

```tsx
import { RecordsTable } from "@kilnui/react/glass/blocks";
```

Search words: records, CRM table, admin table, saved views, bulk actions, export CSV, data table page, list view.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Badge, Button } from "@kilnui/react/glass";
import { useState } from "react";
import {
  RecordsTable,
  type RecordsTableBulkAction,
  type RecordsTableColumn,
  type RecordsTableView,
} from "@kilnui/react/glass/blocks";
import { Archive, Plus, Trophy } from "lucide-react";

// Sample data is invented for the playground. Blocks take everything through props.
const usd = (v: number) => v.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

interface Deal {
  id: string;
  name: string;
  company: string;
  stage: "lead" | "qualified" | "proposal" | "won" | "lost";
  owner: string;
  value: number;
  /** ISO date */
  closes: string;
}

const DEALS: Deal[] = [
  { id: "d-101", name: "Annual renewal", company: "Brightwell Studio", stage: "proposal", owner: "Mara Okafor", value: 24000, closes: "2026-12-18" },
  { id: "d-102", name: "Team plan, 40 seats", company: "Quillbase", stage: "qualified", owner: "Tomas Lindqvist", value: 18400, closes: "2027-01-09" },
  { id: "d-103", name: "Pilot for support team", company: "Tidewater Clinic", stage: "lead", owner: "Priya Raman", value: 6000, closes: "2027-02-01" },
  { id: "d-104", name: "Data export add-on", company: "Marlow Analytics", stage: "won", owner: "Mara Okafor", value: 9600, closes: "2026-11-28" },
  { id: "d-105", name: "Enterprise upgrade", company: "Ferncrest Supply", stage: "proposal", owner: "Jonah Weiss", value: 52000, closes: "2026-12-22" },
  { id: "d-106", name: "Second workspace", company: "Northfield Cycles", stage: "won", owner: "Priya Raman", value: 7200, closes: "2026-12-02" },
  { id: "d-107", name: "Agency partnership", company: "Alder & Finch", stage: "lost", owner: "Tomas Lindqvist", value: 15000, closes: "2026-11-20" },
  { id: "d-108", name: "SSO and audit log", company: "Harbour Row Bakery", stage: "qualified", owner: "Jonah Weiss", value: 4800, closes: "2027-01-15" },
  { id: "d-109", name: "Three-year commit", company: "Okafor & Lindqvist", stage: "proposal", owner: "Mara Okafor", value: 61000, closes: "2026-12-30" },
  { id: "d-110", name: "Onboarding package", company: "Quillbase", stage: "won", owner: "Tomas Lindqvist", value: 3500, closes: "2026-12-05" },
  { id: "d-111", name: "Usage overage plan", company: "Marlow Analytics", stage: "lead", owner: "Jonah Weiss", value: 11200, closes: "2027-02-12" },
  { id: "d-112", name: "Regional rollout", company: "Tidewater Clinic", stage: "qualified", owner: "Priya Raman", value: 27500, closes: "2027-01-22" },
  { id: "d-113", name: "API access tier", company: "Northfield Cycles", stage: "lost", owner: "Mara Okafor", value: 8400, closes: "2026-11-14" },
  { id: "d-114", name: "Holiday campaign seats", company: "Brightwell Studio", stage: "won", owner: "Jonah Weiss", value: 5200, closes: "2026-12-08" },
];

const DEAL_STAGES = {
  lead: { label: "Lead", tone: "neutral" },
  qualified: { label: "Qualified", tone: "accent" },
  proposal: { label: "Proposal", tone: "warning" },
  won: { label: "Won", tone: "success" },
  lost: { label: "Lost", tone: "danger" },
} as const;

const closeDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

const DEAL_COLUMNS: RecordsTableColumn<Deal>[] = [
  { key: "name", header: "Deal", sortable: true },
  { key: "company", header: "Company", sortable: true, hideBelow: 560 },
  {
    key: "stage",
    header: "Stage",
    width: 128,
    hideBelow: 480,
    text: (deal) => DEAL_STAGES[deal.stage].label,
    cell: (deal) => (
      <Badge tone={DEAL_STAGES[deal.stage].tone} size="sm">
        {DEAL_STAGES[deal.stage].label}
      </Badge>
    ),
    filter: {
      options: (Object.keys(DEAL_STAGES) as Deal["stage"][]).map((stage) => ({ value: stage, label: DEAL_STAGES[stage].label })),
      value: (deal) => deal.stage,
    },
  },
  {
    key: "owner",
    header: "Owner",
    hideBelow: 760,
    filter: {
      options: ["Jonah Weiss", "Mara Okafor", "Priya Raman", "Tomas Lindqvist"].map((name) => ({ value: name, label: name })),
      value: (deal) => deal.owner,
    },
  },
  { key: "closes", header: "Close date", sortable: true, width: 136, hideBelow: 640, cell: (deal) => closeDate.format(new Date(`${deal.closes}T12:00`)) },
  { key: "value", header: "Value", sortable: true, numeric: true, width: 112, cell: (deal) => usd(deal.value) },
];

const DEAL_VIEWS: RecordsTableView[] = [
  { id: "all", label: "All deals" },
  { id: "open", label: "Open", filters: { stage: ["lead", "qualified", "proposal"] }, sort: { key: "closes", direction: "asc" } },
  { id: "won", label: "Won", filters: { stage: ["won"] }, sort: { key: "value", direction: "desc" } },
];

export default function RecordsTableDemo() {
  const [deals, setDeals] = useState(DEALS);
  const actions: RecordsTableBulkAction[] = [
    {
      id: "won",
      label: "Mark won",
      icon: <Trophy aria-hidden strokeWidth={1.75} />,
      onSelect: (ids) => setDeals((all) => all.map((d) => (ids.includes(d.id) ? { ...d, stage: "won" } : d))),
    },
    {
      id: "archive",
      label: "Archive",
      icon: <Archive aria-hidden strokeWidth={1.75} />,
      tone: "critical",
      onSelect: (ids) => setDeals((all) => all.filter((d) => !ids.includes(d.id))),
    },
  ];

  return (
    <RecordsTable
      title="Deals"
      description="Q4 pipeline"
      action={
        <Button size="sm" variant="secondary" leadingIcon={<Plus aria-hidden strokeWidth={1.75} />}>
          New deal
        </Button>
      }
      rows={deals}
      columns={DEAL_COLUMNS}
      views={DEAL_VIEWS}
      quickFilter="stage"
      searchPlaceholder="Search deals"
      bulkActions={actions}
      itemLabel={{ one: "deal", other: "deals" }}
      exportName="deals"
      pageSize={6}
      minWidth={320}
    />
  );
}
```

## API

### RecordsTable

`RecordsTable<T>(props: RecordsTableProps<T>)`. Defaults: `rowKey = "id" as keyof T`, `views = []`, `searchPlaceholder = "Search"`, `defaultSelected = []`, `exportable = true`, `exportName = "records"`, `pageSize = 10`, `itemLabel = { one: "record", other: "records" }`, `density = "comfortable"`, `minWidth = 560`, `headingLevel = 2`, `locale = "en-US"`, `loading = false`, `className = ""`.

```ts
export interface RecordsTableProps<T> extends Omit<ComponentProps<"section">, "title" | "children"> {
  /** Every record; the block filters, sorts and pages them. */
  rows: T[];
  columns: RecordsTableColumn<T>[];
  /** Each row's stable id: a field name, or a function such as `(row) => row.ref`. Default "id"; rows without an `id` need it. */
  rowKey?: keyof T | ((row: T) => string);
  /** Saved views as tabs, each with a count, e.g. `[{ id: "all", label: "All" }, { id: "won", label: "Won", filters: { stage: ["won"] } }]`. */
  views?: RecordsTableView[];
  view?: string;
  defaultView?: string;
  onViewChange?: (view: string) => void;
  /** The key of a filter column to show as chips in the toolbar, e.g. "stage". */
  quickFilter?: string;
  /** Placeholder and name of the search field, e.g. "Search deals". */
  searchPlaceholder?: string;
  /** Actions for the selected rows, e.g. Assign or Archive. */
  bulkActions?: RecordsTableBulkAction[];
  /** Ids of the selected rows. */
  selected?: string[];
  defaultSelected?: string[];
  onSelectedChange?: (ids: string[]) => void;
  /** Called when a row is opened by click, Enter or Space. */
  onRowActivate?: (row: T) => void;
  /** Shows Export, which saves the rows that match the current view, filters and search as CSV. */
  exportable?: boolean;
  /** Gets the CSV text and its rows instead of a download, e.g. to send it to your server. */
  onExport?: (csv: string, rows: T[]) => void;
  /** The download's file name without ".csv". */
  exportName?: string;
  /** Rows per page. */
  pageSize?: number;
  /** The record noun, e.g. `{ one: "deal", other: "deals" }`. */
  itemLabel?: { one: string; other: string };
  density?: DataTableDensity;
  /** The narrowest the table gets before it scrolls sideways, in px. Lower it when `hideBelow` leaves few columns on phones. */
  minWidth?: number;
  /** The block's heading, e.g. "Deals". */
  title?: ReactNode;
  /** A muted line under the title. */
  description?: ReactNode;
  /** One action at the top right, e.g. a New deal button. */
  action?: ReactNode;
  /** Level of the title's heading. */
  headingLevel?: HeadingLevel;
  /** Names the table for screen readers when the title is not plain text. */
  label?: string;
  /** Formats counts and numbers. */
  locale?: string;
  /** Shows placeholder rows while the records load. */
  loading?: boolean;
  /** Shown instead of the table when the records could not load, e.g. "Couldn't load deals". */
  error?: ReactNode;
  /** Called by the error's retry button; without it there is no button. */
  onRetry?: () => void;
  /** Words for the error state. */
  stateLabels?: PanelStateProps["stateLabels"];
  /** Replaces the words the table writes itself, e.g. `{ export: "Exportieren" }`. */
  labels?: Partial<RecordsTableLabels>;
  /** Replaces the data table's own words, e.g. `{ selectAll: "Alle auswählen" }`. */
  tableLabels?: Partial<DataTableLabels>;
  /** Replaces the filter toolbar's own words, e.g. `{ sort: "Sortieren" }`. */
  toolbarLabels?: Partial<typeof filterToolbarLabels>;
  /** Replaces the pager's own words, e.g. `{ next: "Nächste Seite" }`. */
  paginationLabels?: Partial<PaginationLabels>;
  className?: string;
}
```

### Also exported

```ts
/** True when the row passes every filter (values by column key) and the search text. */
function recordsTableMatches<T>(row: T, columns: readonly RecordsTableColumn<T>[], filters: FilterToolbarFilters, search: string): boolean

/** CSV of the rows under the columns' headers, leaving out columns whose header is hidden (such as row actions). */
function recordsTableCsv<T>(rows: readonly T[], columns: readonly RecordsTableColumn<T>[]): string
```

### Types

```ts
/** A Data table column that can also be filtered from the toolbar. */
export interface RecordsTableColumn<T> extends DataTableColumn<T> {
  /** Makes the column a filter: its choices, and the value (or values) each row has, e.g. `(row) => row.stage`. */
  filter?: {
    options: FilterToolbarOption[];
    value: (row: T) => string | readonly string[];
    /** One choice at a time. */
    single?: boolean;
  };
}

/** A saved view: a tab that applies its own filters, sort and search. */
export interface RecordsTableView {
  id: string;
  label: string;
  /** Values by column key, e.g. `{ stage: ["won"] }`. */
  filters?: FilterToolbarFilters;
  sort?: DataTableSort | null;
  search?: string;
}

/** An action for the selected rows, shown in the bar that appears once rows are selected. */
export interface RecordsTableBulkAction {
  id: string;
  label: string;
  icon?: ReactNode;
  /** "critical" draws the action as a destructive button, e.g. for Archive or Delete. */
  tone?: "neutral" | "critical";
  /** Gets the ids of the selected rows that the current view shows; the selection clears afterwards. */
  onSelect: (ids: string[]) => void;
}

/** Every word the table writes itself, for translation. */
export interface RecordsTableLabels {
  /** Names the table when there is no `label` and the title is not plain text: "Records". */
  records: string;
  /** Names the view tabs: "Views". */
  views: string;
  /** Names the toolbar: "{table} filters". */
  filters: string;
  /** Saves the matching rows as CSV: "Export". */
  export: string;
  /** Names the bar for the selected rows: "Selected rows". */
  selectedRows: string;
  /** The count in that bar: "{count} selected". */
  selected: string;
  /** Saves the selected rows: "Export selected". */
  exportSelected: string;
  /** Clears the selection: "Clear selection". */
  clearSelection: string;
  /** The empty heading: "No {items} match", where `items` is `itemLabel.other`. */
  noMatch: string;
  /** Under it while filtered: "Try other filters or a different search.". */
  noMatchHint: string;
  /** Under it otherwise: "This view has no {items} yet.". */
  emptyView: string;
  /** Clears the filters and search: "Clear filters". */
  clearFilters: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/records-table. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/records-table.tsx`.
