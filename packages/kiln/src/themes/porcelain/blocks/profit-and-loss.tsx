"use client";

/*
 * Kiln blocks · Profit and loss. Original Kiln work (not ported).
 * The latest month's net sales, costs, profit and margin, each with its trend and its change from the
 * month before, over a month-by-month chart of net sales against costs.
 */

import type { ReactNode, ComponentProps } from "react";
import { GroupedBar } from "../components/charts/grouped-bar.js";
import { Delta, Panel, Sparkline, money, moneyCompact, percent, type HeadingLevel, type PanelStateProps } from "./parts.js";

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
  className = "",
  ...rest
}: ProfitAndLossProps) {
  const n = Math.min(months.length, revenue.length, costs.length);
  const profit = Array.from({ length: n }, (_, i) => revenue[i] - costs[i]);
  const margin = Array.from({ length: n }, (_, i) => (revenue[i] ? profit[i] / revenue[i] : 0));
  const last = n - 1;
  const prev = n - 2;
  // Percent change from the month before, as StatCard takes it (12.4 is +12.4%).
  const change = (series: number[]) => (prev >= 0 && series[prev] ? ((series[last] - series[prev]) / Math.abs(series[prev])) * 100 : undefined);

  const figures = [
    { label: "Net sales", value: money(revenue[last] ?? 0, currency, locale), trend: revenue.slice(0, n), delta: change(revenue), good: "up" as const },
    { label: "Costs", value: money(costs[last] ?? 0, currency, locale), trend: costs.slice(0, n), delta: change(costs), good: "down" as const },
    { label: "Profit", value: money(profit[last] ?? 0, currency, locale), trend: profit, delta: change(profit), good: "up" as const },
    {
      label: "Margin",
      value: percent(margin[last] ?? 0, 1, locale),
      trend: margin,
      delta: prev >= 0 ? (margin[last] - margin[prev]) * 100 : undefined,
      good: "up" as const,
      unit: " pts",
    },
  ];

  const fmt = (v: number) => money(v, currency, locale);

  return (
    <Panel {...rest}
      title={title}
      description={description ?? (prev >= 0 ? `${months[last]} vs ${months[prev]}` : months[last])}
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
              {figure.delta !== undefined ? <Delta value={figure.delta} goodDirection={figure.good} unit={figure.unit} /> : <span />}
              <Sparkline values={figure.trend} width={56} height={20} className="hidden shrink-0 @md:block" />
            </dd>
          </div>
        ))}
      </dl>

      <GroupedBar
        className="mt-5"
        categories={months.slice(0, n)}
        series={[
          { name: "Net sales", values: revenue.slice(0, n) },
          { name: "Costs", values: costs.slice(0, n) },
        ]}
        format={fmt}
        formatAxis={(v) => moneyCompact(v, currency, locale)}
        height={168}
        label={`Net sales and costs by month, ${months[0]} to ${months[last]}`}
      />
    </Panel>
  );
}
