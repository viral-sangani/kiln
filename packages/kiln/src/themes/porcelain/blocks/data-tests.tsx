"use client";

/*
 * Kiln blocks · Data tests. Original Kiln work (not ported).
 * Last night's data quality run: how many tests failed out of how many ran, then each failing test
 * with the model it checks and the number of rows that broke it.
 */

import { useState, type ReactNode, type ComponentProps } from "react";
import { ChevronRight, CircleCheck, CircleX, TriangleAlert } from "lucide-react";
import { fillLabel } from "../../../core/controls.js";
import { Badge } from "../components/feedback/badge.js";
import { Panel, duration, type HeadingLevel, type PanelStateProps } from "./parts.js";

export interface FailingTest {
  id: string;
  /** The test, e.g. "not_null_orders_customer_id". Set in the mono face. */
  name: string;
  /** The model or table it checks. */
  model: string;
  /** Rows that failed the test. */
  rows: number;
  /** "error" fails the run; "warn" only flags it. Default "error". */
  severity?: "error" | "warn";
  /** Makes the row a link, e.g. to the failing rows. */
  href?: string;
}

/** Every word the card writes itself, for translation. */
export interface DataTestsLabels {
  /** After `ranAt` in the description: " · took {duration}". */
  tookAfter: string;
  /** The description without `ranAt`: "Took {duration}". */
  took: string;
  /** After the count of failures: "failed of {total}". */
  failedOf: string;
  /** After that, when some only warned: ", {count} warned". */
  warned: string;
  /** Names the bar: "{passed} passed, {warned} warned, {failed} failed". */
  bar: string;
  /** In place of the list when nothing failed: "All {total} tests passed.". */
  allPassed: string;
  /** Read before a warning's model: "Warning.". */
  warning: string;
  /** Read before a failure's model: "Failed.". */
  failed: string;
  /** The model a test checks: "on {model}". */
  on: string;
  /** Under a test's count: "row" or "rows". */
  rows: (count: number) => string;
  /** Folds the list back: "Show fewer". */
  showFewer: string;
  /** Opens the whole list: "Show all {count}". */
  showAll: string;
  /** The badge when only warnings remain: "Passed with warnings". */
  passedWithWarnings: string;
  /** Writes the run's length: 402 → "6m 42s". */
  duration: (seconds: number) => string;
}

const DEFAULT_LABELS: DataTestsLabels = {
  tookAfter: " · took {duration}",
  took: "Took {duration}",
  failedOf: "failed of {total}",
  warned: ", {count} warned",
  bar: "{passed} passed, {warned} warned, {failed} failed",
  allPassed: "All {total} tests passed.",
  warning: "Warning.",
  failed: "Failed.",
  on: "on {model}",
  rows: (count) => (count === 1 ? "row" : "rows"),
  showFewer: "Show fewer",
  showAll: "Show all {count}",
  passedWithWarnings: "Passed with warnings",
  duration,
};

export interface DataTestsProps extends Omit<ComponentProps<"section">, "action" | "title">, PanelStateProps {
  /** Tests that ran. */
  total: number;
  /** Tests that did not pass. Errors are listed first, then by failed rows. */
  failing: FailingTest[];
  /** When the run happened, e.g. "Last night, 2:00 AM". */
  ranAt?: ReactNode;
  /** How long the run took, in seconds. */
  durationSeconds?: number;
  /** Rows listed before "Show all" (5). */
  visible?: number;
  title?: ReactNode;
  action?: ReactNode;
  headingLevel?: HeadingLevel;
  /** BCP 47 locale for the numbers it writes, e.g. "de-DE" (default "en-US"). */
  locale?: string;
  /** Replaces the words the card writes itself, e.g. `{ showFewer: "Weniger zeigen" }`. */
  labels?: Partial<DataTestsLabels>;
}

export function DataTests({
  total,
  failing,
  ranAt,
  durationSeconds,
  visible = 5,
  title = "Data tests",
  action,
  headingLevel = 2,
  locale = "en-US",
  labels,
  className = "",
  ...rest
}: DataTestsProps) {
  const t = { ...DEFAULT_LABELS, ...labels };
  const [showAll, setShowAll] = useState(false);
  const errors = failing.filter((test) => (test.severity ?? "error") === "error");
  const warnings = failing.filter((test) => test.severity === "warn");
  const passed = Math.max(0, total - failing.length);
  const sorted = [...errors.sort((a, b) => b.rows - a.rows), ...warnings.sort((a, b) => b.rows - a.rows)];
  const rows = showAll ? sorted : sorted.slice(0, visible);
  const share = (count: number) => (total ? (count / total) * 100 : 0);
  const took = durationSeconds !== undefined ? t.duration(durationSeconds) : null;
  const description = ranAt && took ? <>{ranAt}{fillLabel(t.tookAfter, { duration: took })}</> : ranAt ?? (took ? fillLabel(t.took, { duration: took }) : undefined);

  return (
    <Panel {...rest}
      title={title}
      description={description}
      action={action}
      level={headingLevel}
      className={className}
    >
      <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <p className={`text-display-sm font-medium leading-9 tracking-[-0.02em] tabular-nums ${errors.length ? "text-critical-ink" : "text-ink"}`}>
          {errors.length.toLocaleString(locale)}
        </p>
        <p className="text-label leading-5 text-ink-muted">
          {fillLabel(t.failedOf, { total: total.toLocaleString(locale) })}
          {warnings.length > 0 && fillLabel(t.warned, { count: warnings.length.toLocaleString(locale) })}
        </p>
      </div>

      <div
        role="img"
        aria-label={fillLabel(t.bar, { passed, warned: warnings.length, failed: errors.length })}
        className="mt-3 flex h-2 gap-0.5 overflow-hidden rounded-full"
      >
        {passed > 0 && <div className="h-full bg-positive" style={{ flexGrow: share(passed) }} />}
        {warnings.length > 0 && <div className="h-full min-w-1 bg-caution" style={{ flexGrow: share(warnings.length) }} />}
        {errors.length > 0 && <div className="h-full min-w-1 bg-critical" style={{ flexGrow: share(errors.length) }} />}
      </div>

      {sorted.length === 0 ? (
        <p className="mt-5 flex items-center gap-2 border-t border-line-faint pt-4 text-label leading-5 text-ink">
          <CircleCheck aria-hidden size={16} strokeWidth={1.5} className="text-positive-ink" />
          {fillLabel(t.allPassed, { total: total.toLocaleString(locale) })}
        </p>
      ) : (
        <div className="mt-5 border-t border-line-faint pt-2">
          <ul className="flex flex-col">
            {rows.map((test) => {
              const warn = test.severity === "warn";
              const body = (
                <>
                  {warn ? (
                    <TriangleAlert aria-hidden size={16} strokeWidth={1.5} className="mt-0.5 shrink-0 text-caution-ink" />
                  ) : (
                    <CircleX aria-hidden size={16} strokeWidth={1.5} className="mt-0.5 shrink-0 text-critical-ink" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block font-mono text-label leading-5 text-ink [overflow-wrap:anywhere]">{test.name}</span>
                    <span className="block text-caption leading-4 text-ink-muted [overflow-wrap:anywhere]">
                      <span className="sr-only">{`${warn ? t.warning : t.failed} `}</span>
                      {fillLabel(t.on, { model: test.model })}
                    </span>
                  </span>
                  <span className="shrink-0 text-end">
                    <span className={`block text-label font-medium leading-5 tabular-nums ${warn ? "text-caution-ink" : "text-critical-ink"}`}>
                      {test.rows.toLocaleString(locale)}
                    </span>
                    <span className="block text-caption leading-4 text-ink-faint">{t.rows(test.rows)}</span>
                  </span>
                  {test.href && <ChevronRight aria-hidden size={16} strokeWidth={1.5} className="mt-2 shrink-0 text-ink-faint" />}
                </>
              );
              return (
                <li key={test.id}>
                  {test.href ? (
                    <a
                      href={test.href}
                      className="-mx-2 flex items-start gap-3 rounded-control-sm px-2 py-2 outline-none transition-colors hover:bg-tint/70 focus-visible:ring-2 focus-visible:ring-signal"
                    >
                      {body}
                    </a>
                  ) : (
                    <div className="flex items-start gap-3 py-2">{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
          {sorted.length > visible && (
            <button
              type="button"
              aria-expanded={showAll}
              onClick={() => setShowAll((open) => !open)}
              className="mt-1 inline-flex min-h-6 items-center rounded-control-xs text-label font-medium leading-5 text-ink-muted outline-none transition-colors hover:text-ink focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel"
            >
              {showAll ? t.showFewer : fillLabel(t.showAll, { count: sorted.length })}
            </button>
          )}
        </div>
      )}
      {errors.length === 0 && warnings.length > 0 && (
        <Badge tone="warning" size="sm" className="mt-3">
          {t.passedWithWarnings}
        </Badge>
      )}
    </Panel>
  );
}
