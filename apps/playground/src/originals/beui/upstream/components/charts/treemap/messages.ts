// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/charts/treemap/messages.ts @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
/** English defaults. Override per instance with `labels`, or app-wide with `LocaleProvider`. */
export const treemapMessages = {
  label: "Treemap",
  tableCaption: "{label} data",
  item: "Item",
  value: "Value",
  share: "Share of total",
  details: "Details",
  legend: "Treemap legend",
  tiles: "Treemap tiles",
  ofTotal: "{share}% of total",
  noPositive: "No positive values",
  empty: "No treemap data",
};

export type TreemapMessages = typeof treemapMessages;
