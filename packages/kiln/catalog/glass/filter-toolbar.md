# Filter toolbar

Liquid Glass theme · Data display · component · ported from Arc (MIT)

The bar above a list or table with search, filter chips, an add-filter menu, sort and view controls and a result count.

```tsx
import { FilterToolbar } from "@kilnui/react/glass";
```

Search words: filter bar, filters, faceted search, search and filter, query builder, table toolbar, sort menu.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { useState } from "react";
import {
  FilterToolbar,
  type FilterToolbarField,
  type FilterToolbarFilters,
  type FilterToolbarSort,
  type FilterToolbarView,
} from "@kilnui/react/glass";
import { LayoutGrid, List, Truck, UserRound } from "lucide-react";

/** The card most of these demos sit on, the way they would in an app. */
const panel = "w-full rounded-panel bg-panel p-4 shadow-resting";

// ─── Filter toolbar: the nursery's mail orders ──────────────────────────────────────────────────
interface Order {
  id: string;
  title: string;
  status: "pick" | "packed" | "shipped";
  delivery: "courier" | "post" | "collect";
  picker: string;
  /** Minutes since the order came in. */
  placed: number;
}

const ORDERS: Order[] = [
  { id: "N-2318", title: "6 × Salvia ‘Caradonna’, 9 cm", status: "pick", delivery: "courier", picker: "Jun Matsuda", placed: 6 },
  { id: "N-2317", title: "Hedging bundle: 25 bare-root hornbeam", status: "pick", delivery: "courier", picker: "Odile Marchetti", placed: 22 },
  { id: "N-2316", title: "3 × Hosta ‘June’, 2 L, and a bag of grit", status: "packed", delivery: "post", picker: "Jun Matsuda", placed: 47 },
  { id: "N-2315", title: "Pollinator border, 18 plants", status: "pick", delivery: "collect", picker: "Rafa Quintero", placed: 70 },
  { id: "N-2314", title: "Lavender ‘Hidcote’ × 40 for a path edge", status: "pick", delivery: "courier", picker: "Odile Marchetti", placed: 95 },
  { id: "N-2313", title: "Gift card, £30", status: "shipped", delivery: "post", picker: "Rafa Quintero", placed: 150 },
  { id: "N-2312", title: "2 × Digitalis ‘Pam’s Choice’, 1 L", status: "packed", delivery: "collect", picker: "Saoirse Byrne", placed: 230 },
  { id: "N-2311", title: "Thyme sampler, 6 varieties", status: "shipped", delivery: "post", picker: "Saoirse Byrne", placed: 410 },
  { id: "N-2310", title: "Shade bed: hostas, heucheras and ferns", status: "pick", delivery: "courier", picker: "Jun Matsuda", placed: 545 },
  { id: "N-2309", title: "1 × Persicaria ‘Firetail’, 3 L", status: "shipped", delivery: "collect", picker: "Rafa Quintero", placed: 960 },
];

const orderCount = (key: "status" | "delivery" | "picker", value: string) => ORDERS.filter((o) => o[key] === value).length;

const STATUS_LABEL = { pick: "To pick", packed: "Packed", shipped: "Sent" } as const;

const DELIVERY_ORDER = ["courier", "post", "collect"] as const;

const DELIVERY_LABEL = { courier: "Courier", post: "Post", collect: "Collect" } as const;

const ORDER_FIELDS: FilterToolbarField[] = [
  {
    id: "status",
    label: "Status",
    options: (["pick", "packed", "shipped"] as const).map((v) => ({ value: v, label: STATUS_LABEL[v], count: orderCount("status", v) })),
  },
  {
    id: "delivery",
    label: "Delivery",
    icon: <Truck aria-hidden strokeWidth={1.75} />,
    options: DELIVERY_ORDER.map((v) => ({ value: v, label: DELIVERY_LABEL[v], count: orderCount("delivery", v) })),
  },
  {
    id: "picker",
    label: "Picker",
    icon: <UserRound aria-hidden strokeWidth={1.75} />,
    options: ["Jun Matsuda", "Odile Marchetti", "Rafa Quintero", "Saoirse Byrne"].map((v) => ({ value: v, label: v, count: orderCount("picker", v) })),
  },
];

const ORDER_SORTS = [
  { key: "placed", label: "Placed" },
  { key: "delivery", label: "Delivery" },
  { key: "title", label: "Order" },
];

const ORDER_VIEWS: FilterToolbarView[] = [
  { value: "list", label: "List", icon: <List aria-hidden strokeWidth={1.75} /> },
  { value: "board", label: "Board", icon: <LayoutGrid aria-hidden strokeWidth={1.75} /> },
];

const ago = (minutes: number) => (minutes < 60 ? `${minutes} min ago` : `${Math.round(minutes / 60)} h ago`);

export default function FilterToolbarDemo() {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<FilterToolbarFilters>({ status: ["pick"], delivery: ["courier"] });
  const [sort, setSort] = useState<FilterToolbarSort | null>({ key: "placed", direction: "desc" });
  const [view, setView] = useState("list");

  const query = search.trim().toLowerCase();
  const results = ORDERS.filter(
    (o) =>
      (!query || `${o.id} ${o.title}`.toLowerCase().includes(query)) &&
      Object.entries(filters).every(([key, values]) => values.length === 0 || values.includes(o[key as "status" | "delivery" | "picker"])),
  ).sort((a, b) => {
    if (!sort) return 0;
    const by = sort.key === "delivery" ? DELIVERY_ORDER.indexOf(a.delivery) - DELIVERY_ORDER.indexOf(b.delivery) : sort.key === "title" ? a.title.localeCompare(b.title) : b.placed - a.placed;
    return sort.direction === "asc" ? by : -by;
  });

  return (
    <div className={`${panel} flex flex-col gap-3`}>
      <FilterToolbar
        label="Order filters"
        searchPlaceholder="Search orders"
        search={search}
        onSearchChange={setSearch}
        fields={ORDER_FIELDS}
        quickFilter="status"
        filters={filters}
        onFiltersChange={setFilters}
        sortOptions={ORDER_SORTS}
        sort={sort}
        onSortChange={setSort}
        views={ORDER_VIEWS}
        view={view}
        onViewChange={setView}
        resultCount={results.length}
        totalCount={ORDERS.length}
        itemLabel={{ one: "order", other: "orders" }}
      />
      <ul className={view === "board" ? "grid grid-cols-1 gap-2 sm:grid-cols-2" : "flex flex-col divide-y divide-line-soft border-t border-line-soft"}>
        {results.map((o) => (
          <li key={o.id} className={view === "board" ? "rounded-nested bg-inset p-3" : "flex flex-wrap items-baseline gap-x-3 gap-y-0.5 py-2.5"}>
            <span className="text-caption leading-4 tabular-nums text-ink-muted">{o.id}</span>
            <span className={`min-w-0 truncate text-label leading-5 text-ink ${view === "board" ? "mt-1 block" : "flex-1 basis-48"}`}>{o.title}</span>
            <span className={`text-caption leading-4 text-ink-muted ${view === "board" ? "mt-1 block" : "shrink-0"}`}>
              {DELIVERY_LABEL[o.delivery]} · {o.picker} · {ago(o.placed)}
            </span>
          </li>
        ))}
        {results.length === 0 && <li className="py-6 text-center text-label leading-5 text-ink-muted">No orders match these filters.</li>}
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
  /** Every word the toolbar writes; `{field}`, `{count}` and the like are filled in. */
  labels?: Partial<FilterToolbarLabels>;
  className?: string;
}
```

### Also exported

```ts
/** "Active", "Active, Paused" or "3 selected". */
function filterToolbarSummary(field: FilterToolbarField, values: readonly string[], labels: Pick<FilterToolbarLabels, "any" | "selected"> = filterToolbarLabels): string

/** The toolbar's own words, in English. */
const filterToolbarLabels: FilterToolbarLabels // 21 keys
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

/** Every word FilterToolbar writes itself. `{name}` slots are filled in. */
export interface FilterToolbarLabels {
  /** "Any": a field with nothing picked. */
  any: string;
  /** "{count} selected": a field with more than two values picked. */
  selected: string;
  /** "All": the option that clears a field. */
  all: string;
  /** "Filter": the button that opens the fields. */
  filter: string;
  /** "Add filter" */
  addFilter: string;
  /** "{field} filter": a field's chip. */
  fieldFilter: string;
  /** "Remove the {field} filter" */
  removeFilter: string;
  /** "Removed the {field} filter": announced. */
  removed: string;
  /** "Fields": the list of fields. */
  fields: string;
  /** "Back to fields" */
  backToFields: string;
  /** "Clear all" */
  clearAll: string;
  /** "Filters cleared": announced. */
  cleared: string;
  /** "{count} {noun}": the result count. */
  count: string;
  /** "{count} of {total} {noun}": the result count out of a total. */
  countOfTotal: string;
  /** "Sort": the sort button and its panel. */
  sort: string;
  /** "Sort by" */
  sortBy: string;
  /** "Order" */
  order: string;
  /** "Ascending" */
  ascending: string;
  /** "Descending" */
  descending: string;
  /** "Clear sort" */
  clearSort: string;
  /** "View" */
  view: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/data-display/filter-toolbar. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/filter-toolbar.tsx`.
