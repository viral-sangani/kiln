/*!
 * Kiln · Porcelain · Social overview
 * Ported from Panelo UI (https://github.com/raycanvas-ai/paneloui), components/panelo/blocks/stats/one/overview.tsx @ e619cf0.
 * Copyright (c) 2026 Raycanvas. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: rebuilt on Kiln's Select, Line chart, Tabs, Date picker, Popover, Dropdown menu, Tooltip, Badge,
 * Button, Icon button, Brand mark and Empty state, on Porcelain tokens; every channel, series, breakdown and post comes
 * in as props, and publishing or deleting a post goes to callbacks; channel marks come from Brand mark (your own logos)
 * instead of drawn app logos; the week starts on Sunday or Monday; the export goes to a callback or downloads; the
 * notifications and the avatar moved to the `action` slot; reduced motion stills the bars.
 */
"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Clock, Download, EllipsisVertical, Search } from "lucide-react";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { useControllableState } from "../../../core/state.js";
import { dateFormat } from "../../../core/dates.js";
import { toCsv } from "../../../core/tables.js";
import { addDays, sameDay, startOfDay, useNow } from "../../../core/panelo-blocks.js";
import { downloadText, groupByTime, signedCount, weekDays } from "../../../core/stats-pages.js";
import { Button } from "../components/actions/button.js";
import { IconButton } from "../components/actions/icon-button.js";
import { LineChart } from "../components/charts/line-chart.js";
import { Select } from "../components/choice/select.js";
import { BrandMark } from "../components/data-display/brand-mark.js";
import { DatePicker } from "../components/date-time/date-picker.js";
import { Badge } from "../components/feedback/badge.js";
import { EmptyState } from "../components/feedback/empty-state.js";
import { Tabs } from "../components/navigation/tabs.js";
import { DropdownMenu, type DropdownMenuEntry } from "../components/overlays/dropdown-menu.js";
import { Popover } from "../components/overlays/popover.js";
import { Tooltip } from "../components/overlays/tooltip.js";
import { Input } from "../components/text-entry/input.js";
import { Delta, Panel, compact, money, type HeadingLevel } from "./parts.js";

/* ---------------------------------------------------------------------------------------------- */
/* Types                                                                                          */
/* ---------------------------------------------------------------------------------------------- */

/** A period the header can switch to. Every card follows it. */
export interface SocialOverviewRange {
  /** Keys the per-range data, e.g. "7". */
  id: string;
  /** In the picker, e.g. "Last 7 days". */
  label: string;
  /** After a change, e.g. "vs previous 7 days" (default "vs the period before"). */
  comparison?: string;
}

/** A line of revenue for one channel over one range. */
export interface SocialOverviewSeries {
  /** Labels along the x axis, oldest first, e.g. `["Dec 7", "Dec 8", …]`. */
  categories: string[];
  /** One value per category, e.g. daily revenue in dollars. */
  values: number[];
  /** Change against the period before, in percent, e.g. 12.3. */
  change?: number;
}

/** One row of an audience breakdown, e.g. a country and how many followers live there. */
export interface SocialOverviewBreakdownRow {
  label: string;
  value: number;
}

/** A tab of the audience card, e.g. `{ id: "location", label: "Top locations" }`. */
export interface SocialOverviewBreakdown {
  id: string;
  label: string;
}

/** A social channel and its numbers. */
export interface SocialOverviewChannel {
  /** Stable id that posts refer to, e.g. "youtube". */
  id: string;
  /** Shown on cards and in pickers, e.g. "YouTube". */
  name: string;
  /** The channel's logo; otherwise the Brand mark provider's, or a letter tile. */
  logo?: ReactNode;
  /** What the audience is called, e.g. "Subscribers" (default "Followers"). */
  audienceLabel?: string;
  /** Audience size now, e.g. 684210. */
  audience: number;
  /** Audience gained (or lost, negative) over each range, by range id, e.g. `{ "7": 6148, "30": 24920 }`. */
  growth: Record<string, number>;
  /** Revenue over each range, by range id. */
  revenue?: Record<string, SocialOverviewSeries>;
  /** Audience breakdowns by breakdown id, e.g. `{ location: [{ label: "Brazil", value: 168240 }, …] }`. */
  breakdowns?: Record<string, SocialOverviewBreakdownRow[]>;
}

/** How a post did on one measure, against the account's average. */
export interface SocialOverviewMetric {
  /** e.g. "Accounts reached". */
  label: string;
  /** The post's figure, e.g. 361208. */
  value: number;
  /** Show the sign, for a figure that is a change, e.g. followers gained. */
  signed?: boolean;
  /** The account's average for this measure, in percent, e.g. 35. */
  average: number;
  /** This post against that average, in percent, e.g. 27 or -1.4. */
  change: number;
}

/** The share of a post's views from one kind of device. */
export interface SocialOverviewDevice {
  /** e.g. "Mobile". */
  label: string;
  /** Share of views in percent, e.g. 76. */
  share: number;
  /** Change against the account's average, in percent, e.g. 12.3. */
  change: number;
}

/** A post, published once its time has passed and scheduled before that. */
export interface SocialOverviewPost {
  id: string;
  /** The channel's id. */
  channel: string;
  /** When it goes or went out. */
  at: Date;
  text: string;
  /** A link written after the text, e.g. "trvl.to/k7Rq2". */
  link?: string;
  /** Photos; the card shows three and counts the rest. */
  images?: { src: string; alt?: string }[];
  /** How it did, once published. */
  insights?: { metrics: SocialOverviewMetric[]; devices?: SocialOverviewDevice[] };
}

export interface SocialOverviewProps extends Omit<ComponentProps<"section">, "title" | "children"> {
  /** Every channel, in the order of the cards; the first one fills the charts at first. */
  channels: SocialOverviewChannel[];
  /** The periods in the header's picker (default the last 7, 30 and 90 days, with ids "7", "30" and "90"). */
  ranges?: SocialOverviewRange[];
  /** The chosen range's id. */
  range?: string;
  /** The range at first when uncontrolled (default the first). */
  defaultRange?: string;
  /** Called with the new range's id, e.g. to load its numbers. */
  onRangeChange?: (range: string) => void;
  /** The audience card's tabs (default top locations, age ranges and gender, ids "location", "age", "gender"). */
  breakdowns?: SocialOverviewBreakdown[];
  /** Posts across any weeks; the schedule shows a week at a time. */
  posts?: SocialOverviewPost[];
  /** Adds Publish now to scheduled posts, e.g. `(post) => publish(post.id)`; move the post's `at` to now. */
  onPostPublish?: (post: SocialOverviewPost) => void;
  /** Adds Delete post to the post menu, e.g. `(post) => remove(post.id)`. */
  onPostDelete?: (post: SocialOverviewPost) => void;
  /** Shows Download, which saves each channel's audience, change and revenue for the range as CSV. */
  exportable?: boolean;
  /** Gets the CSV text and the range id instead of a download, e.g. to send it to your server. */
  onExport?: (csv: string, range: string) => void;
  /** The download's file name without ".csv"; the range id is added (default "social-overview"). */
  exportName?: string;
  /** The schedule's first weekday: 0 Sunday or 1 Monday (default). */
  weekStartsOn?: 0 | 1;
  /** Pins "now", e.g. for tests and screenshots. Otherwise the real clock, read after mount and every minute. */
  now?: Date;
  /** Revenue currency, e.g. "EUR" (default "USD"). */
  currency?: string;
  /** Formats numbers, money and dates, e.g. "en-GB" (default "en-US"). */
  locale?: string;
  /** The block's heading, e.g. "Good morning, Noa" (default "Social overview"). */
  title?: ReactNode;
  /** A muted line under the title, e.g. "Here is how your channels did this week". */
  description?: ReactNode;
  /** At the end of the header, after Download, e.g. a notifications bell and the person's avatar. */
  action?: ReactNode;
  /** Level of the title's heading; the cards' headings sit one below (default 2). */
  headingLevel?: HeadingLevel;
  className?: string;
}

const DEFAULT_RANGES: SocialOverviewRange[] = [
  { id: "7", label: "Last 7 days", comparison: "vs previous 7 days" },
  { id: "30", label: "Last 30 days", comparison: "vs previous 30 days" },
  { id: "90", label: "Last 90 days", comparison: "vs previous 90 days" },
];

const DEFAULT_BREAKDOWNS: SocialOverviewBreakdown[] = [
  { id: "location", label: "Top locations" },
  { id: "age", label: "Age ranges" },
  { id: "gender", label: "Gender" },
];

// Before the clock is read after mount, today is unknown; the first render uses a fixed day so the server and the
// first client render match.
const FIRST_RENDER_DAY = new Date(2026, 0, 5, 12);

const live = (post: SocialOverviewPost, now: Date) => +post.at <= +now;

/* ---------------------------------------------------------------------------------------------- */
/* Social overview                                                                                */
/* ---------------------------------------------------------------------------------------------- */

/**
 * A social media page in one block: a card per channel with its audience and change, revenue over time, who the
 * audience is, the week's posting schedule and how the chosen post did. The header's range drives every card; a
 * card's arrow points the charts at its channel; pick a day, then a post, to read its insights; search finds a post
 * in any week. It lays itself out by its own width.
 */
export function SocialOverview({
  channels,
  ranges = DEFAULT_RANGES,
  range: rangeProp,
  defaultRange,
  onRangeChange,
  breakdowns = DEFAULT_BREAKDOWNS,
  posts = [],
  onPostPublish,
  onPostDelete,
  exportable = false,
  onExport,
  exportName = "social-overview",
  weekStartsOn = 1,
  now: nowProp,
  currency = "USD",
  locale = "en-US",
  title = "Social overview",
  description,
  action,
  headingLevel = 2,
  className = "",
  ...rest
}: SocialOverviewProps) {
  const Heading = `h${headingLevel}` as const;
  const sub = Math.min(headingLevel + 1, 4) as HeadingLevel;
  const id = useId();
  const clock = useNow(nowProp, 60_000);
  const now = clock ?? nowProp ?? FIRST_RENDER_DAY;

  const [range, setRange] = useControllableState(rangeProp, () => defaultRange ?? ranges[0]?.id ?? "", onRangeChange);
  const rangeInfo = ranges.find((r) => r.id === range) ?? ranges[0];
  const comparison = rangeInfo?.comparison ?? "vs the period before";

  const first = channels[0]?.id ?? "";
  const [revenueOn, setRevenueOn] = useState(first);
  const [audienceOn, setAudienceOn] = useState(first);
  const channelOf = (cid: string) => channels.find((c) => c.id === cid);

  // The day starts on today once the clock is read, unless someone already picked one.
  const [day, setDayState] = useState(() => startOfDay(nowProp ?? FIRST_RENDER_DAY));
  const dayFollowsClock = useRef(!nowProp);
  useEffect(() => {
    if (dayFollowsClock.current && clock) {
      dayFollowsClock.current = false;
      setDayState(startOfDay(clock));
    }
  }, [clock]);
  const [picked, setPicked] = useState<string | null>(null);
  const setDay = (d: Date, post: string | null = null) => {
    dayFollowsClock.current = false;
    setDayState(startOfDay(d));
    setPicked(post);
  };

  const ofDay = posts.filter((p) => sameDay(p.at, day)).sort((a, b) => +a.at - +b.at);
  const selected = ofDay.find((p) => p.id === picked) ?? ofDay.find((p) => live(p, now)) ?? ofDay[0] ?? null;

  const focusChannel = (cid: string) => {
    setRevenueOn(cid);
    setAudienceOn(cid);
  };

  const publish = (post: SocialOverviewPost) => {
    onPostPublish?.(post);
    // Going out now moves the post to today; the view follows it so it stays selected.
    setDay(now, post.id);
  };

  const exportCsv = () => {
    const label = rangeInfo?.label ?? range;
    const rows = [
      ["Channel", "Audience", `Audience change (${label})`, `Revenue (${label})`],
      ...channels.map((c) => [c.name, String(c.audience), String(c.growth[range] ?? 0), String((c.revenue?.[range]?.values ?? []).reduce((a, b) => a + b, 0))]),
    ];
    const csv = toCsv(rows);
    if (onExport) onExport(csv, range);
    else downloadText(csv, `${exportName}-${range}.csv`);
  };

  return (
    <section aria-labelledby={`${id}-title`} className={`@container min-w-0 text-ink ${className}`} {...rest}>
      {/* Header ----------------------------------------------------------------------------------- */}
      <header className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="min-w-[12rem] flex-1">
          <Heading id={`${id}-title`} className="text-title font-semibold leading-7 tracking-[-0.01em] text-ink">
            {title}
          </Heading>
          {description && <p className="mt-0.5 text-body leading-5 text-ink-muted">{description}</p>}
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 @3xl:w-auto">
          <PostSearch posts={posts} channels={channels} locale={locale} onPick={(post) => setDay(post.at, post.id)} />
          {ranges.length > 1 && (
            <Select
              aria-label="Date range"
              options={ranges.map((r) => ({ value: r.id, label: r.label }))}
              value={range}
              onValueChange={setRange}
              className="min-w-36 flex-1 @lg:w-44 @lg:flex-none"
            />
          )}
          {exportable && (
            <Button variant="primary" shape="rounded" leadingIcon={<Download />} onClick={exportCsv}>
              Download
            </Button>
          )}
          {action && <div className="ms-auto flex shrink-0 items-center gap-2 @3xl:ms-1">{action}</div>}
        </div>
      </header>

      {/* Channel cards ------------------------------------------------------------------------------ */}
      <ul aria-label="Channels" className="mt-6 grid grid-cols-1 gap-4 @xl:grid-cols-2 @5xl:grid-cols-4">
        {channels.map((c) => (
          <li key={c.id} className="min-w-0">
            <ChannelCard channel={c} range={range} comparison={comparison} locale={locale} onFocusChannel={() => focusChannel(c.id)} />
          </li>
        ))}
      </ul>

      {/* Revenue and audience ------------------------------------------------------------------------ */}
      <div className="mt-4 grid grid-cols-1 gap-4 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <RevenueCard
          channels={channels}
          channel={channelOf(revenueOn)}
          onChannel={setRevenueOn}
          range={range}
          rangeLabel={rangeInfo?.label ?? ""}
          comparison={comparison}
          currency={currency}
          locale={locale}
          level={sub}
        />
        <AudienceCard channels={channels} channel={channelOf(audienceOn)} onChannel={setAudienceOn} breakdowns={breakdowns} locale={locale} level={sub} />
      </div>

      {/* Schedule and insights ---------------------------------------------------------------------- */}
      <div className="mt-4 grid grid-cols-1 gap-4 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <ScheduleCard
          channels={channels}
          posts={posts}
          ofDay={ofDay}
          day={day}
          now={now}
          today={clock ?? nowProp}
          onDay={(d) => setDay(d)}
          selected={selected?.id ?? null}
          onSelect={setPicked}
          onPublish={onPostPublish ? publish : undefined}
          onDelete={onPostDelete}
          weekStartsOn={weekStartsOn}
          locale={locale}
          level={sub}
        />
        <InsightsCard post={selected} channel={selected ? channelOf(selected.channel) : undefined} now={now} onPublish={onPostPublish ? publish : undefined} locale={locale} level={sub} />
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Header: post search                                                                            */
/* ---------------------------------------------------------------------------------------------- */

function PostSearch({ posts, channels, locale, onPick }: { posts: SocialOverviewPost[]; channels: SocialOverviewChannel[]; locale: string; onPick: (post: SocialOverviewPost) => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const nameOf = (cid: string) => channels.find((c) => c.id === cid)?.name ?? cid;
  const results = q ? posts.filter((p) => `${p.text} ${p.link ?? ""} ${nameOf(p.channel)}`.toLowerCase().includes(q)).slice(0, 6) : [];
  const when = dateFormat(locale, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
      }}
      align="start"
      padding="none"
      width={340}
      arrow={false}
      aria-label="Search posts"
      trigger={
        <IconButton aria-label="Search posts" variant="outline" size="md" shape="square">
          <Search />
        </IconButton>
      }
    >
      {({ close }) => {
        const pick = (post: SocialOverviewPost) => {
          onPick(post);
          close();
        };
        return (
          <div className="flex flex-col">
            <div className="p-2">
              <Input
                type="search"
                aria-label="Search posts"
                placeholder="Search posts"
                leadingIcon={<Search />}
                value={query}
                onValueChange={setQuery}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && results[0]) {
                    e.preventDefault();
                    pick(results[0]);
                  }
                }}
              />
            </div>
            {q ? (
              results.length ? (
                <ul aria-label="Matching posts" className="flex max-h-72 flex-col gap-0.5 overflow-y-auto border-t border-line-faint p-1.5">
                  {results.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => pick(p)}
                        className="flex w-full cursor-pointer items-start gap-2.5 rounded-control-sm px-2.5 py-2 text-left outline-none transition-colors hover:bg-tint focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel"
                      >
                        <BrandMark name={nameOf(p.channel)} logo={channels.find((c) => c.id === p.channel)?.logo} size={16} className="mt-0.5" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-label leading-5 text-ink">{p.text}</span>
                          <span className="block text-caption leading-4 text-ink-muted">
                            {nameOf(p.channel)} · {when.format(p.at)}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p role="status" className="border-t border-line-faint px-4 py-6 text-center text-label leading-5 text-ink-muted">
                  No posts match “{query.trim()}”.
                </p>
              )
            ) : (
              <p className="border-t border-line-faint px-4 py-3 text-caption leading-4 text-ink-muted">Type a word from a post or a channel. Enter opens the first match.</p>
            )}
          </div>
        );
      }}
    </Popover>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Channel cards                                                                                  */
/* ---------------------------------------------------------------------------------------------- */

function ChannelCard({ channel: c, range, comparison, locale, onFocusChannel }: { channel: SocialOverviewChannel; range: string; comparison: string; locale: string; onFocusChannel: () => void }) {
  const reduce = useReduceMotion();
  const change = c.growth[range] ?? 0;
  const before = c.audience - change;
  const label = c.audienceLabel ?? "Followers";
  return (
    <article aria-label={c.name} className="group flex h-full min-w-0 flex-col rounded-panel bg-panel p-1.5 shadow-resting">
      <div className="flex items-center gap-3 rounded-nested bg-inset py-3 ps-3 pe-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-label leading-5 text-ink-muted">{label}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
            <span className="text-heading font-semibold leading-8 tracking-[-0.02em] tabular-nums text-ink">{compact(c.audience, locale)}</span>
            <Delta value={before > 0 ? (change / before) * 100 : 0} />
          </p>
        </div>
        <span className="grid size-10 shrink-0 place-items-center rounded-control-sm bg-panel shadow-control">
          <BrandMark name={c.name} logo={c.logo} size={20} />
        </span>
      </div>
      <div className="flex min-h-12 items-center gap-2 ps-2.5 pe-1 pt-1.5">
        <p className="min-w-0 flex-1 truncate text-label leading-5 text-ink-muted">
          <span className="font-semibold tabular-nums text-ink">{signedCount(change, locale)}</span> {comparison}
        </p>
        <Tooltip content={`Show ${c.name} in the charts`}>
          <IconButton aria-label={`Show ${c.name} in the charts`} size="sm" onClick={onFocusChannel}>
            <ArrowRight className={reduce ? "rtl:rotate-180" : "transition-transform duration-200 ease-glide group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"} />
          </IconButton>
        </Tooltip>
      </div>
    </article>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Revenue                                                                                        */
/* ---------------------------------------------------------------------------------------------- */

function ChannelPicker({ channels, value, onChange, label }: { channels: SocialOverviewChannel[]; value: string; onChange: (id: string) => void; label: string }) {
  if (channels.length < 2) return null;
  return (
    <Select
      aria-label={label}
      size="sm"
      options={channels.map((c) => ({ value: c.id, label: c.name, icon: <BrandMark name={c.name} logo={c.logo} size={16} /> }))}
      value={value}
      onValueChange={onChange}
      className="w-40"
    />
  );
}

function RevenueCard({
  channels,
  channel,
  onChannel,
  range,
  rangeLabel,
  comparison,
  currency,
  locale,
  level,
}: {
  channels: SocialOverviewChannel[];
  channel: SocialOverviewChannel | undefined;
  onChannel: (id: string) => void;
  range: string;
  rangeLabel: string;
  comparison: string;
  currency: string;
  locale: string;
  level: HeadingLevel;
}) {
  const series = channel?.revenue?.[range];
  const total = (series?.values ?? []).reduce((a, b) => a + b, 0);
  const fmt = (v: number) => money(v, currency, locale);
  const axis = (v: number) => new Intl.NumberFormat(locale, { style: "currency", currency, notation: "compact", maximumFractionDigits: 1 }).format(v);
  return (
    <Panel title="Revenue" level={level} action={<ChannelPicker channels={channels} value={channel?.id ?? ""} onChange={onChannel} label="Revenue channel" />} className="flex flex-col">
      <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <span className="text-heading font-semibold leading-8 tracking-[-0.02em] tabular-nums text-ink">{fmt(total)}</span>
        {series?.change !== undefined && <Delta value={series.change} comparison={comparison} />}
      </p>
      <LineChart
        className="mt-4"
        categories={series?.categories ?? []}
        series={[{ name: "Revenue", values: series?.values ?? [], area: true }]}
        format={fmt}
        formatAxis={axis}
        height={240}
        label={`${channel?.name ?? ""} revenue, ${rangeLabel.toLowerCase()}`}
        categoryName="Day"
        emptyLabel="No revenue for this range"
      />
    </Panel>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Audience                                                                                       */
/* ---------------------------------------------------------------------------------------------- */

function AudienceCard({
  channels,
  channel,
  onChannel,
  breakdowns,
  locale,
  level,
}: {
  channels: SocialOverviewChannel[];
  channel: SocialOverviewChannel | undefined;
  onChannel: (id: string) => void;
  breakdowns: SocialOverviewBreakdown[];
  locale: string;
  level: HeadingLevel;
}) {
  const reduce = useReduceMotion();
  const total = channel?.audience ?? 0;
  const list = (rowsIn: SocialOverviewBreakdownRow[]) => {
    const rows = [...rowsIn].sort((a, b) => b.value - a.value);
    const max = rows[0]?.value || 1;
    if (!rows.length) return <p className="py-6 text-center text-label leading-5 text-ink-muted">No breakdown for this channel yet.</p>;
    return (
      <ul className="flex flex-col gap-3">
        {/* Rows are keyed by rank, so switching tabs or channels morphs the bars instead of swapping them. */}
        {rows.map((r, i) => (
          <li key={i}>
            <div className="flex items-baseline justify-between gap-3 text-label leading-5">
              <span className="truncate font-medium text-ink">{r.label}</span>
              <span className="tabular-nums text-ink-muted">
                {r.value.toLocaleString(locale)}
                {total > 0 && <span className="sr-only">, {Math.round((r.value / total) * 100)}% of the audience</span>}
              </span>
            </div>
            <span aria-hidden className="mt-2 block h-1.5 overflow-hidden rounded-full bg-rail">
              <span
                className={`block h-full rounded-full bg-viz-1 ${reduce ? "" : "transition-[width] duration-300 ease-glide"}`}
                style={{ width: `${Math.max(0, Math.min(100, (r.value / max) * 100))}%` }}
              />
            </span>
          </li>
        ))}
      </ul>
    );
  };
  return (
    <Panel
      title={channel?.audienceLabel ?? "Followers"}
      level={level}
      action={<ChannelPicker channels={channels} value={channel?.id ?? ""} onChange={onChannel} label="Audience channel" />}
      className="flex flex-col"
    >
      <p className="mt-1 text-heading font-semibold leading-8 tracking-[-0.02em] tabular-nums text-ink">{compact(total, locale)}</p>
      {breakdowns.length > 0 && (
        <Tabs
          className="mt-4"
          variant="pill"
          size="sm"
          layout="stretch"
          label="Audience breakdown"
          defaultValue={breakdowns[0].id}
          items={breakdowns.map((b) => ({ value: b.id, label: b.label, content: list(channel?.breakdowns?.[b.id] ?? []) }))}
        />
      )}
    </Panel>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Schedule                                                                                       */
/* ---------------------------------------------------------------------------------------------- */

function ScheduleCard({
  channels,
  posts,
  ofDay,
  day,
  now,
  today,
  onDay,
  selected,
  onSelect,
  onPublish,
  onDelete,
  weekStartsOn,
  locale,
  level,
}: {
  channels: SocialOverviewChannel[];
  posts: SocialOverviewPost[];
  ofDay: SocialOverviewPost[];
  day: Date;
  now: Date;
  today: Date | undefined;
  onDay: (d: Date) => void;
  selected: string | null;
  onSelect: (id: string) => void;
  onPublish?: (post: SocialOverviewPost) => void;
  onDelete?: (post: SocialOverviewPost) => void;
  weekStartsOn: 0 | 1;
  locale: string;
  level: HeadingLevel;
}) {
  const uid = useId();
  const strip = useRef<HTMLDivElement>(null);
  const week = weekDays(day, weekStartsOn);
  const groups = groupByTime(ofDay);
  const longDay = dateFormat(locale, { weekday: "long", month: "long", day: "numeric" });
  const shortDay = dateFormat(locale, { weekday: "short" });
  const time = dateFormat(locale, { hour: "numeric", minute: "2-digit" });
  const TimeHeading = `h${level + 1}` as "h3" | "h4" | "h5";

  // A radio group: the arrows walk the days (into the next week too) and focus follows the choice.
  const step = (e: KeyboardEvent) => {
    const by = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 } as Record<string, number>)[e.key];
    let next: Date | null = by ? addDays(day, by) : null;
    if (e.key === "Home") next = week[0];
    if (e.key === "End") next = week[6];
    if (!next) return;
    e.preventDefault();
    onDay(next);
    requestAnimationFrame(() => strip.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus());
  };

  return (
    <Panel
      title="Post schedule"
      level={level}
      action={
        <DatePicker
          aria-label="Go to a date"
          size="sm"
          value={day}
          onValueChange={(d) => d && onDay(d)}
          format={{ month: "short", year: "numeric" }}
          clearable={false}
          weekStartsOn={weekStartsOn}
          locale={locale}
          today={today}
          className="w-36"
        />
      }
      className="flex flex-col"
    >
      <div className="mt-5 flex items-center gap-1.5 @lg:gap-3">
        <IconButton aria-label="Previous week" variant="outline" size="sm" onClick={() => onDay(addDays(day, -7))}>
          <ChevronLeft className="rtl:rotate-180" />
        </IconButton>
        <div ref={strip} role="radiogroup" aria-label="Day" onKeyDown={step} className="grid min-w-0 flex-1 grid-cols-7 gap-1 @lg:gap-2">
          {week.map((d) => {
            const on = sameDay(d, day);
            const count = posts.filter((p) => sameDay(p.at, d)).length;
            const isToday = today ? sameDay(d, today) : false;
            return (
              <button
                key={+d}
                type="button"
                role="radio"
                aria-checked={on}
                tabIndex={on ? 0 : -1}
                aria-label={`${longDay.format(d)}${isToday ? ", today" : ""}, ${count} post${count === 1 ? "" : "s"}`}
                onClick={() => onDay(d)}
                className={`relative flex h-14 min-w-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-control outline-none transition-colors focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel ${
                  on ? "bg-contrast text-on-contrast" : "bg-panel text-ink shadow-control hover:bg-tint"
                }`}
              >
                <span className={`text-caption leading-4 ${on ? "" : "text-ink-muted"}`}>{shortDay.format(d)}</span>
                <span className={`text-lead leading-6 tabular-nums ${isToday ? "font-semibold" : "font-medium"}`}>{d.getDate()}</span>
                {count > 0 && !on && <span aria-hidden className="absolute bottom-1.5 size-1 rounded-full bg-signal" />}
              </button>
            );
          })}
        </div>
        <IconButton aria-label="Next week" variant="outline" size="sm" onClick={() => onDay(addDays(day, 7))}>
          <ChevronRight className="rtl:rotate-180" />
        </IconButton>
      </div>

      <div className="mt-5 flex flex-col gap-5">
        {groups.length ? (
          groups.map((g) => (
            <section key={+g.at} aria-labelledby={`${uid}-time-${+g.at}`}>
              <div className="flex items-center gap-3">
                <TimeHeading id={`${uid}-time-${+g.at}`} className="text-label font-normal leading-5 tabular-nums text-ink-muted">
                  {time.format(g.at)}
                </TimeHeading>
                <span aria-hidden className="h-px flex-1 bg-line" />
              </div>
              <ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] gap-3">
                {g.items.map((p) => (
                  <li key={p.id} className="min-w-0">
                    <PostCard
                      post={p}
                      channel={channels.find((c) => c.id === p.channel)}
                      live={live(p, now)}
                      time={time.format(p.at)}
                      selected={selected === p.id}
                      onSelect={() => onSelect(p.id)}
                      onPublish={onPublish}
                      onDelete={onDelete}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ))
        ) : (
          <EmptyState size="sm" title={`Nothing planned for ${dateFormat(locale, { weekday: "long" }).format(day)}`} description="Pick another day, or search for a post." headingAs={level === 2 ? "h3" : "h4"} />
        )}
      </div>
    </Panel>
  );
}

function PostCard({
  post: p,
  channel,
  live: isLive,
  time,
  selected,
  onSelect,
  onPublish,
  onDelete,
}: {
  post: SocialOverviewPost;
  channel: SocialOverviewChannel | undefined;
  live: boolean;
  time: string;
  selected: boolean;
  onSelect: () => void;
  onPublish?: (post: SocialOverviewPost) => void;
  onDelete?: (post: SocialOverviewPost) => void;
}) {
  const name = channel?.name ?? p.channel;
  const images = p.images ?? [];
  const shown = images.slice(0, 3);
  const items: DropdownMenuEntry[] = [
    { id: "insights", label: "View insights", onSelect },
    ...(onPublish && !isLive ? [{ id: "publish", label: "Publish now", onSelect: () => onPublish(p) }] : []),
    ...(onDelete ? [{ type: "separator" as const }, { id: "delete", label: "Delete post", tone: "danger" as const, onSelect: () => onDelete(p) }] : []),
  ];
  return (
    <article
      className={`relative flex h-full min-h-44 min-w-0 flex-col rounded-nested p-3.5 transition-[background-color,box-shadow] duration-150 ${
        selected ? "bg-signal-wash shadow-[inset_0_0_0_1.5px_var(--kiln-signal)]" : "bg-panel shadow-control hover:bg-tint"
      }`}
    >
      {/* The whole card selects. The menu sits above this button, a sibling rather than a child. */}
      <button
        type="button"
        aria-pressed={selected}
        aria-label={`${name} post, ${time}, ${isLive ? "published" : "scheduled"}: ${p.text}`}
        onClick={onSelect}
        className="absolute inset-0 cursor-pointer rounded-nested outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel"
      />
      <div className="pointer-events-none relative flex items-center gap-2">
        <BrandMark name={name} logo={channel?.logo} size={18} />
        <span className="min-w-0 flex-1 truncate text-label font-semibold leading-5 text-ink">{name}</span>
        <span className="pointer-events-auto -me-1.5">
          <DropdownMenu
            align="end"
            items={items}
            trigger={
              <IconButton aria-label={`More for the ${name} post at ${time}`} size="xs" shape="square">
                <EllipsisVertical />
              </IconButton>
            }
          />
        </span>
      </div>
      <p className={`pointer-events-none relative mt-2 text-label leading-5 text-ink-muted ${shown.length ? "line-clamp-2" : "line-clamp-4"}`}>
        {p.text}
        {p.link && (
          <>
            {" "}
            <span className="font-medium text-ink underline decoration-line underline-offset-[3px] [overflow-wrap:anywhere]">{p.link}</span>
          </>
        )}
      </p>
      {shown.length > 0 && (
        <div className="pointer-events-none relative mt-3 flex gap-2">
          {shown.map((img, i) => {
            const more = images.length > 3 && i === 2 ? images.length - 2 : 0;
            return (
              <span key={`${img.src}-${i}`} className="relative h-11 w-14 shrink-0 overflow-hidden rounded-chip bg-inset">
                <img src={img.src} alt={img.alt ?? ""} className="size-full object-cover" />
                {more > 0 && (
                  <span className="absolute inset-0 grid place-items-center bg-scrim text-label font-medium tabular-nums text-on-spotlight">
                    +{more}
                    <span className="sr-only"> more photos</span>
                  </span>
                )}
              </span>
            );
          })}
        </div>
      )}
      <span className="pointer-events-none relative mt-auto pt-3">
        {isLive ? (
          <Badge size="sm" tone="success" dot>
            Published
          </Badge>
        ) : (
          <Badge size="sm" tone="neutral" icon={<Clock />}>
            Scheduled
          </Badge>
        )}
      </span>
    </article>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Insights                                                                                       */
/* ---------------------------------------------------------------------------------------------- */

function InsightsCard({
  post,
  channel,
  now,
  onPublish,
  locale,
  level,
}: {
  post: SocialOverviewPost | null;
  channel: SocialOverviewChannel | undefined;
  now: Date;
  onPublish?: (post: SocialOverviewPost) => void;
  locale: string;
  level: HeadingLevel;
}) {
  const reduce = useReduceMotion();
  const isLive = post ? live(post, now) : false;
  const data = post && isLive ? post.insights : undefined;
  const when = dateFormat(locale, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
  const thumb = post?.images?.[0];
  return (
    <Panel
      title="Post insights"
      level={level}
      description={post ? `${isLive ? "Published" : "Scheduled for"} ${when.format(post.at)}` : undefined}
      action={
        post ? (
          thumb ? (
            <img src={thumb.src} alt="" className="h-12 w-16 rounded-control-sm bg-inset object-cover" />
          ) : (
            <span className="grid h-12 w-16 place-items-center rounded-control-sm bg-inset">
              <BrandMark name={channel?.name ?? post.channel} logo={channel?.logo} size={22} />
            </span>
          )
        ) : undefined
      }
      className="flex flex-col"
    >
      {data ? (
        <>
          <dl className="mt-4 border-t border-line">
            {data.metrics.map((m) => (
              <div key={m.label} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-start gap-x-5 border-b border-line py-3">
                <dt className="text-label leading-5 text-ink-muted">{m.label}</dt>
                <span aria-hidden className="text-label leading-5 text-ink-muted">
                  Average
                </span>
                <span aria-hidden className="w-16 text-label leading-5 text-ink-muted">
                  This post
                </span>
                <dd className="mt-1 text-title font-semibold leading-7 tracking-[-0.02em] tabular-nums text-ink">{m.signed ? signedCount(m.value, locale) : Math.round(m.value).toLocaleString(locale)}</dd>
                <dd className="mt-2 text-label leading-5 tabular-nums text-ink">
                  <span className="sr-only">Average </span>
                  {m.average}%
                </dd>
                <dd className="mt-2 w-16">
                  <span className="sr-only">This post </span>
                  <Delta value={m.change} />
                </dd>
              </div>
            ))}
          </dl>
          {data.devices && data.devices.length > 0 && (
            <ul aria-label="Devices" className="grid flex-1 grid-cols-3">
              {data.devices.map((d, i) => (
                <li key={d.label} className={`flex min-w-0 flex-col pt-3 ${i ? "border-s border-dashed border-line ps-3 @xs:ps-4" : ""} ${i < data.devices!.length - 1 ? "pe-3 @xs:pe-4" : ""}`}>
                  <span className="truncate text-label leading-5 text-ink-muted">{d.label}</span>
                  <span className="mt-1 text-title font-semibold leading-7 tracking-[-0.02em] tabular-nums text-ink">{Math.round(d.share)}%</span>
                  <Delta value={d.change} className="mt-3" />
                  <span aria-hidden className="mt-2 block h-1.5 overflow-hidden rounded-full bg-rail">
                    <span className={`block h-full rounded-full bg-viz-1 ${reduce ? "" : "transition-[width] duration-300 ease-glide"}`} style={{ width: `${Math.max(0, Math.min(100, d.share))}%` }} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <EmptyState
          size="sm"
          className="flex-1"
          headingAs={level === 2 ? "h3" : "h4"}
          title={post ? (isLive ? "No insights yet" : "Not live yet") : "Nothing to measure"}
          description={
            post
              ? isLive
                ? "Reach, engagement and devices show up here once the numbers come in."
                : "Reach, engagement and devices show up here once the post goes out."
              : "Pick a day with posts to see how one did."
          }
          primaryAction={post && !isLive && onPublish ? { label: "Publish now", onClick: () => onPublish(post) } : undefined}
        />
      )}
    </Panel>
  );
}
