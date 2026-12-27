"use client";

import { useState } from "react";
import {
  FilterToolbar,
  type FilterToolbarField,
  type FilterToolbarFilters,
  type FilterToolbarSort,
  type FilterToolbarView,
} from "@kilnui/react/porcelain";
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
