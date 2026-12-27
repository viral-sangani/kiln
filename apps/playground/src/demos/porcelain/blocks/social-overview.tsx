"use client";

import { Avatar, BellButton } from "@kiln/ui/porcelain";
import {
  SocialOverview,
  type SocialOverviewBreakdownRow,
  type SocialOverviewChannel,
  type SocialOverviewMetric,
  type SocialOverviewPost,
  type SocialOverviewSeries,
} from "@kiln/ui/porcelain/blocks";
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
