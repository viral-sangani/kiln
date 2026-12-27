"use client";

import { SankeyChart, type SankeyChartLink, type SankeyChartNode } from "@kiln/ui/porcelain";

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

export default function SankeyChartExample() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <SankeyChart
        title="Where November's trials went"
        description="Signups by source, through trial or demo, to the outcome"
        nodes={FLOW_NODES}
        links={FLOW_LINKS}
        format={(v) => `${v.toLocaleString("en-US")} signups`}
      />
    </div>
  );
}
