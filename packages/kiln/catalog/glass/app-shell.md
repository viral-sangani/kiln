# App shell

Liquid Glass theme · Blocks · block · original Kiln work

Sidebar with search, sections of links and the signed-in person; a breadcrumb header with actions; a content area that scrolls.

```tsx
import { AppShell } from "@kilnui/react/glass/blocks";
```

Search words: layout, sidebar, navigation, dashboard shell, app frame, breadcrumbs, responsive drawer, admin layout.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Badge, Button, StatCard } from "@kilnui/react/glass";
import { AppShell, type AppShellNavSection } from "@kilnui/react/glass/blocks";
import { ArrowDown, ArrowUp, CheckCircle2, Clock3, FolderKanban, Receipt } from "lucide-react";
import { useState } from "react";

const NAV: AppShellNavSection[] = [
  {
    id: "invoices",
    items: [
      { id: "all", label: "Invoices", icon: <Receipt /> },
      { id: "due", label: "Awaiting payment", icon: <Clock3 />, badge: 3 },
      { id: "paid", label: "Paid", icon: <CheckCircle2 /> },
    ],
  },
  {
    id: "projects",
    label: "Projects",
    items: [
      { id: "spring", label: "Spring launch", icon: <FolderKanban /> },
      { id: "pricing", label: "Pricing page", icon: <FolderKanban /> },
    ],
  },
];

const INVOICES = [
  { number: "INV-108", client: "Crescent Bikes", project: "spring", amount: 2400, status: "due" },
  { number: "INV-107", client: "Greenway Labs", project: "pricing", amount: 1320, status: "paid" },
  { number: "INV-106", client: "Hillside Books", project: "pricing", amount: 1850, status: "due" },
  { number: "INV-105", client: "Pine & Alder", project: "spring", amount: 5600, status: "paid" },
  { number: "INV-104", client: "Moss Studio", project: "pricing", amount: 960, status: "paid" },
  { number: "INV-103", client: "Honeycomb", project: "spring", amount: 3170, status: "due" },
];

const usd = (value: number) => value.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export default function AppShellDemo() {
  const [active, setActive] = useState("all");
  const [query, setQuery] = useState("");
  const [latest, setLatest] = useState(true);
  const title = NAV.flatMap((section) => section.items).find((item) => item.id === active)!.label;
  const rows = INVOICES.filter((row) =>
    (active === "all" || active === row.status || active === row.project) &&
    (row.client + " " + row.number).toLowerCase().includes(query.trim().toLowerCase()),
  );
  if (!latest) rows.reverse();
  const total = rows.reduce((sum, row) => sum + row.amount, 0);

  return (
    <div className="h-[540px]">
      <AppShell
        embedded
        className="rounded-control @3xl:rounded-panel-lg"
        brand={
          <>
            <span aria-hidden className="grid size-6 place-items-center rounded-chip bg-contrast text-caption font-semibold text-on-contrast">
              K
            </span>
            Kiln
          </>
        }
        nav={NAV}
        activeId={active}
        onNavigate={(item) => setActive(item.id)}
        search={{ placeholder: "Find an invoice", onSearch: setQuery }}
        user={{ name: "Ada Okafor", detail: "ada@example.com" }}
        breadcrumbs={[{ label: "Billing" }, { label: title }]}
        actions={
          <Button size="sm" variant="secondary" leadingIcon={latest ? <ArrowDown /> : <ArrowUp />} onClick={() => setLatest(!latest)}>
            {latest ? "Newest first" : "Oldest first"}
          </Button>
        }
      >
        <div className="grid grid-cols-1 gap-3 @xs/shell:grid-cols-2">
          <StatCard label="Invoices" value={rows.length} />
          <StatCard label="Total" value={total} format={usd} />
        </div>
        <ul aria-label={title} className="mt-4 divide-y divide-line-soft">
          {rows.map((row) => (
            <li key={row.number} className="flex items-center gap-2 py-3">
              <div className="min-w-0 flex-1 text-body font-medium text-ink">
                <p className="truncate">{row.client}</p>
                <p className="text-caption font-normal text-ink-muted">{row.number}</p>
              </div>
              <Badge size="sm" tone={row.status === "paid" ? "success" : "warning"}>{row.status === "paid" ? "Paid" : "Due"}</Badge>
              <span className="min-w-16 text-end text-body font-medium tabular-nums text-ink">{usd(row.amount)}</span>
            </li>
          ))}
        </ul>
        {!rows.length && <p role="status" className="py-4 text-body text-ink-muted">No matching invoices</p>}
      </AppShell>
    </div>
  );
}
```

## API

### AppShell

`AppShell(props: AppShellProps)`. Defaults: `navLabel = "Main"`, `embedded = false`, `className = ""`.

```ts
export interface AppShellProps extends Omit<ComponentProps<"div">, "children"> {
  /** The product mark and name at the top of the sidebar. */
  brand?: ReactNode;
  nav: AppShellNavSection[];
  /** The current item's id. It is highlighted and gets aria-current="page". */
  activeId?: string;
  /** Called on every item click. Call `event.preventDefault()` to route in your app instead of following the href. */
  onNavigate?: (item: AppShellNavItem, event: MouseEvent<HTMLElement>) => void;
  /** Shows a search field over the links. */
  search?: AppShellSearch | false;
  user?: AppShellUser;
  /** Next to the person, e.g. a settings button. */
  userAction?: ReactNode;
  breadcrumbs?: BreadcrumbItem[];
  /** On the right of the header, e.g. a Share button. */
  actions?: ReactNode;
  /** Names the sidebar's navigation (Main). */
  navLabel?: string;
  /** Renders the content area as a plain div instead of <main>, for a preview inside another page. */
  embedded?: boolean;
  /** The words it writes itself, e.g. `{ openMenu: "Menü öffnen", closeMenu: "Menü schließen" }`. See `AppShellLabels`. */
  labels?: Partial<AppShellLabels>;
  children?: ReactNode;
}
```

### Types

```ts
export interface AppShellNavItem {
  id: string;
  label: string;
  /** A 16 px glyph before the label. */
  icon?: ReactNode;
  /** Makes the item a link. Without one it is a button that only calls `onNavigate`. */
  href?: string;
  /** A count or short tag after the label, e.g. 3 unread. */
  badge?: ReactNode;
}

export interface AppShellNavSection {
  id: string;
  /** Small heading over the section. Leave it out for the first section. */
  label?: string;
  items: AppShellNavItem[];
}

export interface AppShellUser {
  name: string;
  /** Second line, e.g. an email or the plan. */
  detail?: string;
  src?: string;
}

export interface AppShellSearch {
  placeholder?: string;
  onSearch?: (query: string) => void;
  /** The letter that focuses search with ⌘ or Ctrl. Off by default, so the shell doesn't take a shortcut your app uses. */
  shortcut?: string | false;
}

/** Every word App shell writes itself, for translation. */
export interface AppShellLabels {
  /** The narrow layout's button that opens the sidebar: "Open menu". */
  openMenu: string;
  /** The button that closes it: "Close menu". */
  closeMenu: string;
  /** The search field's placeholder when `search.placeholder` is not set: "Search". */
  search: string;
  /** The search field's own words: its clear button and what it announces. */
  searchInput: Partial<SearchInputLabels>;
  /** The breadcrumbs' own words: the “…” button's name. */
  breadcrumbs: Partial<BreadcrumbsLabels>;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/app-shell. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/app-shell.tsx`.
