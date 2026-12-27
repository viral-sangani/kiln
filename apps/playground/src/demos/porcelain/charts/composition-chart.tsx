"use client";

import { CompositionChart, type CompositionChartSeries } from "@kiln/ui/porcelain";
import { SegmentedControl } from "@kiln/ui/porcelain";
import { useState } from "react";

/* Composition chart: each sales channel's share of monthly orders. */
const ORDER_MONTHS = ["May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const ORDER_CHANNELS: CompositionChartSeries[] = [
  { name: "Online store", values: [4120, 4380, 4510, 4760, 5020, 5390, 7210, 6480] },
  { name: "Marketplaces", values: [2210, 2340, 2490, 2620, 2580, 2710, 3940, 3610] },
  { name: "Retail partners", values: [1680, 1610, 1590, 1720, 1810, 1930, 2460, 2150] },
  { name: "Wholesale", values: [940, 1020, 880, 910, 1060, 990, 1120, 860] },
];

export default function ChannelMix() {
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
