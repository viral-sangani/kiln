/*!
 * Kiln · Porcelain · Balance card
 * Ported from Panelo UI (https://github.com/raycanvas-ai/paneloui), components/panelo/blocks/charts/balance-chart.tsx and
 * finance-data.ts @ e619cf0.
 * Copyright (c) 2026 Raycanvas. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: rebuilt on Kiln's stacked Bar chart, Segmented control and the block parts; months and categories
 * come in as props; the stats read the latest month (or the one you name), with its change from the month before;
 * the bar chart's own tooltip gives each month's breakdown and total in place of the docked panel, so every month
 * keeps its colours; the chart or table switch is a pair of props.
 */
"use client";

import { type ReactNode, type ComponentProps } from "react";
import { BarChart, type BarChartLabels } from "../components/charts/bar-chart.js";
import { SegmentedControl } from "../components/choice/segmented-control.js";
import { useControllableState } from "../../../core/state.js";
import { fillLabel } from "../../../core/controls.js";
import { BarChart3, Table2 } from "lucide-react";
import { Delta, Panel, money, moneyCompact, sum, type HeadingLevel, type PanelStateProps } from "./parts.js";

export interface BalanceCardCategory {
  /** Name in the stats, legend and table, e.g. "Savings". */
  label: string;
  /** One amount per month, in the same order as `months`. */
  values: number[];
  /** Any CSS color. Defaults to Kiln's data colours, viz-1 to viz-5, in order. */
  color?: string;
}

export type BalanceCardView = "chart" | "table";

/** Every word the card writes itself, for translation. */
export interface BalanceCardLabels {
  /** The first stat and the table's last column: "Total". */
  total: string;
  /** Names the card in the table and chart when `title` is not a string: "Balance". */
  name: string;
  /** Names the view switch: "View". */
  view: string;
  /** The view switch's chart option: "Chart". */
  chart: string;
  /** The view switch's table option: "Table". */
  table: string;
  /** Names the stats: "{month} balance". */
  stats: string;
  /** Read after a stat's change by screen readers: "from {month}". */
  from: string;
  /** Names the scrolling table: "{name}, table". */
  tableRegion: string;
  /** The table's caption: "{name} by month and category". */
  caption: string;
  /** The table's first column: "Month". */
  month: string;
  /** Names the chart: "Balance by month, Jan to Dec, stacked by cash, savings". */
  chartSummary: (name: string, from: string, to: string, categories: string[]) => string;
}

const DEFAULT_LABELS: BalanceCardLabels = {
  total: "Total",
  name: "Balance",
  view: "View",
  chart: "Chart",
  table: "Table",
  stats: "{month} balance",
  from: "from {month}",
  tableRegion: "{name}, table",
  caption: "{name} by month and category",
  month: "Month",
  chartSummary: (name, from, to, categories) => `${name} by month, ${from} to ${to}, stacked by ${categories.map((c) => c.toLowerCase()).join(", ")}`,
};

export interface BalanceCardProps extends Omit<ComponentProps<"section">, "action" | "title">, PanelStateProps {
  /** Short month names along the axis, oldest first, e.g. `["Jan", …, "Dec"]`. */
  months: string[];
  /** The parts that stack into each month's balance, e.g. cash, savings and investments. */
  categories: BalanceCardCategory[];
  /** Full names for the tooltip and table, e.g. (m) => `${m} 2026`. Defaults to the short name. */
  monthLabel?: (month: string, index: number) => string;
  /** Which month the stats read, by index. Defaults to the latest. */
  statsMonth?: number;
  /** Chart or table, when you control it. */
  view?: BalanceCardView;
  /** The view at first when uncontrolled (default "chart"). */
  defaultView?: BalanceCardView;
  /** Called when someone switches the view. */
  onViewChange?: (view: BalanceCardView) => void;
  /** ISO currency code (default "USD"). */
  currency?: string;
  /** Locale for money (default "en-US"). */
  locale?: string;
  /** Card title (default "Current balance"). */
  title?: ReactNode;
  /** Under the title, e.g. "All accounts". */
  description?: ReactNode;
  /** One action at the top right, after the view switch. */
  action?: ReactNode;
  /** Heading level for the title (default 2). */
  headingLevel?: HeadingLevel;
  /** Replaces the words the card writes itself, e.g. `{ total: "Gesamt" }`. */
  labels?: Partial<BalanceCardLabels>;
  /** Replaces the bar chart's own words, e.g. `{ empty: "Noch keine Daten" }`. */
  chartLabels?: Partial<BarChartLabels>;
}

const PALETTE = ["var(--kiln-viz-1)", "var(--kiln-viz-2)", "var(--kiln-viz-3)", "var(--kiln-viz-4)", "var(--kiln-viz-5)"];
/** A key that stays unique when two entries share a name. */
const keyAt = (ids: string[], i: number) => `${ids[i]}\u0000${ids.slice(0, i).filter((x) => x === ids[i]).length}`;

export function BalanceCard({
  months,
  categories,
  monthLabel = (m) => m,
  statsMonth,
  view: viewProp,
  defaultView = "chart",
  onViewChange,
  currency = "USD",
  locale = "en-US",
  title = "Current balance",
  description,
  action,
  headingLevel = 2,
  labels,
  chartLabels,
  className = "",
  ...rest
}: BalanceCardProps) {
  const t = { ...DEFAULT_LABELS, ...labels };
  const [view, setView] = useControllableState<BalanceCardView>(viewProp, defaultView, onViewChange);
  const last = months.length - 1;
  const at = statsMonth === undefined ? last : Math.max(0, Math.min(last, Math.round(statsMonth)));
  const fmt = (v: number) => money(v, currency, locale);
  const colors = categories.map((c, i) => c.color ?? PALETTE[i % PALETTE.length]);
  const totals = months.map((_, m) => sum(categories.map((c) => c.values[m] ?? 0)));
  const keys = categories.map((c) => c.label);
  const change = (now: number, before: number | undefined) => (at > 0 && before !== undefined && before > 0 ? (now / before - 1) * 100 : undefined);
  const stats = [
    { label: t.total, value: totals[at] ?? 0, change: change(totals[at] ?? 0, totals[at - 1]), color: undefined as string | undefined },
    ...categories.map((c, i) => ({ label: c.label, value: c.values[at] ?? 0, change: change(c.values[at] ?? 0, c.values[at - 1]), color: colors[i] })),
  ];
  const name = typeof title === "string" ? title : t.name;

  return (
    <Panel {...rest}
      title={title}
      description={description}
      level={headingLevel}
      className={`@container ${className}`}
      action={
        <>
          <SegmentedControl
            aria-label={t.view}
            size="sm"
            options={[
              { value: "chart", label: t.chart, icon: <BarChart3 />, hideLabel: true },
              { value: "table", label: t.table, icon: <Table2 />, hideLabel: true },
            ]}
            value={view}
            onValueChange={(v) => setView(v as BalanceCardView)}
          />
          {action}
        </>
      }
    >
      {months.length > 0 && (
        <dl aria-label={fillLabel(t.stats, { month: monthLabel(months[at], at) })} className="mt-3 grid grid-cols-2 gap-x-5 gap-y-3 @md:flex @md:flex-wrap">
          {stats.map((s, i) => (
            <div key={i === 0 ? "\u0000total" : keyAt(keys, i - 1)} className="min-w-0">
              <dt className="flex items-center gap-1.5 text-caption leading-4 text-ink-muted">
                {s.color && <span aria-hidden className="size-2 rounded-full" style={{ background: s.color }} />}
                {s.label}
              </dt>
              <dd className={`mt-0.5 font-medium tabular-nums text-ink ${i === 0 ? "text-title leading-7" : "text-body-lg leading-6"}`}>{fmt(s.value)}</dd>
              {s.change !== undefined && (
                <dd>
                  <Delta locale={locale} value={s.change} />
                  <span className="sr-only"> {fillLabel(t.from, { month: monthLabel(months[at - 1], at - 1) })}</span>
                </dd>
              )}
            </div>
          ))}
        </dl>
      )}

      {view === "table" ? (
        <div tabIndex={0} role="region" aria-label={fillLabel(t.tableRegion, { name })} className="mt-4 max-h-80 overflow-auto rounded-nested bg-inset outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel">
          <table className="w-full min-w-md text-label leading-5 tabular-nums">
            <caption className="sr-only">{fillLabel(t.caption, { name })}</caption>
            <thead className="sticky top-0 bg-inset text-caption text-ink-muted">
              <tr>
                <th scope="col" className="px-3 py-2 text-start font-medium">
                  {t.month}
                </th>
                {categories.map((c, i) => (
                  <th key={keyAt(keys, i)} scope="col" className="px-3 py-2 text-end font-medium">
                    {c.label}
                  </th>
                ))}
                <th scope="col" className="px-3 py-2 text-end font-medium">
                  {t.total}
                </th>
              </tr>
            </thead>
            <tbody>
              {months.map((m, r) => (
                <tr key={`${m}\u0000${r}`} className="border-t border-line">
                  <th scope="row" className="px-3 py-2 text-start font-medium text-ink">
                    {monthLabel(m, r)}
                  </th>
                  {categories.map((c, i) => (
                    <td key={keyAt(keys, i)} className="px-3 py-2 text-end text-ink-muted">
                      {fmt(c.values[r] ?? 0)}
                    </td>
                  ))}
                  <td className="px-3 py-2 text-end font-medium text-ink">{fmt(totals[r])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <BarChart
          className="mt-4"
          label={t.chartSummary(
            name,
            monthLabel(months[0] ?? "", 0),
            monthLabel(months[last] ?? "", last),
            categories.map((c) => c.label),
          )}
          labels={chartLabels}
          categories={months}
          series={categories.map((c, i) => ({ name: c.label, values: c.values, color: colors[i] }))}
          stacked
          format={fmt}
          formatAxis={(v) => moneyCompact(v, currency, locale)}
          categoryLabel={monthLabel}
          height={220}
          // The stats above carry each category's colour, so they are the legend.
          legend={false}
          locale={locale}
        />
      )}
    </Panel>
  );
}
