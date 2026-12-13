// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/charts/line-chart/legend.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
"use client";

import { XYLegend } from "../xy/legend";
import { useLineChart } from "./context";

export interface LineChartLegendProps {
  /** Classes merged onto the legend element. */
  className?: string;
}

/** Toggle a series to hide it; the axis rescales to what is left. */
export function LineChartLegend({ className }: LineChartLegendProps) {
  const { rows, hidden, toggle, setHovered, canHover, xy } = useLineChart();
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
