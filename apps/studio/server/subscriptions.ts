import type { Batch } from "./schema.ts";

// This starter goes through the same publish, validation and handoff path as MCP.
export function subscriptions(board: string): Batch {
  const plans = [
    { label: "Personal", value: 812 },
    { label: "Team", value: 354 },
    { label: "Studio", value: 82 },
  ];
  const months = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const trend = [23420, 27610, 26840, 31080, 33020, 36840].map((value, i) => ({ label: months[i], value }));
  const links = [
    { label: "Overview", value: "metrics" },
    { label: "Revenue", value: "revenue" },
    { label: "Plans", value: "plans" },
  ];
  return {
    board,
    batch: "subscriptions-v1",
    labels: { Button: "Export report", Input: "Search accounts", Badge: "December" },
    sections: [
      { id: "summary", type: "Heading", title: "Subscriptions", controls: ["Badge", "Button"] },
      { id: "navigation", type: "Navigation", title: "Fjord", rows: links, controls: ["Button"] },
      { id: "rail", type: "Sidebar", title: "Fjord", description: "Billing", rows: links },
      { id: "workspace", type: "Group", title: "Billing workspace" },
      {
        id: "metrics",
        type: "KpiRow",
        title: "December",
        points: [
          { label: "Active subscriptions", value: 1248, delta: 4.7 },
          { label: "Monthly revenue ($)", value: 36840, delta: 11.6 },
          { label: "New subscriptions", value: 92, delta: 6.9 },
        ],
      },
      { id: "revenue", type: "LineChart", title: "Monthly revenue ($)", points: trend },
      { id: "bars", type: "BarChart", title: "Monthly revenue ($)", points: trend },
      { id: "plans", type: "PieChart", title: "Plan mix", points: plans },
      {
        id: "breakdown",
        type: "List",
        title: "Active plans",
        rows: plans.map((p) => ({ label: p.label, value: p.value + " subscribers" })),
      },
      {
        id: "renewals",
        type: "RecordsTable",
        title: "Upcoming renewals",
        columns: ["Account", "Renews"],
        rows: [
          { label: "June & Pine", value: "Jan 3" },
          { label: "West Ferry", value: "Jan 4" },
          { label: "Studio 51", value: "Jan 6" },
          { label: "Kite Press", value: "Jan 8" },
        ],
      },
      {
        id: "letter",
        type: "Text",
        title: "A strong finish to the year",
        description:
          "Monthly revenue reached $36,840 in December, up 11.6% from November. Team and Studio now account for 436 subscriptions.",
      },
      { id: "goal", type: "Gauge", title: "Revenue target", points: [{ label: "$40,000 target", value: 92.1 }] },
      {
        id: "activity",
        type: "Activity",
        title: "Latest changes",
        rows: [
          { label: "June & Pine upgraded", value: "Team" },
          { label: "Kite Press joined", value: "Personal" },
          { label: "Studio 51 renewed", value: "Studio" },
        ],
      },
    ],
    directions: [
      {
        name: "Overview",
        placements: [
          { id: "summary" },
          { id: "metrics" },
          { id: "revenue", width: "wide" },
          { id: "plans", width: "third" },
          { id: "renewals" },
        ],
      },
      {
        name: "Workspace",
        placements: [
          { id: "workspace", layout: "sidebar", hideTitle: true, density: "compact", spacing: "tight" },
          ...["rail", "summary", "revenue", "metrics", "plans"].map((id) => ({ id, parent: "workspace" })),
        ],
      },
      {
        name: "Monthly letter",
        placements: [
          { id: "letter", typography: "editorial", density: "relaxed" },
          { id: "revenue", density: "relaxed" },
          { id: "metrics" },
          { id: "breakdown" },
        ],
      },
      {
        name: "Plan mix",
        placements: [
          { id: "summary" },
          { id: "plans", width: "half" },
          { id: "breakdown", surface: "tint", width: "half" },
          { id: "metrics" },
          { id: "bars" },
        ],
      },
      {
        name: "Renewals",
        placements: [
          { id: "summary", typography: "compact" },
          { id: "renewals", density: "compact", spacing: "tight" },
          { id: "activity", width: "half" },
          { id: "bars", width: "half" },
          { id: "metrics" },
        ],
      },
      {
        name: "Revenue goal",
        placements: [
          { id: "goal", width: "third", surface: "tint" },
          { id: "bars", width: "wide" },
          { id: "metrics" },
          { id: "summary" },
          { id: "plans" },
        ],
      },
      {
        name: "Explorer",
        placements: [
          { id: "navigation", typography: "display" },
          { id: "revenue", density: "relaxed" },
          { id: "plans", width: "half" },
          { id: "metrics", width: "half" },
        ],
      },
      {
        name: "Operations",
        placements: [
          {
            id: "workspace",
            layout: "split",
            hideTitle: true,
            density: "compact",
            typography: "mono",
            spacing: "tight",
          },
          ...["bars", "activity", "breakdown", "goal"].map((id) => ({ id, parent: "workspace" })),
          { id: "metrics" },
          { id: "renewals" },
        ],
      },
    ],
  };
}
