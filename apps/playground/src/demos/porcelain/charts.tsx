import { CompareBars, DonutChart, GroupedBar, RingStats } from "@kiln/ui/porcelain";
import type { Demo } from "../types";

const usd = (v: number) => `$${Math.round(v).toLocaleString("en-US")}`;
const usdShort = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 });

// Today is Thu, Dec 10 2026: this week has four days in, last week is complete.
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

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
];
