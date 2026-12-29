# Analytics dashboard

Liquid Glass theme · Blocks · block · original Kiln work

A reporting page from your daily numbers: a folding sidebar, a range control, metrics that pick what the chart draws against the period before, and a table of your rows with filters and search.

```tsx
import { AnalyticsDashboard } from "@kilnui/react/glass/blocks";
```

Search words: admin dashboard, SaaS dashboard, KPI cards, metrics overview, compare periods, reporting page, sidebar layout, newsletter stats, data table.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { LayerContainer } from "@kilnui/react";
import { Badge, Button, toast, type DataTableColumn } from "@kilnui/react/glass";
import {
  AnalyticsDashboard,
  type AnalyticsDashboardFilter,
  type AnalyticsDashboardMetric,
  type AnalyticsDashboardNavItem,
  type AnalyticsDashboardNavSection,
} from "@kilnui/react/glass/blocks";
import { CircleHelp, Globe, LayoutDashboard, Mail, PenLine, Settings, Share2, TrendingUp, Users, Wallet } from "lucide-react";
import { useState } from "react";

// Northbound is a weekly newsletter about travelling Europe by train. It goes out on Thursdays, so sign-ups,
// unsubscribes and opens all rise that day. Everything below is made up, and the block takes all of it through props.

const NAV: AnalyticsDashboardNavSection[] = [
  {
    id: "main",
    items: [
      { id: "overview", label: "Overview", icon: <LayoutDashboard /> },
      { id: "issues", label: "Issues", icon: <Mail />, badge: 2 },
      { id: "subscribers", label: "Subscribers", icon: <Users /> },
      { id: "growth", label: "Growth", icon: <TrendingUp /> },
      { id: "earnings", label: "Earnings", icon: <Wallet /> },
    ],
  },
  { id: "publication", label: "Publication", items: [{ id: "website", label: "Website", icon: <Globe /> }] },
];

const FOOTER: AnalyticsDashboardNavItem[] = [
  { id: "settings", label: "Settings", icon: <Settings /> },
  { id: "help", label: "Help", icon: <CircleHelp /> },
];

// 168 days, twice the longest range, so every range has the same number of days before it to compare with.
const DAYS = 168;
const LAST = new Date(2026, 10, 30);
const dates = Array.from({ length: DAYS }, (_, i) => new Date(2026, 10, 30 - (DAYS - 1 - i)));
const isIssueDay = (d: Date) => d.getDay() === 4;

const signups = dates.map((d, i) => {
  const day = isIssueDay(d) ? 2.4 : d.getDay() === 5 ? 1.5 : d.getDay() === 0 || d.getDay() === 6 ? 0.7 : 1;
  return Math.round((30 + i * 0.1) * day * (1 + 0.15 * Math.sin(i / 9)));
});
const unsubscribes = dates.map((d, i) => Math.round((isIssueDay(d) ? 15 : 3) + i / 40 + 2 * Math.cos(i / 5)));
const openRate = dates.map((d, i) => Math.round((isIssueDay(d) ? 56 : 47) * 10 + 24 * Math.sin(i / 11)) / 10);
// Subscribers on each day: where the list stood before the first day, plus every sign-up, minus every unsubscribe.
const subscribers = signups.reduce<number[]>((list, s, i) => [...list, (list[i - 1] ?? 16_420) + s - unsubscribes[i]], []);

const percent = (v: number) => `${v.toLocaleString("en-US", { maximumFractionDigits: 1 })}%`;

const METRICS: AnalyticsDashboardMetric[] = [
  { id: "subscribers", label: "Subscribers", values: subscribers, aggregate: "last" },
  { id: "signups", label: "New subscribers", values: signups },
  { id: "unsubscribes", label: "Unsubscribes", values: unsubscribes, goodDirection: "down" },
  { id: "opens", label: "Open rate", values: openRate, aggregate: "mean", change: "points", format: percent },
];

interface Issue {
  id: string;
  title: string;
  /** null for a draft. */
  sent: Date | null;
  status: "sent" | "scheduled" | "draft";
  recipients: number | null;
  opened: number | null;
  clicked: number | null;
  unsubscribed: number | null;
}

const TITLES = [
  "Interrail or point-to-point? We did the sums",
  "Reader trips: Glasgow to Inverness in October",
  "Ferries that take you on from the last station",
  "Taking a bike on the train, country by country",
  "What a 40-minute connection really means",
  "Winter timetables and the routes that disappear",
  "Booking windows: when tickets actually open",
  "The slow way to Lisbon",
  "Sleeper cabins compared, from couchette to deluxe",
  "How to read a rail map without crying",
  "A week on regional lines with one ticket",
  "Night trains are back on the Vienna–Paris line",
];

// The last twelve Thursdays, newest first. Each issue's figures are that day's figures above, so the table and the
// chart agree.
const SENT: Issue[] = TITLES.map((title, n) => {
  const i = DAYS - 5 - n * 7;
  return {
    id: `issue-${120 - n}`,
    title,
    sent: dates[i],
    status: "sent",
    recipients: subscribers[i - 1],
    opened: openRate[i],
    clicked: Math.round(openRate[i] * (0.21 + (n % 4) * 0.015) * 10) / 10,
    unsubscribed: unsubscribes[i],
  };
});

const ISSUES: Issue[] = [
  { id: "issue-121", title: "Christmas markets you can reach by train", sent: new Date(2026, 11, 3), status: "scheduled", recipients: null, opened: null, clicked: null, unsubscribed: null },
  { id: "draft-1", title: "The new Brussels–Berlin service, ridden on day one", sent: null, status: "draft", recipients: null, opened: null, clicked: null, unsubscribed: null },
  { id: "draft-2", title: "Your questions about seat reservations", sent: null, status: "draft", recipients: null, opened: null, clicked: null, unsubscribed: null },
  ...SENT,
];

const STATUS = { sent: { label: "Sent", tone: "neutral" }, scheduled: { label: "Scheduled", tone: "accent" }, draft: { label: "Draft", tone: "warning" } } as const;
const date = (d: Date | null) => (d ? d.toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "–");
const count = (v: number | null) => (v === null ? "–" : v.toLocaleString("en-US"));
const rate = (v: number | null) => (v === null ? "–" : percent(v));

const COLUMNS: DataTableColumn<Issue>[] = [
  { key: "title", header: "Issue", sortable: true, cell: (r) => <span className="font-medium text-ink">{r.title}</span> },
  { key: "sent", header: "Date", sortable: true, width: 96, sortValue: (r) => r.sent?.getTime() ?? Infinity, text: (r) => date(r.sent), cell: (r) => date(r.sent) },
  {
    key: "status",
    header: "Status",
    hideBelow: 520,
    text: (r) => STATUS[r.status].label,
    cell: (r) => (
      <Badge tone={STATUS[r.status].tone} dot>
        {STATUS[r.status].label}
      </Badge>
    ),
  },
  { key: "recipients", header: "Recipients", numeric: true, sortable: true, hideBelow: 640, text: (r) => count(r.recipients), cell: (r) => count(r.recipients) },
  { key: "opened", header: "Opened", numeric: true, sortable: true, hideBelow: 420, text: (r) => rate(r.opened), cell: (r) => rate(r.opened) },
  { key: "clicked", header: "Clicked", numeric: true, sortable: true, hideBelow: 720, text: (r) => rate(r.clicked), cell: (r) => rate(r.clicked) },
  { key: "unsubscribed", header: "Unsubscribed", numeric: true, sortable: true, hideBelow: 800, text: (r) => count(r.unsubscribed), cell: (r) => count(r.unsubscribed) },
];

const FILTERS: AnalyticsDashboardFilter<Issue>[] = [
  { value: "sent", label: "Sent", match: (r) => r.status === "sent" },
  { value: "scheduled", label: "Scheduled", match: (r) => r.status === "scheduled" },
  { value: "draft", label: "Drafts", match: (r) => r.status === "draft" },
];

export default function AnalyticsDashboardDemo() {
  const [page, setPage] = useState("overview");
  const label = [...NAV.flatMap((s) => s.items), ...FOOTER].find((i) => i.id === page)?.label ?? "Overview";
  return (
    <LayerContainer className="h-[920px] w-full rounded-control has-[aside[data-variant=inset]]:rounded-panel-lg">
      <AnalyticsDashboard
        className="rounded-[inherit]"
        embedded
        brand={
          <>
            <span aria-hidden className="grid size-5 shrink-0 place-items-center rounded-mini bg-contrast text-micro font-semibold text-on-contrast group-data-[state=collapsed]/sidebar:mx-auto">
              N
            </span>
            <span className="group-data-[state=collapsed]/sidebar:sr-only">Northbound</span>
          </>
        }
        brandName="Northbound"
        quickAction={{ label: "New issue", icon: <PenLine />, onSelect: () => toast("Draft started") }}
        nav={NAV}
        footerNav={FOOTER}
        user={{ name: "Ines Duarte" }}
        activeNav={page}
        onNavigate={(item) => setPage(item.id)}
        title={label}
        description={`Through ${LAST.toLocaleDateString("en-US", { month: "long", day: "numeric" })}`}
        action={
          <Button variant="secondary" size="sm" leadingIcon={<Share2 />} onClick={() => toast("Report link copied")}>
            Share
          </Button>
        }
        dates={dates}
        metrics={METRICS}
        rows={ISSUES}
        columns={COLUMNS}
        tableTitle="Issues"
        filters={FILTERS}
        defaultHiddenColumns={["clicked"]}
        onRowOpen={(row) => toast(`Opened “${row.title}”`)}
      />
    </LayerContainer>
  );
}
```

## API

### AnalyticsDashboard

A full analytics page: a collapsible sidebar, metrics that pick what the chart draws, the chart against the period before, and a table of your rows.

`AnalyticsDashboard<T>(props: AnalyticsDashboardProps<T>)`. Defaults: `footerNav = []`, `defaultSidebarOpen = true`, `sidebarShortcut = false`, `mobileBelow = 768`, `dates = []`, `ranges = DEFAULT_RANGES`, `columns = []`, `rowKey = "id" as keyof T`, `tableTitle = "Rows"`, `filters = []`, `defaultHiddenColumns = []`, `loading = false`, `title = "Overview"`, `headingLevel = 2`, `embedded = false`, `locale = "en-US"`, `className = ""`.

```ts
export interface AnalyticsDashboardProps<T = Record<string, unknown>> extends Omit<ComponentProps<"div">, "title" | "children"> {
  /** The product mark and name at the top of the sidebar, e.g. `<><Logo /> Northbound</>`. */
  brand?: ReactNode;
  /** The brand's name, for the folded rail's tooltip, e.g. "Northbound". */
  brandName?: string;
  /** A strong first row in the sidebar, e.g. `{ label: "New issue", icon: <PenLine /> }`. */
  quickAction?: AnalyticsDashboardQuickAction;
  /** The sidebar's sections of links. */
  nav: AnalyticsDashboardNavSection[];
  /** Links pinned to the bottom of the sidebar, e.g. Settings and Help. */
  footerNav?: AnalyticsDashboardNavItem[];
  /** The signed-in person, at the bottom of the sidebar. */
  user?: AnalyticsDashboardUser;
  /** The current page's nav id, when you control it. It is highlighted and gets aria-current="page". */
  activeNav?: string;
  /** The nav id highlighted at first, uncontrolled, e.g. "overview". */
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

  /** The days the metrics' `values` belong to, oldest first and one per day. The ranges count back from the last. */
  dates?: Date[];
  /** The headline metrics, in order. Two or four read best; those with `values` can be picked for the chart. */
  metrics: AnalyticsDashboardMetric[];
  /** The metric the chart draws, when you control it. */
  metric?: string;
  /** The metric the chart draws at first, uncontrolled (default the first with values). */
  defaultMetric?: string;
  onMetricChange?: (metric: string) => void;
  /** The range control's choices (default 7 days, 4 weeks and 12 weeks). */
  ranges?: AnalyticsDashboardRange[];
  /** The chosen range's value, when you control it. */
  range?: string;
  /** The range shown at first, uncontrolled (default the second range, or the only one). */
  defaultRange?: string;
  onRangeChange?: (range: string) => void;
  /** Replaces the chart and the table below the metrics, e.g. a StatusBar and a DataTable of your own. */
  children?: ReactNode;

  /** The table's rows, in their natural order. Leave it out for a page without a table. */
  rows?: T[];
  /** The table's columns, left to right. The first names each row; the rest can be hidden from the Columns menu. */
  columns?: DataTableColumn<T>[];
  /** Each row's stable id: a field name or a function. Default "id"; rows without an `id` need it. */
  rowKey?: keyof T | ((row: T) => string);
  /** The table's heading (default "Rows"), e.g. "Issues". */
  tableTitle?: string;
  /** Tabs over the table that narrow it, each with its count, after an All tab. */
  filters?: AnalyticsDashboardFilter<T>[];
  /** What the search box looks through for a row. Default: the text of every column. `false` hides the search box. */
  searchText?: ((row: T) => string) | false;
  /** The table's sort at first, e.g. `{ key: "sent", direction: "desc" }`. */
  defaultSort?: DataTableSort | null;
  /** One control beside the table's Columns menu, e.g. a New issue button. */
  tableAction?: ReactNode;
  /** Column keys hidden at first; people can show them again from the Columns menu. */
  defaultHiddenColumns?: string[];
  /** Called when a row is clicked, or its first cell gets Enter or Space. */
  onRowOpen?: (row: T) => void;
  /** Called with the selected row ids whenever the selection changes. */
  onSelectedChange?: (ids: string[]) => void;

  /** Shows placeholders while the data loads. */
  loading?: boolean;
  /** Replaces everything under the header when the data could not load, e.g. "We couldn't load the last 28 days". */
  error?: ReactNode;
  /** Shows a retry button with `error`. */
  onRetry?: () => void;

  /** The page heading (default "Overview"). */
  title?: ReactNode;
  /** A muted line after the heading, e.g. "Updated at 09:40". */
  description?: ReactNode;
  /** One control at the end of the header, e.g. a Share button. */
  action?: ReactNode;
  /** Heading level for the title; the chart and the table are one level below (default 2). */
  headingLevel?: HeadingLevel;
  /** Renders the content as a plain div instead of <main>, for a preview inside another page. */
  embedded?: boolean;
  /** BCP 47 locale for the numbers and dates it formats, e.g. "de-DE" (default "en-US"). */
  locale?: string;
  /** Replaces any of the words the dashboard writes itself. */
  labels?: Partial<AnalyticsDashboardLabels>;
  ref?: Ref<HTMLDivElement>;
}
```

### Also exported

```ts
/** A metric's figure for the range, the figure for the range before it, and the change between them. */
function analyticsDashboardFigures(metric: AnalyticsDashboardMetric, days: number)
```

### Types

```ts
export interface AnalyticsDashboardNavItem {
  id: string;
  /** e.g. "Subscribers". */
  label: string;
  /** A 16 px glyph before the label, e.g. `<Users />`. It is all that shows in the folded rail. */
  icon?: ReactNode;
  /** Makes the item a link, e.g. "/subscribers". Without one it is a button that only calls `onNavigate`. */
  href?: string;
  /** A count or short tag after the label, e.g. 3. */
  badge?: ReactNode;
}

export interface AnalyticsDashboardNavSection {
  id: string;
  /** A small heading over the section, e.g. "Publication". Leave it out for the first section. */
  label?: string;
  items: AnalyticsDashboardNavItem[];
}

export interface AnalyticsDashboardUser {
  /** e.g. "Ines Duarte". */
  name: string;
  /** A photo URL. Without one the avatar shows an initial. */
  src?: string;
}

/** The first row of the sidebar, drawn as a strong button, e.g. New issue. */
export interface AnalyticsDashboardQuickAction {
  /** e.g. "New issue". */
  label: string;
  /** A 16 px glyph, e.g. `<PenLine />`. */
  icon?: ReactNode;
  onSelect?: () => void;
}

export interface AnalyticsDashboardMetric {
  id: string;
  /** e.g. "New subscribers". */
  label: string;
  /**
   * One value per entry in `dates`, oldest first, e.g. sign-ups per day. With it the dashboard works out the figure for
   * the chosen range, its change against the range before, and draws it when the metric is picked.
   */
  values?: number[];
  /** How a range's values become one figure: "sum" for counts, "mean" for rates, "last" for a running total (default "sum"). */
  aggregate?: "sum" | "mean" | "last";
  /** "percent" compares figures as a percent change; "points" subtracts them, for rates already in percent (default "percent"). */
  change?: "percent" | "points";
  /** Formats the figure, the chart's axis and its tooltip, e.g. `(v) => `${v.toFixed(1)}%``. Default: a number in `locale`. */
  format?: (value: number) => string;
  /** Which way is good news: "up" for sign-ups, "down" for cancellations (default "up"). Sets green or red. */
  goodDirection?: "up" | "down";
  /** A fixed figure for a metric without `values`, already formatted, e.g. "$18,420". */
  value?: ReactNode;
  /** A fixed change in percent for a metric without `values`, e.g. 4.2, or points with `change: "points"`. */
  delta?: number;
  /** A muted line under the figure, e.g. "Across 3 plans". Replaces the comparison with the range before. */
  detail?: ReactNode;
}

/** A choice in the range control. */
export interface AnalyticsDashboardRange {
  /** e.g. "28d". */
  value: string;
  /** The segment's text, e.g. "4 weeks". */
  label: string;
  /** How many of the latest days it covers, e.g. 28. The comparison is the same number of days before them. */
  days: number;
}

/** A filter tab over the table, e.g. `{ value: "sent", label: "Sent", match: (row) => row.status === "sent" }`. */
export interface AnalyticsDashboardFilter<T> {
  value: string;
  label: string;
  match: (row: T) => boolean;
}

/** Every word the dashboard writes itself, for translation. */
export interface AnalyticsDashboardLabels {
  /** Names the sidebar for assistive tech: "Main". */
  sidebar: string;
  /** Names the list of metrics. */
  metrics: string;
  /** Names the range control. */
  range: string;
  /** The dashed series' name. */
  previous: string;
  /** The line under a figure, after its change, e.g. "vs 1,204 before" (the range before, of the same length). */
  versus: (previous: string, days: number) => string;
  /** Read before a change by screen readers. */
  change: string;
  /** The unit after a change in points. */
  points: string;
  /** The table's first filter tab. */
  all: string;
  /** The column picker's button. */
  columns: string;
  /** Names the filter tabs. */
  filter: (table: string) => string;
  /** The search box's name and placeholder. */
  search: (table: string) => string;
  /** The count under the table. */
  count: (shown: number, total: number, table: string) => string;
  /** The count under the table while rows are selected. */
  selected: (selected: number, total: number) => string;
  clearSelection: string;
  /** The empty table's heading when filters hide every row. */
  noMatch: (table: string) => string;
  noMatchHint: string;
  clearFilters: string;
  /** The empty table's heading when there are no rows at all. */
  noRows: (table: string) => string;
  /** Announced while the data loads. */
  loading: string;
  /** The error state's action. */
  retry: string;
  /** The chart's category name in its hidden table. */
  day: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/analytics-dashboard. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/analytics-dashboard.tsx`.
