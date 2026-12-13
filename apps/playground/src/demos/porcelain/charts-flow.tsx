import { SankeyChart, type SankeyChartLink, type SankeyChartNode } from "@kiln/ui/porcelain";
import { BumpChart, type BumpChartSeries } from "@kiln/ui/porcelain";
import { CompositionChart, type CompositionChartSeries } from "@kiln/ui/porcelain";
import { StatusBar, type StatusBarDatum } from "@kiln/ui/porcelain";
import { Bracket, type BracketMatch, type BracketRound } from "@kiln/ui/porcelain";
import { SeatMap, type SeatMapLayout, type SeatMapPassenger, type SeatMapSelection } from "@kiln/ui/porcelain";
import { SegmentedControl } from "@kiln/ui/porcelain";
import { useState } from "react";
import type { Demo } from "../types";

/* Sankey chart: where November's trial signups came from and where they went. */
const FLOW_NODES: SankeyChartNode[] = [
  { id: "organic", label: "Organic search" },
  { id: "paid", label: "Paid search", description: "Search ads on two networks" },
  { id: "referral", label: "Referrals" },
  { id: "partners", label: "Partner directory" },
  { id: "trial", label: "Free trial" },
  { id: "demo", label: "Sales demo" },
  { id: "paying", label: "Paid plan" },
  { id: "trialing", label: "Still trialing" },
  { id: "lost", label: "Did not convert" },
];
const FLOW_LINKS: SankeyChartLink[] = [
  { source: "organic", target: "trial", value: 1840 },
  { source: "organic", target: "demo", value: 220 },
  { source: "paid", target: "trial", value: 1160 },
  { source: "paid", target: "demo", value: 340 },
  { source: "referral", target: "trial", value: 610 },
  { source: "referral", target: "demo", value: 90 },
  { source: "partners", target: "trial", value: 380 },
  { source: "partners", target: "demo", value: 260 },
  { source: "trial", target: "paying", value: 820 },
  { source: "trial", target: "trialing", value: 1310 },
  { source: "trial", target: "lost", value: 1860 },
  { source: "demo", target: "paying", value: 410 },
  { source: "demo", target: "trialing", value: 160 },
  { source: "demo", target: "lost", value: 340 },
];

/* Bump chart: which features people used most, ranked by weekly active users each month. */
const FEATURE_MONTHS = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const FEATURE_RANKS: BumpChartSeries[] = [
  { name: "Search", ranks: [1, 1, 2, 2, 3, 3] },
  { name: "Dashboards", ranks: [2, 3, 1, 1, 1, 2] },
  { name: "Comments", ranks: [3, 2, 3, 4, 4, 5] },
  { name: "Exports", ranks: [4, 5, 5, 6, 6, 6] },
  { name: "Automations", ranks: [6, 6, 4, 3, 2, 1] },
  { name: "Mobile app", ranks: [5, 4, 6, 5, 5, 4] },
];

/* Composition chart: each sales channel's share of monthly orders. */
const ORDER_MONTHS = ["May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const ORDER_CHANNELS: CompositionChartSeries[] = [
  { name: "Online store", values: [4120, 4380, 4510, 4760, 5020, 5390, 7210, 6480] },
  { name: "Marketplaces", values: [2210, 2340, 2490, 2620, 2580, 2710, 3940, 3610] },
  { name: "Retail partners", values: [1680, 1610, 1590, 1720, 1810, 1930, 2460, 2150] },
  { name: "Wholesale", values: [940, 1020, 880, 910, 1060, 990, 1120, 860] },
];

function ChannelMix() {
  const [variant, setVariant] = useState("bars");
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-body-lg font-medium leading-5 tracking-[-0.01em] text-ink">Orders by channel</p>
          <p className="mt-0.5 text-label leading-5 text-ink-muted">Share of monthly orders, May to December 2026</p>
        </div>
        <SegmentedControl
          aria-label="Chart style"
          size="sm"
          options={[
            { value: "bars", label: "Bars" },
            { value: "area", label: "Area" },
          ]}
          value={variant}
          onValueChange={setVariant}
        />
      </div>
      <CompositionChart
        label="Share of monthly orders by channel, May to December 2026"
        categories={ORDER_MONTHS}
        series={ORDER_CHANNELS}
        variant={variant as "bars" | "area"}
        format={(v) => `${v.toLocaleString("en-US")} orders`}
        categoryLabel={(month) => `${month} 2026`}
      />
    </div>
  );
}

/* Status bar: the public API's last 90 days, one bar a day, ending Dec 11 2026. */
const INCIDENTS: Record<number, Omit<StatusBarDatum, "label">> = {
  9: { status: "degraded", description: "Slow responses from the EU region for 40 minutes" },
  31: { status: "maintenance", description: "Database upgrade, 02:00 to 02:30 UTC" },
  47: { status: "outage", description: "Webhook delivery stopped for 18 minutes" },
  48: { status: "degraded", description: "Webhook backlog cleared by 09:10 UTC" },
  70: { status: "unknown", description: "Monitoring gap; no checks recorded" },
  83: { status: "degraded", description: "Elevated error rate on file uploads" },
};
const API_DAYS: StatusBarDatum[] = Array.from({ length: 90 }, (_, i) => {
  const day = new Date(Date.UTC(2026, 8, 13 + i));
  const label = day.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  return { label, ...(INCIDENTS[i] ?? { status: "operational" }) };
});

/* Bracket: a 16-team club cup, every result in. */
const team = (name: string) => ({ team: { name } });
const played = (id: string, date: string, home: string, hs: number, away: string, as: number, extra: Partial<BracketMatch> = {}): BracketMatch => ({
  id,
  date,
  time: "19:45",
  home: { ...team(home), score: hs },
  away: { ...team(away), score: as },
  winner: hs > as ? "home" : "away",
  ...extra,
});
const CUP_ROUNDS: BracketRound[] = [
  {
    name: "Round of 16",
    matches: [
      played("r16-1", "Sat, 14 Nov", "Harbour City", 2, "Fernvale", 0),
      played("r16-2", "Sat, 14 Nov", "Kestrel Bay", 1, "Oakhaven", 3),
      played("r16-3", "Sun, 15 Nov", "Northgate", 2, "Millbrook", 1),
      played("r16-4", "Sun, 15 Nov", "Saltmarsh", 0, "Copper Hill", 1),
      played("r16-5", "Sat, 14 Nov", "Riverside Rovers", 4, "Westmere", 2),
      played("r16-6", "Sat, 14 Nov", "Ashford United", 1, "Lakeshore", 1, {
        home: { ...team("Ashford United"), score: 1, penalties: 5 },
        away: { ...team("Lakeshore"), score: 1, penalties: 4 },
        winner: "home",
      }),
      played("r16-7", "Sun, 15 Nov", "Granite Falls", 0, "Brightwell", 2),
      played("r16-8", "Sun, 15 Nov", "Pinecrest", 3, "Eastwater", 1),
    ],
  },
  {
    name: "Quarter-finals",
    matches: [
      played("qf-1", "Sat, 28 Nov", "Harbour City", 2, "Oakhaven", 1),
      played("qf-2", "Sat, 28 Nov", "Northgate", 0, "Copper Hill", 2),
      played("qf-3", "Sun, 29 Nov", "Riverside Rovers", 1, "Ashford United", 2, { badge: "AET" }),
      played("qf-4", "Sun, 29 Nov", "Brightwell", 2, "Pinecrest", 2, {
        home: { ...team("Brightwell"), score: 2, penalties: 3 },
        away: { ...team("Pinecrest"), score: 2, penalties: 4 },
        winner: "away",
      }),
    ],
  },
  {
    name: "Semi-finals",
    matches: [played("sf-1", "Sat, 5 Dec", "Harbour City", 3, "Copper Hill", 1), played("sf-2", "Sun, 6 Dec", "Ashford United", 1, "Pinecrest", 0)],
  },
  { name: "Final", matches: [played("final", "Sat, 12 Dec", "Harbour City", 2, "Ashford United", 1)] },
];
const CUP_THIRD = played("third", "Fri, 11 Dec", "Copper Hill", 1, "Pinecrest", 2);

function WinterCup() {
  const [layout, setLayout] = useState("rounds");
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-body-lg font-medium leading-5 tracking-[-0.01em] text-ink">Winter cup</p>
          <p className="mt-0.5 text-label leading-5 text-ink-muted">Knockout stage · 16 clubs · won by Harbour City</p>
        </div>
        <SegmentedControl
          aria-label="Bracket layout"
          size="sm"
          options={[
            { value: "rounds", label: "Rounds" },
            { value: "radial", label: "Radial" },
          ]}
          value={layout}
          onValueChange={setLayout}
        />
      </div>
      <Bracket
        label="Winter cup, knockout stage"
        rounds={CUP_ROUNDS}
        layout={layout as "rounds" | "radial"}
        thirdPlace={CUP_THIRD}
        className="rounded-nested bg-inset p-3"
      />
    </div>
  );
}

/* Seat map: two travellers choosing seats on a short flight; one already has a seat. */
const CABIN: SeatMapLayout = {
  columns: ["A", "B", "C", "", "D", "E", "F"],
  sections: [
    { from: 1, to: 2, type: "premium", price: 64 },
    { from: 3, to: 4, type: "extra-legroom", price: 36 },
    { from: 5, to: 14, type: "standard" },
  ],
  exitRows: [4],
  skipRows: [13],
};
const TRAVELLERS: SeatMapPassenger[] = [
  { id: "p1", name: "Ines Okafor" },
  { id: "p2", name: "Tomas Reyes" },
];
const SOLD = ["1A", "1F", "2C", "3D", "3E", "5A", "5B", "6F", "7C", "7D", "8A", "9E", "10B", "10C", "11F", "12A", "12D", "14C", "14E"];

function SeatPicker() {
  const [seats, setSeats] = useState<SeatMapSelection>({ p1: "4A", p2: null });
  return <SeatMap label="Flight 482, Lisbon to Dublin, seats" layout={CABIN} passengers={TRAVELLERS} taken={SOLD} value={seats} onValueChange={setSeats} currency="EUR" locale="en-IE" />;
}

export const chartsFlowDemos: Demo[] = [
  {
    slug: "sankey-chart",
    name: "Sankey chart",
    category: "charts",
    origin: "ported",
    summary: "Weighted flows between stages, such as signups from each source through trial to paid, with each node's in and out.",
    keywords: ["sankey diagram", "flow diagram", "alluvial chart", "user journey", "budget flow", "conversion paths", "nivo sankey"],
    span: "wide",
    render: () => (
      <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
        <SankeyChart
          title="Where November's trials went"
          description="Signups by source, through trial or demo, to the outcome"
          nodes={FLOW_NODES}
          links={FLOW_LINKS}
          format={(v) => `${v.toLocaleString("en-US")} signups`}
        />
      </div>
    ),
  },
  {
    slug: "bump-chart",
    name: "Bump chart",
    category: "charts",
    origin: "ported",
    summary: "How items rank against each other over time, one line per item, with rank changes and a pinnable highlight.",
    keywords: ["rank chart", "ranking over time", "league table chart", "position chart", "leaderboard history", "nivo bump"],
    span: "wide",
    render: () => (
      <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
        <BumpChart
          title="Most-used features"
          description="Ranked by weekly active users each month, July to December 2026"
          periods={FEATURE_MONTHS}
          series={FEATURE_RANKS}
          periodLabel={(month) => `${month} 2026`}
        />
      </div>
    ),
  },
  {
    slug: "composition-chart",
    name: "Composition chart",
    category: "charts",
    origin: "ported",
    summary: "Each part's share of a whole over time, as 100% stacked bars or areas, with a crosshair and a share legend.",
    keywords: ["100% stacked bar chart", "percent stacked area", "share over time", "market share chart", "mix chart", "proportion chart"],
    span: "wide",
    render: () => <ChannelMix />,
  },
  {
    slug: "status-bar",
    name: "Status bar",
    category: "charts",
    origin: "ported",
    summary: "One bar per day coloured by status, like an uptime history on a status page, with a legend and incident notes.",
    keywords: ["uptime bar", "status page", "uptime history", "incident timeline", "health bar", "availability chart", "SLA history"],
    span: "wide",
    render: () => (
      <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
        <StatusBar title="Public API" description="99.96% uptime over the last 90 days" label="Public API status, Sep 13 to Dec 11, 2026" data={API_DAYS} counts />
      </div>
    ),
  },
  {
    slug: "bracket",
    name: "Bracket",
    category: "data-display",
    origin: "ported",
    summary: "A knockout tournament as columns of match cards you page through, or as a wheel around the final.",
    keywords: ["tournament bracket", "knockout bracket", "playoff bracket", "elimination tree", "cup draw", "radial bracket"],
    span: "full",
    render: () => <WinterCup />,
  },
  {
    slug: "seat-map",
    name: "Seat map",
    category: "data-display",
    origin: "ported",
    summary: "A 3D aircraft cabin for choosing a seat for each passenger on a booking, with prices, taken seats and a total.",
    keywords: ["seat picker", "seat selection", "flight seats", "cabin map", "seating chart", "venue seats", "booking seats"],
    span: "full",
    render: () => <SeatPicker />,
  },
];
