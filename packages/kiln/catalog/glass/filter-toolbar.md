# Filter toolbar

Liquid Glass theme · Data display · component · ported from Arc (MIT)

The bar above a list or table with search, filter chips, an add-filter menu, sort and view controls and a result count.

```tsx
import { FilterToolbar, filterToolbarSummary } from "@kiln/ui/glass";
```

Search words: filter bar, filters, faceted search, search and filter, query builder, table toolbar, sort menu.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { useState } from "react";
import {
  FilterToolbar,
  type FilterToolbarField,
  type FilterToolbarFilters,
  type FilterToolbarSort,
  type FilterToolbarView,
} from "@kiln/ui/glass";
import { Flag, LayoutGrid, List, UserRound } from "lucide-react";

/** The card most of these demos sit on, the way they would in an app. */
const panel = "w-full rounded-panel bg-panel p-4 shadow-resting";

// ─── Filter toolbar ─────────────────────────────────────────────────────────────────────────────
interface Ticket {
  id: string;
  title: string;
  status: "open" | "pending" | "closed";
  priority: "urgent" | "high" | "normal" | "low";
  assignee: string;
  /** Minutes since the last reply. */
  updated: number;
}

const TICKETS: Ticket[] = [
  { id: "T-318", title: "Refund stuck in processing", status: "open", priority: "urgent", assignee: "Priya Raman", updated: 4 },
  { id: "T-317", title: "Can't add a second admin", status: "open", priority: "high", assignee: "Jonah Weiss", updated: 18 },
  { id: "T-316", title: "Invoice shows the old address", status: "pending", priority: "normal", assignee: "Priya Raman", updated: 42 },
  { id: "T-315", title: "Export misses archived projects", status: "open", priority: "normal", assignee: "Aiko Tanaka", updated: 65 },
  { id: "T-314", title: "SSO login loops on Safari", status: "open", priority: "urgent", assignee: "Jonah Weiss", updated: 90 },
  { id: "T-313", title: "Change the billing currency", status: "closed", priority: "low", assignee: "Aiko Tanaka", updated: 140 },
  { id: "T-312", title: "Webhook retries too often", status: "pending", priority: "high", assignee: "Luis Ferreira", updated: 210 },
  { id: "T-311", title: "Dark mode on the mobile app", status: "closed", priority: "low", assignee: "Luis Ferreira", updated: 380 },
  { id: "T-310", title: "Seats not freed after removal", status: "open", priority: "high", assignee: "Priya Raman", updated: 520 },
  { id: "T-309", title: "Typo in the welcome email", status: "closed", priority: "low", assignee: "Aiko Tanaka", updated: 900 },
];

const ticketCount = (key: "status" | "priority" | "assignee", value: string) => TICKETS.filter((t) => t[key] === value).length;

const PRIORITY_ORDER = ["urgent", "high", "normal", "low"];

const TICKET_FIELDS: FilterToolbarField[] = [
  {
    id: "status",
    label: "Status",
    options: ["open", "pending", "closed"].map((v) => ({ value: v, label: v[0]!.toUpperCase() + v.slice(1), count: ticketCount("status", v) })),
  },
  {
    id: "priority",
    label: "Priority",
    icon: <Flag aria-hidden strokeWidth={1.75} />,
    options: PRIORITY_ORDER.map((v) => ({ value: v, label: v[0]!.toUpperCase() + v.slice(1), count: ticketCount("priority", v) })),
  },
  {
    id: "assignee",
    label: "Assignee",
    icon: <UserRound aria-hidden strokeWidth={1.75} />,
    options: ["Aiko Tanaka", "Jonah Weiss", "Luis Ferreira", "Priya Raman"].map((v) => ({ value: v, label: v, count: ticketCount("assignee", v) })),
  },
];

const TICKET_SORTS = [
  { key: "updated", label: "Last reply" },
  { key: "priority", label: "Priority" },
  { key: "title", label: "Title" },
];

const TICKET_VIEWS: FilterToolbarView[] = [
  { value: "list", label: "List", icon: <List aria-hidden strokeWidth={1.75} /> },
  { value: "board", label: "Board", icon: <LayoutGrid aria-hidden strokeWidth={1.75} /> },
];

const ago = (minutes: number) => (minutes < 60 ? `${minutes} min ago` : `${Math.round(minutes / 60)} h ago`);

export default function FilterToolbarDemo() {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<FilterToolbarFilters>({ status: ["open"], priority: ["urgent", "high"] });
  const [sort, setSort] = useState<FilterToolbarSort | null>({ key: "updated", direction: "asc" });
  const [view, setView] = useState("list");

  const query = search.trim().toLowerCase();
  const results = TICKETS.filter(
    (t) =>
      (!query || `${t.id} ${t.title}`.toLowerCase().includes(query)) &&
      Object.entries(filters).every(([key, values]) => values.length === 0 || values.includes(t[key as "status" | "priority" | "assignee"])),
  ).sort((a, b) => {
    if (!sort) return 0;
    const by = sort.key === "priority" ? PRIORITY_ORDER.indexOf(a.priority) - PRIORITY_ORDER.indexOf(b.priority) : sort.key === "title" ? a.title.localeCompare(b.title) : a.updated - b.updated;
    return sort.direction === "asc" ? by : -by;
  });

  return (
    <div className={`${panel} flex flex-col gap-3`}>
      <FilterToolbar
        label="Ticket filters"
        searchPlaceholder="Search tickets"
        search={search}
        onSearchChange={setSearch}
        fields={TICKET_FIELDS}
        quickFilter="status"
        filters={filters}
        onFiltersChange={setFilters}
        sortOptions={TICKET_SORTS}
        sort={sort}
        onSortChange={setSort}
        views={TICKET_VIEWS}
        view={view}
        onViewChange={setView}
        resultCount={results.length}
        totalCount={TICKETS.length}
        itemLabel={{ one: "ticket", other: "tickets" }}
      />
      <ul className={view === "board" ? "grid grid-cols-1 gap-2 sm:grid-cols-2" : "flex flex-col divide-y divide-line-soft border-t border-line-soft"}>
        {results.map((t) => (
          <li key={t.id} className={view === "board" ? "rounded-nested bg-inset p-3" : "flex flex-wrap items-baseline gap-x-3 gap-y-0.5 py-2.5"}>
            <span className="text-caption leading-4 tabular-nums text-ink-muted">{t.id}</span>
            <span className={`min-w-0 truncate text-label leading-5 text-ink ${view === "board" ? "mt-1 block" : "flex-1 basis-48"}`}>{t.title}</span>
            <span className={`text-caption leading-4 text-ink-muted ${view === "board" ? "mt-1 block" : "shrink-0"}`}>
              {t.assignee} · {ago(t.updated)}
            </span>
          </li>
        ))}
        {results.length === 0 && <li className="py-6 text-center text-label leading-5 text-ink-muted">No tickets match these filters.</li>}
      </ul>
    </div>
  );
}
```

## API

### FilterToolbar

`FilterToolbar(props: FilterToolbarProps)`. Defaults: `label = "Filters"`, `searchable = true`, `defaultSearch = ""`, `searchPlaceholder = "Search"`, `fields = []`, `defaultFilters = {}`, `defaultSort = null`, `itemLabel = { one: "result", other: "results" }`, `locale = "en-US"`, `className = ""`.

```ts
export interface FilterToolbarProps extends Omit<ComponentProps<"div">, "children" | "onChange"> {
  /** Names the toolbar for screen readers, e.g. "Deal filters". */
  label?: string;
  /** Shows the search field. */
  searchable?: boolean;
  /** The search text. */
  search?: string;
  defaultSearch?: string;
  onSearchChange?: (search: string) => void;
  /** Placeholder and accessible name of the search field, e.g. "Search deals". */
  searchPlaceholder?: string;
  /** The fields people can filter by. */
  fields?: FilterToolbarField[];
  filters?: FilterToolbarFilters;
  defaultFilters?: FilterToolbarFilters;
  onFiltersChange?: (filters: FilterToolbarFilters) => void;
  /** The id of one field to show as chips in the toolbar, e.g. "status"; the others live under Filter. */
  quickFilter?: string;
  /** The columns people can sort by. Leave it out to hide Sort. */
  sortOptions?: FilterToolbarSortOption[];
  sort?: FilterToolbarSort | null;
  defaultSort?: FilterToolbarSort | null;
  onSortChange?: (sort: FilterToolbarSort | null) => void;
  /** Layouts to switch between, e.g. table and board. Leave it out to hide the switch. */
  views?: FilterToolbarView[];
  view?: string;
  defaultView?: string;
  onViewChange?: (view: string) => void;
  /** How many records match, e.g. 24. */
  resultCount?: number;
  /** How many records there are before filtering, e.g. 120; shown as "24 of 120". */
  totalCount?: number;
  /** The record noun, e.g. `{ one: "deal", other: "deals" }`. */
  itemLabel?: { one: string; other: string };
  /** Actions at the end of the toolbar, such as an Export button. */
  children?: ReactNode;
  /** Formats the counts. */
  locale?: string;
  className?: string;
}
```

### Also exported

```ts
/** "Active", "Active, Paused" or "3 selected". */
function filterToolbarSummary(field: FilterToolbarField, values: readonly string[]): string
```

### Types

```ts
/** One value a field can take. */
export interface FilterToolbarOption {
  value: string;
  label: string;
  /** How many records have this value, shown beside it. */
  count?: number;
  icon?: ReactNode;
}

/** Something people can filter by, such as Status or Owner. */
export interface FilterToolbarField {
  id: string;
  label: string;
  icon?: ReactNode;
  options: FilterToolbarOption[];
  /** One value at a time instead of any number. */
  single?: boolean;
}

/** Chosen values by field id, e.g. `{ status: ["active", "paused"] }`. A field with no values is not filtering. */
export type FilterToolbarFilters = Record<string, string[]>;

export type FilterToolbarSortDirection = "asc" | "desc";

/** The same shape as a Data table's sort, so the two can share one state. */
export interface FilterToolbarSort {
  key: string;
  direction: FilterToolbarSortDirection;
}

export interface FilterToolbarSortOption {
  key: string;
  label: string;
}

/** One way to lay out the results, such as a table or a board. */
export interface FilterToolbarView {
  value: string;
  label: string;
  icon: ReactNode;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/filter-toolbar.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/data-display/filter-toolbar` in the playground.
