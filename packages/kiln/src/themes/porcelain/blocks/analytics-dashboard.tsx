"use client";

/*
 * Kiln blocks · Analytics dashboard. Original Kiln work (not ported), designed from a one-line description: a full
 * page with a collapsible sidebar, a row of headline metrics, traffic over a chosen range and a table of campaigns.
 * Built from Kiln's Sidebar, Line chart, Segmented control, Tabs, Search input, Dropdown menu, Data table, Badge,
 * Avatar and Empty state. It takes every figure as props and keeps only view state: the range, the status tab, the
 * search, the hidden columns and the selection. The sidebar folds to an icon rail on a wide screen and becomes a
 * sheet on a phone, or wherever the dashboard itself is narrower than a phone breakpoint (a column, a phone-width
 * preview); the content lays itself out with container queries, so it fits any column.
 */

import { useId, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, Columns3, Minus } from "lucide-react";
import { useNarrowerThan } from "../../../core/panelo-blocks.js";
import { useControllableState } from "../../../core/state.js";
import { Button } from "../components/actions/button.js";
import { LineChart } from "../components/charts/line-chart.js";
import { SegmentedControl } from "../components/choice/segmented-control.js";
import { Avatar } from "../components/data-display/avatar.js";
import { DataTable, type DataTableColumn } from "../components/data-display/data-table.js";
import { Badge, type BadgeTone } from "../components/feedback/badge.js";
import { EmptyState } from "../components/feedback/empty-state.js";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "../components/navigation/sidebar.js";
import { Tabs } from "../components/navigation/tabs.js";
import { DropdownMenu } from "../components/overlays/dropdown-menu.js";
import { SearchInput } from "../components/text-entry/search-input.js";
import type { HeadingLevel } from "./parts.js";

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

const DEFAULT_RANGES: AnalyticsDashboardRange[] = [
  { value: "90d", label: "90 days", days: 90, description: "Total for the last 3 months" },
  { value: "30d", label: "30 days", days: 30, description: "Total for the last 30 days" },
  { value: "7d", label: "7 days", days: 7, description: "Total for the last 7 days" },
];

const STATUSES: { value: AnalyticsDashboardStatus; label: string; tone: BadgeTone }[] = [
  { value: "live", label: "Live", tone: "success" },
  { value: "scheduled", label: "Scheduled", tone: "accent" },
  { value: "paused", label: "Paused", tone: "warning" },
  { value: "ended", label: "Ended", tone: "neutral" },
];
const statusOf = (status: AnalyticsDashboardStatus) => STATUSES.find((s) => s.value === status) ?? STATUSES[0];

const COLUMN_LABELS: Record<AnalyticsDashboardColumn, string> = {
  channel: "Channel",
  status: "Status",
  visitors: "Visitors",
  conversion: "Conversion",
  owner: "Owner",
};
const OPTIONAL: AnalyticsDashboardColumn[] = ["channel", "status", "visitors", "conversion", "owner"];
const DAY = 86_400_000;

/** The metric's change as a small outlined pill, green when it is good news and red when it is not. */
function DeltaPill({ value, goodDirection = "up", unit = "%" }: { value: number; goodDirection?: "up" | "down"; unit?: string }) {
  const shown = Math.round(value * 10) / 10;
  const better = shown === 0 ? null : (shown > 0) === (goodDirection === "up");
  const text = `${shown > 0 ? "+" : shown < 0 ? "−" : ""}${Math.abs(shown).toLocaleString("en-US", { maximumFractionDigits: 1 })}${unit}`;
  const icon = shown > 0 ? <ArrowUpRight aria-hidden /> : shown < 0 ? <ArrowDownRight aria-hidden /> : <Minus aria-hidden />;
  return (
    <Badge variant="outline" tone={better === null ? "neutral" : better ? "success" : "danger"} icon={icon} className="tabular-nums">
      {text}
    </Badge>
  );
}

function MetricCard({ metric }: { metric: AnalyticsDashboardMetric }) {
  const { label, value, delta, goodDirection = "up", deltaUnit, trend, detail } = metric;
  const up = delta !== undefined && delta !== 0 ? delta > 0 : null;
  return (
    <div className="flex w-full min-w-0 flex-col rounded-nested bg-inset p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 text-label leading-5 text-ink-muted">{label}</p>
        {delta !== undefined && (
          <p className="shrink-0">
            <span className="sr-only">Change: </span>
            <DeltaPill value={delta} goodDirection={goodDirection} unit={deltaUnit} />
          </p>
        )}
      </div>
      <p className="mt-2 truncate text-display-sm font-semibold leading-9 tracking-tight tabular-nums text-ink">{value}</p>
      {(trend || detail) && (
        <div className="mt-auto pt-4">
          {trend && (
            <p className="flex items-center gap-1.5 text-label font-medium leading-5 text-ink">
              {trend}
              {up !== null && (up ? <ArrowUpRight aria-hidden size={14} strokeWidth={2} /> : <ArrowDownRight aria-hidden size={14} strokeWidth={2} />)}
            </p>
          )}
          {detail && <p className="text-label leading-5 text-ink-muted">{detail}</p>}
        </div>
      )}
    </div>
  );
}

/** A full analytics page: a collapsible sidebar, headline metrics, traffic over a chosen range and a filterable, sortable table. */
export function AnalyticsDashboard({
  brand,
  brandName,
  quickAction,
  nav,
  footerNav = [],
  user,
  activeNav: activeNavProp,
  defaultActiveNav,
  onNavigate,
  sidebarOpen,
  defaultSidebarOpen = true,
  onSidebarOpenChange,
  sidebarShortcut = false,
  mobileBelow = 768,
  metrics,
  children,
  series = [],
  points = [],
  chartTitle = "Visitors",
  ranges = DEFAULT_RANGES,
  range: rangeProp,
  defaultRange,
  onRangeChange,
  formatTraffic,
  rows = [],
  tableTitle = "Campaigns",
  tableAction,
  defaultHiddenColumns = [],
  onRowOpen,
  onSelectedChange,
  title = "Dashboard",
  description,
  action,
  headingLevel = 2,
  embedded = false,
  locale = "en-US",
  className = "",
}: AnalyticsDashboardProps) {
  const Heading = `h${headingLevel}` as const;
  const chartId = useId();
  const tableId = useId();
  const SubHeading = `h${Math.min(headingLevel + 1, 6)}` as "h3";
  const [activeNav, setActiveNav] = useControllableState(activeNavProp, defaultActiveNav, undefined);
  const [range, setRange] = useControllableState(rangeProp, defaultRange ?? ranges[0]?.value, onRangeChange);
  const [active, setActive] = useState<number | null>(null);
  const [status, setStatus] = useState<"all" | AnalyticsDashboardStatus>("all");
  const [query, setQuery] = useState("");
  const [hidden, setHidden] = useState<AnalyticsDashboardColumn[]>(defaultHiddenColumns);
  const [selected, setSelected] = useState<string[]>([]);
  // The Sidebar goes by the viewport; a dashboard narrower than that in a wider window (a column, a phone-width
  // preview) takes the sheet too, so it measures itself and tells the Sidebar which layout to use.
  const root = useRef<HTMLDivElement>(null);
  const narrow = useNarrowerThan(root, mobileBelow);

  const fmt = formatTraffic ?? ((v: number) => v.toLocaleString(locale));
  const shortDate = (d: Date) => d.toLocaleDateString(locale, { month: "short", day: "numeric" });
  const longDate = (d: Date) => d.toLocaleDateString(locale, { weekday: "short", month: "short", day: "numeric", year: "numeric" });

  /* Chart ---------------------------------------------------------------------------------------- */
  const current = ranges.find((r) => r.value === range) ?? ranges[0];
  const shown = useMemo(() => {
    if (!points.length || !current) return points;
    const end = points[points.length - 1].date.getTime();
    const from = end - (current.days - 1) * DAY - DAY / 2;
    return points.filter((p) => p.date.getTime() >= from);
  }, [points, current]);
  const totalOf = (p: AnalyticsDashboardPoint) => p.values.reduce((a, b) => a + b, 0);
  const total = shown.reduce((a, p) => a + totalOf(p), 0);
  const focus = active !== null ? shown[active] : undefined;

  /* Table ---------------------------------------------------------------------------------------- */
  const needle = query.trim().toLowerCase();
  const matching = needle
    ? rows.filter((r) => [r.name, r.channel, r.owner.name, statusOf(r.status).label].some((t) => t.toLowerCase().includes(needle)))
    : rows;
  const visible = status === "all" ? matching : matching.filter((r) => r.status === status);
  const countOf = (s: AnalyticsDashboardStatus) => matching.filter((r) => r.status === s).length;
  const select = (ids: string[]) => {
    setSelected(ids);
    onSelectedChange?.(ids);
  };

  const allColumns: (DataTableColumn<AnalyticsDashboardRow> & { id?: AnalyticsDashboardColumn })[] = [
    {
      key: "name",
      header: "Name",
      sortable: true,
      cell: (r) => <span className="font-medium text-ink">{r.name}</span>,
    },
    {
      key: "channel",
      id: "channel",
      header: "Channel",
      sortable: true,
      hideBelow: 560,
      cell: (r) => (
        <Badge variant="outline" tone="neutral">
          {r.channel}
        </Badge>
      ),
    },
    {
      key: "status",
      id: "status",
      header: "Status",
      sortable: true,
      // Narrow tables drop it before the numbers; the status tabs above still filter by it.
      hideBelow: 400,
      sortValue: (r) => STATUSES.findIndex((s) => s.value === r.status),
      text: (r) => statusOf(r.status).label,
      cell: (r) => (
        <Badge tone={statusOf(r.status).tone} dot>
          {statusOf(r.status).label}
        </Badge>
      ),
    },
    {
      key: "visitors",
      id: "visitors",
      header: "Visitors",
      numeric: true,
      sortable: true,
      cell: (r) => r.visitors.toLocaleString(locale),
      text: (r) => r.visitors.toLocaleString(locale),
    },
    {
      key: "conversion",
      id: "conversion",
      header: "Conversion",
      numeric: true,
      sortable: true,
      hideBelow: 440,
      cell: (r) => `${r.conversion.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`,
      text: (r) => `${r.conversion.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`,
    },
    {
      key: "owner",
      id: "owner",
      header: "Owner",
      sortable: true,
      hideBelow: 680,
      sortValue: (r) => r.owner.name,
      text: (r) => r.owner.name,
      cell: (r) => (
        <span className="flex min-w-0 items-center gap-2">
          <Avatar name={r.owner.name} src={r.owner.src} size="xs" aria-hidden />
          <span className="truncate">{r.owner.name}</span>
        </span>
      ),
    },
  ];
  const columns = allColumns.filter((c) => !c.id || !hidden.includes(c.id));

  const clearFilters = () => {
    setQuery("");
    setStatus("all");
  };

  /* Sidebar -------------------------------------------------------------------------------------- */
  const navButton = (item: AnalyticsDashboardNavItem) => (
    <SidebarMenuItem key={item.id}>
      <SidebarMenuButton
        icon={item.icon}
        href={item.href}
        badge={item.badge}
        active={activeNav === item.id}
        onClick={(event: MouseEvent<HTMLElement>) => {
          if (activeNavProp === undefined) setActiveNav(item.id);
          onNavigate?.(item, event);
        }}
      >
        {item.label}
      </SidebarMenuButton>
    </SidebarMenuItem>
  );

  return (
    <SidebarProvider
      open={sidebarOpen}
      defaultOpen={defaultSidebarOpen}
      onOpenChange={onSidebarOpenChange}
      shortcut={sidebarShortcut}
      mobileBelow={mobileBelow}
      mobile={narrow || undefined}
      ref={root}
      className={`h-full min-h-[560px] overflow-hidden ${className}`}
    >
      <Sidebar variant="inset" collapsible="icon" label="Main">
        {brand && (
          <SidebarHeader>
            <div className="flex h-8 min-w-0 items-center gap-2 overflow-hidden whitespace-nowrap px-2 text-body font-semibold text-ink [&_svg]:size-4 [&_svg]:shrink-0" title={brandName}>
              {brand}
            </div>
          </SidebarHeader>
        )}
        <SidebarContent>
          {quickAction && (
            <SidebarMenu className="pb-1">
              <SidebarMenuItem>
                <SidebarMenuButton
                  icon={quickAction.icon}
                  onClick={() => quickAction.onSelect?.()}
                  className="bg-contrast font-semibold text-on-contrast hover:text-on-contrast"
                >
                  {quickAction.label}
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          )}
          {nav.map((section) => (
            <SidebarGroup key={section.id} label={section.label}>
              <SidebarMenu>{section.items.map(navButton)}</SidebarMenu>
            </SidebarGroup>
          ))}
        </SidebarContent>
        {(footerNav.length > 0 || user) && (
          <SidebarFooter className="border-t-0">
            <SidebarMenu>
              {footerNav.map(navButton)}
              {user && (
                <SidebarMenuItem>
                  <SidebarMenuButton icon={<Avatar name={user.name} src={user.src} size="xs" aria-hidden />} tooltip={user.name}>
                    {user.name}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
            </SidebarMenu>
          </SidebarFooter>
        )}
        <SidebarRail />
      </Sidebar>

      <SidebarInset as={embedded ? "div" : "main"} className="min-h-0 overflow-hidden">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line-soft px-3 @container/head">
          <SidebarTrigger />
          <span aria-hidden className="h-4 w-px shrink-0 bg-line" />
          <div className="flex min-w-0 flex-1 items-baseline gap-2">
            <Heading className="truncate text-body font-semibold leading-5 text-ink">{title}</Heading>
            {description && <p className="hidden truncate text-label leading-5 text-ink-muted @md/head:block">{description}</p>}
          </div>
          {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
        </header>

        <div className="@container/dash min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="flex flex-col gap-4 p-3 @lg/dash:gap-6 @lg/dash:p-6">
            {metrics.length > 0 && (
              <ul aria-label="Key metrics" className="grid grid-cols-1 gap-3 @lg/dash:grid-cols-2 @lg/dash:gap-4 @4xl/dash:grid-cols-4">
                {metrics.map((m) => (
                  <li key={m.id} className="flex min-w-0">
                    <MetricCard metric={m} />
                  </li>
                ))}
              </ul>
            )}

            {children ?? <>
            <section aria-labelledby={chartId} className="min-w-0 rounded-nested bg-inset p-4 @lg/dash:p-5">
              <div className="flex flex-col gap-3 @2xl/dash:flex-row @2xl/dash:items-start @2xl/dash:justify-between">
                <div className="min-w-0">
                  <SubHeading id={chartId} className="text-body font-semibold leading-5 text-ink">
                    {chartTitle}
                  </SubHeading>
                  <p className="mt-0.5 text-label leading-5 text-ink-muted">
                    {focus ? longDate(focus.date) : (current?.description ?? `Total for the last ${current?.days ?? 0} days`)}
                  </p>
                  <p className="mt-1 text-title font-semibold leading-7 tabular-nums text-ink">{fmt(focus ? totalOf(focus) : total)}</p>
                </div>
                {ranges.length > 1 && (
                  <SegmentedControl
                    aria-label="Time range"
                    size="sm"
                    options={ranges.map((r) => ({ value: r.value, label: r.label }))}
                    value={current?.value}
                    onValueChange={(v) => {
                      setActive(null);
                      setRange(v);
                    }}
                    className="self-start"
                  />
                )}
              </div>
              <LineChart
                className="mt-4"
                label={`${chartTitle}, ${current?.description?.toLowerCase() ?? ""}`.replace(/, $/, "")}
                labels={{ category: "Day" }}
                categories={shown.map((p) => shortDate(p.date))}
                categoryLabel={(_, i) => (shown[i] ? longDate(shown[i].date) : "")}
                series={series.map((name, i) => ({ name, values: shown.map((p) => p.values[i] ?? null) }))}
                area
                curve="smooth"
                height={240}
                format={fmt}
                active={active}
                onActiveChange={setActive}
                locale={locale}
              />
            </section>

            <section aria-labelledby={tableId} className="flex min-w-0 flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <SubHeading id={tableId} className="text-body font-semibold leading-5 text-ink">
                  {tableTitle}
                </SubHeading>
                <div className="flex flex-wrap items-center gap-2">
                  <DropdownMenu
                    align="end"
                    trigger={
                      <Button variant="secondary" size="sm" leadingIcon={<Columns3 aria-hidden />}>
                        Columns
                      </Button>
                    }
                    items={OPTIONAL.map((c) => ({
                      type: "checkbox" as const,
                      id: c,
                      label: COLUMN_LABELS[c],
                      checked: !hidden.includes(c),
                      onCheckedChange: (on: boolean) => setHidden((h) => (on ? h.filter((x) => x !== c) : [...h, c])),
                    }))}
                  />
                  {tableAction}
                </div>
              </div>

              <div className="flex flex-col gap-3 @2xl/dash:flex-row @2xl/dash:items-center @2xl/dash:justify-between">
                <div className="-mx-1 min-w-0 overflow-x-auto px-1 pb-0.5">
                  <Tabs
                    label={`Filter ${tableTitle.toLowerCase()} by status`}
                    variant="pill"
                    size="sm"
                    value={status}
                    onValueChange={(v) => setStatus(v as typeof status)}
                    items={[
                      { value: "all", label: "All", count: matching.length },
                      ...STATUSES.map((s) => ({ value: s.value, label: s.label, count: countOf(s.value) })),
                    ]}
                  />
                </div>
                <SearchInput
                  size="sm"
                  aria-label={`Search ${tableTitle.toLowerCase()}`}
                  placeholder={`Search ${tableTitle.toLowerCase()}`}
                  shortcut={false}
                  value={query}
                  onValueChange={setQuery}
                  className="w-full @2xl/dash:w-64"
                />
              </div>

              <DataTable
                label={tableTitle}
                rows={visible}
                columns={columns}
                defaultSort={{ key: "visitors", direction: "desc" }}
                selectable
                selected={selected}
                onSelectedChange={select}
                onRowActivate={onRowOpen}
                minWidth={280}
                empty={
                  <EmptyState
                    variant="no-results"
                    size="sm"
                    headingAs={`h${Math.min(headingLevel + 2, 4)}` as "h4"}
                    title={`No ${tableTitle.toLowerCase()} match`}
                    description="Try another search or status."
                    primaryAction={{ label: "Clear filters", onClick: clearFilters }}
                  />
                }
                footer={
                  <div className="flex min-h-11 items-center justify-between gap-3 px-4 text-label leading-5 text-ink-muted">
                    <p role="status" aria-live="polite" className="tabular-nums">
                      {selected.length > 0
                        ? `${selected.length} of ${rows.length} selected`
                        : `${visible.length} of ${rows.length} ${tableTitle.toLowerCase()}`}
                    </p>
                    {selected.length > 0 && (
                      <Button variant="ghost" size="xs" onClick={() => select([])}>
                        Clear selection
                      </Button>
                    )}
                  </div>
                }
              />
            </section>
            </>}
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
