import { PixelChart, type PixelChartSeries } from "@kiln/ui/porcelain";
import { ContributionChart, type ContributionChartDay } from "@kiln/ui/porcelain";
import { LinkGraph, type LinkGraphLink, type LinkGraphNode } from "@kiln/ui/porcelain";
import { PieChart, type PieChartSlice } from "@kiln/ui/porcelain";
import { HourHeatmap, type HourHeatmapPoint } from "@kiln/ui/porcelain";
import { RevenueCard, TrendsCard, BalanceCard, type BalanceCardCategory, type TrendsCardSeries } from "@kiln/ui/porcelain/blocks";
import type { Demo } from "../types";

/* Pixel chart: a bakery's orders through one week, online and in the shop. */
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const ORDERS: PixelChartSeries[] = [
  { name: "Online", values: [142, 168, 155, 190, 231, 264, 198] },
  { name: "In the shop", values: [88, 94, 90, 104, 152, 210, 176] },
];

/* Contribution chart: a year of commits to one repository, ending Saturday, December 12, 2026. */
const COMMITS: ContributionChartDay[] = Array.from({ length: 371 }, (_, i) => {
  const day = new Date(Date.UTC(2025, 11, 7 + i));
  const weekend = day.getUTCDay() === 0 || day.getUTCDay() === 6;
  const wave = Math.sin(i / 9) + Math.sin(i / 31);
  const count = Math.max(0, Math.round((weekend ? 0.6 : 3) + wave * 2.2 + ((i * 7919) % 7) - 3));
  return { date: day.toISOString().slice(0, 10), count };
});

/* Link graph: how the pages of a product's help centre link to each other. */
const PAGES: LinkGraphNode[] = [
  { id: "home", label: "Help centre", group: "Hub", hub: true },
  { id: "start", label: "Getting started", group: "Hub", hub: true },
  { id: "api", label: "API reference", group: "Hub", hub: true },
  { id: "guides", label: "Guides", group: "Hub", hub: true },
  { id: "billing", label: "Billing", group: "Hub", hub: true },
  { id: "install", label: "Install the app", group: "Tutorial" },
  { id: "first", label: "Your first project", group: "Tutorial" },
  { id: "import", label: "Import a spreadsheet", group: "Tutorial" },
  { id: "config", label: "Settings file", group: "Reference" },
  { id: "auth", label: "API keys", group: "Reference" },
  { id: "errors", label: "Error codes", group: "Reference" },
  { id: "webhooks", label: "Webhooks", group: "Reference" },
  { id: "limits", label: "Rate limits", group: "Reference" },
  { id: "deploy", label: "Share a project", group: "Guide" },
  { id: "migrate", label: "Move from version 2", group: "Guide" },
  { id: "team", label: "Invite your team", group: "Guide" },
  { id: "sso", label: "Single sign-on", group: "Guide" },
  { id: "plans", label: "Plans and prices", group: "Guide" },
  { id: "invoices", label: "Invoices", group: "Reference" },
  { id: "tax", label: "Sales tax", group: "Reference" },
  { id: "changes", label: "What's new", group: "Guide" },
  { id: "glossary", label: "Glossary", group: "Reference" },
];
const PAGE_LINKS: LinkGraphLink[] = [
  ...["start", "api", "guides", "billing", "changes"].map((target) => ({ source: "home", target })),
  ...["install", "first", "import", "config"].map((target) => ({ source: "start", target })),
  ...["config", "auth", "errors", "webhooks", "limits"].map((target) => ({ source: "api", target })),
  ...["deploy", "migrate", "team", "sso", "webhooks"].map((target) => ({ source: "guides", target })),
  ...["plans", "invoices", "tax", "team"].map((target) => ({ source: "billing", target })),
  { source: "sso", target: "auth" },
  { source: "first", target: "deploy" },
  { source: "migrate", target: "changes" },
];

/* Pie chart: where last month's visitors came from. */
const CHANNELS: PieChartSlice[] = [
  { label: "Search", value: 4820 },
  { label: "Direct", value: 3110 },
  { label: "Referrals", value: 1640 },
  { label: "Social", value: 1290 },
  { label: "Email", value: 860 },
  { label: "Ads", value: 540 },
];

/* Hour heatmap: visits to a shop's website each hour; the hours after 3:40 pm on December 12, 2026 are its forecast. */
const VISITS_NOW = "2026-12-12T15:40";
const VISITS: HourHeatmapPoint[] = Array.from({ length: 36 * 24 }, (_, i) => {
  const at = new Date(Date.UTC(2026, 10, 7) + i * 3_600_000);
  const weekend = at.getUTCDay() === 0 || at.getUTCDay() === 6;
  const daytime = Math.exp(-((at.getUTCHours() - 14) ** 2) / 18);
  const busy = 0.6 + ((Math.floor(i / 24) * 7) % 9) / 10; // some days are busier than others
  return { time: at.toISOString().slice(0, 16), value: Math.round(((weekend ? 34 : 72) * daytime + 3 + ((i * 37) % 11)) * busy) };
});

/* Revenue card: an online shop's last 28 days against the 28 before. */
const SALES_START = Date.UTC(2026, 10, 15);
const salesDay = (i: number, options: Intl.DateTimeFormatOptions) => new Date(SALES_START + i * 86_400_000).toLocaleDateString("en-US", { ...options, timeZone: "UTC" });
const SALES_DAYS = Array.from({ length: 28 }, (_, i) => salesDay(i, { month: "short", day: "numeric" }));
const SALES_NOW = SALES_DAYS.map((_, i) => Math.round(4200 + i * 38 + Math.sin(i / 1.6) * 640 + ((i * 53) % 7) * 90));
const SALES_BEFORE = SALES_DAYS.map((_, i) => Math.round(3900 + i * 22 + Math.cos(i / 1.9) * 520 + ((i * 31) % 5) * 80));

/* Trends card: three store metrics, each as a change against the same day a year earlier. */
const TREND_DAYS = Array.from({ length: 96 }, (_, i) => new Date(Date.UTC(2026, 8, 8 + i)).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }));
const round1 = (v: number) => Math.round(v * 10) / 10;
const TRENDS: TrendsCardSeries[] = [
  { name: "Conversion rate", values: TREND_DAYS.map((_, i) => round1(3 * Math.sin(i / 8) + i * 0.05 - 1 + ((i * 13) % 5) * 0.3)) },
  { name: "Average order", values: TREND_DAYS.map((_, i) => round1(4 * Math.cos(i / 11) - 0.5 + ((i * 7) % 3) * 0.4)) },
  { name: "Refunds", values: TREND_DAYS.map((_, i) => round1(-2.5 * Math.sin(i / 6 + 1) - i * 0.03 + ((i * 11) % 4) * 0.3)) },
];

/* Balance card: a household's money across three kinds of account, month by month through 2026. */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const ACCOUNTS: BalanceCardCategory[] = [
  { label: "Checking", values: [4200, 3800, 5100, 4600, 3900, 4400, 5200, 4800, 4100, 4700, 5300, 4900] },
  { label: "Savings", values: [12000, 12400, 12900, 13300, 13800, 14100, 14600, 15200, 15600, 16100, 16500, 17200] },
  { label: "Investments", values: [8400, 8900, 8600, 9300, 9800, 9500, 10400, 11000, 10700, 11500, 12100, 12800] },
];

export const chartsCardsDemos: Demo[] = [
  {
    slug: "pixel-chart",
    name: "Pixel chart",
    category: "charts",
    origin: "ported",
    summary: "Stacked columns drawn as a grid of small square pixels, with a crosshair, a tooltip per group and a total.",
    keywords: ["dot matrix chart", "pixel bar chart", "led bar chart", "stacked column chart", "sales trend", "waffle columns"],
    span: "wide",
    render: () => (
      <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
        <PixelChart title="Orders this week" description="Online and in the shop, December 7 to 13" categories={WEEKDAYS} series={ORDERS} format={(v) => `${v} orders`} categoryName="Day" />
      </div>
    ),
  },
  {
    slug: "contribution-chart",
    name: "Contribution chart",
    category: "charts",
    origin: "ported",
    summary: "A year of daily counts as a calendar grid that turns into 3D towers, with totals, the busiest day and streaks.",
    keywords: ["github contributions", "commit calendar", "calendar heatmap", "isometric heatmap", "3d contribution graph", "streak tracker", "activity graph"],
    span: "full",
    render: () => (
      <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
        <ContributionChart days={COMMITS} end="2026-12-12" unit={{ one: "commit", other: "commits" }} />
      </div>
    ),
  },
  {
    slug: "link-graph",
    name: "Link graph",
    category: "charts",
    origin: "ported",
    summary: "A network of pages or sites around a few hubs, with zoom, a 3D orbit view, search, type filters and a selection card.",
    keywords: ["network graph", "force graph", "node link diagram", "site map", "backlinks graph", "knowledge graph", "obsidian graph"],
    span: "full",
    render: () => (
      <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
        <LinkGraph title="Help centre links" description="Which pages link to which" nodes={PAGES} links={PAGE_LINKS} noun={{ one: "page", other: "pages" }} />
      </div>
    ),
  },
  {
    slug: "pie-chart",
    name: "Pie chart",
    category: "charts",
    origin: "ported",
    summary: "A filled pie with rounded slices in shades of one colour, labels inside the slices and a legend that pins one.",
    keywords: ["pie graph", "rounded pie", "share of total", "proportion chart", "traffic sources", "recharts pie"],
    span: "normal",
    render: () => (
      <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
        <PieChart title="Visitors by channel" description="November 2026" slices={CHANNELS} format={(v) => `${v.toLocaleString("en-US")} visitors`} />
      </div>
    ),
  },
  {
    slug: "hour-heatmap",
    name: "Hour heatmap",
    category: "charts",
    origin: "ported",
    summary: "Counts per hour of each day as a grid, by day, week, month or year, with a forecast for hours still to come and a table view.",
    keywords: ["punch card", "hour by day heatmap", "time of day heatmap", "traffic heatmap", "busiest hours", "weekly heatmap", "matrix heatmap"],
    span: "full",
    render: () => (
      <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
        <HourHeatmap title="Store visits" description="Each hour, local time" points={VISITS} now={VISITS_NOW} hours={[6, 23]} />
      </div>
    ),
  },
  {
    slug: "revenue-card",
    name: "Revenue card",
    category: "blocks",
    origin: "ported",
    summary: "A period's revenue total and change over a daily line drawn against the period before, with a 7, 14 or 28 day switch.",
    keywords: ["revenue chart", "sales over time", "compare periods", "this month vs last month", "income card", "dashboard revenue"],
    span: "wide",
    render: () => (
      <RevenueCard
        headingLevel={3}
        description="Online store, daily"
        categories={SALES_DAYS}
        current={SALES_NOW}
        previous={SALES_BEFORE}
        currentLabel="Last 28 days"
        previousLabel="28 days before"
        dayLabel={(_, i) => salesDay(i, { weekday: "short", month: "short", day: "numeric" })}
        ranges={[7, 14, 28]}
      />
    ),
  },
  {
    slug: "trends-card",
    name: "Trends card",
    category: "blocks",
    origin: "ported",
    summary: "Several metrics' percentage changes on one band around zero, with each value read out above at the crosshair.",
    keywords: ["percent change chart", "metrics trends", "year over year", "growth lines", "kpi trends", "comparison lines"],
    span: "wide",
    render: () => <TrendsCard headingLevel={3} description="Change vs a year earlier" categories={TREND_DAYS} series={TRENDS} dateLabel={(day) => `${day}, 2026`} />,
  },
  {
    slug: "balance-card",
    name: "Balance card",
    category: "blocks",
    origin: "ported",
    summary: "A balance split into accounts, month by month as stacked bars or a table, with the latest month's figures on top.",
    keywords: ["account balance", "stacked bar card", "net worth", "finance dashboard", "monthly breakdown", "wallet balance"],
    span: "wide",
    render: () => <BalanceCard headingLevel={3} description="All accounts, 2026" months={MONTHS} categories={ACCOUNTS} monthLabel={(m) => `${m} 2026`} />,
  },
];
