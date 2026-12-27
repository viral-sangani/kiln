/*!
 * Kiln · Porcelain · Revenue card
 * Ported from Panelo UI (https://github.com/raycanvas-ai/paneloui), components/panelo/blocks/charts/revenue-chart.tsx @ e619cf0.
 * Copyright (c) 2026 Raycanvas. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: rebuilt on Kiln's Line chart, Segmented control and the block parts (Panel, Delta); the days and
 * both periods come in as props; a headline total with its change against the last period, and a readout of the day
 * under the crosshair (today at rest); an optional switch between the last 7, 14 or 28 days; the value axis starts at
 * zero; the comparison line stays neutral grey and dashed.
 */
"use client";

import { useState, type ReactNode, type ComponentProps } from "react";
import { LineChart } from "../components/charts/line-chart.js";
import { SegmentedControl } from "../components/choice/segmented-control.js";
import { useControllableState } from "../../../core/state.js";
import { Delta, Panel, money, moneyCompact, sum, type HeadingLevel, type PanelStateProps } from "./parts.js";

export interface RevenueCardProps extends Omit<ComponentProps<"section">, "action" | "title">, PanelStateProps {
  /** The days along the axis, oldest first, e.g. `["Nov 19", …, "Dec 16"]`. */
  categories: string[];
  /** Revenue for each day of this period, in the same order. */
  current: number[];
  /** Revenue for the same days a period earlier; leave it out to drop the comparison. */
  previous?: number[];
  /** Legend name of this period (default "This period"). */
  currentLabel?: string;
  /** Legend name of the period before (default "Last period"). */
  previousLabel?: string;
  /** The tooltip and readout heading for a day, e.g. (day) => `Tue, ${day}`. Defaults to the category. */
  dayLabel?: (category: string, index: number) => string;
  /** Lengths to switch between, newest days kept, e.g. [7, 14, 28]. Leave out for no switch. */
  ranges?: number[];
  /** How many of the latest days show, when you control it, e.g. 14. Defaults to every day. */
  range?: number;
  /** The days shown at first when uncontrolled, e.g. 28. */
  defaultRange?: number;
  /** Called with the new length when someone switches. */
  onRangeChange?: (days: number) => void;
  /** ISO currency code (default "USD"). */
  currency?: string;
  /** Locale for money and numbers (default "en-US"). */
  locale?: string;
  /** Card title (default "Revenue"). */
  title?: ReactNode;
  /** Under the title, e.g. "Online store · daily". */
  description?: ReactNode;
  /** One action at the top right, e.g. an export button. */
  action?: ReactNode;
  /** Heading level for the title (default 2). */
  headingLevel?: HeadingLevel;
}

export function RevenueCard({
  categories,
  current,
  previous,
  currentLabel = "This period",
  previousLabel = "Last period",
  dayLabel = (c) => c,
  ranges,
  range: rangeProp,
  defaultRange,
  onRangeChange,
  currency = "USD",
  locale = "en-US",
  title = "Revenue",
  description,
  action,
  headingLevel = 2,
  className = "",
  ...rest
}: RevenueCardProps) {
  const all = categories.length;
  const [rawRange, setRange] = useControllableState<number>(rangeProp, defaultRange ?? all, onRangeChange);
  const days = Math.max(1, Math.min(all, Math.round(rawRange) || all));
  const from = all - days;
  const cats = categories.slice(from);
  const now = current.slice(from, all);
  const before = previous?.slice(from, all);
  const [active, setActive] = useState<number | null>(null);
  const at = active !== null && active < cats.length ? active : cats.length - 1;
  const dayAt = (i: number) => dayLabel(cats[i] ?? "", from + i);
  const fmt = (v: number) => money(v, currency, locale);
  const total = sum(now);
  const totalBefore = before ? sum(before) : 0;
  const change = before && totalBefore > 0 ? (total / totalBefore - 1) * 100 : undefined;
  const dayChange = before && (before[at] ?? 0) > 0 ? ((now[at] ?? 0) / before[at] - 1) * 100 : undefined;

  return (
    <Panel {...rest}
      title={title}
      description={description}
      level={headingLevel}
      className={className}
      action={
        ranges?.length || action ? (
          <>
            {ranges && ranges.length > 1 && (
              <SegmentedControl
                aria-label="Days shown"
                size="sm"
                options={ranges.filter((r) => r <= all).map((r) => ({ value: String(r), label: `${r}D` }))}
                value={String(days)}
                onValueChange={(v) => setRange(Number(v))}
              />
            )}
            {action}
          </>
        ) : undefined
      }
    >
      <div className="mt-3 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div className="min-w-0">
          <p className="text-display-sm font-medium leading-9 tracking-[-0.02em] tabular-nums text-ink">{fmt(total)}</p>
          {change !== undefined && <Delta value={change} comparison={`vs ${previousLabel.toLowerCase()}`} />}
        </div>
        {cats.length > 0 && (
          <p aria-hidden className="text-label leading-5 tabular-nums text-ink-muted">
            <span className="font-medium text-ink">{active === null ? `${dayAt(at)} (latest)` : dayAt(at)}</span>
            {` · ${fmt(now[at] ?? 0)}`}
            {dayChange !== undefined && <Delta value={dayChange} className="ms-2" />}
          </p>
        )}
      </div>
      <LineChart
        className="mt-4"
        label={`${typeof title === "string" ? title : "Revenue"} per day, ${dayAt(0)} to ${dayAt(cats.length - 1)}`}
        categories={cats}
        series={[
          { name: currentLabel, values: now, area: true },
          ...(before ? [{ name: previousLabel, values: before, dashed: true, color: "var(--kiln-ink-faint)" }] : []),
        ]}
        format={fmt}
        formatAxis={(v) => moneyCompact(v, currency, locale)}
        categoryLabel={(_, i) => dayAt(i)}
        labels={{ category: "Day" }}
        height={200}
        legend={!!before}
        onActiveChange={setActive}
        locale={locale}
      />
    </Panel>
  );
}
