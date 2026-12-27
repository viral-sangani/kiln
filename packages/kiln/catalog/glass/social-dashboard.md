# Social dashboard

Liquid Glass theme · Blocks · block · ported from Panelo UI (MIT)

A social channels dashboard: today's tally on a goal gauge, audience growth with engagement lines, the busiest hours, and the audience by age and country.

```tsx
import { SocialDashboard } from "@kilnui/react/glass/blocks";
```

Search words: analytics dashboard, social analytics, engagement chart, heatmap, world map, audience demographics, KPI dashboard, admin overview.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button, DropdownMenu, toast } from "@kilnui/react/glass";
import {
  SocialDashboard,
  type SocialDashboardActivity,
  type SocialDashboardAgeGroup,
  type SocialDashboardChannel,
  type SocialDashboardCountry,
  type SocialDashboardGoal,
  type SocialDashboardPeriod,
  type SocialDashboardTrend,
  type SocialDashboardUpcoming,
} from "@kilnui/react/glass/blocks";
import { Plus } from "lucide-react";
import { useState } from "react";

const SD_PERIODS: SocialDashboardPeriod[] = [
  { id: "7", label: "Last 7 days", days: 7 },
  { id: "30", label: "Last 30 days", days: 30 },
  { id: "90", label: "Last 90 days", days: 90 },
  { id: "365", label: "Last 12 months", days: 365 },
];

/** The numbers below are for 30 days; other periods scale from them. */
const SD_SCALE: Record<string, number> = { "7": 0.25, "30": 1, "90": 2.8, "365": 10.6 };

const SD_CHANNELS: SocialDashboardChannel[] = [
  { id: "instagram", name: "Instagram", followers: 94_310, followersChange: 5.8, likes: 46_200, comments: 2_410, shares: 5_870 },
  { id: "tiktok", name: "TikTok", followers: 41_760, followersChange: -1.2, likes: 8_930, comments: 1_320, shares: 6_480 },
  { id: "linkedin", name: "LinkedIn", followers: 48_120, followersChange: 4.1, likes: 3_870, comments: 3_510, shares: 3_960 },
];

const SD_GOALS: SocialDashboardGoal[] = [
  { id: "followers", label: "Followers", noun: "new followers", goal: 750, values: { instagram: 342, tiktok: 128, linkedin: 94 } },
  { id: "likes", label: "Likes", noun: "likes", goal: 11_000, values: { instagram: 5_910, tiktok: 1_380, linkedin: 2_610 } },
  { id: "comments", label: "Comments", noun: "comments", goal: 1_500, values: { instagram: 470, tiktok: 118, linkedin: 389 } },
];

const SD_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const SD_TRENDS: SocialDashboardTrend[] = [
  {
    id: "monthly",
    label: "Monthly",
    categories: SD_MONTHS,
    values: {
      instagram: [11_200, 18_600, 25_100, 22_900, 19_400, 21_800, 31_200, 44_100, 54_900, 53_200, 47_600, 52_300],
      tiktok: [2_100, 19_800, 35_600, 36_100, 29_200, 31_900, 48_300, 54_700, 56_100, 50_800, 43_200, 45_900],
      linkedin: [18_300, 17_900, 16_800, 18_100, 22_600, 31_700, 44_200, 49_800, 47_300, 38_600, 34_100, 40_200],
    },
  },
  {
    id: "weekly",
    label: "Weekly",
    categories: ["Sep 22", "Sep 29", "Oct 6", "Oct 13", "Oct 20", "Oct 27", "Nov 3", "Nov 10", "Nov 17", "Nov 24", "Dec 1", "Dec 8"],
    values: {
      instagram: [12_600, 13_900, 13_100, 12_400, 11_800, 12_900, 11_300, 11_900, 12_700, 13_400, 12_800, 13_600],
      tiktok: [13_800, 12_900, 13_400, 12_100, 11_600, 10_900, 10_200, 10_800, 11_300, 11_900, 11_100, 11_700],
      linkedin: [11_400, 10_100, 9_700, 9_900, 8_800, 8_500, 8_900, 8_300, 9_600, 10_400, 9_800, 10_300],
    },
  },
];

/** Three-hour slots down, days across: lunch and evenings run hot, weekends late. */
function sdGrid(seed: number, lean: number[], scale = 1) {
  const base = [0.24, 0.45, 1, 0.56, 0.8, 1, 0.32];
  return base.map((b, s) =>
    Array.from({ length: 7 }, (_, d) => {
      const weekend = d >= 5 ? (s >= 4 ? 1.25 : s <= 1 ? 0.6 : 1) : 1;
      const ripple = 0.55 + 0.45 * Math.abs(Math.sin((s + 1) * (d + 2) * seed));
      return Math.round(1500 * b * lean[s] * weekend * ripple * scale);
    }),
  );
}

const SD_ACTIVITY: SocialDashboardActivity = {
  rows: ["6 AM", "9 AM", "12 PM", "3 PM", "6 PM", "9 PM", "12 AM"],
  rowNames: ["6 AM to 9 AM", "9 AM to 12 PM", "12 PM to 3 PM", "3 PM to 6 PM", "6 PM to 9 PM", "9 PM to 12 AM", "12 AM to 3 AM"],
  columns: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  metrics: [
    {
      id: "engagement",
      label: "Engagement",
      noun: "engagements",
      values: { instagram: sdGrid(1.3, [0.6, 0.7, 1, 0.9, 1.1, 1.25, 0.9]), tiktok: sdGrid(2.1, [0.5, 0.6, 0.9, 1, 1.2, 1.3, 1.1]), linkedin: sdGrid(0.7, [1, 1.2, 1.1, 1, 0.7, 0.5, 0.3]) },
    },
    {
      id: "reach",
      label: "Reach",
      noun: "people reached",
      values: { instagram: sdGrid(1.7, [0.6, 0.7, 1, 0.9, 1.1, 1.25, 0.9], 9), tiktok: sdGrid(2.5, [0.5, 0.6, 0.9, 1, 1.2, 1.3, 1.1], 9), linkedin: sdGrid(0.9, [1, 1.2, 1.1, 1, 0.7, 0.5, 0.3], 9) },
    },
  ],
};

/** Followers in each age band. */
const SD_AGE_BANDS = ["13–17", "18–24", "25–34", "35 and over"];

const sdBands = (...values: number[]) => SD_AGE_BANDS.map((label, i) => ({ label, value: values[i] ?? 0 }));

const SD_AGES: SocialDashboardAgeGroup[] = [
  { id: "all", label: "All channels", bands: sdBands(23_480, 92_150, 46_870, 21_690) },
  { id: "instagram", label: "Instagram", bands: sdBands(16_030, 59_410, 13_200, 5_670) },
  { id: "tiktok", label: "TikTok", bands: sdBands(6_510, 22_960, 8_630, 3_660) },
  { id: "linkedin", label: "LinkedIn", bands: sdBands(940, 9_780, 25_040, 12_360) },
];

const SD_COUNTRIES: SocialDashboardCountry[] = [
  { code: "US", name: "United States", lat: 39, lon: -98, values: { followers: 34, reach: 31 } },
  { code: "GB", name: "United Kingdom", short: "UK", lat: 53, lon: -2, values: { followers: 18, reach: 15 } },
  { code: "MX", name: "Mexico", lat: 23, lon: -102, values: { followers: 13, reach: 16 } },
  { code: "DE", name: "Germany", lat: 51, lon: 10, values: { followers: 11, reach: 9 } },
  { code: "KR", name: "South Korea", lat: 36, lon: 128, values: { followers: 9, reach: 12 } },
  { code: "NG", name: "Nigeria", lat: 9, lon: 8, values: { followers: 8, reach: 10 } },
  { code: "NZ", name: "New Zealand", lat: -41, lon: 174, values: { followers: 7, reach: 7 } },
];

const SD_UPCOMING: SocialDashboardUpcoming[] = [
  { id: "u1", channel: "instagram", text: "Behind the scenes of the winter lookbook", when: "in 1 h 20 min" },
  { id: "u2", channel: "linkedin", text: "Five things we learned shipping the new app", when: "in 4 h" },
  { id: "u3", channel: "tiktok", text: "Live Q&A with the design team", when: "tomorrow" },
];

export default function SocialDashboardDemo() {
  const [period, setPeriod] = useState("30");
  const k = SD_SCALE[period] ?? 1;
  // Totals follow the period; an app would load them for it.
  const channels = SD_CHANNELS.map((c) => ({ ...c, likes: Math.round(c.likes * k), comments: Math.round(c.comments * k), shares: Math.round(c.shares * k) }));
  return (
    <SocialDashboard
      headingLevel={3}
      channels={channels}
      goals={SD_GOALS}
      trends={SD_TRENDS}
      activity={SD_ACTIVITY}
      ages={SD_AGES}
      countries={SD_COUNTRIES}
      followersChange={3.6}
      periods={SD_PERIODS}
      period={period}
      onPeriodChange={setPeriod}
      upcoming={SD_UPCOMING}
      action={
        <DropdownMenu
          align="end"
          items={["YouTube", "Threads", "Pinterest"].map((name) => ({ id: name, label: `Connect ${name}`, onSelect: () => toast.success(`${name} connected`, { description: "First numbers arrive within a day." }) }))}
          trigger={
            <Button shape="rounded" leadingIcon={<Plus />} className="flex-1 @md:flex-none">
              Add channel
            </Button>
          }
        />
      }
    />
  );
}
```

## API

### SocialDashboard

A dashboard for social channels: today's tally against a goal with a gauge segment per channel, audience growth
with a year of engagement, the busiest days and hours, the audience by age and by country. The header's period
drives every total; each card has its own switch. It lays itself out by its own width.

`SocialDashboard(props: SocialDashboardProps)`. Defaults: `countryMetrics = DEFAULT_COUNTRY_METRICS`, `locale = "en-US"`, `title = "Dashboard overview"`, `headingLevel = 2`, `className = ""`.

```ts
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
```

### Types

```ts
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
  /** A channel tile's name, "{name}: {followers} followers, {value} {noun} today". */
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

/** A post in the Post schedule popover. */
export interface SocialDashboardUpcoming {
  id: string;
  /** The channel's id. */
  channel: string;
  text: string;
  /** When it goes out, as people read it, e.g. "in 1 h 35 min". */
  when: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/social-dashboard. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/social-dashboard.tsx`.
