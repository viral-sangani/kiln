import { Button, toast } from "@kiln/ui/porcelain";
import {
  AnalyticsDashboard,
  type AnalyticsDashboardMetric,
  type AnalyticsDashboardNavItem,
  type AnalyticsDashboardNavSection,
  type AnalyticsDashboardPoint,
  type AnalyticsDashboardRow,
} from "@kiln/ui/porcelain/blocks";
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
import type { Demo } from "../types";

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

function AnalyticsDashboardDemo() {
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

export const analyticsDashboardDemos: Demo[] = [
  {
    slug: "analytics-dashboard",
    name: "Analytics dashboard",
    category: "blocks",
    origin: "original",
    summary: "A full analytics page with a collapsible sidebar, headline metric cards, a traffic chart with a time range control and a sortable campaigns table that searches by name, channel, owner and status.",
    keywords: ["admin dashboard", "dashboard-01", "SaaS dashboard", "KPI cards", "area chart", "data table", "sidebar layout", "analytics page", "reporting"],
    span: "full",
    render: () => <AnalyticsDashboardDemo />,
  },
];
