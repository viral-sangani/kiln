# Week dashboard

Liquid Glass theme · Blocks · block · ported from Panelo UI (MIT)

A personal work page with sprint hours, delivery against a goal, the latest activity and tabs for issues on you, opened by you and watched.

```tsx
import { WeekDashboard } from "@kiln/ui/glass/blocks";
```

Search words: my work, personal dashboard, issues assigned to me, my issues, sprint hours, activity feed, home dashboard, linear my issues.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { useState } from "react";
import { Avatar, Badge, Button } from "@kiln/ui/glass";
import {
  WeekDashboard,
  type WeekDashboardActivity,
  type WeekDashboardCycle,
  type WeekDashboardDeliveryGroup,
  type WeekDashboardIssue,
} from "@kiln/ui/glass/blocks";
import { MessageCircle } from "lucide-react";

// The sample sprint is the current week, so "Today" and the due dates have something to show.
const WEEK_TODAY = (() => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
})();

const weekDay = (offset: number) => new Date(WEEK_TODAY.getFullYear(), WEEK_TODAY.getMonth(), WEEK_TODAY.getDate() + offset);

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000);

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
  { id: "BIL-099", title: "Invoice PDF shows the wrong tax label", status: "done", project: "Billing", due: weekDay(-1), assignee: WEEK_PEOPLE.ines, relations: ["assigned"], progress: 1 },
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

`WeekDashboard(props: WeekDashboardProps)`. Defaults: `goal = 80`, `activity = []`, `live = false`, `defaultTab = "overview"`, `asideLabel = "Details"`, `title = "My week"`, `headingLevel = 2`, `className = ""`.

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
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/week-dashboard.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/blocks/week-dashboard` in the playground.
