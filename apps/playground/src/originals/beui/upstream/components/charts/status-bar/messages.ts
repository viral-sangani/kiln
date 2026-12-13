// @ts-nocheck
/*
 * From beUI (https://github.com/starc007/ui-components), components/charts/status-bar/messages.ts @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License (see ../../../LICENSE-beui.txt).
 * Vendored by apps/playground/src/originals/beui/port.mjs for side-by-side comparison only: import paths and
 * portal roots rewritten; markup, classes and behaviour otherwise unchanged.
 */
/** English defaults. Override per instance with `labels`, or app-wide with `LocaleProvider`. */
export const statusBarMessages = {
  label: "Status history",
  tableCaption: "{label} data",
  period: "Period",
  status: "Status",
  details: "Details",
  legend: "Status legend",
  inspect: "{label}: inspect period",
  empty: "No status data",
  operational: "Operational",
  degraded: "Degraded",
  outage: "Outage",
  maintenance: "Maintenance",
  unknown: "No data",
};

export type StatusBarMessages = typeof statusBarMessages;
