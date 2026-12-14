# Social overview

Liquid Glass theme · Blocks · block · ported from Panelo UI (MIT)

A social media page with a card per channel, revenue over time, the audience breakdown, a week of scheduled posts and each post's insights.

```tsx
import { SocialOverview } from "@kiln/ui/glass/blocks";
```

Search words: social media dashboard, creator analytics, content calendar, post scheduler, audience insights, followers, channel stats, marketing dashboard.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Avatar, BellButton } from "@kiln/ui/glass";
import {
  SocialOverview,
  type SocialOverviewBreakdownRow,
  type SocialOverviewChannel,
  type SocialOverviewMetric,
  type SocialOverviewPost,
  type SocialOverviewSeries,
} from "@kiln/ui/glass/blocks";
import { useState } from "react";

// Sample data is invented for the playground. The blocks take everything through props.
// Dates count back from today, so the schedule always shows the current week.
const SO_TODAY = new Date();

const soDay = (back: number) => new Date(SO_TODAY.getFullYear(), SO_TODAY.getMonth(), SO_TODAY.getDate() - back);

const soLabel = (back: number) => soDay(back).toLocaleDateString("en-US", { month: "short", day: "numeric" });

const soBacks = (n: number) => Array.from({ length: n }, (_, i) => n - 1 - i);

const soWave = (i: number) => 0.82 + 0.22 * Math.sin(i * 1.7) + 0.1 * Math.cos(i * 0.6);

/** Revenue for the last 7, 30 and 90 days: the last week is hand-shaped, earlier days ripple around its average. */
function soRevenue(week: number[], change: [number, number, number]): Record<string, SocialOverviewSeries> {
  const sum = week.reduce((a, b) => a + b, 0);
  return {
    "7": { categories: soBacks(7).map(soLabel), values: week, change: change[0] },
    "30": { categories: soBacks(30).map(soLabel), values: soBacks(30).map((b) => (b < 7 ? week[6 - b] : Math.round((sum / 7) * soWave(b)))), change: change[1] },
    "90": { categories: soBacks(13).map((b) => soLabel(b * 7)), values: soBacks(13).map((b) => (b === 0 ? sum : Math.round(sum * soWave(b + 3)))), change: change[2] },
  };
}

const SO_LOCATIONS: SocialOverviewBreakdownRow[] = [
  { label: "Mexico", value: 152_300 },
  { label: "United States", value: 98_410 },
  { label: "Spain", value: 61_920 },
  { label: "Colombia", value: 44_180 },
  { label: "Canada", value: 27_650 },
];

const SO_AGES: SocialOverviewBreakdownRow[] = [
  { label: "18–24", value: 131_200 },
  { label: "25–34", value: 176_540 },
  { label: "35–44", value: 88_900 },
  { label: "45–54", value: 39_610 },
  { label: "55 and over", value: 21_300 },
];

const SO_GENDERS: SocialOverviewBreakdownRow[] = [
  { label: "Women", value: 248_730 },
  { label: "Men", value: 194_420 },
  { label: "Not specified", value: 14_400 },
];

const soScale = (rows: SocialOverviewBreakdownRow[], k: number) => rows.map((r) => ({ ...r, value: Math.round(r.value * k) }));

const soBreakdowns = (k: number) => ({ location: soScale(SO_LOCATIONS, k), age: soScale(SO_AGES, k), gender: soScale(SO_GENDERS, k) });

const SO_CHANNELS: SocialOverviewChannel[] = [
  {
    id: "youtube",
    name: "YouTube",
    audienceLabel: "Subscribers",
    audience: 592_480,
    growth: { "7": 5_214, "30": 21_870, "90": 63_090 },
    revenue: soRevenue([940, 710, 380, 820, 1_260, 1_580, 1_940], [11.4, 7.9, 19.2]),
    breakdowns: soBreakdowns(1.29),
  },
  {
    id: "instagram",
    name: "Instagram",
    audience: 457_550,
    growth: { "7": 3_108, "30": 12_640, "90": 41_320 },
    revenue: soRevenue([760, 880, 640, 910, 1_120, 1_300, 1_470], [5.6, 4.1, 12.8]),
    breakdowns: soBreakdowns(1),
  },
  {
    id: "tiktok",
    name: "TikTok",
    audience: 318_200,
    growth: { "7": -1_406, "30": -5_980, "90": -9_210 },
    revenue: soRevenue([520, 560, 470, 430, 510, 590, 500], [-2.8, -1.6, 3.1]),
    breakdowns: soBreakdowns(0.7),
  },
  {
    id: "linkedin",
    name: "LinkedIn",
    audience: 21_640,
    growth: { "7": 84, "30": 402, "90": 1_356 },
    revenue: soRevenue([140, 190, 170, 230, 210, 280, 260], [16.2, 8.7, 24.9]),
    breakdowns: soBreakdowns(0.05),
  },
];

/** `day` days from today, at `hour`:`minute`. */
const soAt = (day: number, hour: number, minute = 0) => {
  const d = soDay(-day);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), hour, minute);
};

const soMetrics = (reach: number, engaged: number, followers: number, visits: number, k = 1): SocialOverviewMetric[] => [
  { label: "Accounts reached", value: reach, average: 34, change: 22 * k },
  { label: "Accounts engaged", value: engaged, average: 71, change: -1.8 * k },
  { label: "Followers", value: followers, signed: true, average: 52, change: 2.6 * k },
  { label: "Profile visits", value: visits, signed: true, average: 39, change: -2.4 * k },
];

const soDevices = (desktop: number, tablet: number) => [
  { label: "Desktop", share: desktop, change: -2.9 },
  { label: "Tablet", share: tablet, change: -4.6 },
  { label: "Mobile", share: 100 - desktop - tablet, change: 9.8 },
];

const SO_POSTS: SocialOverviewPost[] = [
  {
    id: "p1",
    channel: "instagram",
    at: soAt(0, 8),
    text: "First light over the salt flats, the hour before anyone else shows up.",
    insights: { metrics: soMetrics(318_440, 214_090, 2_512, 21_870), devices: soDevices(17, 6) },
  },
  {
    id: "p2",
    channel: "linkedin",
    at: soAt(0, 8),
    text: "What a year of slow travel taught us about running a remote studio. Full write-up:",
    link: "ourtrip.example/slow-year",
    insights: { metrics: soMetrics(38_906, 16_220, 188, 2_940, 1.3), devices: soDevices(44, 5) },
  },
  { id: "p3", channel: "tiktok", at: soAt(0, 19), text: "Sixty seconds of the night market, no talking, just sound." },
  {
    id: "p4",
    channel: "instagram",
    at: soAt(-1, 9, 30),
    text: "Coffee, a map and no plan for the morning.",
    insights: { metrics: soMetrics(186_210, 120_980, 1_204, 10_330, 0.8), devices: soDevices(14, 8) },
  },
  { id: "p5", channel: "youtube", at: soAt(-2, 18), text: "New film: nine days along the coast road on one tank of fuel." },
  { id: "p6", channel: "tiktok", at: soAt(1, 12), text: "The packing list for monsoon season, tested the hard way." },
  { id: "p7", channel: "instagram", at: soAt(2, 10, 30), text: "Golden hour from the lookout, worth every switchback." },
  { id: "p8", channel: "linkedin", at: soAt(3, 15), text: "We are hiring a part-time video editor. Remote, flexible hours." },
  { id: "p9", channel: "youtube", at: soAt(4, 9), text: "Ask us anything: a live Q&A from the road." },
  { id: "p10", channel: "instagram", at: soAt(4, 9), text: "A very patient hammock and a very long book." },
];

export default function SocialOverviewDemo() {
  const [posts, setPosts] = useState(SO_POSTS);
  return (
    <SocialOverview
      title="Good morning, Rosa"
      description="Here is how your channels are doing this week"
      channels={SO_CHANNELS}
      posts={posts}
      onPostPublish={(post) => setPosts((list) => list.map((p) => (p.id === post.id ? { ...p, at: new Date() } : p)))}
      onPostDelete={(post) => setPosts((list) => list.filter((p) => p.id !== post.id))}
      exportable
      headingLevel={3}
      action={
        <>
          <BellButton
            count={2}
            panelWidth={300}
            panel={
              <ul className="flex flex-col gap-1 p-3 text-label leading-5 text-ink">
                <li>Your Instagram post reached 300k accounts</li>
                <li className="text-ink-muted">Two posts go out at 9:00 AM on Saturday</li>
              </ul>
            }
          />
          <Avatar name="Rosa Almeida" size="md" />
        </>
      }
    />
  );
}
```

## API

### SocialOverview

A social media page in one block: a card per channel with its audience and change, revenue over time, who the
audience is, the week's posting schedule and how the chosen post did. The header's range drives every card; a
card's arrow points the charts at its channel; pick a day, then a post, to read its insights; search finds a post
in any week. It lays itself out by its own width.

`SocialOverview(props: SocialOverviewProps)`. Defaults: `ranges = DEFAULT_RANGES`, `breakdowns = DEFAULT_BREAKDOWNS`, `posts = []`, `exportable = false`, `exportName = "social-overview"`, `weekStartsOn = 1`, `currency = "USD"`, `locale = "en-US"`, `title = "Social overview"`, `headingLevel = 2`, `className = ""`.

```ts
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
```

### Types

```ts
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
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/social-overview.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/blocks/social-overview` in the playground.
