"use client";

/*
 * Kiln blocks · Profit and loss. Original Kiln work (not ported).
 * The latest month's net sales, costs, profit and margin, each with its trend and its change from the
 * month before, over a month-by-month chart of net sales against costs.
 */

import type { ReactNode, ComponentProps } from "react";
import { fillLabel } from "../../../core/controls.js";
import { BarChart, type BarChartLabels } from "../components/charts/bar-chart.js";
import { Delta, Panel, Sparkline, money, moneyCompact, percent, type HeadingLevel, type PanelStateProps } from "./parts.js";

/** Every word the card writes itself, for translation. */
export interface ProfitAndLossLabels {
  /** The first figure and the chart's first series: "Net sales". */
  netSales: string;
  /** The second figure and the chart's second series: "Costs". */
  costs: string;
  /** The third figure: "Profit". */
  profit: string;
  /** The fourth figure: "Margin". */
  margin: string;
  /** The unit after the margin's change: " pts". */
  points: string;
  /** The description by default: "{month} vs {previous}". */
  versus: string;
  /** Names the chart: "Net sales and costs by month, {from} to {to}". */
  chartSummary: string;
}

const DEFAULT_LABELS: ProfitAndLossLabels = {
  netSales: "Net sales",
  costs: "Costs",
  profit: "Profit",
  margin: "Margin",
  points: " pts",
  versus: "{month} vs {previous}",
  chartSummary: "Net sales and costs by month, {from} to {to}",
};

export interface ProfitAndLossProps extends Omit<ComponentProps<"section">, "action" | "title">, PanelStateProps {
  /** Month labels, oldest first, e.g. "Jul". The last one is the month the figures describe. */
  months: string[];
  /** Net sales per month, in `currency`. */
  revenue: number[];
  /** Total costs per month, in `currency`. */
  costs: number[];
  currency?: string;
  locale?: string;
  title?: ReactNode;
  /** Muted line under the title. Defaults to "<last month> vs <the month before>". */
  description?: ReactNode;
  action?: ReactNode;
  headingLevel?: HeadingLevel;
  /** Replaces the words the card writes itself, e.g. `{ costs: "Kosten" }`. */
  labels?: Partial<ProfitAndLossLabels>;
  /** Replaces the bar chart's own words, e.g. `{ empty: "Noch keine Daten" }`. */
  chartLabels?: Partial<BarChartLabels>;
}

export function ProfitAndLoss({
  months,
  revenue,
  costs,
  currency = "USD",
  locale = "en-US",
  title = "Profit and loss",
  description,
  action,
  headingLevel = 2,
  labels,
  chartLabels,
  className = "",
  ...rest
}: ProfitAndLossProps) {
  const t = { ...DEFAULT_LABELS, ...labels };
  const n = Math.min(months.length, revenue.length, costs.length);
  const profit = Array.from({ length: n }, (_, i) => revenue[i] - costs[i]);
  const margin = Array.from({ length: n }, (_, i) => (revenue[i] ? profit[i] / revenue[i] : 0));
  const last = n - 1;
  const prev = n - 2;
  // Percent change from the month before, as StatCard takes it (12.4 is +12.4%).
  const change = (series: number[]) => (prev >= 0 && series[prev] ? ((series[last] - series[prev]) / Math.abs(series[prev])) * 100 : undefined);

  const figures = [
    { label: t.netSales, value: money(revenue[last] ?? 0, currency, locale), trend: revenue.slice(0, n), delta: change(revenue), good: "up" as const },
    { label: t.costs, value: money(costs[last] ?? 0, currency, locale), trend: costs.slice(0, n), delta: change(costs), good: "down" as const },
    { label: t.profit, value: money(profit[last] ?? 0, currency, locale), trend: profit, delta: change(profit), good: "up" as const },
    {
      label: t.margin,
      value: percent(margin[last] ?? 0, 1, locale),
      trend: margin,
      delta: prev >= 0 ? (margin[last] - margin[prev]) * 100 : undefined,
      good: "up" as const,
      unit: t.points,
    },
  ];

  const fmt = (v: number) => money(v, currency, locale);

  return (
    <Panel {...rest}
      title={title}
      description={description ?? (prev >= 0 ? fillLabel(t.versus, { month: months[last], previous: months[prev] }) : months[last])}
      action={action}
      level={headingLevel}
      className={className}
    >
      <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-nested bg-line-soft @2xl:grid-cols-4">
        {figures.map((figure) => (
          <div key={figure.label} className="flex min-w-0 flex-col gap-0.5 bg-panel p-3 @2xl:p-4">
            <dt className="truncate text-label leading-5 text-ink-muted">{figure.label}</dt>
            <dd className="truncate text-title-sm font-medium leading-7 tracking-[-0.01em] tabular-nums text-ink @2xl:text-title">{figure.value}</dd>
            <dd className="flex items-center justify-between gap-2">
              {figure.delta !== undefined ? <Delta locale={locale} value={figure.delta} goodDirection={figure.good} unit={figure.unit} /> : <span />}
              <Sparkline values={figure.trend} width={56} height={20} className="hidden shrink-0 @md:block" />
            </dd>
          </div>
        ))}
      </dl>

      <BarChart
        className="mt-5"
        categories={months.slice(0, n)}
        series={[
          { name: t.netSales, values: revenue.slice(0, n) },
          { name: t.costs, values: costs.slice(0, n) },
        ]}
        format={fmt}
        formatAxis={(v) => moneyCompact(v, currency, locale)}
        height={168}
        label={fillLabel(t.chartSummary, { from: months[0], to: months[last] })}
        labels={chartLabels}
        locale={locale}
      />
    </Panel>
  );
}
