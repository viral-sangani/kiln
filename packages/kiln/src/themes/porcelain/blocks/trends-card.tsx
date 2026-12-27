/*!
 * Kiln · Porcelain · Trends card
 * Ported from Panelo UI (https://github.com/raycanvas-ai/paneloui), components/panelo/blocks/charts/trends-chart.tsx and
 * trends-data.ts @ e619cf0.
 * Copyright (c) 2026 Raycanvas. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: rebuilt on Kiln's Line chart, Select and the block parts; the days, series and ranges come in as
 * props; the band around zero fits the data unless `limit` sets it; the legend still reads each series at the
 * crosshair (the latest day at rest), now in Kiln's data colours; the range picker is a Select with its own label.
 */
"use client";

import { useState, type ReactNode, type ComponentProps } from "react";
import { LineChart, type LineChartLabels } from "../components/charts/line-chart.js";
import { Select } from "../components/choice/select.js";
import { useControllableState } from "../../../core/state.js";
import { fillLabel } from "../../../core/controls.js";
import { Panel, type HeadingLevel, type PanelStateProps } from "./parts.js";

export interface TrendsCardSeries {
  /** Legend name, e.g. "Conversions". */
  name: string;
  /** One change per day, in percent, e.g. 4.8 for +4.8%; `null` breaks the line. */
  values: (number | null)[];
  /** Any CSS color. Defaults to Kiln's data colours, viz-1 to viz-5, in order. */
  color?: string;
}

export interface TrendsCardRange {
  /** What the picker holds, e.g. "1M". */
  value: string;
  /** What people read, e.g. "Last month". */
  label: string;
  /** How many of the latest days it shows, e.g. 31. */
  days: number;
}

/** Every word the card writes itself, for translation. */
export interface TrendsCardLabels {
  /** The default ranges: "Last month", "Last 2 months" and "All days". */
  lastMonth: string;
  lastTwoMonths: string;
  allDays: string;
  /** Names the range picker: "Range". */
  range: string;
  /** Names the readings: "Readings for {date}". */
  readingsFor: string;
  /** Names the readings when there is no day: "Readings". */
  readings: string;
  /** Names the card in the chart when `title` is not a string: "Trends". */
  name: string;
  /** Names the chart: "Trends, change vs prior period, May 2 to Aug 5". */
  chartSummary: (name: string, description: string, from: string, to: string) => string;
  /** Heads the days in the chart's hidden table: "Day". */
  day: string;
}

const DEFAULT_LABELS: TrendsCardLabels = {
  lastMonth: "Last month",
  lastTwoMonths: "Last 2 months",
  allDays: "All days",
  range: "Range",
  readingsFor: "Readings for {date}",
  readings: "Readings",
  name: "Trends",
  chartSummary: (name, description, from, to) => `${name}, ${description.toLowerCase()}, ${from} to ${to}`,
  day: "Day",
};

export interface TrendsCardProps extends Omit<ComponentProps<"section">, "action" | "title">, PanelStateProps {
  /** The days along the axis, oldest first, e.g. `["May 2", …, "Aug 5"]`. */
  categories: string[];
  /** Two to five series of percentage changes. */
  series: TrendsCardSeries[];
  /** The picker's ranges. Default: the last month, two months and everything. */
  ranges?: TrendsCardRange[];
  /** The picked range's value, when you control it. */
  range?: string;
  /** The range at first when uncontrolled. Defaults to the last one. */
  defaultRange?: string;
  /** Called with the new range's value. */
  onRangeChange?: (value: string) => void;
  /** The readout's date for a day, e.g. (day) => `${day}, 2026`. Defaults to the category. */
  dateLabel?: (category: string, index: number) => string;
  /** The band either side of zero, e.g. 10 for −10% to 10%. Defaults to a round number above the largest change. */
  limit?: number;
  /** Formats a change (default "+4.8%" with a true minus). */
  format?: (value: number) => string;
  /** Card title (default "Trends"). */
  title?: ReactNode;
  /** Before the readout's date (default "Change vs prior period"). */
  description?: string;
  /** One action at the top right, after the range picker. */
  action?: ReactNode;
  /** Heading level for the title (default 2). */
  headingLevel?: HeadingLevel;
  /** Locale for the numbers (default "en-US"). */
  locale?: string;
  /** Replaces the words the card writes itself, e.g. `{ range: "Zeitraum" }`. */
  labels?: Partial<TrendsCardLabels>;
  /** Replaces the line chart's own words, e.g. `{ hint: "Pfeiltasten lesen jeden Punkt." }`. */
  chartLabels?: Partial<LineChartLabels>;
}

const PALETTE = ["var(--kiln-viz-1)", "var(--kiln-viz-2)", "var(--kiln-viz-3)", "var(--kiln-viz-4)", "var(--kiln-viz-5)"];
const signed = (v: number, locale: string) =>
  `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
/** A key that stays unique when two entries share a name. */
const keyAt = (ids: string[], i: number) => `${ids[i]}\u0000${ids.slice(0, i).filter((x) => x === ids[i]).length}`;

export function TrendsCard({
  categories,
  series,
  ranges: rangesProp,
  range: rangeProp,
  defaultRange,
  onRangeChange,
  dateLabel = (c) => c,
  limit,
  format: formatProp,
  title = "Trends",
  description = "Change vs prior period",
  action,
  headingLevel = 2,
  locale = "en-US",
  labels,
  chartLabels,
  className = "",
  ...rest
}: TrendsCardProps) {
  const t = { ...DEFAULT_LABELS, ...labels };
  const format = formatProp ?? ((v: number) => signed(v, locale));
  const all = categories.length;
  const ranges = rangesProp ?? [
    { value: "1M", label: t.lastMonth, days: Math.min(all, 31) },
    { value: "2M", label: t.lastTwoMonths, days: Math.min(all, 62) },
    { value: "all", label: t.allDays, days: all },
  ];
  const [rawRange, setRange] = useControllableState<string>(rangeProp, defaultRange ?? ranges[ranges.length - 1]?.value ?? "", onRangeChange);
  const picked = ranges.find((r) => r.value === rawRange) ?? ranges[ranges.length - 1];
  const days = Math.max(1, Math.min(all, picked?.days ?? all));
  const from = all - days;
  const cats = categories.slice(from);
  const colors = series.map((s, i) => s.color ?? PALETTE[i % PALETTE.length]);
  const values = series.map((s) => s.values.slice(from, all));
  const [active, setActive] = useState<number | null>(null);
  const at = active !== null && active < cats.length ? active : cats.length - 1;
  const peak = Math.max(1, ...values.flat().map((v) => (v === null || !Number.isFinite(v) ? 0 : Math.abs(v))));
  const band = limit ?? Math.ceil(peak / 5) * 5;
  const date = cats.length ? dateLabel(cats[at], from + at) : "";
  const keys = series.map((s) => s.name);

  return (
    <Panel {...rest}
      title={title}
      description={
        <>
          {description}
          {date && (
            <>
              {" · "}
              <span className="font-medium tabular-nums text-ink">{date}</span>
            </>
          )}
        </>
      }
      level={headingLevel}
      className={className}
      action={
        <>
          {ranges.length > 1 && (
            <Select aria-label={t.range} size="sm" options={ranges.map((r) => ({ value: r.value, label: r.label }))} value={picked?.value ?? ""} onValueChange={setRange} className="w-40" />
          )}
          {action}
        </>
      }
    >
      <ul aria-label={date ? fillLabel(t.readingsFor, { date }) : t.readings} className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-label leading-5">
        {series.map((s, i) => {
          const v = values[i][at];
          return (
            <li key={keyAt(keys, i)} className="flex items-center gap-2">
              <span aria-hidden className="size-2 rounded-full" style={{ background: colors[i] }} />
              <span className="text-ink-muted">{s.name}</span>
              <span className="min-w-12 font-semibold tabular-nums text-ink">{v === null || v === undefined || !Number.isFinite(v) ? "—" : <bdi dir="ltr">{format(v)}</bdi>}</span>
            </li>
          );
        })}
      </ul>
      <LineChart
        className="mt-3"
        label={t.chartSummary(typeof title === "string" ? title : t.name, description, dateLabel(cats[0] ?? "", from), dateLabel(cats[cats.length - 1] ?? "", all - 1))}
        categories={cats}
        series={series.map((s, i) => ({ name: s.name, values: values[i], color: colors[i] }))}
        curve="linear"
        min={-band}
        max={band}
        ticks={4}
        format={format}
        formatAxis={(v) => `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(v)}%`}
        categoryLabel={(c, i) => dateLabel(c, from + i)}
        labels={{ category: t.day, ...chartLabels }}
        height={180}
        legend={false}
        onActiveChange={setActive}
        locale={locale}
      />
    </Panel>
  );
}
