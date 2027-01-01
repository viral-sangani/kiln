/*!
 * Kiln · Porcelain · Social dashboard
 * Ported from Panelo UI (https://github.com/raycanvas-ai/paneloui), components/panelo/blocks/stats/two/overview.tsx and
 * charts.tsx @ e619cf0.
 * Copyright (c) 2026 Raycanvas. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: rebuilt on Kiln's Line chart, Donut chart, Filter chips, Select, Dropdown menu, Popover, Button and
 * Brand mark, on Porcelain tokens (series in viz-1 onward, the heatmap and map in washes of the signal colour); every
 * channel, goal, series, grid and country comes in as props, and the period is the caller's to load; the gauge and the
 * heatmap name what they show for screen readers; the pie became Kiln's Donut chart; flags, brand glyphs and the Add
 * social menu are left out (put your own in `action`); reduced motion stills the cells and bars.
 */
"use client";

import { useId, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { CalendarClock, CalendarDays, ChevronDown } from "lucide-react";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { useControllableState } from "../../../core/state.js";
import { formatDayRange } from "../../../core/dates.js";
import { fillLabel, isRtl, logicalKey } from "../../../core/controls.js";
import { addDays, startOfDay, useNow } from "../../../core/panelo-blocks.js";
import { WORLD_GRID, WORLD_ROWS, gaugeBand, gaugeSegments, heatLevel, peakCell, worldDotsPath, worldPlace } from "../../../core/stats-pages.js";
import { Button } from "../components/actions/button.js";
import { PieChart } from "../components/charts/pie-chart.js";
import { LineChart } from "../components/charts/line-chart.js";
import { FilterChips } from "../components/choice/filter-chips.js";
import { Select } from "../components/choice/select.js";
import { BrandMark, useBrandLogo } from "../components/data-display/brand-mark.js";
import { DropdownMenu } from "../components/overlays/dropdown-menu.js";
import { Popover } from "../components/overlays/popover.js";
import { Delta, Panel, compact, type HeadingLevel } from "./parts.js";

/* ---------------------------------------------------------------------------------------------- */
/* Types                                                                                          */
/* ---------------------------------------------------------------------------------------------- */

/** A social channel and its totals for the chosen period. */
export interface SocialDashboardChannel {
  /** Stable id the other data refers to, e.g. "instagram". */
  id: string;
  /** e.g. "Instagram". */
  name: string;
  /** The channel's logo; otherwise the Brand mark provider's, or a letter tile. */
  logo?: ReactNode;
  /** Followers now, e.g. 100240. */
  followers: number;
  /** Change in followers over the period, in percent, e.g. 6.2. */
  followersChange: number;
  /** Likes, comments and shares over the period. */
  likes: number;
  comments: number;
  shares: number;
}

/** A measure the Overview gauge can show: today's figure per channel against a daily goal. */
export interface SocialDashboardGoal {
  /** e.g. "followers". */
  id: string;
  /** In the picker, e.g. "Followers". */
  label: string;
  /** Under the figure, e.g. "new followers" makes "of 800 new followers". */
  noun: string;
  /** Today's goal, e.g. 800. */
  goal: number;
  /** Today's figure by channel id, e.g. `{ instagram: 371, x: 112 }`. */
  values: Record<string, number>;
}

/** Engagement per channel over time at one granularity, e.g. monthly. */
export interface SocialDashboardTrend {
  /** e.g. "monthly". */
  id: string;
  /** In the picker, e.g. "Monthly". */
  label: string;
  /** Labels along the x axis, oldest first, e.g. `["Jan", "Feb", …]`. */
  categories: string[];
  /** One value per category, by channel id. */
  values: Record<string, number[]>;
}

/** A measure of the activity grid, e.g. engagement or reach. */
export interface SocialDashboardActivityMetric {
  /** e.g. "reach". */
  id: string;
  /** In the picker, e.g. "Reach". */
  label: string;
  /** In the readout, e.g. "people reached". */
  noun: string;
  /** By channel id: one row per time slot, one value per day, e.g. `{ instagram: [[1200, …], …] }`. */
  values: Record<string, number[][]>;
}

/** When people are active: time slots down, days across. */
export interface SocialDashboardActivity {
  /** Time slot labels, top to bottom, e.g. `["6 AM", "9 AM", …]`. */
  rows: string[];
  /** Spoken name of each slot, e.g. "6 AM to 9 AM" (default the row label). */
  rowNames?: string[];
  /** Day labels, left to right, e.g. `["Mon", "Tue", …]`. */
  columns: string[];
  metrics: SocialDashboardActivityMetric[];
}

/** One age breakdown in the age card, e.g. all channels or one of them. */
export interface SocialDashboardAgeGroup {
  /** e.g. "all". */
  id: string;
  /** In the picker, e.g. "All channels". */
  label: string;
  /** Three to six bands with the number of people in each, e.g. `[{ label: "18–24", value: 12_400 }, …]`. */
  bands: { label: string; value: number }[];
}

/** A country on the map. */
export interface SocialDashboardCountry {
  /** e.g. "GB". */
  code: string;
  /** e.g. "United Kingdom". */
  name: string;
  /** Short name on the chips (default the code), e.g. "UK". */
  short?: string;
  /** Where the marker sits. */
  lat: number;
  lon: number;
  /** Share in percent by country metric id, e.g. `{ followers: 21, reach: 17 }`. */
  values: Record<string, number>;
}

/** A period in the header's picker. */
export interface SocialDashboardPeriod {
  /** e.g. "30". */
  id: string;
  /** e.g. "Last 30 days". */
  label: string;
  /** Days it spans; the button then shows the dates, e.g. "Nov 13 – Dec 13, 2026". */
  days?: number;
}

/** Every word the dashboard writes itself, for translation. `{name}` slots are filled in. */
export interface SocialDashboardLabels {
  // Header
  /** Names the period menu and its group, "Period". */
  period: string;
  /** The period button's name before the dates are known, "Period: {period}". */
  periodIs: string;
  /** The period button's name with its dates, "Period: {period}, {dates}". */
  periodWithDates: string;
  /** The schedule button, "Post schedule". */
  postSchedule: string;
  /** The schedule popover's title, "Up next". */
  upNext: string;
  /** "Nothing scheduled." */
  nothingScheduled: string;
  /** The popover's close button, "Close". */
  close: string;
  // Overview
  /** "Overview". */
  overview: string;
  /** Names the Overview's measure picker, "Overview measure". */
  overviewMeasure: string;
  /** The gauge's spoken summary, "{total} of {goal} {noun} today: {channels}."; `{channels}` lists `channelValue` with commas. */
  gaugeSummary: string;
  /** One channel in the summary, "{name} {value}". */
  channelValue: string;
  /** The gauge without goals, "No goal". */
  noGoal: string;
  /** Under the figure while a channel is picked, "from {name}". */
  fromChannel: string;
  /** Under the figure, "of {goal} {noun}". */
  ofGoal: string;
  /** "Your social platforms". */
  yourPlatforms: string;
  /** A channel row's name, "{name}: {followers} followers, {value} {noun} today". */
  channelSummary: string;
  /** "Followers". */
  followers: string;
  /** "Comments". */
  comments: string;
  /** "Likes". */
  likes: string;
  /** "Shares". */
  shares: string;
  // Most active time
  /** "Most active time". */
  mostActive: string;
  /** The card's line, "Peak: {day}, {slot}". */
  peak: string;
  /** Names the measure picker, "Activity measure". */
  activityMeasure: string;
  /** Names the channel chips, "Channels". */
  channels: string;
  /** Names the grid, "{measure} by day and time". */
  byDayAndTime: string;
  /** The measure when there is none, "Activity". */
  activity: string;
  /** The grid's name with how to use it, "{label}. Use the arrow keys to read each slot." */
  gridHint: string;
  /** One slot, read aloud and in the tooltip, "{day}, {slot}: {value} {noun}". */
  slotValue: string;
  /** An empty grid, "No activity yet". */
  noActivity: string;
  // Audience growth
  /** "Audience growth and engagement". */
  growth: string;
  /** Names the granularity picker, "Granularity". */
  granularity: string;
  /** "Total followers". */
  totalFollowers: string;
  /** A channel's share as read aloud, "{share} of followers". */
  ofFollowers: string;
  /** Names the chart, given the granularity's label, e.g. "Engagement per channel, monthly". */
  engagementChart: (granularity: string) => string;
  /** The chart's category name in its table, given the granularity, e.g. "Week" for a weekly one. */
  chartCategory: (trend: SocialDashboardTrend) => string;
  /** The category name with no granularity, "Period". */
  chartPeriod: string;
  // Age and country
  /** "Audience by age". */
  audienceByAge: string;
  /** Names the age picker, "Age breakdown". */
  ageBreakdown: string;
  /** "No age data yet". */
  noAgeData: string;
  /** "Growth by country". */
  growthByCountry: string;
  /** Names the measure picker, "Country measure". */
  countryMeasure: string;
  /** Names the country chips, "Top countries". */
  topCountries: string;
  /** The map's spoken summary, "{measure} by country: {countries}."; `{countries}` lists `countryValue` with commas. */
  countrySummary: string;
  /** One country in the summary, "{name} {share}". */
  countryValue: string;
  /** The measure when there is none, "Share". */
  share: string;
  /** A country chip's name, "{name}: {share}". */
  countryShare: string;
}

const DEFAULT_LABELS: SocialDashboardLabels = {
  period: "Period",
  periodIs: "Period: {period}",
  periodWithDates: "Period: {period}, {dates}",
  postSchedule: "Post schedule",
  upNext: "Up next",
  nothingScheduled: "Nothing scheduled.",
  close: "Close",
  overview: "Overview",
  overviewMeasure: "Overview measure",
  gaugeSummary: "{total} of {goal} {noun} today: {channels}.",
  channelValue: "{name} {value}",
  noGoal: "No goal",
  fromChannel: "from {name}",
  ofGoal: "of {goal} {noun}",
  yourPlatforms: "Your social platforms",
  channelSummary: "{name}: {followers} followers, {value} {noun} today",
  followers: "Followers",
  comments: "Comments",
  likes: "Likes",
  shares: "Shares",
  mostActive: "Most active time",
  peak: "Peak: {day}, {slot}",
  activityMeasure: "Activity measure",
  channels: "Channels",
  byDayAndTime: "{measure} by day and time",
  activity: "Activity",
  gridHint: "{label}. Use the arrow keys to read each slot.",
  slotValue: "{day}, {slot}: {value} {noun}",
  noActivity: "No activity yet",
  growth: "Audience growth and engagement",
  granularity: "Granularity",
  totalFollowers: "Total followers",
  ofFollowers: "{share} of followers",
  engagementChart: (granularity) => `Engagement per channel, ${granularity.toLowerCase()}`,
  chartCategory: (trend) => (trend.label === "Weekly" ? "Week" : "Period"),
  chartPeriod: "Period",
  audienceByAge: "Audience by age",
  ageBreakdown: "Age breakdown",
  noAgeData: "No age data yet",
  growthByCountry: "Growth by country",
  countryMeasure: "Country measure",
  topCountries: "Top countries",
  countrySummary: "{measure} by country: {countries}.",
  countryValue: "{name} {share}",
  share: "Share",
  countryShare: "{name}: {share}",
};

/** A post in the Post schedule popover. */
export interface SocialDashboardUpcoming {
  id: string;
  /** The channel's id. */
  channel: string;
  text: string;
  /** When it goes out, as people read it, e.g. "in 1 h 35 min". */
  when: string;
}

export interface SocialDashboardProps extends Omit<ComponentProps<"section">, "title" | "children"> {
  /** The channels, in series order: the first is drawn in the accent, the next ones in the following data colours. */
  channels: SocialDashboardChannel[];
  /** The Overview gauge's measures; the first shows at first. */
  goals: SocialDashboardGoal[];
  /** Engagement over time, one per granularity; the first shows at first. */
  trends: SocialDashboardTrend[];
  /** The Most active time grid. */
  activity: SocialDashboardActivity;
  /** Age breakdowns, e.g. all channels then each one. */
  ages: SocialDashboardAgeGroup[];
  /** Countries for the map, with shares by metric. */
  countries: SocialDashboardCountry[];
  /** The country card's measures (default followers and reach). */
  countryMetrics?: { id: string; label: string }[];
  /** Change in total followers over the period, in percent, e.g. 3.2. */
  followersChange?: number;
  /** The periods in the header's picker. Leave it out for no picker. */
  periods?: SocialDashboardPeriod[];
  /** The chosen period's id. Every figure is for it, so pass the data for the new one when it changes. */
  period?: string;
  /** The period at first when uncontrolled (default the first). */
  defaultPeriod?: string;
  /** Called with the new period's id, e.g. to load its numbers. */
  onPeriodChange?: (period: string) => void;
  /** Posts going out next, behind a Post schedule button. Leave it out for no button. */
  upcoming?: SocialDashboardUpcoming[];
  /** Pins "now" for the period's dates, e.g. for tests and screenshots. Otherwise the real clock, after mount. */
  now?: Date;
  /** Formats numbers and dates, e.g. "en-GB" (default "en-US"). */
  locale?: string;
  /** The block's heading (default "Dashboard overview"). */
  title?: ReactNode;
  /** A muted line under the title. */
  description?: ReactNode;
  /** At the end of the header, e.g. an Add channel button. */
  action?: ReactNode;
  /** Level of the title's heading; the cards' headings sit one below (default 2). */
  headingLevel?: HeadingLevel;
  /** Replaces the words the dashboard writes itself, e.g. `{ postSchedule: "Queue" }`. */
  labels?: Partial<SocialDashboardLabels>;
  className?: string;
}

/* Series colours in channel order, as Line chart draws them. */
const SERIES = ["var(--kiln-viz-1)", "var(--kiln-viz-2)", "var(--kiln-viz-3)", "var(--kiln-viz-4)", "var(--kiln-viz-5)"];
const seriesBg = ["bg-viz-1", "bg-viz-2", "bg-viz-3", "bg-viz-4", "bg-viz-5"];
/** Five washes of the signal colour, quietest first, so the busiest slots read as steps. */
const HEAT = [
  "var(--kiln-signal-wash)",
  "color-mix(in oklab, var(--kiln-signal) 28%, var(--kiln-signal-wash))",
  "color-mix(in oklab, var(--kiln-signal) 52%, var(--kiln-signal-wash))",
  "color-mix(in oklab, var(--kiln-signal) 76%, var(--kiln-signal-wash))",
  "var(--kiln-signal)",
];
/** Hatching for "not yet": the rest of a goal, the rest of a share. */
const HATCH = "repeating-linear-gradient(135deg, color-mix(in oklab, var(--kiln-ink) 12%, transparent) 0 1.5px, transparent 1.5px 5px)";
const DEFAULT_COUNTRY_METRICS = [
  { id: "followers", label: "Followers" },
  { id: "reach", label: "Reach" },
];

/* ---------------------------------------------------------------------------------------------- */
/* Social dashboard                                                                               */
/* ---------------------------------------------------------------------------------------------- */

/**
 * A dashboard for social channels: today's tally against a goal with a gauge segment per channel, audience growth
 * with a year of engagement, the busiest days and hours, the audience by age and by country. The header's period
 * drives every total; each card has its own switch. It lays itself out by its own width.
 */
export function SocialDashboard({
  channels,
  goals,
  trends,
  activity,
  ages,
  countries,
  countryMetrics = DEFAULT_COUNTRY_METRICS,
  followersChange,
  periods,
  period: periodProp,
  defaultPeriod,
  onPeriodChange,
  upcoming,
  now: nowProp,
  locale = "en-US",
  title = "Dashboard overview",
  description,
  action,
  headingLevel = 2,
  labels,
  className = "",
  ...rest
}: SocialDashboardProps) {
  const t = { ...DEFAULT_LABELS, ...labels };
  const Heading = `h${headingLevel}` as const;
  const sub = Math.min(headingLevel + 1, 4) as HeadingLevel;
  const id = useId();
  const [period, setPeriod] = useControllableState(periodProp, () => defaultPeriod ?? periods?.[0]?.id ?? "", onPeriodChange);
  const periodInfo = periods?.find((p) => p.id === period);
  const colorOf = (cid: string) => SERIES[Math.max(0, channels.findIndex((c) => c.id === cid)) % SERIES.length];

  return (
    <section aria-labelledby={`${id}-title`} className={`@container min-w-0 text-ink ${className}`} {...rest}>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-3">
        <div className="min-w-0 flex-1 basis-full @4xl:basis-auto">
          <Heading id={`${id}-title`} className="text-display-sm font-semibold leading-9 tracking-[-0.02em] text-ink">
            {title}
          </Heading>
          {description && <p className="mt-0.5 text-body leading-5 text-ink-muted">{description}</p>}
        </div>
        {periods && periods.length > 0 && <PeriodPicker periods={periods} value={period} onChange={setPeriod} now={nowProp} locale={locale} t={t} />}
        {upcoming && <UpNext upcoming={upcoming} channels={channels} t={t} />}
        {action}
      </header>

      <div className="mt-6 grid grid-cols-1 gap-4 @5xl:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4 @2xl:grid @2xl:grid-cols-2 @5xl:flex">
          <OverviewCard channels={channels} goals={goals} colorOf={colorOf} locale={locale} level={sub} t={t} />
          <ActiveCard channels={channels} activity={activity} colorOf={colorOf} locale={locale} level={sub} t={t} />
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <GrowthCard channels={channels} trends={trends} followersChange={followersChange} colorOf={colorOf} locale={locale} level={sub} t={t} />
          <div className="grid flex-1 grid-cols-1 gap-4 @2xl:grid-cols-2 @5xl:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
            <AgeCard ages={ages} description={periodInfo?.label} locale={locale} level={sub} t={t} />
            <CountryCard countries={countries} metrics={countryMetrics} locale={locale} level={sub} t={t} />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Header                                                                                         */
/* ---------------------------------------------------------------------------------------------- */

function PeriodPicker({ periods, value, onChange, now: nowProp, locale, t }: { periods: SocialDashboardPeriod[]; value: string; onChange: (id: string) => void; now?: Date; locale: string; t: SocialDashboardLabels }) {
  const now = useNow(nowProp);
  const current = periods.find((p) => p.id === value) ?? periods[0];
  // The dates need the clock, which is read after mount; until then the button shows the period's name.
  const text = now && current?.days ? formatDayRange({ from: addDays(startOfDay(now), -current.days), to: startOfDay(now) }, locale) : (current?.label ?? "");
  return (
    <DropdownMenu
      align="end"
      aria-label={t.period}
      items={[{ type: "radio", id: "period", label: t.period, value, onValueChange: onChange, options: periods.map((p) => ({ value: p.id, label: p.label })) }]}
      trigger={
        <Button variant="secondary" shape="rounded" leadingIcon={<CalendarDays />} trailingIcon={<ChevronDown />} aria-label={fillLabel(text !== current?.label ? t.periodWithDates : t.periodIs, { period: current?.label ?? "", dates: text })} className="w-full @md:w-auto">
          <span className="tabular-nums">{text}</span>
        </Button>
      }
    />
  );
}

function UpNext({ upcoming, channels, t }: { upcoming: SocialDashboardUpcoming[]; channels: SocialDashboardChannel[]; t: SocialDashboardLabels }) {
  return (
    <Popover
      align="end"
      padding="sm"
      width={320}
      title={t.upNext}
      portal
      labels={{ close: t.close }}
      trigger={
        <Button variant="secondary" shape="rounded" leadingIcon={<CalendarClock />} className="flex-1 @max-[19rem]:basis-full @md:flex-none">
          {t.postSchedule}
        </Button>
      }
    >
      {upcoming.length ? (
        <ul className="flex flex-col">
          {upcoming.map((u) => {
            const channel = channels.find((c) => c.id === u.channel);
            return (
              <li key={u.id} className="flex gap-3 rounded-control-sm px-2.5 py-2">
                <BrandMark name={channel?.name ?? u.channel} logo={channel?.logo} size={16} className="mt-0.5" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-label leading-5 text-ink">{u.text}</span>
                  <span className="block text-caption leading-4 text-ink-muted">
                    {channel?.name ?? u.channel} · {u.when}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="px-2.5 py-3 text-label leading-5 text-ink-muted">{t.nothingScheduled}</p>
      )}
    </Popover>
  );
}

/** A small Select at the top right of a card. */
function CardPick({ label, value, options, onChange }: { label: string; value: string; options: { id: string; label: string }[]; onChange: (id: string) => void }) {
  if (options.length < 2) return null;
  return <Select aria-label={label} size="sm" options={options.map((o) => ({ value: o.id, label: o.label }))} value={value} onValueChange={onChange} className="w-36" />;
}

/* ---------------------------------------------------------------------------------------------- */
/* Overview: the goal gauge                                                                       */
/* ---------------------------------------------------------------------------------------------- */

const R = 120;
const r = 70;
/** The arc runs 212° clockwise, from 16° below the left horizontal to 16° below the right. */
const START = 196;
const SWEEP = 212;
const ROUND = 7;
const GAP = 2.4;

function OverviewCard({ channels, goals, colorOf, locale, level, t }: { channels: SocialDashboardChannel[]; goals: SocialDashboardGoal[]; colorOf: (id: string) => string; locale: string; level: HeadingLevel; t: SocialDashboardLabels }) {
  const uid = useId();
  const [metric, setMetric] = useState(goals[0]?.id ?? "");
  const [pinned, setPinned] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const focus = hovered ?? pinned;
  const goal = goals.find((g) => g.id === metric) ?? goals[0];
  const valueOf = (cid: string) => goal?.values[cid] ?? 0;
  const total = channels.reduce((n, c) => n + valueOf(c.id), 0);
  const num = (v: number) => Math.round(v).toLocaleString(locale);
  const parts = [...channels].map((c) => ({ id: c.id, value: valueOf(c.id) })).sort((a, b) => b.value - a.value);
  const { segments, rest } = gaugeSegments(parts, goal?.goal ?? 0, START, SWEEP);
  const focusName = channels.find((c) => c.id === focus)?.name;
  const summary = goal
    ? fillLabel(t.gaugeSummary, {
        total: num(total),
        goal: num(goal.goal),
        noun: goal.noun,
        channels: parts.map((p) => fillLabel(t.channelValue, { name: channels.find((c) => c.id === p.id)?.name ?? "", value: num(p.value) })).join(", "),
      })
    : t.noGoal;
  const HeadingSub = `h${Math.min(level + 1, 6)}` as "h3" | "h4" | "h5";

  return (
    <Panel title={t.overview} level={level} action={<CardPick label={t.overviewMeasure} value={goal?.id ?? ""} options={goals} onChange={setMetric} />}>
      <div className="relative mx-auto mt-4 aspect-[250/170] w-full max-w-[16rem]">
        <svg role="img" aria-label={summary} viewBox={`${-R - 5} ${-R - 5} ${2 * R + 10} ${R + 50}`} className="absolute inset-0 size-full overflow-visible">
          <defs>
            <pattern id={`${uid}-hatch`} patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)">
              <rect width="6" height="6" style={{ fill: "var(--kiln-inset)" }} />
              <rect width="1.7" height="6" style={{ fill: "var(--kiln-rail-strong)" }} />
            </pattern>
          </defs>
          {rest && <path d={gaugeBand(rest.from, rest.to, R, r, ROUND)} fill={`url(#${uid}-hatch)`} stroke={`url(#${uid}-hatch)`} strokeWidth={ROUND} strokeLinejoin="round" />}
          {segments.map((s) => (
            <path
              key={s.id}
              d={gaugeBand(s.from, s.to + GAP, R, r, ROUND)}
              strokeWidth={ROUND}
              strokeLinejoin="round"
              className="transition-opacity duration-200"
              style={{ fill: colorOf(s.id), stroke: colorOf(s.id), opacity: focus && focus !== s.id ? 0.3 : 1 }}
            />
          ))}
        </svg>
        <div aria-hidden className="absolute inset-x-0 top-[49%] flex flex-col items-center text-center">
          <span className="text-display font-semibold leading-10 tracking-[-0.03em] tabular-nums text-ink">{num(focus ? valueOf(focus) : total)}</span>
          <span className="mt-1 text-caption leading-4 text-ink-muted @max-[15rem]:mt-3">{focus ? fillLabel(t.fromChannel, { name: focusName ?? "" }) : fillLabel(t.ofGoal, { goal: compact(goal?.goal ?? 0, locale), noun: goal?.noun ?? "" })}</span>
        </div>
      </div>
      {channels.length > 0 && (
        <div className="mt-5">
          <div className="flex items-baseline justify-between gap-3 text-caption leading-4 text-ink-muted">
            <HeadingSub id={`${uid}-channels`}>{t.yourPlatforms}</HeadingSub>
            <span className="text-end">{t.followers}</span>
          </div>
          <ul aria-labelledby={`${uid}-channels`} className="mt-2 divide-y divide-line border-t border-line">
            {channels.map((c, i) => (
              <li key={c.id} className="py-1 last:pb-0">
                <button
                  type="button"
                  aria-pressed={pinned === c.id}
                  aria-label={fillLabel(t.channelSummary, { name: c.name, followers: num(c.followers), value: num(valueOf(c.id)), noun: goal?.noun ?? "" })}
                  aria-describedby={`${uid}-stats-${i}`}
                  onPointerEnter={() => setHovered(c.id)}
                  onPointerLeave={() => setHovered(null)}
                  onFocus={() => setHovered(c.id)}
                  onBlur={() => setHovered(null)}
                  onClick={() => setPinned(pinned === c.id ? null : c.id)}
                  className={`-mx-2 grid w-[calc(100%+1rem)] cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 rounded-control-sm px-2 py-2.5 text-start outline-none transition-colors focus-visible:ring-2 focus-visible:ring-signal aria-pressed:ring-1 aria-pressed:ring-signal ${focus === c.id ? "bg-inset" : ""}`}
                >
                  <span className="flex min-w-0 items-center gap-2 text-body font-medium leading-5">
                    <ChannelMark channel={c} color={colorOf(c.id)} />
                    <span className="wrap-anywhere">{c.name}</span>
                  </span>
                  <span className="text-end text-body font-semibold leading-5 tabular-nums">{compact(c.followers, locale)}</span>
                  <span id={`${uid}-stats-${i}`} className="col-span-2 grid grid-cols-subgrid items-start gap-x-2 text-caption leading-5 text-ink-muted tabular-nums">
                    <span className="flex min-w-0 flex-wrap gap-x-3 wrap-anywhere">
                      <span>{t.comments} <span className="font-medium text-ink">{compact(c.comments, locale)}</span></span>
                      <span>{t.likes} <span className="font-medium text-ink">{compact(c.likes, locale)}</span></span>
                    </span>
                    <Delta locale={locale} value={c.followersChange} className="ms-auto text-caption!" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Panel>
  );
}

/** Use the same colour as the gauge when there is no channel logo. */
function ChannelMark({ channel, color }: { channel: SocialDashboardChannel; color: string }) {
  const logo = useBrandLogo(channel.name, 16);
  return (
    <span aria-hidden className="grid shrink-0 place-items-center">
      {channel.logo ?? logo ?? <span className="size-2.5 rounded-full" style={{ background: color }} />}
    </span>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Most active time                                                                               */
/* ---------------------------------------------------------------------------------------------- */

function ActiveCard({ channels, activity, colorOf, locale, level, t }: { channels: SocialDashboardChannel[]; activity: SocialDashboardActivity; colorOf: (id: string) => string; locale: string; level: HeadingLevel; t: SocialDashboardLabels }) {
  const [metricId, setMetricId] = useState(activity.metrics[0]?.id ?? "");
  const [on, setOn] = useState<string[]>(() => channels.map((c) => c.id));
  const metric = activity.metrics.find((m) => m.id === metricId) ?? activity.metrics[0];
  const shown = on.filter((cid) => channels.some((c) => c.id === cid));
  const values = activity.rows.map((_, ri) => activity.columns.map((_, ci) => shown.reduce((n, cid) => n + (metric?.values[cid]?.[ri]?.[ci] ?? 0), 0)));
  const [pr, pc] = peakCell(values);
  const slot = (ri: number) => activity.rowNames?.[ri] ?? activity.rows[ri];
  const describe = (ri: number, ci: number) =>
    fillLabel(t.slotValue, { day: activity.columns[ci] ?? "", slot: slot(ri) ?? "", value: Math.round(values[ri]?.[ci] ?? 0).toLocaleString(locale), noun: metric?.noun ?? "" });
  return (
    <Panel
      title={t.mostActive}
      level={level}
      description={values.length && activity.columns.length ? fillLabel(t.peak, { day: activity.columns[pc] ?? "", slot: slot(pr) ?? "" }) : undefined}
      action={<CardPick label={t.activityMeasure} value={metric?.id ?? ""} options={activity.metrics} onChange={setMetricId} />}
      className="flex flex-1 flex-col"
    >
      {channels.length > 1 && (
        <FilterChips
          aria-label={t.channels}
          size="sm"
          all={false}
          clearLabel={false}
          className="mt-4"
          options={channels.map((c) => ({ value: c.id, label: c.name, icon: <span aria-hidden className="block size-2.5 rounded-mini" style={{ background: colorOf(c.id) }} /> }))}
          value={shown}
          // At least one channel stays on, so the grid always has something to show.
          onValueChange={(next) => next.length && setOn(next)}
        />
      )}
      <HeatGrid values={values} rows={activity.rows} columns={activity.columns} describe={describe} label={fillLabel(t.byDayAndTime, { measure: metric?.label ?? t.activity })} t={t} className="mt-4 min-h-64 flex-1" />
    </Panel>
  );
}

function HeatGrid({ values, rows, columns, describe, label, t, className = "" }: { values: number[][]; rows: string[]; columns: string[]; describe: (r: number, c: number) => string; label: string; t: SocialDashboardLabels; className?: string }) {
  const uid = useId();
  const reduce = useReduceMotion();
  const flat = values.flat();
  const max = flat.length ? Math.max(...flat) : 0;
  const min = flat.length ? Math.min(...flat) : 0;
  const [at, setAt] = useState<[number, number] | null>(null);
  const [cell, setCell] = useState<[number, number]>([0, 0]);
  const [ar, ac] = at ?? cell;
  const keys = (e: KeyboardEvent<HTMLElement>) => {
    // Left and right follow the writing direction, as the days do.
    const key = logicalKey(e.key, isRtl(e.currentTarget));
    const move = ({ ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] } as Record<string, [number, number]>)[key];
    let next: [number, number] | null = move ? [Math.max(0, Math.min(rows.length - 1, ar + move[0])), Math.max(0, Math.min(columns.length - 1, ac + move[1]))] : null;
    if (e.key === "Home") next = [ar, 0];
    if (e.key === "End") next = [ar, columns.length - 1];
    if (!next) return;
    e.preventDefault();
    setCell(next);
    setAt(next);
  };
  if (!rows.length || !columns.length) return <p className={`grid place-items-center text-label leading-5 text-ink-muted ${className}`}>{t.noActivity}</p>;
  const grid = { gridTemplateColumns: `2.75rem repeat(${columns.length}, minmax(0, 1fr))` };
  return (
    <div className={`flex min-h-0 flex-col @max-[16rem]:-mx-2 ${className}`}>
      <div
        tabIndex={0}
        role="group"
        aria-label={fillLabel(t.gridHint, { label })}
        aria-describedby={`${uid}-read`}
        onKeyDown={keys}
        onFocus={() => setAt(cell)}
        onBlur={() => setAt(null)}
        onPointerLeave={() => setAt(null)}
        className="relative grid min-h-0 flex-1 gap-x-0.5 gap-y-1.5 @xs:gap-x-1.5 rounded-control-xs outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-4 focus-visible:ring-offset-panel"
        style={{ ...grid, gridTemplateRows: `repeat(${rows.length}, minmax(1.5rem, 1fr))` }}
      >
        {values.map((row, ri) => (
          <div key={ri} className="contents">
            <span aria-hidden className="flex items-center whitespace-nowrap text-caption leading-4 tabular-nums text-ink-muted">
              {rows[ri]}
            </span>
            {row.map((v, ci) => {
              const on = at !== null && at[0] === ri && at[1] === ci;
              return (
                <span
                  key={ci}
                  aria-hidden
                  onPointerEnter={() => {
                    setAt([ri, ci]);
                    setCell([ri, ci]);
                  }}
                  className={`relative rounded-mini ${reduce ? "" : "transition-[background-color,box-shadow] duration-300 ease-glide"} ${on ? "z-10 shadow-[0_0_0_2px_var(--kiln-panel),0_0_0_3.5px_var(--kiln-ink)]" : ""}`}
                  style={{ background: HEAT[heatLevel(v, min, max)] }}
                />
              );
            })}
          </div>
        ))}
        {at && (
          <div
            aria-hidden
            className="pointer-events-none absolute z-20 rounded-control-xs bg-contrast px-2.5 py-1.5 text-caption leading-4 whitespace-nowrap text-on-contrast shadow-floating"
            style={{
              left: `calc(3.125rem + (100% - 3.125rem) * ${(ac + 0.5) / columns.length})`,
              top: `calc(100% * ${ar / rows.length} - 6px)`,
              transform: `translate(${ac < 2 ? "-25%" : ac > columns.length - 3 ? "-75%" : "-50%"}, -100%)`,
            }}
          >
            {describe(ar, ac)}
          </div>
        )}
        <p id={`${uid}-read`} className="sr-only" aria-live="polite">
          {at ? describe(ar, ac) : ""}
        </p>
      </div>
      <div aria-hidden className="mt-3 grid gap-x-0.5 border-t border-line pt-2.5 @xs:gap-x-1.5" style={grid}>
        <span />
        {columns.map((c, ci) => (
          <span key={c} className={`text-center text-caption leading-4 transition-colors ${at && at[1] === ci ? "font-medium text-ink" : "text-ink-muted"}`}>
            {c}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Audience growth and engagement                                                                 */
/* ---------------------------------------------------------------------------------------------- */

function GrowthCard({
  channels,
  trends,
  followersChange,
  colorOf,
  locale,
  level,
  t,
}: {
  channels: SocialDashboardChannel[];
  trends: SocialDashboardTrend[];
  followersChange?: number;
  colorOf: (id: string) => string;
  locale: string;
  level: HeadingLevel;
  t: SocialDashboardLabels;
}) {
  const reduce = useReduceMotion();
  const [trendId, setTrendId] = useState(trends[0]?.id ?? "");
  const [focus, setFocus] = useState<string | null>(null);
  const trend = trends.find((tr) => tr.id === trendId) ?? trends[0];
  const percent = (share: number) => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(share / 100);
  const total = channels.reduce((n, c) => n + c.followers, 0);
  const axis = (v: number) => new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(v);
  return (
    <Panel
      title={t.growth}
      level={level}
      action={<CardPick label={t.granularity} value={trend?.id ?? ""} options={trends} onChange={setTrendId} />}
      className="flex flex-col"
    >
      <div className="mt-4 flex min-h-0 flex-1 flex-col gap-6 @3xl:flex-row @3xl:gap-0">
        <div className="flex shrink-0 flex-col @3xl:w-60 @3xl:border-e @3xl:border-line @3xl:pe-6">
          <div className="border-b border-line pb-5">
            <p className="text-label leading-5 text-ink-muted">{t.totalFollowers}</p>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-display-sm font-semibold leading-9 tracking-[-0.03em] tabular-nums text-ink">{total.toLocaleString(locale)}</span>
              {followersChange !== undefined && <Delta locale={locale} value={followersChange} />}
            </p>
          </div>
          <ul className="flex flex-col gap-5 pt-5">
            {channels.map((c, i) => {
              const share = total ? (c.followers / total) * 100 : 0;
              return (
                <li key={c.id} onPointerEnter={() => setFocus(c.id)} onPointerLeave={() => setFocus(null)}>
                  <p className="flex items-center gap-2 text-body font-medium leading-5 text-ink">
                    <span aria-hidden className={`size-2.5 rounded-mini ${seriesBg[i % seriesBg.length]}`} />
                    {c.name}
                    <span className="ms-auto text-label font-normal tabular-nums text-ink-muted">
                      <span aria-hidden>{percent(share)}</span>
                      <span className="sr-only">{fillLabel(t.ofFollowers, { share: percent(share) })}</span>
                    </span>
                  </p>
                  <span aria-hidden className="mt-2 block h-4 overflow-hidden rounded-mini bg-inset" style={{ backgroundImage: HATCH }}>
                    <span className={`block h-full rounded-mini ${seriesBg[i % seriesBg.length]} ${reduce ? "" : "transition-[width] duration-300 ease-glide"}`} style={{ width: `${share}%` }} />
                  </span>
                  <p className="mt-2 flex flex-wrap gap-x-3.5 text-caption leading-4 text-ink-muted">
                    {(
                      [
                        [t.likes, c.likes],
                        [t.comments, c.comments],
                        [t.shares, c.shares],
                      ] as const
                    ).map(([label, v]) => (
                      <span key={label} className="whitespace-nowrap">
                        {label} <span className="font-semibold tabular-nums text-ink">{compact(v, locale)}</span>
                      </span>
                    ))}
                  </p>
                </li>
              );
            })}
          </ul>
        </div>
        <LineChart
          className="min-w-0 flex-1 @3xl:ps-6"
          categories={trend?.categories ?? []}
          series={channels.map((c) => {
            const color = colorOf(c.id);
            return { name: c.name, values: trend?.values[c.id] ?? [], color: focus && focus !== c.id ? `color-mix(in oklab, ${color} 28%, transparent)` : color };
          })}
          format={(v) => Math.round(v).toLocaleString(locale)}
          formatAxis={axis}
          height={280}
          label={t.engagementChart(trend?.label ?? "")}
          labels={{ category: trend ? t.chartCategory(trend) : t.chartPeriod }}
        />
      </div>
    </Panel>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Audience by age                                                                                */
/* ---------------------------------------------------------------------------------------------- */

function AgeCard({ ages, description, locale, level, t }: { ages: SocialDashboardAgeGroup[]; description?: string; locale: string; level: HeadingLevel; t: SocialDashboardLabels }) {
  const [groupId, setGroupId] = useState(ages[0]?.id ?? "");
  const group = ages.find((a) => a.id === groupId) ?? ages[0];
  return (
    <Panel title={t.audienceByAge} level={level} description={description} action={<CardPick label={t.ageBreakdown} value={group?.id ?? ""} options={ages} onChange={setGroupId} />}>
      {group && group.bands.length > 0 ? (
        <PieChart
          key={group.id}
          variant="donut"
          className="mt-4"
          slices={group.bands.map((b) => ({ label: b.label, value: b.value }))}
          format={(v) => compact(v, locale)}
          labels={{ total: group.label }}
          locale={locale}
          size={176}
        />
      ) : (
        <p className="py-10 text-center text-label leading-5 text-ink-muted">{t.noAgeData}</p>
      )}
    </Panel>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Growth by country                                                                              */
/* ---------------------------------------------------------------------------------------------- */

const WORLD_DOTS = worldDotsPath();

function CountryCard({ countries, metrics, locale, level, t }: { countries: SocialDashboardCountry[]; metrics: { id: string; label: string }[]; locale: string; level: HeadingLevel; t: SocialDashboardLabels }) {
  const [metricId, setMetricId] = useState(metrics[0]?.id ?? "");
  // Hovering or focusing a country shows it on the map; pressing its chip keeps it there.
  const [hovered, setActive] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const active = hovered ?? pinned;
  const metric = metrics.find((m) => m.id === metricId) ?? metrics[0];
  const shareOf = (c: SocialDashboardCountry) => c.values[metric?.id ?? ""] ?? 0;
  const list = [...countries].sort((a, b) => shareOf(b) - shareOf(a));
  const max = Math.max(1, ...list.map(shareOf));
  const shown = active ? list.find((c) => c.code === active) : undefined;
  const percent = (c: SocialDashboardCountry) => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 2 }).format(shareOf(c) / 100);
  const summary = fillLabel(t.countrySummary, { measure: metric?.label ?? t.share, countries: list.map((c) => fillLabel(t.countryValue, { name: c.name, share: percent(c) })).join(", ") });
  return (
    <Panel title={t.growthByCountry} level={level} action={<CardPick label={t.countryMeasure} value={metric?.id ?? ""} options={metrics} onChange={setMetricId} />}>
      <ul aria-label={t.topCountries} className="mt-4 flex flex-wrap gap-1.5">
        {list.slice(0, 4).map((c) => (
          <li key={c.code}>
            <button
              type="button"
              onPointerEnter={() => setActive(c.code)}
              onPointerLeave={() => setActive(null)}
              onFocus={() => setActive(c.code)}
              onBlur={() => setActive(null)}
              onClick={() => setPinned(pinned === c.code ? null : c.code)}
              aria-pressed={pinned === c.code}
              aria-label={fillLabel(t.countryShare, { name: c.name, share: percent(c) })}
              className={`flex h-7 cursor-pointer items-center gap-1.5 rounded-control-xs px-2 text-label font-medium leading-5 whitespace-nowrap outline-none transition-[opacity,background-color] focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel ${
                active === c.code ? "bg-signal-wash text-signal-ink" : "bg-inset text-ink"
              } ${active && active !== c.code ? "opacity-60" : ""}`}
            >
              <span aria-hidden className="size-1.5 rounded-full bg-signal" />
              {c.short ?? c.code}
              <span className="tabular-nums text-ink-muted">{percent(c)}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="relative mt-4 w-full" style={{ aspectRatio: `${WORLD_GRID.cols} / ${WORLD_ROWS}` }} onPointerLeave={() => setActive(null)}>
        <svg role="img" aria-label={summary} viewBox={`0 0 ${WORLD_GRID.cols} ${WORLD_ROWS}`} className="absolute inset-0 size-full">
          <path d={WORLD_DOTS} strokeWidth={0.56} strokeLinecap="round" style={{ stroke: "var(--kiln-rail-strong)" }} />
          {list.map((c) => {
            const { x, y } = worldPlace(c.lat, c.lon);
            const k = 0.55 + (shareOf(c) / max) * 0.75;
            const on = active === c.code;
            return (
              <g key={c.code} transform={`translate(${x} ${y})`} onPointerEnter={() => setActive(c.code)} className="cursor-pointer">
                <rect x={-1.6 * k} y={-1.6 * k} width={3.2 * k} height={3.2 * k} rx={0.6} className="transition-opacity duration-200" style={{ fill: "var(--kiln-signal)", opacity: on ? 0.36 : 0.18 }} />
                <rect x={-0.62} y={-0.62} width={1.24} height={1.24} rx={0.25} style={{ fill: "var(--kiln-signal)" }} />
              </g>
            );
          })}
        </svg>
        {shown && (
          <div
            aria-hidden
            className="pointer-events-none absolute z-10 rounded-control-xs bg-contrast px-2.5 py-1.5 text-caption leading-4 whitespace-nowrap text-on-contrast shadow-floating"
            style={{ left: `${(worldPlace(shown.lat, shown.lon).x / WORLD_GRID.cols) * 100}%`, top: `${(worldPlace(shown.lat, shown.lon).y / WORLD_ROWS) * 100}%`, transform: "translate(-50%, calc(-100% - 10px))" }}
          >
            <span className="font-semibold">{shown.name}</span> · {percent(shown)}
          </div>
        )}
      </div>
    </Panel>
  );
}
