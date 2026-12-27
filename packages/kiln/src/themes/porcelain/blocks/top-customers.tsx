"use client";

/*
 * Kiln blocks · Top customers. Original Kiln work (not ported).
 * Three figures (customers, repeat rate, average order) over a ranked list of the customers who spent
 * the most, each with a bar for their share of the top spend.
 */

import type { ReactNode, ComponentProps } from "react";
import { Avatar } from "../components/data-display/avatar.js";
import { Delta, Panel, money, percent, type HeadingLevel, type PanelStateProps } from "./parts.js";

export interface TopCustomer {
  id: string;
  name: string;
  /** Photo URL; the initial shows without one. */
  src?: string;
  /** Orders in the period. */
  orders: number;
  /** Spend in the period, in `currency`. */
  spend: number;
}

export interface TopCustomersProps extends Omit<ComponentProps<"section">, "action" | "title">, PanelStateProps {
  /** Customers who ordered in the period. */
  customers: number;
  /** Change against the last period in percent, e.g. 8.2. */
  customersDelta?: number;
  /** Share of customers who ordered more than once, 0 to 1. */
  repeatRate: number;
  /** Change in points, e.g. 2.4 for +2.4 pts. */
  repeatRateDelta?: number;
  /** Average order value, in `currency`. */
  averageOrder: number;
  /** Change against the last period in percent. */
  averageOrderDelta?: number;
  /** Ranked by spend for you, highest first. */
  top: TopCustomer[];
  /** How many top customers to list (5). */
  limit?: number;
  currency?: string;
  locale?: string;
  title?: ReactNode;
  /** Muted line under the title, e.g. "Last 30 days, vs the 30 before". */
  description?: ReactNode;
  action?: ReactNode;
  headingLevel?: HeadingLevel;
}

export function TopCustomers({
  customers,
  customersDelta,
  repeatRate,
  repeatRateDelta,
  averageOrder,
  averageOrderDelta,
  top,
  limit = 5,
  currency = "USD",
  locale = "en-US",
  title = "Customers",
  description,
  action,
  headingLevel = 2,
  className = "",
  ...rest
}: TopCustomersProps) {
  const ranked = [...top].sort((a, b) => b.spend - a.spend).slice(0, limit);
  const highest = ranked[0]?.spend || 1;
  const SubHeading = `h${Math.min(headingLevel + 1, 6) as 3 | 4 | 5}` as const;

  const figures = [
    { label: "Customers", value: customers.toLocaleString(locale), change: customersDelta !== undefined && <Delta value={customersDelta} /> },
    { label: "Repeat rate", value: percent(repeatRate, 0, locale), change: repeatRateDelta !== undefined && <Delta value={repeatRateDelta} unit=" pts" /> },
    { label: "Avg. order", value: money(averageOrder, currency, locale, 2), change: averageOrderDelta !== undefined && <Delta value={averageOrderDelta} /> },
  ];

  return (
    <Panel {...rest} title={title} description={description} action={action} level={headingLevel} className={className}>
      <dl className="mt-4 grid grid-cols-3 gap-3">
        {figures.map((figure) => (
          <div key={figure.label} className="min-w-0">
            <dt className="truncate text-label leading-5 text-ink-muted">{figure.label}</dt>
            <dd className="mt-0.5 truncate text-title-sm font-medium leading-7 tracking-[-0.01em] tabular-nums text-ink @sm:text-title">{figure.value}</dd>
            {figure.change && <dd className="truncate">{figure.change}</dd>}
          </div>
        ))}
      </dl>

      <div className="mt-5 border-t border-line-faint pt-4">
        <div className="flex items-baseline justify-between gap-3 pb-2">
          <SubHeading className="text-label font-medium leading-5 text-ink">Top customers by spend</SubHeading>
          <span aria-hidden className="text-caption leading-4 text-ink-faint">
            Spend
          </span>
        </div>
        <ol className="flex flex-col">
          {ranked.map((customer, index) => (
            <li key={customer.id} className="flex items-center gap-3 py-2">
              <span aria-hidden className="w-4 shrink-0 text-end text-caption tabular-nums text-ink-faint">
                {index + 1}
              </span>
              <Avatar name={customer.name} src={customer.src} size="xs" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="min-w-0 truncate text-label font-medium leading-5 text-ink">
                    <span className="sr-only">{`Rank ${index + 1}: `}</span>
                    {customer.name}
                    <span className="font-normal text-ink-muted">{` · ${customer.orders.toLocaleString(locale)} ${customer.orders === 1 ? "order" : "orders"}`}</span>
                  </p>
                  <p className="shrink-0 text-label font-medium leading-5 tabular-nums text-ink">{money(customer.spend, currency, locale)}</p>
                </div>
                <div aria-hidden className="mt-1.5 h-1 overflow-hidden rounded-full bg-rail">
                  <div className="h-full rounded-full bg-viz-1" style={{ width: `${Math.max(2, (customer.spend / highest) * 100)}%` }} />
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </Panel>
  );
}
