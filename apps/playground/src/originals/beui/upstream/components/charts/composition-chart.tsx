// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/charts/composition-chart.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { cn } from "../../lib/utils";
import {
  type CompositionChartProps,
  CompositionContext,
  useCompositionModel,
} from "./composition-chart/context";
import { CompositionChartLegend } from "./composition-chart/legend";
import { CompositionChartPlot } from "./composition-chart/plot";

/** Normalized stacked shares. Zero-total or incomplete periods are shown as gaps. */
export function CompositionChart({ className, children, ...props }: CompositionChartProps) {
  const model = useCompositionModel(props);
  return (
    <CompositionContext.Provider value={model}>
      <section aria-label={model.label} className={cn("@container w-full space-y-4", className)}>
        {children === undefined ? (
          <div className="grid gap-4">
            <CompositionChartPlot />
            <CompositionChartLegend />
          </div>
        ) : (
          children
        )}
      </section>
    </CompositionContext.Provider>
  );
}

export type { CompositionChartProps } from "./composition-chart/context";
export { useCompositionChart } from "./composition-chart/context";
export { CompositionChartLegend } from "./composition-chart/legend";
export {
  type CompositionChartMessages,
  compositionChartMessages,
} from "./composition-chart/messages";
export type { CompositionSeries as CompositionChartSeries } from "./composition-chart/model";
export { CompositionChartPlot } from "./composition-chart/plot";
