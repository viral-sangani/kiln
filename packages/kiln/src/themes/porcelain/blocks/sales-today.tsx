"use client";

/*
 * Kiln blocks · Sales today. Original Kiln work (not ported).
 * The running total for today and its change against the same point yesterday, over an hourly chart:
 * today's bars sit inside yesterday's wider, lighter ones, so each hour reads as a comparison.
 */

import { useState, type ReactNode } from "react";
import { Badge } from "../components/feedback/badge.js";
import { Delta, Panel, money, sum, type HeadingLevel } from "./parts.js";

export interface SalesTodayProps {
  /** Sales per hour today, from midnight. The last value is the hour in progress. */
  today: number[];
  /** Sales for each of yesterday's 24 hours. */
  yesterday: number[];
  /** Orders so far today, shown under the total. */
  orders?: number;
  currency?: string;
  locale?: string;
  /** Shows a Live badge (default true). */
  live?: boolean;
  title?: ReactNode;
  action?: ReactNode;
  headingLevel?: HeadingLevel;
  className?: string;
}

const SLOT = 10;
const H = 80;

export function SalesToday({
  today,
  yesterday,
  orders,
  currency = "USD",
  locale = "en-US",
  live = true,
  title = "Sales today",
  action,
  headingLevel = 2,
  className = "",
}: SalesTodayProps) {
  const [hover, setHover] = useState<number | null>(null);
  const hours = Math.max(24, yesterday.length);
  const now = Math.max(0, today.length - 1);
  const total = sum(today);
  const yesterdaySoFar = sum(yesterday.slice(0, today.length));
  const change = yesterdaySoFar > 0 ? (total / yesterdaySoFar - 1) * 100 : undefined;
  const top = Math.max(1, ...today, ...yesterday) * 1.08;
  const y = (v: number) => H - (Math.max(0, v) / top) * (H - 2);
  const hourName = (i: number) => new Date(2000, 0, 1, i % 24).toLocaleTimeString(locale, { hour: "numeric" });
  const fmt = (v: number) => money(v, currency, locale);
  const shown = hover ?? now;

  return (
    <Panel
      title={title}
      level={headingLevel}
      className={className}
      action={
        <>
          {live && (
            <Badge tone="success" dot size="sm">
              Live
            </Badge>
          )}
          {action}
        </>
      }
    >
      <div className="mt-3 flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <div>
          <p className="text-display-sm font-medium leading-9 tracking-[-0.02em] tabular-nums text-ink">{fmt(total)}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-label leading-5 text-ink-muted">
            {change !== undefined && <Delta value={change} comparison="vs this time yesterday" />}
            {orders !== undefined && <span className="tabular-nums">{`${orders.toLocaleString(locale)} orders`}</span>}
          </p>
        </div>
        <p aria-hidden className="text-label leading-5 tabular-nums text-ink-muted">
          <span className="font-medium text-ink">{hourName(shown)}</span>
          {` · ${shown <= now ? fmt(today[shown] ?? 0) : "not yet"} · yesterday ${fmt(yesterday[shown] ?? 0)}`}
        </p>
      </div>

      <figure className="mt-4">
        <svg
          viewBox={`0 0 ${hours * SLOT} ${H}`}
          preserveAspectRatio="none"
          role="img"
          aria-label={`Hourly sales today against yesterday. ${fmt(total)} so far.`}
          className="block h-28 w-full"
          onMouseLeave={() => setHover(null)}
        >
          {Array.from({ length: hours }, (_, i) => {
            const past = yesterday[i] ?? 0;
            const current = today[i];
            return (
              <g key={i} onMouseEnter={() => setHover(i)}>
                <rect x={i * SLOT} y={0} width={SLOT} height={H} fill="transparent" />
                <rect x={i * SLOT + 1} y={y(past)} width={SLOT - 2} height={H - y(past)} rx={1.5} fill="var(--kiln-rail-strong)" />
                {current !== undefined && (
                  <rect
                    x={i * SLOT + 3}
                    y={y(current)}
                    width={SLOT - 6}
                    height={H - y(current)}
                    rx={1}
                    fill="var(--kiln-viz-1)"
                    opacity={i === now ? 0.55 : hover === null || hover === i ? 1 : 0.7}
                  />
                )}
              </g>
            );
          })}
          <line x1={0} x2={hours * SLOT} y1={H - 0.5} y2={H - 0.5} stroke="var(--kiln-line)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
        </svg>
        <div aria-hidden className="mt-1.5 flex justify-between text-caption leading-4 text-ink-faint">
          {[0, 6, 12, 18].map((i) => (
            <span key={i}>{hourName(i)}</span>
          ))}
          <span>{hourName(23)}</span>
        </div>
        <figcaption className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-caption leading-4 text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="size-2 rounded-mini bg-viz-1" />
            Today
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="size-2 rounded-mini bg-rail-strong" />
            {`Yesterday, ${fmt(sum(yesterday))} in all`}
          </span>
        </figcaption>
      </figure>

      <table className="sr-only">
        <caption>Sales by hour</caption>
        <thead>
          <tr>
            <th scope="col">Hour</th>
            <th scope="col">Today</th>
            <th scope="col">Yesterday</th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: today.length }, (_, i) => (
            <tr key={i}>
              <th scope="row">{i === now ? `${hourName(i)} (in progress)` : hourName(i)}</th>
              <td>{fmt(today[i] ?? 0)}</td>
              <td>{fmt(yesterday[i] ?? 0)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}
