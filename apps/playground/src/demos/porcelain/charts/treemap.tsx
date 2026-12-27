"use client";

import { Treemap, type TreemapItem } from "@kiln/ui/porcelain";

const usdShort = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 });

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

export default function TreemapExample() {
  return (
    <div className="w-full rounded-panel bg-panel p-5 shadow-resting">
      <Treemap title="Revenue by region" description="Fiscal year 2026" labels={{ root: "All regions" }} items={REVENUE_BY_REGION} format={(v) => usdShort.format(v)} height={300} />
    </div>
  );
}
