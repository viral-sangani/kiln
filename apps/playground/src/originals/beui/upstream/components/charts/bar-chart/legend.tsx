// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/charts/bar-chart/legend.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { XYLegend } from "../xy/legend";
import { useBarChart } from "./context";

export interface BarChartLegendProps {
  /** Classes merged onto the legend element. */
  className?: string;
}

/** Toggle a series to hide it; its bars collapse and the axis rescales. */
export function BarChartLegend({ className }: BarChartLegendProps) {
  const { rows, hidden, toggle, setHovered, canHover, xy } = useBarChart();
  return (
    <XYLegend
      rows={rows}
      hidden={hidden}
      onToggle={toggle}
      onHover={setHovered}
      canHover={canHover}
      label={xy("series")}
      className={className}
    />
  );
}
