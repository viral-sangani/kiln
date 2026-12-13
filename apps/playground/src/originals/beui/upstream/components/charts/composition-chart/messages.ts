// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/charts/composition-chart/messages.ts @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
/** English defaults. Override per instance with `labels`, or app-wide with `LocaleProvider`. */
export const compositionChartMessages = {
  label: "Composition over time",
  empty: "No composition data",
  noData: "No data",
  inspect: "Inspect period",
  highlight: "Highlight {name}",
  missingValue: "Missing value",
  incomplete: "No complete data for this period.",
};

export type CompositionChartMessages = typeof compositionChartMessages;
