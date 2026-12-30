"use client";

import { useState } from "react";
import {
  LineChart,
  SparklineChart,
  BarChart,
  PieChart,
  SegmentedControl,
  Card,
  Dialog,
  Button as Action,
  EmptyState,
} from "@kilnui/react/porcelain";
import { BalanceCard, KpiRow, TrendsCard } from "@kilnui/react/porcelain/blocks";
import { ArrowUpRight as Gain, ChartNoAxesCombined, Layers, Wallet } from "lucide-react";
import { Element, type Design } from "./Pieces";

const stocks = [
  { symbol: "NVDA", name: "Nvidia", value: 15440, delta: 6.2 },
  { symbol: "AAPL", name: "Apple", value: 12062.5, delta: 1.5 },
  { symbol: "MSFT", name: "Microsoft", value: 9650, delta: -1.1 },
  { symbol: "AMZN", name: "Amazon", value: 6272.5, delta: 2.8 },
  { symbol: "USD", name: "Cash", value: 4825, delta: 0 },
];
const total = stocks.reduce((s, row) => s + row.value, 0);
const usd = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const money = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });
const axis = (v: number) => "$" + (v / 1000).toFixed(0) + "k";
const series = [
  39.4, 39.8, 39.3, 39.6, 40.5, 40.4, 40.7, 40.25, 41, 40.9, 41.55, 40.7, 40.3, 40.8, 39.7, 39.81, 39.6, 40.6,
  40.2, 40.36, 41.3, 41.1, 41.55, 42.1, 42.15, 43, 42.6, 42.9, 43.8, 43.6, 43.85, 44.1, 43.94, 44.7, 44.25, 44.35,
  44.5, 43.65, 43.7, 43.15, 43.3, 42.92, 43.8, 43.7, 44.32, 44.2, 45.3, 45.17, 46.2, 45.94, 46.66, 46.92, 46.71,
  46.85, 47.66, 47.2, 46.82, 47.7, 47.6, 48.25,
].map((n) => Math.round(n * 1000));
const ticks = series.map((_, i) => ["Jan", "Feb", "Mar"][Math.floor(i / 20)] + " " + ((i % 20) + 1));
const benchmark = series.map((_, i) =>
  Math.round(39400 + 72 * i + 440 * Math.sin(i / 4) + 280 * Math.sin(i / 2) + 300 * Math.cos(i / 3.3)),
);
const metrics = stocks.slice(0, 4).map((s, i) => ({
  id: s.symbol,
  label: s.name,
  value: s.value,
  format: usd,
  delta: s.delta,
  comparison: "today",
  data: series.slice(-17).map((v, j) => Math.round((v + s.delta * 240 * Math.sin(i + j * 0.5)) * 0.18)),
}));
const months = ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar"];
const accounts = [
  { label: "Brokerage", values: [21400, 22100, 20700, 25200, 24300, 26250, 25900, 28100, 29600, 30125] },
  { label: "Retirement", values: [8200, 9200, 9740, 10300, 11100, 10500, 11500, 12100, 12900, 13300] },
  { label: "Cash", values: [3400, 4200, 4300, 3650, 3600, 4910, 4830, 3150, 5470, 4825] },
];
const slices = stocks.map((s) => ({ label: s.name, value: s.value }));
const colors = ["bg-viz-1", "bg-viz-2", "bg-viz-3", "bg-viz-4", "bg-viz-5"];

// Keep the amount and percentage as separate words when the legend is read as text.
const legendAmount = (n: number) => usd(n) + " ";

function Positions({ design }: { design: Design }) {
  const [filter, setFilter] = useState("");
  const shown = stocks.filter((s) =>
    (s.name + " " + s.symbol).toLowerCase().includes(filter.trim().toLowerCase()),
  );
  return (
    <Card size="sm" className="gap-0! px-5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-lead font-semibold">
          Holdings <span className="text-label font-medium text-ink-muted">{shown.length}</span>
        </h3>
        <div className="w-40 max-w-full">
          <Element kind="Input" elements={design.elements} filter={filter} setFilter={setFilter} />
        </div>
      </div>
      <table className="w-full text-start text-body tabular-nums">
        <thead>
          <tr className="h-8 text-end text-caption text-ink-muted">
            <th className="text-start font-normal">Asset</th>
            <th className="hidden font-normal @md:flex @md:h-8 @md:items-center">Last 30 days</th>
            <th className="font-normal">Today</th>
            <th className="font-normal">Value</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((s) => (
            <tr key={s.name} className="h-11 border-t border-line-soft text-end">
              <th className="text-start font-medium">
                <span className="flex items-center gap-2.5">
                  <span className={`size-2 shrink-0 rounded-full ${colors[stocks.indexOf(s)]}`} />
                  {s.name}
                  <span className="hidden text-caption text-ink-faint @lg:inline">{s.symbol}</span>
                </span>
              </th>
              <td className="hidden @md:table-cell">
                <SparklineChart
                  width={98}
                  label={s.name}
                  values={metrics[stocks.indexOf(s)]?.data ?? [1, 1, 1, 1]}
                  tone={s.delta < 0 ? "danger" : "accent"}
                  height={23}
                  dot={false}
                />
              </td>
              <td className={s.delta < 0 ? "text-critical-ink" : "text-positive-ink"}>
                {s.delta > 0 ? "+" : ""}
                {s.delta.toFixed(1)}%
              </td>
              <td className="font-medium">{money(s.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!shown.length && <EmptyState title="No matching assets" description="Try a name or symbol." />}
    </Card>
  );
}

function Panel({ style, design }: { style: number; design: Design }) {
  const [range, change] = useState("60");
  const points = series.slice(-Number(range)),
    dates = ticks.slice(-Number(range));
  const rangeSwitch = (
    <SegmentedControl
      size="sm"
      value={range}
      onValueChange={change}
      aria-label="Trading days"
      options={["10", "30", "60"].map((v) => ({ value: v, label: v + "D" }))}
    />
  );
  const value = (
    <span className="text-display font-semibold leading-tight tracking-tight tabular-nums">{money(total)}</span>
  );
  const gain = ((total - points[0]) / points[0]) * 100;
  const trend = (
    <span className="inline-flex items-center gap-1 text-body font-medium text-positive-ink">
      <Gain size={16} />
      {gain.toFixed(2)}%
    </span>
  );
  const row = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="inline-flex flex-wrap items-baseline gap-2">
        {value}
        {trend}
      </div>
      {rangeSwitch}
    </div>
  );
  const line = (
    <LineChart
      height={161}
      ticks={3}
      min={Math.floor(Math.min(...points) / 2000) * 2000 - 1000}
      label="Portfolio value"
      series={[{ name: "Balance", values: points, area: true }]}
      categories={dates}
      format={money}
      formatAxis={axis}
      legend={false}
    />
  );
  if (style === 1) return <Positions design={design} />;
  if (style === 2)
    return (
      <Card className="px-5">
        <h3 className="flex items-center gap-2 text-lead font-semibold">
          <Layers size={17} />
          Asset allocation
        </h3>
        <PieChart
          label="Weight by holding"
          slices={slices}
          variant="donut"
          size={208}
          thickness={42}
          format={legendAmount}
        />
      </Card>
    );
  if (style === 3)
    return (
      <Card className="px-5">
        <div className="flex items-center justify-between text-body font-medium">
          Account growth <span className="text-ink-muted">10 months</span>
        </div>
        <div>{value}</div>
        <BarChart
          label="Monthly balance"
          categories={months}
          series={[{ name: "Total", values: months.map((_, i) => accounts.reduce((s, g) => s + g.values[i], 0)) }]}
          height={161}
          format={money}
          formatAxis={axis}
          ticks={3}
          legend={false}
        />
      </Card>
    );
  if (style === 4)
    return (
      <section className="grid gap-3">
        <KpiRow aria-label="Largest positions" metrics={metrics} />
        <Card size="sm" className="px-5">
          {row}
          {line}
        </Card>
      </section>
    );
  if (style === 5)
    return (
      <TrendsCard
        title="Return vs. benchmark"
        description="Since January 1"
        categories={ticks}
        ranges={[
          { value: "60", label: "60 days", days: 60 },
          { value: "30", label: "30 days", days: 30 },
        ]}
        series={[
          { name: "Folio", values: series.map((n) => (n / series[0] - 1) * 100) },
          { name: "Market", values: benchmark.map((n) => (n / benchmark[0] - 1) * 100) },
        ]}
      />
    );
  if (style === 6) return <BalanceCard title="Account balances" months={months} categories={accounts} />;
  if (style === 7)
    return (
      <section className="grid gap-3">
        <div className="relative overflow-hidden rounded-panel bg-contrast px-6 py-5 text-on-contrast">
          <div className="mb-3 flex items-center justify-between text-body">
            <span className="flex items-center gap-2">
              <Wallet size={16} />
              Total balance
            </span>
            March 20
          </div>
          <div className="font-serif text-display-lg leading-none tracking-tight">{money(total)}</div>
          <div className="mt-5 flex h-3 gap-1 overflow-hidden rounded-full">
            {stocks.map((s, i) => (
              <span key={s.name} style={{ width: (s.value / total) * 100 + "%" }} className={colors[i]} />
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-label">
            {stocks.map((s) => (
              <span key={s.name}>
                {s.symbol} {Math.round((100 * s.value) / total)}%
              </span>
            ))}
          </div>
        </div>
        <KpiRow aria-label="Largest positions" metrics={metrics.slice(0, 2)} />
      </section>
    );
  return (
    <Card className="px-5">
      <div className="text-body font-medium text-ink-muted">Portfolio value</div>
      {row}
      {line}
    </Card>
  );
}

export function Folio({ design, region }: { design: Design; region?: string }) {
  const [open, setOpen] = useState(false);
  const csv = ["Symbol,Value (USD)", ...stocks.map((s) => s.symbol + "," + s.value)].join("\n");
  const sections = [...new Set([design.primary, design.secondary, 1])];
  return (
    <div className="@container kiln-glass-canvas bg-page text-ink" data-screen="">
      {(!region || region === "Header") && (
        <header
          data-region="Header"
          className="flex items-center justify-between gap-3 border-b border-line-soft kiln-glass-bar bg-panel px-5 py-4"
        >
          <div className="flex min-w-0 items-center gap-2">
            <span className="grid size-7 shrink-0 place-items-center rounded-control-xs bg-contrast text-on-contrast">
              <ChartNoAxesCombined size={17} />
            </span>
            <strong className="truncate text-title-sm font-semibold tracking-tight">{design.project}</strong>
            <span className="ml-2 hidden @md:inline-flex">
              <Element kind="Badge" elements={design.elements} />
            </span>
          </div>
          <Element kind="Button" elements={design.elements} onPress={() => setOpen(true)} />
        </header>
      )}
      {region !== "Header" && (
        <div className="grid gap-4 px-4 py-5 @xl:px-6">
          {sections.map(
            (style, index) =>
              (!region || region === ["Lead section", "Second section", "Holdings"][index]) && (
                <div
                  key={style}
                  data-region={index === 0 ? "Lead section" : index === 1 ? "Second section" : "Holdings"}
                >
                  <Panel design={design} style={style} />
                </div>
              ),
          )}
        </div>
      )}
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Portfolio statement"
        description="The current holdings and their sample values in USD."
        footer={
          <Action href={"data:text/csv;charset=utf-8," + encodeURIComponent(csv)} download="positions.csv">
            Download CSV
          </Action>
        }
      >
        <div className="flex justify-between text-body">
          <span>{stocks.length} positions</span>
          <strong>{money(total)}</strong>
        </div>
      </Dialog>
    </div>
  );
}
