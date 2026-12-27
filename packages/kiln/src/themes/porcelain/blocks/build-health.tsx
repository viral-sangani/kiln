"use client";

/*
 * Kiln blocks · Build health. Original Kiln work (not ported).
 * How often CI goes green on the first try: a week of daily columns against a target line, with the
 * re-runs and the median run time underneath.
 */

import type { ReactNode, ComponentProps } from "react";
import { fillLabel } from "../../../core/controls.js";
import { Badge } from "../components/feedback/badge.js";
import { Delta, Panel, duration, percent, type HeadingLevel, type PanelStateProps } from "./parts.js";

export interface BuildDay {
  /** Short day name, e.g. "Mon". */
  label: string;
  /** Share of runs that passed on the first try, 0 to 1. */
  rate: number;
  /** Runs that day. Weights the week's rate when given. */
  runs?: number;
}

/** Every word the card writes itself, for translation. */
export interface BuildHealthLabels {
  /** Under the week's rate: "green on the first try this week". */
  rateCaption: string;
  /** The badge when the week meets the target: "On target ({target})". */
  onTarget: string;
  /** The badge when it falls short: "{points} pts under {target}". */
  underTarget: string;
  /** Names the columns: "First-try green rate by day". */
  byDay: string;
  /** What screen readers hear for a column: "Mon: 92%, under target, 38 runs". `runs` is undefined when not given. */
  day: (day: string, rate: string, under: boolean, runs: number | undefined) => string;
  /** A column's tooltip: "{day}: {rate}". */
  dayTitle: string;
  /** The first figure underneath: "Re-runs". */
  reruns: string;
  /** The second figure underneath: "Median run time". */
  medianRunTime: string;
  /** After each figure's change: "vs last week". */
  versusLastWeek: string;
  /** Writes a run time: 402 → "6m 42s". */
  duration: (seconds: number) => string;
}

const DEFAULT_LABELS: BuildHealthLabels = {
  rateCaption: "green on the first try this week",
  onTarget: "On target ({target})",
  underTarget: "{points} pts under {target}",
  byDay: "First-try green rate by day",
  day: (day, rate, under, runs) => `${day}: ${rate}${under ? ", under target" : ""}${runs !== undefined ? `, ${runs} runs` : ""}`,
  dayTitle: "{day}: {rate}",
  reruns: "Re-runs",
  medianRunTime: "Median run time",
  versusLastWeek: "vs last week",
  duration,
};

export interface BuildHealthProps extends Omit<ComponentProps<"section">, "action" | "target" | "title">, PanelStateProps {
  /** Oldest first, usually seven. */
  days: BuildDay[];
  /** The goal for the first-try rate, 0 to 1. Drawn as a dashed line. */
  target: number;
  /** Runs started again by hand this week. */
  reruns: number;
  /** Change in re-runs against last week in percent. Fewer is better. */
  rerunsDelta?: number;
  /** Median run time this week, in seconds. */
  medianSeconds: number;
  /** Change in median run time against last week in percent. Shorter is better. */
  medianDelta?: number;
  /** The branch or pipeline, shown under the title, e.g. "main". */
  scope?: ReactNode;
  title?: ReactNode;
  action?: ReactNode;
  headingLevel?: HeadingLevel;
  /** BCP 47 locale for the numbers it writes, e.g. "de-DE" (default "en-US"). */
  locale?: string;
  /** Replaces the words the card writes itself, e.g. `{ reruns: "Wiederholungen" }`. */
  labels?: Partial<BuildHealthLabels>;
}

export function BuildHealth({
  days,
  target,
  reruns,
  rerunsDelta,
  medianSeconds,
  medianDelta,
  scope,
  title = "Build health",
  action,
  headingLevel = 2,
  locale = "en-US",
  labels,
  className = "",
  ...rest
}: BuildHealthProps) {
  const t = { ...DEFAULT_LABELS, ...labels };
  const weighted = days.every((day) => day.runs !== undefined);
  const runs = days.reduce((total, day) => total + (day.runs ?? 0), 0);
  const week = weighted && runs > 0 ? days.reduce((total, day) => total + day.rate * (day.runs ?? 0), 0) / runs : days.reduce((t, d) => t + d.rate, 0) / Math.max(1, days.length);
  // From the rounded figures on screen, so "88%" next to a 90% target reads "2 pts under", not "1.9".
  const gap = Math.round(week * 100) - Math.round(target * 100);

  return (
    <Panel {...rest} title={title} description={scope} action={action} level={headingLevel} className={className}>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div>
          <p className="text-display-sm font-medium leading-9 tracking-[-0.02em] tabular-nums text-ink">{percent(week, 0, locale)}</p>
          <p className="text-label leading-5 text-ink-muted">{t.rateCaption}</p>
        </div>
        <Badge tone={gap >= 0 ? "success" : "warning"} size="sm" className="mb-1">
          {gap >= 0
            ? fillLabel(t.onTarget, { target: percent(target, 0, locale) })
            : fillLabel(t.underTarget, { points: Math.abs(gap).toLocaleString(locale), target: percent(target, 0, locale) })}
        </Badge>
      </div>

      <div className="relative mt-5 pe-10">
        <ul aria-label={t.byDay} className="flex h-32 items-end gap-1.5 @sm:gap-2.5">
          {days.map((day) => {
            const below = day.rate < target;
            return (
              <li key={day.label} className="flex h-full min-w-0 flex-1 flex-col items-center gap-1.5">
                <span className="sr-only">{t.day(day.label, percent(day.rate, 0, locale), below, day.runs)}</span>
                <div aria-hidden className="relative w-full flex-1">
                  <div
                    title={fillLabel(t.dayTitle, { day: day.label, rate: percent(day.rate, 0, locale) })}
                    className={`absolute inset-x-[12%] bottom-0 rounded-t-mini @sm:inset-x-[18%] ${below ? "bg-caution" : "bg-viz-1"}`}
                    style={{ height: `${Math.max(2, Math.min(1, day.rate) * 100)}%` }}
                  />
                </div>
                <span aria-hidden className="text-caption leading-4 text-ink-faint">
                  {day.label}
                </span>
              </li>
            );
          })}
        </ul>
        {/* The target line runs over the columns (above the 22 px day labels) into the right gutter, where its label sits clear of the bars. */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 bottom-[22px]">
          <div className="absolute inset-x-0 border-t border-dashed border-ink-faint" style={{ bottom: `${target * 100}%` }}>
            <span className="absolute -top-2 end-0 bg-panel ps-1 text-caption leading-4 tabular-nums text-ink-muted">{percent(target, 0, locale)}</span>
          </div>
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-line-faint pt-4">
        <div className="min-w-0">
          <dt className="text-label leading-5 text-ink-muted">{t.reruns}</dt>
          <dd className="text-title-sm font-medium leading-7 tabular-nums text-ink">{reruns.toLocaleString(locale)}</dd>
          {rerunsDelta !== undefined && (
            <dd>
              <Delta locale={locale} value={rerunsDelta} goodDirection="down" comparison={t.versusLastWeek} />
            </dd>
          )}
        </div>
        <div className="min-w-0">
          <dt className="text-label leading-5 text-ink-muted">{t.medianRunTime}</dt>
          <dd className="text-title-sm font-medium leading-7 tabular-nums text-ink">{t.duration(medianSeconds)}</dd>
          {medianDelta !== undefined && (
            <dd>
              <Delta locale={locale} value={medianDelta} goodDirection="down" comparison={t.versusLastWeek} />
            </dd>
          )}
        </div>
      </dl>
    </Panel>
  );
}
