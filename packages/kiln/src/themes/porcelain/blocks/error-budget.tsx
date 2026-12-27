"use client";

/*
 * Kiln blocks · Error budget. Original Kiln work (not ported).
 * A service level objective's budget over its window: how much is left, how much went before today and
 * how much today, and how fast it is burning over a few look-back windows.
 */

import type { ReactNode, ComponentProps } from "react";
import { fillLabel } from "../../../core/controls.js";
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

/** Every word the card writes itself, for translation. */
export interface ErrorBudgetLabels {
  /** The badge on the objective: "{objective} · {days} days". */
  objective: string;
  /** After the share left: "left". */
  left: string;
  /** The time left: "{left} of {budget}". */
  timeLeft: string;
  /** The time over when the budget is spent: "Over by {time}". */
  over: string;
  /** The state when nothing is left: "Spent". */
  spent: string;
  /** The state under a quarter left: "Running low". */
  runningLow: string;
  /** The state otherwise: "Healthy". */
  healthy: string;
  /** Names the bar: "{before} used before today, {today} used today, {left} left". */
  bar: string;
  /** The bar's first key: "Before today {share} · {time}". */
  beforeToday: string;
  /** The bar's second key: "Today {share} · {time}". */
  today: string;
  /** The table's caption: "Burn rate". */
  burnRate: string;
  /** The table's hidden column names: "Window", "Rate", "Pages at" and "State". */
  window: string;
  rate: string;
  pagesAt: string;
  state: string;
  /** The threshold cell; the words around `{rate}` hide in a narrow card: "pages at {rate}". */
  pagesAtRate: string;
  /** A window that pages someone: "Paging". */
  paging: string;
  /** A window burning faster than the budget allows: "Fast". */
  fast: string;
  /** A window within budget: "Normal". */
  normal: string;
  /** Writes a length of time: 402 → "6m 42s". */
  duration: (seconds: number) => string;
}

const DEFAULT_LABELS: ErrorBudgetLabels = {
  objective: "{objective} · {days} days",
  left: "left",
  timeLeft: "{left} of {budget}",
  over: "Over by {time}",
  spent: "Spent",
  runningLow: "Running low",
  healthy: "Healthy",
  bar: "{before} used before today, {today} used today, {left} left",
  beforeToday: "Before today {share} · {time}",
  today: "Today {share} · {time}",
  burnRate: "Burn rate",
  window: "Window",
  rate: "Rate",
  pagesAt: "Pages at",
  state: "State",
  pagesAtRate: "pages at {rate}",
  paging: "Paging",
  fast: "Fast",
  normal: "Normal",
  duration,
};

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
  /** Replaces the words the card writes itself, e.g. `{ left: "übrig" }`. */
  labels?: Partial<ErrorBudgetLabels>;
}

function burnState(rate: number, threshold: number, t: ErrorBudgetLabels): { tone: BadgeTone; text: string } {
  if (rate >= threshold) return { tone: "danger", text: t.paging };
  if (rate > 1) return { tone: "warning", text: t.fast };
  return { tone: "success", text: t.normal };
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
  labels,
  className = "",
  ...rest
}: ErrorBudgetProps) {
  const t = { ...DEFAULT_LABELS, ...labels };
  const duration = t.duration;
  const [pagesAtBefore, pagesAtAfter = ""] = t.pagesAtRate.split("{rate}");
  const budgetSeconds = (1 - objective) * windowDays * 86_400;
  const used = usedBeforeToday + usedToday;
  const left = 1 - used;
  const health: { tone: BadgeTone; text: string } =
    left <= 0 ? { tone: "danger", text: t.spent } : left < 0.25 ? { tone: "warning", text: t.runningLow } : { tone: "success", text: t.healthy };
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
          <Badge variant="outline" size="sm">{fillLabel(t.objective, { objective: objectiveText, days: windowDays })}</Badge>
          {action}
        </>
      }
    >
      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <p className="flex items-baseline gap-2">
          <span className="text-display-sm font-medium leading-9 tracking-[-0.02em] tabular-nums text-ink">{percent(Math.max(0, left), 0, locale)}</span>
          <span className="text-label leading-5 text-ink-muted">{t.left}</span>
        </p>
        <div className="flex items-center gap-2 pb-1">
          <span className="text-label leading-5 tabular-nums text-ink-muted">
            {left > 0
              ? fillLabel(t.timeLeft, { left: duration(left * budgetSeconds), budget: duration(budgetSeconds) })
              : fillLabel(t.over, { time: duration(-left * budgetSeconds) })}
          </span>
          <Badge tone={health.tone} size="sm">
            {health.text}
          </Badge>
        </div>
      </div>

      <div
        role="img"
        aria-label={fillLabel(t.bar, { before: percent(usedBeforeToday, 0, locale), today: percent(usedToday, 0, locale), left: percent(Math.max(0, left), 0, locale) })}
        className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-rail"
      >
        <div className="h-full bg-ink-muted" style={{ width: `${before}%` }} />
        {todayWidth > 0 && <div className={`h-full bg-signal ${before > 0 ? "border-s-2 border-panel" : ""}`} style={{ width: `${todayWidth}%` }} />}
      </div>
      <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-caption leading-4 text-ink-muted">
        <li className="inline-flex items-center gap-1.5">
          <span aria-hidden className="size-2 rounded-full bg-ink-muted" />
          {fillLabel(t.beforeToday, { share: percent(usedBeforeToday, 0, locale), time: duration(usedBeforeToday * budgetSeconds) })}
        </li>
        <li className="inline-flex items-center gap-1.5">
          <span aria-hidden className="size-2 rounded-full bg-signal" />
          {fillLabel(t.today, { share: percent(usedToday, 0, locale), time: duration(usedToday * budgetSeconds) })}
        </li>
      </ul>

      {burnRates.length > 0 && (
        <table className="mt-5 w-full border-t border-line-faint text-label leading-5">
          <caption className="pt-4 pb-1 text-start text-label font-medium text-ink">{t.burnRate}</caption>
          <thead className="sr-only">
            <tr>
              <th scope="col">{t.window}</th>
              <th scope="col">{t.rate}</th>
              <th scope="col">{t.pagesAt}</th>
              <th scope="col">{t.state}</th>
            </tr>
          </thead>
          <tbody>
            {burnRates.map((burn) => {
              const state = burnState(burn.rate, burn.threshold, t);
              return (
                <tr key={burn.window}>
                  <th scope="row" className="py-1.5 pe-3 text-start font-normal text-ink-muted">
                    {burn.window}
                  </th>
                  <td className="py-1.5 pe-3 text-end font-medium tabular-nums text-ink">{times(burn.rate, locale)}</td>
                  <td className="py-1.5 pe-3 text-end tabular-nums text-ink-faint">
                    {pagesAtBefore && <span className="hidden @xs:inline">{pagesAtBefore}</span>}
                    {times(burn.threshold, locale)}
                    {pagesAtAfter && <span className="hidden @xs:inline">{pagesAtAfter}</span>}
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
