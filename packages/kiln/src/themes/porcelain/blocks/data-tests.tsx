"use client";

/*
 * Kiln blocks · Data tests. Original Kiln work (not ported).
 * Last night's data quality run: how many tests failed out of how many ran, then each failing test
 * with the model it checks and the number of rows that broke it.
 */

import { useState, type ReactNode, type ComponentProps } from "react";
import { ChevronRight, CircleCheck, CircleX, TriangleAlert } from "lucide-react";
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
  className = "",
  ...rest
}: DataTestsProps) {
  const [showAll, setShowAll] = useState(false);
  const errors = failing.filter((test) => (test.severity ?? "error") === "error");
  const warnings = failing.filter((test) => test.severity === "warn");
  const passed = Math.max(0, total - failing.length);
  const sorted = [...errors.sort((a, b) => b.rows - a.rows), ...warnings.sort((a, b) => b.rows - a.rows)];
  const rows = showAll ? sorted : sorted.slice(0, visible);
  const share = (count: number) => (total ? (count / total) * 100 : 0);
  const took = durationSeconds !== undefined ? duration(durationSeconds) : null;
  const description = ranAt && took ? <>{ranAt}{` · took ${took}`}</> : ranAt ?? (took ? `Took ${took}` : undefined);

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
          {`failed of ${total.toLocaleString(locale)}`}
          {warnings.length > 0 && `, ${warnings.length.toLocaleString(locale)} warned`}
        </p>
      </div>

      <div
        role="img"
        aria-label={`${passed} passed, ${warnings.length} warned, ${errors.length} failed`}
        className="mt-3 flex h-2 gap-0.5 overflow-hidden rounded-full"
      >
        {passed > 0 && <div className="h-full bg-positive" style={{ flexGrow: share(passed) }} />}
        {warnings.length > 0 && <div className="h-full min-w-1 bg-caution" style={{ flexGrow: share(warnings.length) }} />}
        {errors.length > 0 && <div className="h-full min-w-1 bg-critical" style={{ flexGrow: share(errors.length) }} />}
      </div>

      {sorted.length === 0 ? (
        <p className="mt-5 flex items-center gap-2 border-t border-line-faint pt-4 text-label leading-5 text-ink">
          <CircleCheck aria-hidden size={16} strokeWidth={1.5} className="text-positive-ink" />
          {`All ${total.toLocaleString(locale)} tests passed.`}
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
                    <span className="block truncate font-mono text-label leading-5 text-ink">{test.name}</span>
                    <span className="block truncate text-caption leading-4 text-ink-muted">
                      <span className="sr-only">{warn ? "Warning. " : "Failed. "}</span>
                      {`on ${test.model}`}
                    </span>
                  </span>
                  <span className="shrink-0 text-end">
                    <span className={`block text-label font-medium leading-5 tabular-nums ${warn ? "text-caution-ink" : "text-critical-ink"}`}>
                      {test.rows.toLocaleString(locale)}
                    </span>
                    <span className="block text-caption leading-4 text-ink-faint">{test.rows === 1 ? "row" : "rows"}</span>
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
              {showAll ? "Show fewer" : `Show all ${sorted.length}`}
            </button>
          )}
        </div>
      )}
      {errors.length === 0 && warnings.length > 0 && (
        <Badge tone="warning" size="sm" className="mt-3">
          Passed with warnings
        </Badge>
      )}
    </Panel>
  );
}
