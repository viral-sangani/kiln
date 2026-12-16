# Analytics dashboard

Liquid Glass theme · Blocks · block · original Kiln work

A full analytics page with a collapsible sidebar, headline metric cards, a traffic chart with a time range control and a sortable campaigns table that searches by name, channel, owner and status.

```tsx
import { AnalyticsDashboard } from "@kiln/ui/glass/blocks";
```

Search words: admin dashboard, dashboard-01, SaaS dashboard, KPI cards, area chart, data table, sidebar layout, analytics page, reporting.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button, toast } from "@kiln/ui/glass";
import {
  AnalyticsDashboard,
  type AnalyticsDashboardMetric,
  type AnalyticsDashboardNavItem,
  type AnalyticsDashboardNavSection,
  type AnalyticsDashboardPoint,
  type AnalyticsDashboardRow,
} from "@kiln/ui/glass/blocks";
import {
  ChartColumn,
  CircleHelp,
  CirclePlus,
  Database,
  FileChartColumn,
  FolderOpen,
  Gauge,
  LayoutDashboard,
  ListChecks,
  Plus,
  Settings,
  Share2,
  Users,
} from "lucide-react";
import { useState } from "react";

// Sample data is invented for the playground. The block takes everything through props.
const AD_NAV: AnalyticsDashboardNavSection[] = [
  {
    id: "main",
    items: [
      { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard /> },
      { id: "lifecycle", label: "Lifecycle", icon: <ListChecks /> },
      { id: "analytics", label: "Analytics", icon: <ChartColumn /> },
      { id: "projects", label: "Projects", icon: <FolderOpen /> },
      { id: "team", label: "Team", icon: <Users />, badge: 3 },
    ],
  },
  {
    id: "documents",
    label: "Documents",
    items: [
      { id: "library", label: "Data library", icon: <Database /> },
      { id: "reports", label: "Reports", icon: <FileChartColumn /> },
      { id: "benchmarks", label: "Benchmarks", icon: <Gauge /> },
    ],
  },
];

const AD_FOOTER: AnalyticsDashboardNavItem[] = [
  { id: "settings", label: "Settings", icon: <Settings /> },
  { id: "help", label: "Get help", icon: <CircleHelp /> },
];

const AD_METRICS: AnalyticsDashboardMetric[] = [
  { id: "revenue", label: "Total revenue", value: "$48,210", delta: 12.5, trend: "Trending up this month", detail: "Revenue for the last 6 months" },
  { id: "customers", label: "New customers", value: "1,234", delta: -20, trend: "Down 20% this period", detail: "Acquisition needs attention" },
  { id: "accounts", label: "Active accounts", value: "45,678", delta: 12.5, trend: "Strong user retention", detail: "Engagement beats targets" },
  { id: "growth", label: "Growth rate", value: "4.5%", delta: 4.5, trend: "Steady performance", detail: "Meets growth projections" },
];

// 90 days of traffic ending on 30 June 2026: weekly rhythm plus slower swells, so each range has its own shape.
const AD_END = new Date(2026, 5, 30);

const AD_POINTS: AnalyticsDashboardPoint[] = Array.from({ length: 90 }, (_, i) => {
  const date = new Date(AD_END.getFullYear(), AD_END.getMonth(), AD_END.getDate() - (89 - i));
  const week = date.getDay() === 0 || date.getDay() === 6 ? 0.72 : 1;
  const swell = 1 + 0.28 * Math.sin(i / 6.5) + 0.12 * Math.cos(i / 2.3);
  const desktop = Math.round(420 * week * swell + 60 * Math.sin(i * 1.7));
  const mobile = Math.round(260 * (2 - week) * 0.62 * swell + 40 * Math.cos(i * 1.3));
  return { date, values: [desktop, mobile] };
});

const AD_ROWS: AnalyticsDashboardRow[] = [
  { id: "c1", name: "Spring launch", channel: "Email", status: "live", visitors: 18_240, conversion: 3.4, owner: { name: "Mira Chen" } },
  { id: "c2", name: "Pricing page refresh", channel: "Search", status: "live", visitors: 24_910, conversion: 4.1, owner: { name: "Jonah Reyes" } },
  { id: "c3", name: "Partner webinar", channel: "Social", status: "scheduled", visitors: 0, conversion: 0, owner: { name: "Aiko Tanaka" } },
  { id: "c4", name: "Winback series", channel: "Email", status: "paused", visitors: 6_420, conversion: 1.8, owner: { name: "Mira Chen" } },
  { id: "c5", name: "Developer docs ads", channel: "Search", status: "live", visitors: 11_380, conversion: 2.6, owner: { name: "Samir Patel" } },
  { id: "c6", name: "Customer stories", channel: "Social", status: "ended", visitors: 9_870, conversion: 2.2, owner: { name: "Aiko Tanaka" } },
  { id: "c7", name: "Holiday preview", channel: "Display", status: "scheduled", visitors: 0, conversion: 0, owner: { name: "Jonah Reyes" } },
  { id: "c8", name: "Referral boost", channel: "Referral", status: "live", visitors: 7_150, conversion: 5.3, owner: { name: "Samir Patel" } },
  { id: "c9", name: "Q1 retargeting", channel: "Display", status: "ended", visitors: 14_600, conversion: 1.2, owner: { name: "Mira Chen" } },
];

export default function AnalyticsDashboardDemo() {
  const [page, setPage] = useState("dashboard");
  const label = [...AD_NAV.flatMap((s) => s.items), ...AD_FOOTER].find((i) => i.id === page)?.label ?? "Dashboard";
  return (
    <div className="h-[880px] w-full overflow-hidden rounded-nested ring-1 ring-line-soft">
      <AnalyticsDashboard
        embedded
        brand={
          <>
            <span aria-hidden className="grid size-5 shrink-0 place-items-center rounded-mini bg-contrast text-micro font-semibold text-on-contrast">
              N
            </span>
            Northwind
          </>
        }
        brandName="Northwind"
        quickAction={{ label: "Quick create", icon: <CirclePlus />, onSelect: () => toast("New report drafted") }}
        nav={AD_NAV}
        footerNav={AD_FOOTER}
        user={{ name: "Mira Chen" }}
        activeNav={page}
        onNavigate={(item) => setPage(item.id)}
        title={label}
        description="Updated 5 minutes ago"
        action={
          <Button variant="secondary" size="sm" leadingIcon={<Share2 />} onClick={() => toast("Link copied")}>
            Share
          </Button>
        }
        metrics={AD_METRICS}
        series={["Desktop", "Mobile"]}
        points={AD_POINTS}
        rows={AD_ROWS}
        tableAction={
          <Button variant="secondary" size="sm" leadingIcon={<Plus />} onClick={() => toast("Campaign added")}>
            Add campaign
          </Button>
        }
        onRowOpen={(row) => toast(`Opened ${row.name}`)}
      />
    </div>
  );
}
```

## API

### AnalyticsDashboard

A full analytics page: a collapsible sidebar, headline metrics, traffic over a chosen range and a filterable, sortable table.

`AnalyticsDashboard(props: AnalyticsDashboardProps)`. Defaults: `footerNav = []`, `defaultSidebarOpen = true`, `sidebarShortcut = false`, `mobileBelow = 768`, `series = []`, `points = []`, `chartTitle = "Visitors"`, `ranges = DEFAULT_RANGES`, `rows = []`, `tableTitle = "Campaigns"`, `defaultHiddenColumns = []`, `title = "Dashboard"`, `headingLevel = 2`, `embedded = false`, `locale = "en-US"`, `className = ""`.

```ts
export interface AnalyticsDashboardProps {
  /** The product mark and name at the top of the sidebar, e.g. `<><Logo /> Northwind</>`. */
  brand?: ReactNode;
  /** The brand's name, for the folded rail's tooltip and the brand button's label, e.g. "Northwind". */
  brandName?: string;
  /** A strong first row in the sidebar, e.g. `{ label: "Quick create", icon: <CirclePlus /> }`. */
  quickAction?: AnalyticsDashboardQuickAction;
  /** The sidebar's sections of links. */
  nav: AnalyticsDashboardNavSection[];
  /** Links pinned to the bottom of the sidebar, e.g. Settings and Help. */
  footerNav?: AnalyticsDashboardNavItem[];
  /** The signed-in person, at the bottom of the sidebar. */
  user?: AnalyticsDashboardUser;
  /** The current page's nav id, when you control it. It is highlighted and gets aria-current="page". */
  activeNav?: string;
  /** The nav id highlighted at first, uncontrolled, e.g. "dashboard". */
  defaultActiveNav?: string;
  /** Called on every nav click with the item. Call `event.preventDefault()` to route in your app instead of following the href. */
  onNavigate?: (item: AnalyticsDashboardNavItem, event: MouseEvent<HTMLElement>) => void;
  /** Whether the sidebar is expanded on a wide screen, when you control it. */
  sidebarOpen?: boolean;
  /** Whether the sidebar starts expanded, uncontrolled (default true). */
  defaultSidebarOpen?: boolean;
  /** Called when the sidebar expands or folds, e.g. to save the preference. */
  onSidebarOpenChange?: (open: boolean) => void;
  /** The key that folds the sidebar with ⌘ or Ctrl, e.g. "b". Off by default, so the block doesn't take a shortcut your app uses. */
  sidebarShortcut?: string | false;
  /** Below this width in px, of the viewport or of the dashboard itself, the sidebar becomes a sheet behind the menu button (default 768). */
  mobileBelow?: number;

  /** The headline numbers, in order. Two or four read best. */
  metrics: AnalyticsDashboardMetric[];
  /** Replaces the traffic chart and campaigns table below the metrics, e.g. a StatusBar and a DataTable. */
  children?: ReactNode;

  /** The traffic series' names, e.g. ["Desktop", "Mobile"]. */
  series?: string[];
  /** Daily traffic, oldest first. The ranges count back from the last point. */
  points?: AnalyticsDashboardPoint[];
  /** The chart's heading (default "Visitors"). */
  chartTitle?: string;
  /** The range control's choices (default the last 90, 30 and 7 days). */
  ranges?: AnalyticsDashboardRange[];
  /** The chosen range's value, when you control it. */
  range?: string;
  /** The range shown at first, uncontrolled (default the first range). */
  defaultRange?: string;
  onRangeChange?: (range: string) => void;
  /** Formats traffic in the readout and the tooltip, e.g. `(v) => v.toLocaleString()`. */
  formatTraffic?: (value: number) => string;

  /** The table's rows, in their natural order. */
  rows?: AnalyticsDashboardRow[];
  /** The table's heading (default "Campaigns"). */
  tableTitle?: string;
  /** One control beside the table's Columns menu, e.g. an Add campaign button. */
  tableAction?: ReactNode;
  /** Columns hidden at first; people can show them again from the Columns menu. */
  defaultHiddenColumns?: AnalyticsDashboardColumn[];
  /** Called when a row is clicked, or its name gets Enter or Space. */
  onRowOpen?: (row: AnalyticsDashboardRow) => void;
  /** Called with the selected row ids whenever the selection changes. */
  onSelectedChange?: (ids: string[]) => void;

  /** The page heading (default "Dashboard"). */
  title?: ReactNode;
  /** A muted line after the heading, e.g. "Updated 5 minutes ago". */
  description?: ReactNode;
  /** One control at the end of the header, e.g. a Share button. */
  action?: ReactNode;
  /** Heading level for the title; the chart and the table are one level below (default 2). */
  headingLevel?: HeadingLevel;
  /** Renders the content as a plain div instead of <main>, for a preview inside another page. */
  embedded?: boolean;
  /** BCP 47 locale for the numbers and dates it formats, e.g. "de-DE" (default "en-US"). */
  locale?: string;
  className?: string;
}
```

### Types

```ts
export interface AnalyticsDashboardNavItem {
  id: string;
  /** e.g. "Analytics". */
  label: string;
  /** A 16 px glyph before the label, e.g. `<ChartColumn />`. It is all that shows in the folded rail. */
  icon?: ReactNode;
  /** Makes the item a link, e.g. "/analytics". Without one it is a button that only calls `onNavigate`. */
  href?: string;
  /** A count or short tag after the label, e.g. 3. */
  badge?: ReactNode;
}

export interface AnalyticsDashboardNavSection {
  id: string;
  /** A small heading over the section, e.g. "Documents". Leave it out for the first section. */
  label?: string;
  items: AnalyticsDashboardNavItem[];
}

export interface AnalyticsDashboardUser {
  /** e.g. "Mira Chen". */
  name: string;
  /** A photo URL. Without one the avatar shows an initial. */
  src?: string;
}

/** The first row of the sidebar, drawn as a strong button, e.g. Quick create. */
export interface AnalyticsDashboardQuickAction {
  /** e.g. "Quick create". */
  label: string;
  /** A 16 px glyph, e.g. `<CirclePlus />`. */
  icon?: ReactNode;
  onSelect?: () => void;
}

export interface AnalyticsDashboardMetric {
  id: string;
  /** e.g. "Total revenue". */
  label: string;
  /** The headline, already formatted, e.g. "$48,210". */
  value: ReactNode;
  /** Change against the previous period in percent, e.g. 12.5 or -20. */
  delta?: number;
  /** Which way is good news: "up" for revenue, "down" for churn (default "up"). Sets green or red. */
  goodDirection?: "up" | "down";
  /** Replaces the percent sign after the delta, e.g. " pts". */
  deltaUnit?: string;
  /** A short read of the trend, shown strong under the value, e.g. "Trending up this month". */
  trend?: string;
  /** A muted line under the trend, e.g. "Visitors for the last 6 months". */
  detail?: string;
}

/** One day of traffic. */
export interface AnalyticsDashboardPoint {
  date: Date;
  /** One value per series, in the order of `series`, e.g. [412, 268]. */
  values: number[];
}

/** A choice in the range control. */
export interface AnalyticsDashboardRange {
  /** e.g. "30d". */
  value: string;
  /** The segment's text, e.g. "30 days". */
  label: string;
  /** How many days back from the latest point it shows, e.g. 30. */
  days: number;
  /** The chart's description for this range, e.g. "Total for the last 30 days". */
  description?: string;
}

export type AnalyticsDashboardStatus = "live" | "scheduled" | "paused" | "ended";

export interface AnalyticsDashboardRow {
  id: string;
  /** e.g. "Spring launch". */
  name: string;
  /** e.g. "Email", "Search", "Social". */
  channel: string;
  status: AnalyticsDashboardStatus;
  /** Visitors it brought in this period, e.g. 18240. */
  visitors: number;
  /** Visitors who converted, in percent, e.g. 3.4. */
  conversion: number;
  owner: AnalyticsDashboardUser;
}

export type AnalyticsDashboardColumn = "channel" | "status" | "visitors" | "conversion" | "owner";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/analytics-dashboard.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/blocks/analytics-dashboard` in the playground.
