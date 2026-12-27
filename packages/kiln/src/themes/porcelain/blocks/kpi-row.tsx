"use client";

/*
 * Kiln blocks · KPI row. Original Kiln work (not ported).
 * Headline numbers, each with its trend line and its change against the last period. Four across when
 * there is room, two at mid widths, one on a phone; the breakpoints follow the row's own width.
 */

import { useId, type ComponentProps, type ReactNode } from "react";
import { StatCard, type StatCardProps } from "../components/data-display/stat-card.js";
import type { HeadingLevel } from "./parts.js";

/** One headline number: a StatCard's props, with an id. */
export interface KpiRowMetric extends Omit<StatCardProps, "className"> {
  /** Stable key, e.g. "revenue". */
  id: string;
}

export interface KpiRowProps extends Omit<ComponentProps<"section">, "title" | "children"> {
  /** Usually four. Each one is a StatCard. */
  metrics: KpiRowMetric[];
  /** A heading over the row. Without one, pass `aria-label` to name the row. */
  title?: ReactNode;
  /** Muted text next to the title, e.g. "Last 30 days". */
  description?: ReactNode;
  /** On the right of the heading row, e.g. a period picker. */
  action?: ReactNode;
  /** Heading level for the title (default 2). */
  headingLevel?: HeadingLevel;
}

/** A row of headline numbers, each a StatCard with its trend and change. */
export function KpiRow({ metrics, title, description, action, "aria-label": ariaLabel, headingLevel = 2, className = "", ...rest }: KpiRowProps) {
  const headingId = useId();
  const Heading = `h${headingLevel}` as const;
  return (
    <section {...rest} aria-labelledby={title ? headingId : undefined} aria-label={title ? undefined : ariaLabel} className={`@container ${className}`}>
      {(title || action) && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <div className="flex min-w-0 items-baseline gap-2">
            {title && (
              <Heading id={headingId} className="text-body font-medium leading-5 text-ink">
                {title}
              </Heading>
            )}
            {description && <p className="truncate text-label leading-5 text-ink-muted">{description}</p>}
          </div>
          {action}
        </div>
      )}
      <div className="grid grid-cols-1 gap-3 @lg:grid-cols-2 @4xl:grid-cols-4">
        {metrics.map(({ id, ...metric }) => (
          <StatCard key={id} {...metric} />
        ))}
      </div>
    </section>
  );
}
