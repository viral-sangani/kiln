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

import { Button, IconButton } from "@kilnui/react/glass";
import { AppShell, type AppShellNavSection } from "@kilnui/react/glass/blocks";
import { ChartColumn, Ellipsis, FolderKanban, House, Inbox, Settings, Share2, Users } from "lucide-react";
import { useState } from "react";

const NAV: AppShellNavSection[] = [
  {
    id: "main",
    items: [
      { id: "home", label: "Home", icon: <House strokeWidth={1.5} />, href: "#home" },
      { id: "inbox", label: "Inbox", icon: <Inbox strokeWidth={1.5} />, href: "#inbox", badge: 3 },
      { id: "reports", label: "Reports", icon: <ChartColumn strokeWidth={1.5} />, href: "#reports" },
      { id: "customers", label: "Customers", icon: <Users strokeWidth={1.5} />, href: "#customers" },
    ],
  },
  {
    id: "projects",
    label: "Projects",
    items: [
      { id: "spring-launch", label: "Spring launch", icon: <FolderKanban strokeWidth={1.5} />, href: "#spring-launch" },
      { id: "pricing-page", label: "Pricing page", icon: <FolderKanban strokeWidth={1.5} />, href: "#pricing-page" },
    ],
  },
];

const LABELS: Record<string, string> = { home: "Home", inbox: "Inbox", reports: "Reports", customers: "Customers", "spring-launch": "Spring launch", "pricing-page": "Pricing page" };

export default function AppShellDemo() {
  const [active, setActive] = useState("reports");
  return (
    <div className="h-[540px] overflow-hidden rounded-nested ring-1 ring-line-soft">
      <AppShell
        embedded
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
        onNavigate={(item, event) => {
          event.preventDefault();
          setActive(item.id);
        }}
        search={{ placeholder: "Search" }}
        user={{ name: "Ada Okafor", detail: "ada@example.com" }}
        userAction={
          <IconButton aria-label="Settings" size="xs" variant="ghost">
            <Settings strokeWidth={1.5} />
          </IconButton>
        }
        breadcrumbs={[{ label: "Workspace", href: "#workspace" }, { label: LABELS[active] }]}
        actions={
          <>
            <Button size="sm" variant="secondary" leadingIcon={<Share2 strokeWidth={1.5} />}>
              Share
            </Button>
            <IconButton aria-label="More actions" size="sm" variant="ghost">
              <Ellipsis strokeWidth={1.5} />
            </IconButton>
          </>
        }
      >
        <h3 className="text-title font-medium leading-7 text-ink">{LABELS[active]}</h3>
        <p className="mt-1 max-w-prose text-body leading-6 text-ink-muted">
          The content area scrolls on its own while the header and sidebar stay put. Narrow the window below 768 px of shell width and
          the sidebar moves into a drawer behind the menu button.
        </p>
        <div className="mt-5 grid gap-3 @xl/shell:grid-cols-3">
          {["Revenue", "Orders", "Refunds"].map((name) => (
            <div key={name} className="h-28 rounded-nested bg-inset p-4 text-label text-ink-muted">
              {name}
            </div>
          ))}
        </div>
        <div className="mt-3 h-64 rounded-nested bg-inset" />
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
