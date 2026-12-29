"use client";

/*
 * Kiln blocks · Analytics dashboard. Original Kiln work (not ported).
 * A whole reporting page: a sidebar that folds to an icon rail (a sheet on a phone, or wherever the dashboard itself is
 * phone-narrow), a range control, a row of metrics that each pick what the chart draws, the chart with the period
 * before it dashed underneath, and a table of your own rows with filter tabs, search, sort, column picker and
 * selection. The metrics are worked out from the daily values you pass, so a figure, its change and the chart under it
 * always agree. Built from Kiln's Sidebar, Line chart, Segmented control, Tabs, Search input, Dropdown menu, Data table,
 * Badge, Avatar, Skeleton and Empty state; the content lays itself out with container queries.
 */

import { useSkin } from "../../../core/skin.js";
import { useId, useMemo, useRef, useState, type ComponentProps, type MouseEvent, type ReactNode, type Ref } from "react";
import { ArrowDownRight, ArrowUpRight, Columns3, Minus } from "lucide-react";
import { useNarrowerThan } from "../../../core/panelo-blocks.js";
import { useMergedRefs } from "../../../core/refs.js";
import { useControllableState } from "../../../core/state.js";
import type { TableRowWithId } from "../../../core/tables.js";
import { Button } from "../components/actions/button.js";
import { LineChart } from "../components/charts/line-chart.js";
import { SegmentedControl } from "../components/choice/segmented-control.js";
import { Avatar } from "../components/data-display/avatar.js";
import { DataTable, dataTableCellText, type DataTableColumn, type DataTableSort } from "../components/data-display/data-table.js";
import { Badge } from "../components/feedback/badge.js";
import { EmptyState } from "../components/feedback/empty-state.js";
import { Skeleton, SkeletonGroup } from "../components/feedback/skeleton.js";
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

const DEFAULT_LABELS: AnalyticsDashboardLabels = {
  sidebar: "Main",
  metrics: "Key metrics",
  range: "Time range",
  previous: "Previous period",
  versus: (previous) => `vs ${previous} before`,
  change: "Change: ",
  points: " pts",
  all: "All",
  columns: "Columns",
  filter: (table) => `Filter ${table.toLowerCase()}`,
  search: (table) => `Search ${table.toLowerCase()}`,
  count: (shown, total, table) => `${shown} of ${total} ${table.toLowerCase()}`,
  selected: (selected, total) => `${selected} of ${total} selected`,
  clearSelection: "Clear selection",
  noMatch: (table) => `No ${table.toLowerCase()} match`,
  noMatchHint: "Try another search or filter.",
  clearFilters: "Clear filters",
  noRows: (table) => `No ${table.toLowerCase()} yet`,
  loading: "Loading the dashboard",
  retry: "Try again",
  day: "Day",
};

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

const DEFAULT_RANGES: AnalyticsDashboardRange[] = [
  { value: "7d", label: "7 days", days: 7 },
  { value: "28d", label: "4 weeks", days: 28 },
  { value: "84d", label: "12 weeks", days: 84 },
];

const total = (values: number[]) => values.reduce((a, b) => a + b, 0);

/** A range's values as one figure. */
function aggregateOf(values: number[], how: AnalyticsDashboardMetric["aggregate"] = "sum") {
  if (!values.length) return null;
  if (how === "last") return values[values.length - 1];
  const sum = total(values);
  return how === "mean" ? sum / values.length : sum;
}

/** A metric's figure for the range, the figure for the range before it, and the change between them. */
export function analyticsDashboardFigures(metric: AnalyticsDashboardMetric, days: number) {
  const values = metric.values ?? [];
  const current = aggregateOf(values.slice(-days), metric.aggregate);
  const before = values.length >= days * 2 ? aggregateOf(values.slice(-days * 2, -days), metric.aggregate) : null;
  let delta: number | undefined;
  if (current !== null && before !== null) {
    if (metric.change === "points") delta = current - before;
    else if (before !== 0) delta = ((current - before) / Math.abs(before)) * 100;
  }
  return { current, before, delta };
}

/** The change as a small outlined pill, green when it is good news and red when it is not. */
function DeltaPill({ value, goodDirection = "up", unit, locale }: { value: number; goodDirection?: "up" | "down"; unit: string; locale: string }) {
  const shown = Math.round(value * 10) / 10;
  const better = shown === 0 ? null : (shown > 0) === (goodDirection === "up");
  const text = `${shown > 0 ? "+" : shown < 0 ? "−" : ""}${Math.abs(shown).toLocaleString(locale, { maximumFractionDigits: 1 })}${unit}`;
  const icon = shown > 0 ? <ArrowUpRight aria-hidden /> : shown < 0 ? <ArrowDownRight aria-hidden /> : <Minus aria-hidden />;
  return (
    <Badge variant="outline" tone={better === null ? "neutral" : better ? "success" : "danger"} icon={icon} className="tabular-nums">
      <span dir="ltr">{text}</span>
    </Badge>
  );
}

export function AnalyticsDashboard<T extends TableRowWithId>(props: AnalyticsDashboardProps<T>): ReactNode;
export function AnalyticsDashboard<T>(props: AnalyticsDashboardProps<T> & { rowKey: keyof T | ((row: T) => string) }): ReactNode;
/** A full analytics page: a collapsible sidebar, metrics that pick what the chart draws, the chart against the period before, and a table of your rows. */
export function AnalyticsDashboard<T>({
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
  dates = [],
  metrics,
  metric: metricProp,
  defaultMetric,
  onMetricChange,
  ranges = DEFAULT_RANGES,
  range: rangeProp,
  defaultRange,
  onRangeChange,
  children,
  rows,
  columns: columnsProp = [],
  rowKey = "id" as keyof T,
  tableTitle = "Rows",
  filters = [],
  searchText,
  defaultSort,
  tableAction,
  defaultHiddenColumns = [],
  onRowOpen,
  onSelectedChange,
  loading = false,
  error,
  onRetry,
  title = "Overview",
  description,
  action,
  headingLevel = 2,
  embedded = false,
  locale = "en-US",
  labels: labelsProp,
  className = "",
  ref,
  ...rest
}: AnalyticsDashboardProps<T>) {
  const t = { ...DEFAULT_LABELS, ...labelsProp };
  const Heading = `h${headingLevel}` as const;
  const SubHeading = `h${Math.min(headingLevel + 1, 6)}` as "h3";
  const selectedTile = useSkin("lens", "metric");
  const chartId = useId();
  const chartHeadingId = useId();
  const tableId = useId();
  const [activeNav, setActiveNav] = useControllableState(activeNavProp, defaultActiveNav, undefined);
  const [range, setRange] = useControllableState(rangeProp, defaultRange ?? (ranges[1] ?? ranges[0])?.value, onRangeChange);
  const charted = metrics.filter((m) => m.values?.length);
  const [metricId, setMetricId] = useControllableState(metricProp, defaultMetric ?? charted[0]?.id, onMetricChange);
  const [active, setActive] = useState<number | null>(null);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [hidden, setHidden] = useState<string[]>(defaultHiddenColumns);
  const [selected, setSelected] = useState<string[]>([]);
  // The Sidebar goes by the viewport; a dashboard narrower than that in a wider window (a column, a phone-width
  // preview) takes the sheet too, so it measures itself and tells the Sidebar which layout to use.
  const root = useRef<HTMLDivElement>(null);
  const rootRef = useMergedRefs(root, ref);
  const narrow = useNarrowerThan(root, mobileBelow);

  const number = (v: number) => v.toLocaleString(locale, { maximumFractionDigits: 1 });
  const formatOf = (m: AnalyticsDashboardMetric) => m.format ?? number;
  const shortDate = (d: Date) => d.toLocaleDateString(locale, { month: "short", day: "numeric" });
  const longDate = (d: Date) => d.toLocaleDateString(locale, { weekday: "short", month: "short", day: "numeric", year: "numeric" });

  /* Range and chart ------------------------------------------------------------------------------ */
  const current = ranges.find((r) => r.value === range) ?? ranges[0];
  const days = Math.min(current?.days ?? dates.length, dates.length || Infinity);
  const shownDates = dates.slice(-days);
  const chartMetric = charted.find((m) => m.id === metricId) ?? charted[0];
  const chart = useMemo(() => {
    if (!chartMetric?.values) return null;
    const values = chartMetric.values.slice(-days);
    const before = chartMetric.values.length >= days * 2 ? chartMetric.values.slice(-days * 2, -days) : null;
    // A running total sits far from zero, so its axis starts near its lowest value instead, where the change shows.
    let min: number | undefined;
    if (chartMetric.aggregate === "last") {
      const lowest = Math.min(...values, ...(before ?? []));
      const step = 10 ** Math.max(0, Math.floor(Math.log10(Math.abs(lowest) || 1)) - 1);
      min = lowest > 0 ? Math.floor((lowest * 0.98) / step) * step : undefined;
    }
    return { values, before, min };
  }, [chartMetric, days]);
  const windowLabel = shownDates.length
    ? `${shortDate(shownDates[0])} – ${shownDates[shownDates.length - 1].toLocaleDateString(locale, { month: "short", day: "numeric", year: "numeric" })}`
    : null;
  const focusDate = active !== null ? shownDates[active] : undefined;
  const focusValue = active !== null ? chart?.values[active] : undefined;

  /* Table ---------------------------------------------------------------------------------------- */
  const tableRows = rows ?? [];
  const needle = query.trim().toLowerCase();
  const textOf = (row: T) => (typeof searchText === "function" ? searchText(row) : columnsProp.map((c) => dataTableCellText(c, row)).join(" "));
  const matching = needle ? tableRows.filter((r) => textOf(r).toLowerCase().includes(needle)) : tableRows;
  const activeFilter = filters.find((f) => f.value === filter);
  const visible = activeFilter ? matching.filter(activeFilter.match) : matching;
  const columns = columnsProp.filter((c, i) => i === 0 || !hidden.includes(c.key));
  const select = (ids: string[]) => {
    setSelected(ids);
    onSelectedChange?.(ids);
  };
  const clearFilters = () => {
    setQuery("");
    setFilter("all");
  };
  const filtered = needle !== "" || activeFilter !== undefined;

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

  /* Metrics -------------------------------------------------------------------------------------- */
  const metricTile = (m: AnalyticsDashboardMetric, pickable: boolean) => {
    const figures = m.values?.length ? analyticsDashboardFigures(m, days) : null;
    const value = figures ? (figures.current === null ? "–" : formatOf(m)(figures.current)) : m.value;
    const delta = figures ? figures.delta : m.delta;
    const unit = m.change === "points" ? t.points : "%";
    const detail = m.detail ?? (figures && figures.before !== null ? t.versus(formatOf(m)(figures.before), days) : null);
    const picked = pickable && chartMetric?.id === m.id;
    const body = (
      <>
        <span className="col-span-full flex w-full min-w-0 items-center justify-between gap-2 text-label leading-5 text-ink-muted">
          <span className="truncate">{m.label}</span>
          {picked && <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-signal" />}
        </span>
        <span className="mt-1 block truncate text-title font-semibold leading-7 tracking-tight tabular-nums text-ink @max-sm/dash:mt-0 @max-sm/dash:self-center @lg/dash:text-display-sm @lg/dash:leading-9">{value}</span>
        {(delta !== undefined || detail) && (
          <span className="mt-1.5 flex min-w-0 flex-col items-start gap-x-2 gap-y-1 @max-sm/dash:mt-0 @max-sm/dash:items-end @sm/dash:@min-[12rem]/metric:flex-row @sm/dash:@min-[12rem]/metric:items-center">
            {delta !== undefined && (
              <span className="shrink-0">
                <span className="sr-only">{t.change}</span>
                <DeltaPill value={delta} goodDirection={m.goodDirection} unit={unit} locale={locale} />
              </span>
            )}
            {detail && <span className="min-w-0 max-w-full truncate text-caption leading-4 text-ink-muted tabular-nums">{detail}</span>}
          </span>
        )}
      </>
    );
    // On narrow screens put the change beside the figure to give the label a full row.
    const box = "@container/metric relative flex w-full min-w-0 flex-col p-3 text-start @max-sm/dash:grid @max-sm/dash:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] @lg/dash:p-4";
    if (!pickable) return <div className={`${box} rounded-nested bg-inset`}>{body}</div>;
    // The selected tile shares a corner centre with the panel around its 8px inset.
    return (
      <button
        type="button"
        {...(picked && selectedTile?.host)}
        aria-pressed={picked}
        aria-controls={chartId}
        onClick={() => {
          setActive(null);
          setMetricId(m.id);
        }}
        className={`${box} rounded-[max(0px,calc(var(--kiln-radius-panel)-0.5rem))] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-signal ${
          picked ? "bg-panel shadow-hairline" : "hover:bg-tint"
        }`}
      >
        {picked && selectedTile?.layer}
        {body}
      </button>
    );
  };

  const metricList = (pickable: boolean) =>
    metrics.length > 0 && (
      <ul
        aria-label={t.metrics}
        className={`grid grid-cols-1 gap-2 ${metrics.length > 1 ? "@sm/dash:grid-cols-2" : ""} ${metrics.length >= 4 ? "@3xl/dash:grid-cols-4" : metrics.length === 3 ? "@3xl/dash:grid-cols-3" : ""}`}
      >
        {metrics.map((m) => (
          <li key={m.id} className="flex min-w-0">
            {metricTile(m, pickable && Boolean(m.values?.length))}
          </li>
        ))}
      </ul>
    );

  const loadingView = (
    <SkeletonGroup label={t.loading} className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 rounded-nested bg-inset p-4 @3xl/dash:grid-cols-4">
        {Array.from({ length: Math.max(metrics.length, 2) }, (_, i) => (
          <div key={i} className="flex flex-col gap-3 p-2">
            <Skeleton width="50%" />
            <Skeleton shape="block" height={28} width="70%" />
          </div>
        ))}
      </div>
      <Skeleton shape="block" height={240} />
      <Skeleton shape="block" height={180} />
    </SkeletonGroup>
  );

  const pickable = charted.length > 0 && children === undefined;

  return (
    <SidebarProvider
      {...rest}
      open={sidebarOpen}
      defaultOpen={defaultSidebarOpen}
      onOpenChange={onSidebarOpenChange}
      shortcut={sidebarShortcut}
      mobileBelow={mobileBelow}
      mobile={narrow || undefined}
      ref={rootRef}
      className={`h-full min-h-[560px] overflow-hidden ${className}`}
    >
      <Sidebar variant="inset" collapsible="icon" label={t.sidebar}>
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
          <SidebarTrigger className="@lg/head:ms-1" />
          <span aria-hidden className="h-4 w-px shrink-0 bg-line" />
          <div className="flex min-w-0 flex-1 items-baseline gap-2">
            <Heading className="truncate text-body font-semibold leading-5 text-ink">{title}</Heading>
            {description && <p className="hidden truncate text-label leading-5 text-ink-muted @md/head:block">{description}</p>}
          </div>
          {action && <div className="flex shrink-0 items-center gap-2 @lg/head:pe-3">{action}</div>}
        </header>

        <div className="@container/dash min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="flex flex-col gap-4 p-3 @lg/dash:gap-6 @lg/dash:p-6">
            {(windowLabel || ranges.length > 1) && !error && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-label font-medium leading-5 text-ink-muted tabular-nums">{windowLabel}</p>
                {ranges.length > 1 && (
                  <SegmentedControl
                    aria-label={t.range}
                    size="sm"
                    options={ranges.map((r) => ({ value: r.value, label: r.label }))}
                    value={current?.value}
                    onValueChange={(v) => {
                      setActive(null);
                      setRange(v);
                    }}
                  />
                )}
              </div>
            )}

            {error ? (
              <EmptyState
                variant="error"
                headingAs={SubHeading}
                title={error}
                primaryAction={onRetry ? { label: t.retry, onClick: onRetry } : undefined}
              />
            ) : loading ? (
              loadingView
            ) : (
              <>
                {pickable ? (
                  <section aria-labelledby={chartHeadingId} className="min-w-0 rounded-panel bg-inset p-2">
                    {metricList(true)}
                    {chartMetric && chart && (
                      <div id={chartId} className="px-3 pb-3 pt-4 @lg/dash:px-4">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                          <SubHeading id={chartHeadingId} className="text-body font-semibold leading-5 text-ink">
                            {chartMetric.label}
                          </SubHeading>
                          <p aria-live="polite" className="text-label leading-5 text-ink-muted tabular-nums">
                            {focusDate && focusValue !== undefined ? `${longDate(focusDate)} · ${formatOf(chartMetric)(focusValue)}` : null}
                          </p>
                        </div>
                        <LineChart
                          className="mt-3"
                          label={`${chartMetric.label}${windowLabel ? `, ${windowLabel}` : ""}`}
                          labels={{ category: t.day }}
                          categories={shownDates.map(shortDate)}
                          categoryLabel={(_, i) => (shownDates[i] ? longDate(shownDates[i]) : "")}
                          series={[
                            { name: chartMetric.label, values: chart.values, area: true },
                            ...(chart.before ? [{ name: t.previous, values: chart.before, dashed: true, color: "var(--kiln-ink-faint)" }] : []),
                          ]}
                          curve="smooth"
                          height={240}
                          min={chart.min}
                          format={formatOf(chartMetric)}
                          active={active}
                          onActiveChange={setActive}
                          locale={locale}
                        />
                      </div>
                    )}
                  </section>
                ) : (
                  metricList(false)
                )}

                {children ??
                  (rows !== undefined && columnsProp.length > 0 && (
                    <section aria-labelledby={tableId} className="flex min-w-0 flex-col gap-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <SubHeading id={tableId} className="text-body font-semibold leading-5 text-ink">
                          {tableTitle}
                        </SubHeading>
                        <div className="flex flex-wrap items-center gap-2">
                          {columnsProp.length > 1 && (
                            <DropdownMenu
                              align="end"
                              trigger={
                                <Button variant="secondary" size="sm" leadingIcon={<Columns3 aria-hidden />}>
                                  {t.columns}
                                </Button>
                              }
                              items={columnsProp.slice(1).map((c) => ({
                                type: "checkbox" as const,
                                id: c.key,
                                label: c.header,
                                checked: !hidden.includes(c.key),
                                onCheckedChange: (on: boolean) => setHidden((h) => (on ? h.filter((x) => x !== c.key) : [...h, c.key])),
                              }))}
                            />
                          )}
                          {tableAction}
                        </div>
                      </div>

                      {(filters.length > 0 || searchText !== false) && (
                        <div className="flex flex-col gap-3 @2xl/dash:flex-row @2xl/dash:items-center @2xl/dash:justify-between">
                          {filters.length > 0 ? (
                            <div className="-mx-1 min-w-0 overflow-x-auto px-1 pb-0.5">
                              <Tabs
                                label={t.filter(tableTitle)}
                                variant="pill"
                                size="sm"
                                value={activeFilter ? filter : "all"}
                                onValueChange={setFilter}
                                items={[
                                  { value: "all", label: t.all, count: matching.length },
                                  ...filters.map((f) => ({ value: f.value, label: f.label, count: matching.filter(f.match).length })),
                                ]}
                              />
                            </div>
                          ) : (
                            <span />
                          )}
                          {searchText !== false && (
                            <SearchInput
                              size="sm"
                              aria-label={t.search(tableTitle)}
                              placeholder={t.search(tableTitle)}
                              shortcut={false}
                              value={query}
                              onValueChange={setQuery}
                              className="w-full @2xl/dash:w-64"
                            />
                          )}
                        </div>
                      )}

                      <DataTable
                        label={tableTitle}
                        rows={visible}
                        columns={columns}
                        rowKey={rowKey}
                        defaultSort={defaultSort}
                        selectable
                        selected={selected}
                        onSelectedChange={select}
                        onRowActivate={onRowOpen}
                        minWidth={280}
                        locale={locale}
                        empty={
                          <EmptyState
                            variant={filtered ? "no-results" : "first-use"}
                            size="sm"
                            headingAs={`h${Math.min(headingLevel + 2, 4)}` as "h4"}
                            title={filtered ? t.noMatch(tableTitle) : t.noRows(tableTitle)}
                            description={filtered ? t.noMatchHint : undefined}
                            primaryAction={filtered ? { label: t.clearFilters, onClick: clearFilters } : undefined}
                          />
                        }
                        footer={
                          <div className="flex min-h-11 items-center justify-between gap-3 px-4 text-label leading-5 text-ink-muted">
                            <p role="status" aria-live="polite" className="tabular-nums">
                              {selected.length > 0 ? t.selected(selected.length, tableRows.length) : t.count(visible.length, tableRows.length, tableTitle)}
                            </p>
                            {selected.length > 0 && (
                              <Button variant="ghost" size="xs" onClick={() => select([])}>
                                {t.clearSelection}
                              </Button>
                            )}
                          </div>
                        }
                      />
                    </section>
                  ))}
              </>
            )}
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
