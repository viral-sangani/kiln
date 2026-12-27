"use client";

/*
 * Kiln blocks · Prompt cache. Original Kiln work (not ported).
 * What prompt caching saved this month: the net amount after the cost of writing to the cache, how
 * many requests and input tokens it served, and the reads and writes behind those numbers.
 */

import type { ReactNode, ComponentProps } from "react";
import { fillLabel } from "../../../core/controls.js";
import { Progress } from "../components/feedback/progress.js";
import { Delta, Panel, Sparkline, compact, money, percent, type HeadingLevel, type PanelStateProps } from "./parts.js";

/** Every word the card writes itself, for translation. */
export interface PromptCacheLabels {
  /** Over the main figure: "Net savings". */
  netSavings: string;
  /** The first bar: "Requests that hit the cache". */
  requestsHit: string;
  /** The second bar: "Input tokens read from cache". */
  tokensRead: string;
  /** Each bar's value: "{share} · {cached} of {total}". */
  share: string;
  /** The first row underneath: "Cache reads". */
  cacheReads: string;
  /** The second row underneath: "Cache writes". */
  cacheWrites: string;
  /** A row's tokens: "{count} tokens". */
  tokens: string;
  /** What reads saved: "{amount} saved". */
  saved: string;
  /** What writes cost: "{amount} extra". */
  extra: string;
}

const DEFAULT_LABELS: PromptCacheLabels = {
  netSavings: "Net savings",
  requestsHit: "Requests that hit the cache",
  tokensRead: "Input tokens read from cache",
  share: "{share} · {cached} of {total}",
  cacheReads: "Cache reads",
  cacheWrites: "Cache writes",
  tokens: "{count} tokens",
  saved: "{amount} saved",
  extra: "{amount} extra",
};

export interface PromptCacheProps extends Omit<ComponentProps<"section">, "action" | "title">, PanelStateProps {
  /** Saved by reading prompts from the cache instead of sending them in full, in `currency`. */
  savedOnReads: number;
  /** The extra spent writing prompts into the cache, in `currency`. */
  writeCost: number;
  /** Requests in the period, and how many read from the cache. */
  requests: { total: number; cached: number };
  /** Input tokens in the period, how many came from the cache, and how many were written to it. */
  inputTokens: { total: number; cached: number; written: number };
  /** Last period's net savings, for the change. */
  previousNet?: number;
  /** Muted text after the change, e.g. "vs November". */
  comparison?: string;
  /** Net savings per day, for the trend line. */
  daily?: number[];
  /** e.g. "December". */
  period?: ReactNode;
  currency?: string;
  locale?: string;
  title?: ReactNode;
  action?: ReactNode;
  headingLevel?: HeadingLevel;
  /** Replaces the words the card writes itself, e.g. `{ netSavings: "Netto gespart" }`. */
  labels?: Partial<PromptCacheLabels>;
}

export function PromptCache({
  savedOnReads,
  writeCost,
  requests,
  inputTokens,
  previousNet,
  comparison = "vs last month",
  daily,
  period,
  currency = "USD",
  locale = "en-US",
  title = "Prompt cache",
  action,
  headingLevel = 2,
  labels,
  className = "",
  ...rest
}: PromptCacheProps) {
  const t = { ...DEFAULT_LABELS, ...labels };
  const net = savedOnReads - writeCost;
  const change = previousNet ? ((net - previousNet) / Math.abs(previousNet)) * 100 : undefined;
  const requestShare = requests.total ? requests.cached / requests.total : 0;
  const tokenShare = inputTokens.total ? inputTokens.cached / inputTokens.total : 0;
  const fmt = (v: number) => money(v, currency, locale, 2);

  return (
    <Panel {...rest} title={title} description={period} action={action} level={headingLevel} className={className}>
      <div className="mt-3 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-label leading-5 text-ink-muted">{t.netSavings}</p>
          <p className="text-display-sm font-medium leading-9 tracking-[-0.02em] tabular-nums text-ink">{fmt(net)}</p>
          {change !== undefined && <Delta locale={locale} className="mt-0.5" value={change} comparison={comparison} />}
        </div>
        {daily && daily.length > 1 && <Sparkline values={daily} width={112} height={40} className="mb-1 hidden shrink-0 @xs:block" />}
      </div>

      <div className="mt-5 flex flex-col gap-4">
        <Progress
          value={requestShare * 100}
          label={t.requestsHit}
          valueText={fillLabel(t.share, { share: percent(requestShare, 0, locale), cached: compact(requests.cached, locale), total: compact(requests.total, locale) })}
          tone="accent"
        />
        <Progress
          value={tokenShare * 100}
          label={t.tokensRead}
          valueText={fillLabel(t.share, { share: percent(tokenShare, 0, locale), cached: compact(inputTokens.cached, locale), total: compact(inputTokens.total, locale) })}
        />
      </div>

      <dl className="mt-5 grid grid-cols-[1fr_auto_auto] gap-x-4 gap-y-2 border-t border-line-faint pt-4 text-label leading-5">
        <dt className="text-ink-muted">{t.cacheReads}</dt>
        <dd className="text-end tabular-nums text-ink-muted">{fillLabel(t.tokens, { count: compact(inputTokens.cached, locale) })}</dd>
        <dd className="text-end font-medium tabular-nums text-positive-ink">{fillLabel(t.saved, { amount: fmt(savedOnReads) })}</dd>
        <dt className="text-ink-muted">{t.cacheWrites}</dt>
        <dd className="text-end tabular-nums text-ink-muted">{fillLabel(t.tokens, { count: compact(inputTokens.written, locale) })}</dd>
        <dd className="text-end font-medium tabular-nums text-ink">{fillLabel(t.extra, { amount: fmt(writeCost) })}</dd>
      </dl>
    </Panel>
  );
}
