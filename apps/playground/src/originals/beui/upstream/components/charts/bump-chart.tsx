// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/charts/bump-chart.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { cn } from "../../lib/utils";
import { BumpChartContext, type BumpChartProps, useBumpChartModel } from "./bump-chart/context";
import { BumpChartLegend } from "./bump-chart/legend";
import { BumpChartPlot } from "./bump-chart/plot";

/** Compose the plot and legend, or supply children for your own arrangement. */
export function BumpChart({ children, className, ...props }: BumpChartProps) {
  const model = useBumpChartModel(props);
  return (
    <BumpChartContext.Provider value={model}>
      <section aria-label={model.label} className={cn("w-full space-y-5", className)}>
        {children === undefined ? (
          <>
            <BumpChartPlot />
            <BumpChartLegend />
          </>
        ) : (
          children
        )}
      </section>
    </BumpChartContext.Provider>
  );
}

export type { BumpChartProps } from "./bump-chart/context";
export { useBumpChart } from "./bump-chart/context";
export { BumpChartLegend } from "./bump-chart/legend";
export { type BumpChartMessages, bumpChartMessages } from "./bump-chart/messages";
export { BumpChartPlot } from "./bump-chart/plot";
export type BumpChartSeries = import("./bump-chart/model").BumpSeries;
