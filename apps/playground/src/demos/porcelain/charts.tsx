import { CompareBars, DonutChart, GroupedBar, RingStats } from "@kiln/ui/porcelain";
import { LineChart } from "@kiln/ui/porcelain";
import { BarChart } from "@kiln/ui/porcelain";
import { SparklineChart } from "@kiln/ui/porcelain";
import { Gauge } from "@kiln/ui/porcelain";
import { ActivityHeatmap } from "@kiln/ui/porcelain";
import { Treemap, type TreemapItem } from "@kiln/ui/porcelain";
import { useState } from "react";
import type { Demo } from "../types";

const usd = (v: number) => `$${Math.round(v).toLocaleString("en-US")}`;
const usdShort = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 });

// Today is Thu, Dec 10 2026: this week has four days in, last week is complete.
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// Line chart: twelve weeks of signups against the twelve before, with a goal. Tracking was down the week of Oct 26.
const SIGNUP_WEEKS = ["Sep 21", "Sep 28", "Oct 5", "Oct 12", "Oct 19", "Oct 26", "Nov 2", "Nov 9", "Nov 16", "Nov 23", "Nov 30", "Dec 7"];
const SIGNUPS = [812, 864, 931, 905, 1012, null, 1104, 1186, 1152, 1238, 1311, 1402];
const SIGNUPS_BEFORE = [702, 688, 745, 760, 731, 802, 815, 790, 846, 871, 830, 894];

function SignupTrend() {
  const [week, setWeek] = useState<number | null>(null);
  const at = week ?? SIGNUPS.length - 1;
  const value = SIGNUPS[at];
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <p className="text-label leading-5 text-ink-muted">Weekly signups</p>
      <p className="mt-1 text-display-sm font-medium leading-9 tracking-[-0.02em] text-ink tabular-nums">{value === null ? "No data" : value.toLocaleString("en-US")}</p>
      <p className="mb-4 text-label leading-5 text-ink-muted">{week === null ? "Week of Dec 7 · latest" : `Week of ${SIGNUP_WEEKS[week]}`}</p>
      <LineChart
        label="Weekly signups, Sep 21 to Dec 7, 2026, against the 12 weeks before"
        categories={SIGNUP_WEEKS}
        series={[
          { name: "Signups", values: SIGNUPS, area: true },
          { name: "Previous 12 weeks", values: SIGNUPS_BEFORE, dashed: true },
        ]}
        references={[{ value: 1250, label: "Goal" }]}
        groupLabel={(w) => `Week of ${w}`}
        categoryName="Week"
        active={week}
        onActiveChange={setWeek}
        height={200}
      />
    </div>
  );
}

// Bar chart: revenue by month, stacked, with refunds below zero.
const usdWhole = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

// Sparkline chart: three metrics as they would sit in a dashboard table, each over the last 14 days.
const LAST_14_DAYS = ["Nov 27", "Nov 28", "Nov 29", "Nov 30", "Dec 1", "Dec 2", "Dec 3", "Dec 4", "Dec 5", "Dec 6", "Dec 7", "Dec 8", "Dec 9", "Dec 10"];
const SPARK_ROWS = [
  { name: "Revenue", value: "$48.2k", change: "+12.4%", values: [2980, 3120, 2870, 3310, 3460, 3290, 3580, 3720, 3510, 3390, 3840, 3960, 3810, 4120], variant: "area", tone: "accent", format: (v: number) => usdWhole.format(v) },
  { name: "Orders", value: "1,284", change: "+3.1%", values: [84, 92, 78, 101, 96, 88, 94, 103, 99, 81, 90, 97, 105, 112], variant: "bars", tone: "neutral", format: (v: number) => `${v} orders` },
  { name: "Refund rate", value: "2.1%", change: "+0.6 pts", values: [1.4, 1.5, 1.3, 1.6, 1.5, 1.7, 1.6, 1.9, 1.8, 2.0, 1.9, 2.2, 2.0, 2.1], variant: "line", tone: "danger", format: (v: number) => `${v.toFixed(1)}%` },
] as const;

// Activity heatmap: a year of commits up to today, Thu Dec 10 2026, quieter at weekends, with a break in early August.
const COMMITS = Array.from({ length: 371 }, (_, i) => {
  const date = new Date(Date.UTC(2026, 11, 10 - 370 + i));
  const weekend = date.getUTCDay() === 0 || date.getUTCDay() === 6;
  const busy = Math.round((weekend ? 1 : 5) + 3 * Math.sin(i / 11) + 2 * Math.cos(i / 29) + ((i * 7919) % 9) - 4);
  const away = date.getUTCMonth() === 7 && date.getUTCDate() <= 14;
  return { date: date.toISOString().slice(0, 10), count: away ? 0 : Math.max(0, busy) };
});

// Treemap: revenue by region and country for the year.
const REVENUE_BY_REGION: TreemapItem[] = [
  {
    label: "Americas",
    children: [
      { label: "United States", value: 1_842_000 },
      { label: "Canada", value: 412_000 },
      { label: "Brazil", value: 236_000 },
      { label: "Mexico", value: 158_000 },
    ],
  },
  {
    label: "Europe",
    children: [
      { label: "Germany", value: 624_000 },
      { label: "United Kingdom", value: 581_000 },
      { label: "France", value: 347_000 },
      { label: "Netherlands", value: 214_000 },
      { label: "Spain", value: 129_000 },
    ],
  },
  {
    label: "Asia Pacific",
    children: [
      { label: "Japan", value: 498_000 },
      { label: "Australia", value: 302_000 },
      { label: "Singapore", value: 176_000 },
      { label: "India", value: 141_000 },
    ],
  },
  {
    label: "Middle East and Africa",
    children: [
      { label: "United Arab Emirates", value: 118_000 },
      { label: "South Africa", value: 74_000 },
    ],
  },
];

export const chartsDemos: Demo[] = [
  {
    slug: "compare-bars",
    name: "Compare bars",
    category: "charts",
    origin: "ported",
    summary: "Daily bars for one period at a time, with last week's figures drawn as dashed outlines to beat.",
    keywords: ["bar chart", "period comparison", "week over week", "daily bars", "target outline", "column chart"],
    span: "wide",
    render: () => (
      <CompareBars
        title="Card spending"
        labels={WEEKDAYS}
        compare
        describe={({ count, length, complete }) => (complete ? `spent · ${length} days` : `spent so far · ${count} of ${length} days`)}
        periods={[
          {
            id: "this-week",
            label: "This week",
            range: "Dec 7 – 13",
            values: [84.2, 126.75, 48.1, 212.4, null, null, null],
            days: ["Mon, Dec 7", "Tue, Dec 8", "Wed, Dec 9", "Thu, Dec 10", "Fri, Dec 11", "Sat, Dec 12", "Sun, Dec 13"],
          },
          {
            id: "last-week",
            label: "Last week",
            range: "Nov 30 – Dec 6",
            values: [92.35, 64.8, 151.2, 73.95, 188.6, 240.15, 57.3],
            days: ["Mon, Nov 30", "Tue, Dec 1", "Wed, Dec 2", "Thu, Dec 3", "Fri, Dec 4", "Sat, Dec 5", "Sun, Dec 6"],
          },
        ]}
      />
    ),
  },
  {
    slug: "grouped-bar",
    name: "Grouped bar",
    category: "charts",
    origin: "ported",
    summary: "Side-by-side bars for a few series across categories, with a tooltip per group.",
    keywords: ["grouped bar chart", "clustered bars", "multi-series", "comparison chart", "column chart", "categories"],
    span: "wide",
    render: () => (
      <GroupedBar
        label="Revenue by channel, June to November 2026"
        categories={["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"]}
        series={[
          { name: "Online", values: [18400, 21250, 19800, 24600, 27300, 31900] },
          { name: "In store", values: [12900, 13400, 15100, 14250, 16800, 21400] },
          { name: "Wholesale", values: [8200, 7600, 9400, 10100, 9850, 11300] },
        ]}
        max={40000}
        ticks={4}
        format={usd}
        formatAxis={(v) => usdShort.format(v)}
        groupLabel={(month) => `${month} 2026`}
      />
    ),
  },
  {
    slug: "donut-chart",
    name: "Donut chart",
    category: "charts",
    origin: "ported",
    summary: "Shares of a whole as a ring; point at or pin a slice to read it in the centre.",
    keywords: ["pie chart", "donut", "ring chart", "share of total", "breakdown", "proportions"],
    render: () => (
      <DonutChart
        title="Revenue by channel"
        description="Fernhill Goods · November 2026"
        format={usd}
        slices={[
          { label: "Online store", value: 57780 },
          { label: "Retail", value: 35952 },
          { label: "Wholesale", value: 21828 },
          { label: "Marketplaces", value: 12840 },
        ]}
      />
    ),
  },
  {
    slug: "ring-stats",
    name: "Ring stats",
    category: "charts",
    origin: "ported",
    summary: "Progress towards two or three goals as nested rings, with a check once a goal is met.",
    keywords: ["activity rings", "radial progress", "goals", "concentric rings", "progress rings"],
    render: () => (
      <RingStats
        title="Weekly goals"
        description="Dec 7 – 13 · Sales team"
        rings={[
          { label: "Calls", value: 142, goal: 180 },
          { label: "Demos booked", value: 19, goal: 15 },
          { label: "Revenue closed", value: 36400, goal: 50000, format: (v) => `$${Math.round(v / 100) / 10}K` },
        ]}
      />
    ),
  },
  {
    slug: "line-chart",
    name: "Line chart",
    category: "charts",
    origin: "ported",
    summary: "One or more series over time, with a crosshair and tooltip, gaps for missing values and reference lines.",
    keywords: ["line graph", "time series", "trend chart", "area chart", "multi-line chart", "recharts LineChart", "crosshair"],
    span: "wide",
    render: () => <SignupTrend />,
  },
  {
    slug: "bar-chart",
    name: "Bar chart",
    category: "charts",
    origin: "ported",
    summary: "Bars for one or more series, side by side or stacked, vertical or horizontal, with negative values below zero.",
    keywords: ["column chart", "stacked bar chart", "horizontal bar chart", "histogram", "negative values", "recharts BarChart"],
    span: "wide",
    render: () => (
      <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
        <BarChart
          title="Net revenue"
          description="By month, July to December 2026 · refunds below zero"
          label="Net revenue by month, July to December 2026, stacked by source, refunds below zero"
          categories={["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]}
          series={[
            { name: "Subscriptions", values: [42100, 44800, 47200, 49900, 53400, 58100] },
            { name: "Services", values: [8200, 6900, 9400, 7100, 10200, 12600] },
            { name: "Refunds", values: [-3100, -2400, -5800, -2900, -3600, -4400], color: "var(--kiln-critical)" },
          ]}
          stacked
          ticks={4}
          references={[{ value: 60000, label: "Target" }]}
          format={(v) => usdWhole.format(v)}
          formatAxis={(v) => usdShort.format(v)}
          groupLabel={(month) => `${month} 2026`}
        />
      </div>
    ),
  },
  {
    slug: "sparkline",
    name: "Sparkline chart",
    category: "charts",
    origin: "ported",
    summary: "A tiny inline trend as a line, an area or bars, with a dot on the latest point and a text alternative.",
    keywords: ["sparkline", "mini chart", "inline chart", "trend line", "micro chart", "tiny chart", "table sparkline"],
    render: () => (
      <div className="w-full max-w-md rounded-panel bg-panel px-5 py-2 shadow-resting">
        <ul className="divide-y divide-line">
          {SPARK_ROWS.map((row) => (
            <li key={row.name} className="grid grid-cols-[minmax(0,1fr)_96px] items-center gap-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-label leading-5 text-ink-muted">{row.name}</p>
                <p className="text-body-lg font-medium leading-6 text-ink tabular-nums">
                  {row.value} <span className="text-caption font-normal text-ink-muted">{row.change}</span>
                </p>
              </div>
              <SparklineChart
                label={`${row.name}, last 14 days`}
                values={[...row.values]}
                labels={LAST_14_DAYS}
                variant={row.variant}
                tone={row.tone}
                format={row.format}
                width={96}
                height={36}
                extremes={row.variant === "line"}
                interactive
              />
            </li>
          ))}
        </ul>
      </div>
    ),
  },
  {
    slug: "gauge",
    name: "Gauge",
    category: "charts",
    origin: "ported",
    summary: "A reading on a half or three-quarter arc, with status bands, a target tick and a label.",
    keywords: ["meter", "dial", "speedometer", "radial gauge", "progress arc", "KPI gauge", "threshold"],
    render: () => (
      <div className="flex w-full flex-wrap items-start justify-center gap-x-10 gap-y-6 rounded-panel bg-panel p-5 shadow-resting">
        <Gauge
          label="CPU usage"
          description="api-eu-1 · last 5 minutes"
          value={72}
          target={80}
          targetLabel="Alert at"
          thresholds={[
            { from: 0, tone: "success", label: "Healthy" },
            { from: 60, tone: "warning", label: "Busy" },
            { from: 85, tone: "danger", label: "Overloaded" },
          ]}
          size={184}
        />
        <Gauge
          label="Storage"
          description="Team plan · 2 TB"
          variant="three-quarter"
          value={1.42}
          max={2}
          format={(v) => `${v.toFixed(2)} TB`}
          size={164}
        />
      </div>
    ),
  },
  {
    slug: "activity-heatmap",
    name: "Activity heatmap",
    category: "charts",
    origin: "ported",
    summary: "A year of daily counts as a calendar grid, with month and weekday labels, a tooltip and a legend.",
    keywords: ["contribution graph", "calendar heatmap", "github contributions", "streaks", "daily activity", "heat calendar"],
    span: "full",
    render: () => (
      <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
        <ActivityHeatmap title="Commits" description="kiln · all branches" label="Commits per day, December 2025 to December 2026" days={COMMITS} weeks={53} end="2026-12-10" unit={{ one: "commit", other: "commits" }} period="in the last year" />
      </div>
    ),
  },
  {
    slug: "treemap",
    name: "Treemap",
    category: "charts",
    origin: "ported",
    summary: "Nested values as tiles sized by their share, with detail on hover and focus and zooming into a branch.",
    keywords: ["tree map", "hierarchy chart", "nested rectangles", "part to whole", "breakdown", "drill down", "squarified"],
    span: "wide",
    render: () => (
      <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
        <Treemap title="Revenue by region" description="Fiscal year 2026" rootLabel="All regions" items={REVENUE_BY_REGION} format={(v) => usdShort.format(v)} height={300} />
      </div>
    ),
  },
];
