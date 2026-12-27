"use client";

/*
 * Kiln blocks · Error budget. Original Kiln work (not ported).
 * A service level objective's budget over its window: how much is left, how much went before today and
 * how much today, and how fast it is burning over a few look-back windows.
 */

import type { ReactNode, ComponentProps } from "react";
import { Badge, type BadgeTone } from "../components/feedback/badge.js";
import { Panel, duration, percent, type HeadingLevel, type PanelStateProps } from "./parts.js";

export interface BurnRate {
  /** The look-back window, e.g. "1 hour". */
  window: string;
  /** How fast the budget is going: 1 spends it exactly over the SLO window, 2 in half of it. */
  rate: number;
  /** The rate that pages someone for this window, e.g. 14.4 for an hour. */
  threshold: number;
}

export interface ErrorBudgetProps extends Omit<ComponentProps<"section">, "action" | "title">, PanelStateProps {
  /** The objective as a fraction, e.g. 0.999 for 99.9%. */
  objective: number;
  /** Days in the SLO window (30). */
  windowDays?: number;
  /** Share of the budget spent before today, 0 to 1. */
  usedBeforeToday: number;
  /** Share of the budget spent today so far, 0 to 1. */
  usedToday: number;
  burnRates?: BurnRate[];
  /** The service the objective covers, shown under the title. */
  service?: ReactNode;
  title?: ReactNode;
  action?: ReactNode;
  headingLevel?: HeadingLevel;
  /** BCP 47 locale for the numbers it writes, e.g. "de-DE" (default "en-US"). */
  locale?: string;
}

function burnState(rate: number, threshold: number): { tone: BadgeTone; text: string } {
  if (rate >= threshold) return { tone: "danger", text: "Paging" };
  if (rate > 1) return { tone: "warning", text: "Fast" };
  return { tone: "success", text: "Normal" };
}

const times = (rate: number, locale: string) => `${rate.toLocaleString(locale, { maximumFractionDigits: 1 })}×`;

export function ErrorBudget({
  objective,
  windowDays = 30,
  usedBeforeToday,
  usedToday,
  burnRates = [],
  service,
  title = "Error budget",
  action,
  headingLevel = 2,
  locale = "en-US",
  className = "",
  ...rest
}: ErrorBudgetProps) {
  const budgetSeconds = (1 - objective) * windowDays * 86_400;
  const used = usedBeforeToday + usedToday;
  const left = 1 - used;
  const health: { tone: BadgeTone; text: string } =
    left <= 0 ? { tone: "danger", text: "Spent" } : left < 0.25 ? { tone: "warning", text: "Running low" } : { tone: "success", text: "Healthy" };
  // Bar widths stay inside the track when the budget is overspent.
  const scale = Math.max(1, used);
  const before = (usedBeforeToday / scale) * 100;
  const todayWidth = (usedToday / scale) * 100;
  const objectiveText = `${(objective * 100).toLocaleString(locale, { maximumFractionDigits: 3 })}%`;

  return (
    <Panel {...rest}
      title={title}
      description={service}
      level={headingLevel}
      className={className}
      action={
        <>
          <Badge variant="outline" size="sm">{`${objectiveText} · ${windowDays} days`}</Badge>
          {action}
        </>
      }
    >
      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <p className="flex items-baseline gap-2">
          <span className="text-display-sm font-medium leading-9 tracking-[-0.02em] tabular-nums text-ink">{percent(Math.max(0, left), 0, locale)}</span>
          <span className="text-label leading-5 text-ink-muted">left</span>
        </p>
        <div className="flex items-center gap-2 pb-1">
          <span className="text-label leading-5 tabular-nums text-ink-muted">
            {left > 0 ? `${duration(left * budgetSeconds)} of ${duration(budgetSeconds)}` : `Over by ${duration(-left * budgetSeconds)}`}
          </span>
          <Badge tone={health.tone} size="sm">
            {health.text}
          </Badge>
        </div>
      </div>

      <div
        role="img"
        aria-label={`${percent(usedBeforeToday, 0, locale)} used before today, ${percent(usedToday, 0, locale)} used today, ${percent(Math.max(0, left), 0, locale)} left`}
        className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-rail"
      >
        <div className="h-full bg-ink-muted" style={{ width: `${before}%` }} />
        {todayWidth > 0 && <div className={`h-full bg-signal ${before > 0 ? "border-s-2 border-panel" : ""}`} style={{ width: `${todayWidth}%` }} />}
      </div>
      <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-caption leading-4 text-ink-muted">
        <li className="inline-flex items-center gap-1.5">
          <span aria-hidden className="size-2 rounded-full bg-ink-muted" />
          {`Before today ${percent(usedBeforeToday, 0, locale)} · ${duration(usedBeforeToday * budgetSeconds)}`}
        </li>
        <li className="inline-flex items-center gap-1.5">
          <span aria-hidden className="size-2 rounded-full bg-signal" />
          {`Today ${percent(usedToday, 0, locale)} · ${duration(usedToday * budgetSeconds)}`}
        </li>
      </ul>

      {burnRates.length > 0 && (
        <table className="mt-5 w-full border-t border-line-faint text-label leading-5">
          <caption className="pt-4 pb-1 text-start text-label font-medium text-ink">Burn rate</caption>
          <thead className="sr-only">
            <tr>
              <th scope="col">Window</th>
              <th scope="col">Rate</th>
              <th scope="col">Pages at</th>
              <th scope="col">State</th>
            </tr>
          </thead>
          <tbody>
            {burnRates.map((burn) => {
              const state = burnState(burn.rate, burn.threshold);
              return (
                <tr key={burn.window}>
                  <th scope="row" className="py-1.5 pe-3 text-start font-normal text-ink-muted">
                    {burn.window}
                  </th>
                  <td className="py-1.5 pe-3 text-end font-medium tabular-nums text-ink">{times(burn.rate, locale)}</td>
                  <td className="py-1.5 pe-3 text-end tabular-nums text-ink-faint">
                    <span className="hidden @xs:inline">pages at </span>
                    {times(burn.threshold, locale)}
                  </td>
                  <td className="py-1.5 text-end">
                    <Badge tone={state.tone} size="sm" dot>
                      {state.text}
                    </Badge>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </Panel>
  );
}
