# Week dashboard

Liquid Glass theme · Blocks · block · ported from Panelo UI (MIT)

A personal work page with sprint hours, delivery against a goal, the latest activity and tabs for issues on you, opened by you and watched.

```tsx
import { WeekDashboard } from "@kilnui/react/glass/blocks";
```

Search words: my work, personal dashboard, issues assigned to me, my issues, sprint hours, activity feed, home dashboard, linear my issues.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { useState } from "react";
import { Avatar, Badge, Button } from "@kilnui/react/glass";
import {
  WeekDashboard,
  type WeekDashboardActivity,
  type WeekDashboardCycle,
  type WeekDashboardDeliveryGroup,
  type WeekDashboardIssue,
} from "@kilnui/react/glass/blocks";
import { MessageCircle } from "lucide-react";

// The sample is one Wednesday afternoon in March. Leave `now` out in an app: the block then follows the clock.
const WEEK_NOW = new Date(2027, 2, 10, 14, 5);
const WEEK_TODAY = new Date(2027, 2, 10);

const weekDay = (offset: number) => new Date(WEEK_TODAY.getFullYear(), WEEK_TODAY.getMonth(), WEEK_TODAY.getDate() + offset);

const minutesAgo = (minutes: number) => new Date(+WEEK_NOW - minutes * 60_000);

const WEEK_PEOPLE = {
  ines: { id: "ines", name: "Ines Albrecht" },
  kwame: { id: "kwame", name: "Kwame Mensah" },
  sofia: { id: "sofia", name: "Sofia Marchetti" },
  rafael: { id: "rafael", name: "Rafael Ortiz" },
  mei: { id: "mei", name: "Mei Tanaka" },
  arjun: { id: "arjun", name: "Arjun Patel" },
};

const WEEK_ISSUES: WeekDashboardIssue[] = [
  { id: "APP-231", title: "Crash when rotating during checkout", status: "in-progress", project: "Mobile app", due: weekDay(1), assignee: WEEK_PEOPLE.ines, relations: ["assigned", "watching"], progress: 0.6 },
  { id: "APP-219", title: "Haptics on pull to refresh", status: "in-review", project: "Mobile app", due: weekDay(0), assignee: WEEK_PEOPLE.ines, relations: ["assigned"], progress: 0.9 },
  { id: "APP-228", title: "Save draft replies offline", status: "todo", project: "Mobile app", due: weekDay(3), assignee: WEEK_PEOPLE.ines, relations: ["assigned"], progress: 0.1 },
  { id: "BIL-104", title: "Proration preview on plan change", status: "in-progress", project: "Billing", due: weekDay(4), assignee: WEEK_PEOPLE.ines, relations: ["assigned", "created"], progress: 0.4 },
  { id: "BIL-099", title: "Receipt email shows the wrong tax label", status: "done", project: "Billing", due: weekDay(-1), assignee: WEEK_PEOPLE.ines, relations: ["assigned"], progress: 1 },
  { id: "BIL-110", title: "Dunning email schedule", status: "backlog", project: "Billing", assignee: WEEK_PEOPLE.kwame, relations: ["created"] },
  { id: "BIL-112", title: "Refunds for annual plans", status: "todo", project: "Billing", due: weekDay(8), assignee: WEEK_PEOPLE.arjun, relations: ["created"], progress: 0 },
  { id: "WEB-077", title: "Pricing page FAQ accordion", status: "todo", project: "Website", due: weekDay(6), assignee: WEEK_PEOPLE.sofia, relations: ["created", "watching"], progress: 0.2 },
  { id: "WEB-085", title: "Cookie banner focus order", status: "done", project: "Website", assignee: WEEK_PEOPLE.sofia, relations: ["created"], progress: 1 },
  { id: "WEB-081", title: "Docs pages load slowly on 3G", status: "blocked", project: "Website", due: weekDay(2), assignee: WEEK_PEOPLE.rafael, relations: ["watching"], progress: 0.3 },
  { id: "APP-240", title: "Widget shows a stale balance", status: "in-review", project: "Mobile app", due: weekDay(1), assignee: WEEK_PEOPLE.mei, relations: ["watching"], progress: 0.8 },
  { id: "APP-236", title: "Deep links open the wrong tab", status: "backlog", project: "Mobile app", assignee: WEEK_PEOPLE.kwame, relations: ["watching"] },
];

// Five days of 24 team hours: days gone are spent, today is half and half, the rest is booked.
const weekSprint = (first: Date, spent: number[], booked: number[]) =>
  [0, 1, 2, 3, 4].map((i) => {
    const date = new Date(first.getFullYear(), first.getMonth(), first.getDate() + i);
    const past = +date < +WEEK_TODAY;
    const today = +date === +WEEK_TODAY;
    return {
      label: date.toLocaleDateString("en-US", { weekday: "short" }),
      date,
      spent: past ? spent[i] : today ? Math.round(spent[i] / 2) : 0,
      booked: past ? 0 : today ? Math.round(booked[i] / 2) : booked[i],
    };
  });

const WEEK_CYCLES: WeekDashboardCycle[] = [
  { id: "current", label: "This cycle", name: "Cycle 14", detail: "2 days left", days: weekSprint(weekDay(-2), [19, 21, 17, 20, 18], [16, 18, 15, 17, 12]) },
  { id: "last", label: "Last cycle", name: "Cycle 13", detail: "Closed", days: weekSprint(weekDay(-9), [20, 22, 18, 21, 15], [0, 0, 0, 0, 0]) },
];

const WEEK_DELIVERY: WeekDashboardDeliveryGroup[] = [
  {
    id: "mobile",
    label: "Mobile app",
    rows: [
      { person: WEEK_PEOPLE.ines, value: 92, change: 6 },
      { person: WEEK_PEOPLE.rafael, value: 88, change: 0 },
      { person: WEEK_PEOPLE.kwame, value: 84, change: 3 },
      { person: WEEK_PEOPLE.mei, value: 71, change: -5 },
      { person: WEEK_PEOPLE.arjun, value: 22, change: -9 },
    ],
  },
  {
    id: "billing",
    label: "Billing",
    rows: [
      { person: WEEK_PEOPLE.arjun, value: 90, change: 8 },
      { person: WEEK_PEOPLE.sofia, value: 83, change: 5 },
      { person: WEEK_PEOPLE.ines, value: 78, change: -4 },
      { person: WEEK_PEOPLE.kwame, value: 69, change: -2 },
    ],
  },
];

const WEEK_ACTIVITY: WeekDashboardActivity[] = [
  {
    id: "a1",
    actor: WEEK_PEOPLE.kwame,
    kind: "handoff",
    at: minutesAgo(12),
    issue: "APP-231",
    project: "Mobile app",
    unread: true,
    summary: (
      <>
        <strong>Kwame</strong> handed you <strong>APP-231</strong>
      </>
    ),
  },
  {
    id: "a2",
    actor: WEEK_PEOPLE.mei,
    kind: "reply",
    at: minutesAgo(48),
    issue: "APP-219",
    project: "Mobile app",
    unread: true,
    mention: true,
    summary: (
      <>
        <strong>Mei</strong> on <strong>APP-219</strong>: “@Ines does the tick feel late to you?”
      </>
    ),
  },
  {
    id: "a3",
    actor: WEEK_PEOPLE.arjun,
    kind: "shipped",
    at: minutesAgo(190),
    issue: "BIL-099",
    project: "Billing",
    summary: (
      <>
        <strong>Arjun</strong> shipped <strong>BIL-099</strong>
      </>
    ),
  },
  {
    id: "a4",
    actor: WEEK_PEOPLE.rafael,
    kind: "risk",
    at: minutesAgo(320),
    issue: "WEB-081",
    project: "Website",
    unread: true,
    summary: (
      <>
        <strong>Rafael</strong> flagged <strong>WEB-081</strong> as at risk
      </>
    ),
  },
  {
    id: "a5",
    actor: WEEK_PEOPLE.sofia,
    kind: "reply",
    at: minutesAgo(26 * 60),
    issue: "WEB-077",
    project: "Website",
    summary: (
      <>
        <strong>Sofia</strong> on <strong>WEB-077</strong>: “Copy is in, ready for a look.”
      </>
    ),
  },
  {
    id: "a6",
    actor: WEEK_PEOPLE.kwame,
    kind: "shipped",
    at: minutesAgo(29 * 60),
    issue: "BIL-104",
    project: "Billing",
    summary: (
      <>
        <strong>Kwame</strong> shipped the API half of <strong>BIL-104</strong>
      </>
    ),
  },
  {
    id: "a7",
    actor: WEEK_PEOPLE.mei,
    kind: "handoff",
    at: minutesAgo(52 * 60),
    issue: "APP-228",
    project: "Mobile app",
    summary: (
      <>
        <strong>Mei</strong> handed you <strong>APP-228</strong>
      </>
    ),
  },
  {
    id: "a8",
    actor: WEEK_PEOPLE.sofia,
    kind: "reply",
    at: minutesAgo(76 * 60),
    issue: "WEB-085",
    project: "Website",
    mention: true,
    summary: (
      <>
        <strong>Sofia</strong> on <strong>WEB-085</strong>: “@Ines thanks, the order reads right now.”
      </>
    ),
  },
];

function WeekDashboardTeammate() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <Avatar name="Kwame Mensah" size="lg" status="online" />
        <div className="min-w-0">
          <p className="truncate text-body font-semibold text-ink">Kwame Mensah</p>
          <p className="truncate text-caption text-ink-muted">Mobile lead · Accra</p>
        </div>
      </div>
      <Badge tone="accent" dot>
        Pairing with you on APP-231
      </Badge>
      <dl className="grid gap-2 text-label">
        <div className="flex justify-between gap-3">
          <dt className="text-ink-muted">Local time</dt>
          <dd className="text-ink">2:40 PM</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-ink-muted">This cycle</dt>
          <dd className="text-ink tabular-nums">6 of 8 shipped</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-ink-muted">Out of office</dt>
          <dd className="text-ink">Next Friday</dd>
        </div>
      </dl>
      <Button variant="secondary" size="sm" leadingIcon={<MessageCircle />}>
        Message Kwame
      </Button>
    </div>
  );
}

export default function WeekDashboardDemo() {
  const [activity, setActivity] = useState(WEEK_ACTIVITY);
  return (
    <WeekDashboard
      headingLevel={3}
      now={WEEK_NOW}
      issues={WEEK_ISSUES}
      cycles={WEEK_CYCLES}
      delivery={WEEK_DELIVERY}
      activity={activity}
      viewers={[WEEK_PEOPLE.kwame, WEEK_PEOPLE.mei, WEEK_PEOPLE.sofia]}
      status="Synced just now"
      live
      onActivityRead={(entry) => setActivity((list) => list.map((a) => (a.id === entry.id ? { ...a, unread: false } : a)))}
      onActivityMute={(entry) => setActivity((list) => list.filter((a) => a.issue !== entry.issue))}
      aside={<WeekDashboardTeammate />}
      asideLabel="Teammate"
    />
  );
}
```

## API

### WeekDashboard

`WeekDashboard(props: WeekDashboardProps)`. Defaults: `goal = 80`, `activity = []`, `live = false`, `defaultTab = "overview"`, `asideLabel = "Details"`, `title = "My week"`, `headingLevel = 2`, `locale = "en-US"`, `className = ""`.

```ts
export interface WeekDashboardProps extends Omit<ComponentProps<"section">, "title" | "children" | "defaultValue"> {
  /** Everything on you, opened by you or watched by you. Each tab lists the issues with its relation. */
  issues: WeekDashboardIssue[];
  /** Sprints for the Sprint hours card, the current one first. Without them the card is left out. */
  cycles?: WeekDashboardCycle[];
  /** Projects for the Delivery card. Without them the card is left out. */
  delivery?: WeekDashboardDeliveryGroup[];
  /** The delivery goal in percent, drawn as a dashed line (default 80). */
  goal?: number;
  /** Activity on the issues you follow, any order; newest shows first. */
  activity?: WeekDashboardActivity[];
  /** Who else has the page open, shown as faces in the header. */
  viewers?: WeekDashboardPerson[];
  /** A muted line in the header, e.g. "Synced just now". */
  status?: ReactNode;
  /** Shows a Live pill in the header, for a page that updates as people work. */
  live?: boolean;
  /** The open tab, when you control it. */
  tab?: WeekDashboardTab;
  /** The tab to start on (default "overview"). */
  defaultTab?: WeekDashboardTab;
  onTabChange?: (tab: WeekDashboardTab) => void;
  /** Called when an issue row is chosen. Rows with an `href` are links and navigate too. */
  onIssueOpen?: (issue: WeekDashboardIssue) => void;
  /** Adds New issue to the empty lists. */
  onNewIssue?: () => void;
  /** Called when an entry is opened or marked read. The dot goes at once; update `unread` to keep it gone. */
  onActivityRead?: (entry: WeekDashboardActivity) => void;
  /** Adds "Mute this thread" to each entry's menu. */
  onActivityMute?: (entry: WeekDashboardActivity) => void;
  /** A side column, e.g. a teammate card. It folds into a drawer behind a button when the block is narrow. */
  aside?: ReactNode;
  /** Names the side column and its button, e.g. "Teammate" (default "Details"). */
  asideLabel?: string;
  /** Pin "now", e.g. for tests and screenshots. Otherwise the real clock, read after mount and every 30 seconds. */
  now?: Date;
  /** The heading, e.g. "My week" (default). */
  title?: ReactNode;
  /** After the heading. Default: today's date, e.g. "Tue, Nov 10". */
  description?: ReactNode;
  /** One control at the end of the header, e.g. a New issue button. */
  action?: ReactNode;
  /** Heading level for the title; the cards and lists are one level below (default 2). */
  headingLevel?: HeadingLevel;
  /** BCP 47 locale for the dates and numbers it writes, e.g. "de-DE" (default "en-US"). */
  locale?: string;
  /** The words it writes itself, e.g. `{ overview: "Übersicht", live: "Live" }`. Pass `statuses` and `kinds` whole. */
  labels?: Partial<WeekDashboardLabels>;
  className?: string;
}
```

### Types

```ts
export type WeekDashboardTab = "overview" | "assigned" | "created" | "watching" | "activity";

/** How an issue relates to you: on you, opened by you, or one you watch. An issue can have several. */
export type WeekDashboardRelation = "assigned" | "created" | "watching";

/** What an activity entry is: work handed to you, a reply, something shipped, or a risk raised. */
export type WeekDashboardActivityKind = "handoff" | "reply" | "shipped" | "risk";

export interface WeekDashboardPerson {
  id?: string;
  /** e.g. "Ines Albrecht". */
  name: string;
  /** A photo URL. Without one the avatar shows an initial. */
  src?: string;
}

export interface WeekDashboardIssue {
  /** Shown in mono before the title, e.g. "APP-214". */
  id: string;
  /** e.g. "Offline queue drops edits after relaunch". */
  title: string;
  status: WorkflowStatus;
  /** e.g. "Mobile app". */
  project?: string;
  due?: Date;
  assignee?: WeekDashboardPerson;
  /** Which tabs list it, e.g. ["assigned", "watching"]. */
  relations: WeekDashboardRelation[];
  /** How far along it is, 0 to 1, drawn as a small ring, e.g. 0.6. */
  progress?: number;
  /** Makes the row a link, e.g. "/issues/app-214". */
  href?: string;
}

export interface WeekDashboardCycleDay {
  /** The short day under the column, e.g. "Tue". Today reads "Today". */
  label: string;
  date: Date;
  /** Team hours logged that day, e.g. 14. */
  spent: number;
  /** Hours planned but not logged yet, e.g. 6. */
  booked: number;
}

/** One sprint or cycle for the Sprint hours card. */
export interface WeekDashboardCycle {
  id: string;
  /** The picker's label, e.g. "This sprint". */
  label: string;
  /** The card's subtitle, e.g. "Cycle 14". */
  name: string;
  /** After the name, e.g. "4 days left". */
  detail?: string;
  /** How many team hours a day holds, the height of a column (default 24). */
  dayHours?: number;
  days: WeekDashboardCycleDay[];
}

export interface WeekDashboardDeliveryRow {
  person: WeekDashboardPerson;
  /** Shipped as a share of committed, in percent, e.g. 86. */
  value: number;
  /** Change on the last sprint in points, e.g. 6 or -4. */
  change?: number;
}

/** A project (or team) for the Delivery card. */
export interface WeekDashboardDeliveryGroup {
  id: string;
  /** e.g. "Mobile app". */
  label: string;
  rows: WeekDashboardDeliveryRow[];
}

export interface WeekDashboardActivity {
  id: string;
  actor: WeekDashboardPerson;
  /** The line itself; `<strong>` marks names and issues, e.g. `<><strong>Ines</strong> handed you <strong>APP-214</strong></>`. */
  summary: ReactNode;
  kind: WeekDashboardActivityKind;
  at: Date;
  /** The issue id it is about. Opening the entry jumps to that issue in its tab. */
  issue?: string;
  /** e.g. "Billing". */
  project?: string;
  /** You were @mentioned: it shows under Mentions. */
  mention?: boolean;
  /** Not read yet: a dot marks it until it is opened or marked read. */
  unread?: boolean;
}

/** Every word Week dashboard writes itself, for translation. Dates come in already formatted. */
export interface WeekDashboardLabels {
  /** The workflow status names, e.g. `{ backlog: "Backlog", todo: "Todo", "in-progress": "In progress", ... }`. */
  statuses: Record<WorkflowStatus, string>;
  /** The activity kinds, e.g. `{ handoff: "Handed off", reply: "Reply", shipped: "Shipped", risk: "At risk" }`. */
  kinds: Record<WeekDashboardActivityKind, string>;

  // The header and tabs
  /** Names the tabs, "My week sections". */
  sections: string;
  /** The first tab, "Overview". */
  overview: string;
  /** The tab of issues on you, "On me". */
  assigned: string;
  /** The tab of issues you opened, "Opened by me". */
  created: string;
  /** The tab of issues you watch, "Watching". */
  watching: string;
  /** The last tab, and the heading of its feed, "Activity". */
  activity: string;
  /** The empty On me tab, "Nothing on you right now". */
  assignedEmpty: string;
  /** The empty Opened by me tab, "You haven't opened any issues". */
  createdEmpty: string;
  /** The empty Watching tab, "You aren't watching anything". */
  watchingEmpty: string;
  /** Names the faces in the header, "Also here: {names}". */
  alsoHere: string;
  /** The pill for a page that updates live, "Live". */
  live: string;
  /** Names the button that opens the side column, e.g. (aside) => `Show ${aside.toLowerCase()}`, with `asideLabel`. */
  showAside: (aside: string) => string;

  // Sprint hours
  /** The card's heading, "Sprint hours". */
  sprintHours: string;
  /** The sprint menu's heading, "Sprint". */
  sprint: string;
  /** Names the sprint menu's button, "Sprint: {sprint}". */
  sprintButton: string;
  /** A number of hours, "{hours}h". */
  hoursShort: string;
  /** After the hours spent, "spent of {total}", with the total in `hoursShort`. */
  spentOf: string;
  /** The line under the figure, e.g. (booked, open) => `${booked}h booked · ${open}h still open`. */
  sprintSummary: (booked: number, open: number) => string;
  /** The line for a day you point at, after its date, e.g. (spent, booked, dayHours) => `4h spent, 2h booked of 24h`. */
  dayDetail: (spent: number, booked: number, dayHours: number) => string;
  /** Names the chart, "{name}: {days}", with the days in `chartDay` joined by "; ". */
  chart: string;
  /** One day in the chart's name, e.g. (day, spent, booked) => `${day} ${spent} hours spent, ${booked} booked`. */
  chartDay: (day: string, spent: number, booked: number) => string;
  /** Today's column, and the first day heading in Activity, "Today". */
  today: string;
  /** Names the chart's key, "Legend". */
  legend: string;
  /** The key for hours spent, "Spent". */
  spent: string;
  /** The key for hours booked, "Booked". */
  booked: string;
  /** The key for hours left, "Open". */
  open: string;

  // Delivery
  /** The card's heading, "Delivery". */
  delivery: string;
  /** The line under it, "Shipped vs. committed · {figure} at goal", with `deliveryFigure` in ink. */
  deliverySummary: string;
  /** How many are at goal, "{count} of {total}". */
  deliveryFigure: string;
  /** The project menu's heading, "Project". */
  project: string;
  /** Names the project menu's button, "Project: {project}". */
  projectButton: string;
  /** Read for a row, e.g. (name, value, change) => `${name}: shipped ${value}% of committed issues, up ${change} points on last sprint`. */
  deliveryRow: (name: string, value: number, change?: number) => string;
  /** A change of zero, "±0". */
  noChange: string;
  /** The goal line's key, "Goal {goal}". */
  goal: string;
  /** What the changes compare with, "vs. last sprint". */
  versusLast: string;

  // Activity
  /** The overview's feed heading, "Latest". */
  latest: string;
  /** Names a feed's filter, e.g. (feed) => `Show in ${feed.toLowerCase()}`. */
  showIn: (feed: string) => string;
  /** The filter's first option, "All". */
  all: string;
  /** The filter's option for mentions, "Mentions". */
  mentions: string;
  /** The filter's option for replies, "Replies". */
  replies: string;
  /** The empty feed, "Quiet so far. Changes to issues you follow land here." */
  allEmpty: string;
  /** The empty feed of mentions, "No mentions yet. When someone @mentions you, it lands here." */
  mentionsEmpty: string;
  /** The empty feed of replies, "No replies yet. Replies on issues you follow land here." */
  repliesEmpty: string;
  /** Opens the Activity tab, "See all". */
  seeAll: string;
  /** The day heading for yesterday, and an entry's time from yesterday, "Yesterday". */
  yesterday: string;
  /** An entry's time under a minute ago, "Just now". */
  justNow: string;
  /** An entry's time under an hour ago, "{count}m ago". */
  minutesAgo: string;
  /** An entry's time earlier today, "{count}h ago". */
  hoursAgo: string;
  /** Read before an unread entry, "Unread: ". */
  unread: string;
  /** Names an entry's menu, "Update actions". */
  updateActions: string;
  /** Names the button that opens it, "More for this update". */
  moreForUpdate: string;
  /** Opens the entry's issue, "Open {issue}". */
  openIssue: string;
  /** "Mark as read". */
  markRead: string;
  /** "Mute this thread". */
  mute: string;

  // Work lists
  /** Names the status filter, "Filter by status". */
  filterByStatus: string;
  /** The empty list under a status filter, e.g. (status) => `Nothing ${status.toLowerCase()} here`. */
  nothingInStatus: (status: string) => string;
  /** Its description, "Clear the filter to see the rest." */
  clearFilterHint: string;
  /** The empty list's description, "New issues you take on show up here." */
  newIssuesHint: string;
  /** Clears the status filter, "Show all". */
  showAll: string;
  /** Calls `onNewIssue`, "New issue". */
  newIssue: string;
  /** Read after a title, ", {percent} done". */
  progress: string;
  /** Read after a title, ", assignee {name}". */
  assignee: string;
  /** What the due date is, "Due". */
  due: string;

  // The Kiln components inside
  /** The due dates' Date chips, e.g. `{ today: "Heute" }`. */
  dateChip: Partial<DateChipLabels>;
  /** The side column's Drawer, e.g. `{ close: "Schließen" }`. */
  drawer: Partial<DrawerLabels>;
  /** The faces in the header. */
  avatarGroup: Partial<typeof avatarGroupLabels>;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/week-dashboard. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/week-dashboard.tsx`.
