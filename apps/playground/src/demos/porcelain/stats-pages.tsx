import { Avatar, BellButton, Button, DropdownMenu, toast } from "@kiln/ui/porcelain";
import {
  SocialDashboard,
  SocialOverview,
  WorkforceCommand,
  WorkforceShowcase,
  type SocialDashboardActivity,
  type SocialDashboardAgeGroup,
  type SocialDashboardChannel,
  type SocialDashboardCountry,
  type SocialDashboardGoal,
  type SocialDashboardPeriod,
  type SocialDashboardTrend,
  type SocialDashboardUpcoming,
  type SocialOverviewBreakdownRow,
  type SocialOverviewChannel,
  type SocialOverviewMetric,
  type SocialOverviewPost,
  type SocialOverviewSeries,
  type WorkforceCommandGroup,
  type WorkforceCommandItem,
  type WorkforceShowcaseAgent,
} from "@kiln/ui/porcelain/blocks";
import { ChartNoAxesColumn, FileText, Inbox, LifeBuoy, MessagesSquare, Plus, Scale, UserPlus } from "lucide-react";
import { useState } from "react";
import type { Demo } from "../types";

// Sample data is invented for the playground. The blocks take everything through props.

/* Social overview -------------------------------------------------------------------------------- */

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

function SocialOverviewDemo() {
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

/* Social dashboard ------------------------------------------------------------------------------- */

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

function SocialDashboardDemo() {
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

/* Workforce showcase ----------------------------------------------------------------------------- */

const WS_AGENTS: WorkforceShowcaseAgent[] = [
  {
    id: "agent-iris",
    name: "Iris",
    role: "Support agent",
    description: "Answers common questions in seconds, tags every ticket and hands tricky cases to the right teammate.",
    lastActive: "5 minutes ago",
  },
  {
    id: "agent-otto",
    name: "Otto",
    role: "Finance analyst",
    description: "Reconciles invoices against the ledger each night and flags anything that does not add up by morning.",
    lastActive: "1 hour ago",
  },
];

function WorkforceShowcaseDemo() {
  return (
    <WorkforceShowcase
      headingLevel={3}
      agents={WS_AGENTS}
      description="Deploy specialised agents that work around the clock, from support to finance, each one built for a single role."
      onAgentCall={(agent) => toast(`Calling ${agent.name}…`)}
      onAgentConfigure={(agent) => toast(`${agent.name}'s settings`, { description: "Tools, permissions and working hours." })}
      action={
        <Button shape="rounded" leadingIcon={<UserPlus />}>
          Add agent
        </Button>
      }
    />
  );
}

/* Workforce command ------------------------------------------------------------------------------ */

const WC_GROUPS: WorkforceCommandGroup[] = [
  {
    id: "agents",
    label: "Agents",
    items: [
      { id: "iris", label: "Iris · Support", description: "Hand the support queue to Iris", icon: <LifeBuoy />, agent: "Iris" },
      { id: "otto", label: "Otto · Finance analyst", description: "Ask for this month's spending report", icon: <ChartNoAxesColumn />, agent: "Otto" },
      { id: "juno", label: "Juno · Legal reviewer", description: "Check a contract against our standard terms", icon: <Scale />, agent: "Juno" },
    ],
  },
  {
    id: "actions",
    label: "Actions",
    items: [
      { id: "triage", label: "Triage new support tickets", description: "14 tickets waiting in the queue", icon: <Inbox />, agent: "Iris" },
      { id: "notes", label: "Draft this week's release notes", description: "From the 23 merged pull requests", icon: <FileText />, agent: "Otto" },
      { id: "feedback", label: "Summarise customer feedback", description: "Across 52 recent conversations", icon: <MessagesSquare />, agent: "Iris" },
    ],
  },
];

/** Stands in for your agent API: the hand-off takes a moment. */
const wcHandOff = (_item: WorkforceCommandItem) => new Promise((resolve) => setTimeout(resolve, 1200));

function WorkforceCommandDemo() {
  return (
    <WorkforceCommand
      headingLevel={3}
      groups={WC_GROUPS}
      onRun={wcHandOff}
      onlineCount={3}
      description="Summon any agent or run a task from anywhere. One keystroke opens your whole workforce."
    />
  );
}

/* The demos -------------------------------------------------------------------------------------- */

export const statsPagesDemos: Demo[] = [
  {
    slug: "social-overview",
    name: "Social overview",
    category: "blocks",
    origin: "ported",
    summary: "A social media page with a card per channel, revenue over time, the audience breakdown, a week of scheduled posts and each post's insights.",
    keywords: ["social media dashboard", "creator analytics", "content calendar", "post scheduler", "audience insights", "followers", "channel stats", "marketing dashboard"],
    span: "full",
    render: () => <SocialOverviewDemo />,
  },
  {
    slug: "social-dashboard",
    name: "Social dashboard",
    category: "blocks",
    origin: "ported",
    summary: "A social channels dashboard: today's tally on a goal gauge, audience growth with engagement lines, the busiest hours, and the audience by age and country.",
    keywords: ["analytics dashboard", "social analytics", "engagement chart", "heatmap", "world map", "audience demographics", "KPI dashboard", "admin overview"],
    span: "full",
    render: () => <SocialDashboardDemo />,
  },
  {
    slug: "workforce-showcase",
    name: "Workforce showcase",
    category: "blocks",
    origin: "ported",
    summary: "A landing section that introduces AI agents with a featured agent card between a faded neighbour and an empty slot, over a heading and a call to action.",
    keywords: ["AI agents", "agent cards", "team section", "hero section", "AI workforce", "feature section", "landing page"],
    span: "full",
    render: () => <WorkforceShowcaseDemo />,
  },
  {
    slug: "workforce-command",
    name: "Workforce command",
    category: "blocks",
    origin: "ported",
    summary: "A landing section with a command palette in the page that searches AI agents and tasks, runs one with Enter and reports the hand-off.",
    keywords: ["command menu", "cmdk", "spotlight search", "AI agents", "inline command palette", "launcher", "hero section"],
    span: "full",
    render: () => <WorkforceCommandDemo />,
  },
];
