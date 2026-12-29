/*!
 * Kiln · Porcelain · Week dashboard
 * Ported from Panelo UI (https://github.com/raycanvas-ai/paneloui), components/panelo/blocks/dashboard-pages/sixteen
 * (index.tsx, overview.tsx, work-list.tsx and parts.tsx) @ e619cf0.
 * Copyright (c) 2026 Raycanvas. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: rebuilt on Kiln's Tabs, Filter chips, Segmented control, Dropdown menu, Avatar, Avatar stack,
 * Badge, Date chip, Status icon, Empty state and Drawer with Porcelain tokens; issues, sprint hours, delivery and
 * activity are props, and the block keeps only view state (the tab, the filters, what has been read this visit);
 * the tab works controlled or uncontrolled; delivery figures sit beside their bars, never on the accent; statuses are
 * Kiln's workflow statuses; an aside slot replaces the teammate card and folds into a drawer when narrow; the hover
 * read-outs are no longer live regions. Left out: the app's sidebar, projects panel, search, AI recap and dialogs.
 */
"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { Activity as ActivityIcon, ArrowDown, ArrowUp, CalendarDays, ChevronDown, Clock, Eye, LayoutGrid, MoreHorizontal, PanelRight, PenLine, Plus, UserRound } from "lucide-react";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { useControllableState } from "../../../core/state.js";
import { sameDay, useNow } from "../../../core/panelo-blocks.js";
import { fillLabel, fillNodes } from "../../../core/controls.js";
import { daysBetween, formatDate, formatNumber, sameSpaces } from "../../../core/dates.js";
import { Button } from "../components/actions/button.js";
import { IconButton } from "../components/actions/icon-button.js";
import { FilterChips } from "../components/choice/filter-chips.js";
import { SegmentedControl } from "../components/choice/segmented-control.js";
import { Avatar, AvatarGroup, type avatarGroupLabels } from "../components/data-display/avatar.js";
import { Badge, type BadgeTone } from "../components/feedback/badge.js";
import { DateChip, type DateChipLabels } from "../components/feedback/date-chip.js";
import { EmptyState } from "../components/feedback/empty-state.js";
import { STATUS_LABELS, StatusIcon, WORKFLOW_STATUSES, type WorkflowStatus } from "../components/feedback/status-icon.js";
import { Tabs } from "../components/navigation/tabs.js";
import { Drawer, type DrawerLabels } from "../components/overlays/drawer.js";
import { DropdownMenu } from "../components/overlays/dropdown-menu.js";
import type { HeadingLevel } from "./parts.js";
import { useMergedRefs } from "../../../core/refs.js";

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

const DEFAULT_LABELS: WeekDashboardLabels = {
  statuses: STATUS_LABELS,
  kinds: { handoff: "Handed off", reply: "Reply", shipped: "Shipped", risk: "At risk" },
  sections: "My week sections",
  overview: "Overview",
  assigned: "On me",
  created: "Opened by me",
  watching: "Watching",
  activity: "Activity",
  assignedEmpty: "Nothing on you right now",
  createdEmpty: "You haven't opened any issues",
  watchingEmpty: "You aren't watching anything",
  alsoHere: "Also here: {names}",
  live: "Live",
  showAside: (aside) => `Show ${aside.toLowerCase()}`,
  sprintHours: "Sprint hours",
  sprint: "Sprint",
  sprintButton: "Sprint: {sprint}",
  hoursShort: "{hours}h",
  spentOf: "spent of {total}",
  sprintSummary: (booked, open) => `${booked}h booked · ${open}h still open`,
  dayDetail: (spent, booked, dayHours) => `${[spent ? `${spent}h spent` : "", booked ? `${booked}h booked` : ""].filter(Boolean).join(", ") || "Nothing logged"} of ${dayHours}h`,
  chart: "{name}: {days}",
  chartDay: (day, spent, booked) => `${day} ${spent} hours spent, ${booked} booked`,
  today: "Today",
  legend: "Legend",
  spent: "Spent",
  booked: "Booked",
  open: "Open",
  delivery: "Delivery",
  deliverySummary: "Shipped vs. committed · {figure} at goal",
  deliveryFigure: "{count} of {total}",
  project: "Project",
  projectButton: "Project: {project}",
  deliveryRow: (name, value, change) =>
    `${name}: shipped ${value}% of committed issues${change === undefined ? "" : `, ${change > 0 ? `up ${change}` : change < 0 ? `down ${-change}` : "no change"}${change ? " points" : ""} on last sprint`}`,
  noChange: "±0",
  goal: "Goal {goal}",
  versusLast: "vs. last sprint",
  latest: "Latest",
  showIn: (feed) => `Show in ${feed.toLowerCase()}`,
  all: "All",
  mentions: "Mentions",
  replies: "Replies",
  allEmpty: "Quiet so far. Changes to issues you follow land here.",
  mentionsEmpty: "No mentions yet. When someone @mentions you, it lands here.",
  repliesEmpty: "No replies yet. Replies on issues you follow land here.",
  seeAll: "See all",
  yesterday: "Yesterday",
  justNow: "Just now",
  minutesAgo: "{count}m ago",
  hoursAgo: "{count}h ago",
  unread: "Unread: ",
  updateActions: "Update actions",
  moreForUpdate: "More for this update",
  openIssue: "Open {issue}",
  markRead: "Mark as read",
  mute: "Mute this thread",
  filterByStatus: "Filter by status",
  nothingInStatus: (status) => `Nothing ${status.toLowerCase()} here`,
  clearFilterHint: "Clear the filter to see the rest.",
  newIssuesHint: "New issues you take on show up here.",
  showAll: "Show all",
  newIssue: "New issue",
  progress: ", {percent} done",
  assignee: ", assignee {name}",
  due: "Due",
  dateChip: {},
  drawer: {},
  avatarGroup: {},
};

/** The words and formats one dashboard shares with its parts. */
interface Words {
  t: WeekDashboardLabels;
  locale: string;
  /** A number in the locale's digits, e.g. "1,250". */
  num: (n: number) => string;
  /** A share in percent, e.g. 86 → "86%". */
  percent: (n: number) => string;
}

/** When an entry happened: "Just now", "12m ago", "3h ago", "Yesterday", a weekday this week, then the date. */
function agoLabel(at: Date, now: Date, { t, locale, num }: Words): string {
  const minutes = Math.floor((+now - +at) / 60_000);
  if (minutes < 1) return t.justNow;
  if (minutes < 60) return fillLabel(t.minutesAgo, { count: num(minutes) });
  const days = daysBetween(at, now);
  if (days === 0) return fillLabel(t.hoursAgo, { count: num(Math.floor(minutes / 60)) });
  if (days === 1) return t.yesterday;
  if (days < 7) return formatDate(at, locale, { weekday: "short" });
  return formatDate(at, locale, { month: "short", day: "numeric" });
}

/** The heading a day's activity sits under: "Today", "Yesterday", then "Monday, Nov 9". */
function dayLabel(at: Date, now: Date, { t, locale }: Words): string {
  const days = daysBetween(at, now);
  if (days === 0) return t.today;
  if (days === 1) return t.yesterday;
  return formatDate(at, locale, { weekday: "long", month: "short", day: "numeric" });
}

const RELATIONS: { value: WeekDashboardRelation; empty: "assignedEmpty" | "createdEmpty" | "watchingEmpty"; icon: ReactNode }[] = [
  { value: "assigned", empty: "assignedEmpty", icon: <UserRound /> },
  { value: "created", empty: "createdEmpty", icon: <PenLine /> },
  { value: "watching", empty: "watchingEmpty", icon: <Eye /> },
];
const KIND_TONES: Record<WeekDashboardActivityKind, BadgeTone> = { handoff: "accent", reply: "neutral", shipped: "success", risk: "danger" };
type Filter = "all" | "mentions" | "replies";
const FILTERS: { value: Filter; test: (a: WeekDashboardActivity) => boolean; empty: "allEmpty" | "mentionsEmpty" | "repliesEmpty" }[] = [
  { value: "all", test: () => true, empty: "allEmpty" },
  { value: "mentions", test: (a) => !!a.mention, empty: "mentionsEmpty" },
  { value: "replies", test: (a) => a.kind === "reply", empty: "repliesEmpty" },
];
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel";
/** Diagonal hairlines for a meter's empty room, mixed from the ink so they read in Light and Dark. */
const hatch: CSSProperties = { backgroundImage: "repeating-linear-gradient(135deg, color-mix(in oklab, var(--kiln-ink) 11%, transparent) 0 1px, transparent 1px 7px)" };
/** Booked hours: the data colour let down toward the card with a solid edge. At 28% the fill keeps 3:1 against spent
 *  (3.2 Light, 4.0 Dark) and the edge 4.6:1 or more against the card. */
const booked: CSSProperties = { background: "color-mix(in oklab, var(--kiln-viz-1) 28%, var(--kiln-inset))", boxShadow: "inset 0 0 0 1px var(--kiln-viz-1)" };
const card = "flex min-w-0 flex-col rounded-nested bg-inset p-5";
const cardTitle = "text-body font-semibold leading-5 text-ink";
const cardSub = "mt-0.5 text-caption leading-4 text-ink-muted";
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
const firstName = (name: string) => name.trim().split(/\s+/)[0];

export function WeekDashboard({
  issues,
  cycles,
  delivery,
  goal = 80,
  activity = [],
  viewers,
  status,
  live = false,
  tab: tabProp,
  defaultTab = "overview",
  onTabChange,
  onIssueOpen,
  onNewIssue,
  onActivityRead,
  onActivityMute,
  aside,
  asideLabel = "Details",
  now: nowProp,
  title = "My week",
  description,
  action,
  headingLevel = 2,
  locale = "en-US",
  labels,
  className = "",
  ref,
  ...rest
}: WeekDashboardProps) {
  const t = { ...DEFAULT_LABELS, ...labels, statuses: { ...STATUS_LABELS, ...labels?.statuses }, kinds: { ...DEFAULT_LABELS.kinds, ...labels?.kinds } };
  const words: Words = {
    t,
    locale,
    num: (n) => formatNumber(n, locale, true),
    percent: (n) => sameSpaces(new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 3 }).format(n / 100)),
  };
  const Heading = `h${headingLevel}` as const;
  const Sub = `h${Math.min(headingLevel + 1, 6)}` as "h3" | "h4" | "h5";
  const id = useId();
  const now = useNow(nowProp);
  const root = useRef<HTMLElement>(null);
  const rootRefs = useMergedRefs(root, ref);
  const [tab, setTabState] = useControllableState(tabProp, defaultTab, onTabChange);
  const [statusFilter, setStatusFilter] = useState<WorkflowStatus | null>(null);
  const [read, setRead] = useState<Set<string>>(() => new Set());
  const [flash, setFlash] = useState<string | null>(null);
  const [asideOpen, setAsideOpen] = useState(false);

  const setTab = (next: WeekDashboardTab) => {
    setStatusFilter(null);
    setTabState(next);
  };
  const isUnread = (entry: WeekDashboardActivity) => !!entry.unread && !read.has(entry.id);
  const markRead = (entry: WeekDashboardActivity) => {
    if (!isUnread(entry)) return;
    setRead((prev) => new Set(prev).add(entry.id));
    onActivityRead?.(entry);
  };
  const sorted = [...activity].sort((a, b) => +b.at - +a.at);
  const unread = sorted.filter(isUnread).length;

  // Opening an entry jumps to its issue in the first tab that lists it and tints the row for a moment.
  const openEntry = (entry: WeekDashboardActivity) => {
    markRead(entry);
    const issue = entry.issue ? issues.find((i) => i.id === entry.issue) : undefined;
    const relation = issue && RELATIONS.find((r) => issue.relations.includes(r.value));
    if (!issue || !relation) return;
    setTab(relation.value);
    setFlash(issue.id);
  };
  useEffect(() => {
    if (!flash) return;
    const row = root.current?.querySelector<HTMLElement>(`[data-issue="${CSS.escape(flash)}"]`);
    row?.scrollIntoView({ block: "nearest" });
    row?.focus({ preventScroll: true });
    const timer = setTimeout(() => setFlash(null), 1600);
    return () => clearTimeout(timer);
  }, [flash]);

  const today = description ?? (now ? formatDate(now, locale, { weekday: "short", month: "short", day: "numeric" }) : null);
  const listFor = (relation: WeekDashboardRelation) => issues.filter((i) => i.relations.includes(relation));

  const items = [
    {
      value: "overview",
      label: t.overview,
      icon: <LayoutGrid />,
      content: (
        <div className="flex flex-col gap-6">
          {cycles?.length || delivery?.length ? (
            <div className="grid gap-4 @3xl:grid-cols-[minmax(0,0.92fr)_minmax(0,1fr)]">
              {cycles?.length ? <SprintHours cycles={cycles} now={now} Sub={Sub} words={words} /> : null}
              {delivery?.length ? <Delivery groups={delivery} goal={goal} Sub={Sub} words={words} /> : null}
            </div>
          ) : null}
          <ActivityFeed
            title={t.latest}
            Sub={Sub}
            words={words}
            list={sorted.slice(0, 4)}
            now={now}
            isUnread={isUnread}
            onOpen={openEntry}
            onRead={markRead}
            onMute={onActivityMute}
            onViewAll={() => setTab("activity")}
          />
        </div>
      ),
    },
    ...RELATIONS.map((r) => ({
      value: r.value,
      label: t[r.value],
      icon: r.icon,
      count: listFor(r.value).length,
      content: (
        <WorkList
          title={t[r.value]}
          Sub={Sub}
          words={words}
          list={listFor(r.value)}
          empty={t[r.empty]}
          status={statusFilter}
          onStatus={setStatusFilter}
          flash={flash}
          now={now}
          onOpen={onIssueOpen}
          onNewIssue={onNewIssue}
        />
      ),
    })),
    {
      value: "activity",
      label: t.activity,
      icon: <ActivityIcon />,
      count: unread || undefined,
      content: <ActivityFeed title={t.activity} Sub={Sub} words={words} list={sorted} now={now} grouped isUnread={isUnread} onOpen={openEntry} onRead={markRead} onMute={onActivityMute} />,
    },
  ];

  return (
    <section ref={rootRefs} aria-labelledby={`${id}-title`} className={`@container min-w-0 rounded-panel bg-panel kiln-glass-panel text-ink shadow-resting ${className}`} {...rest}>
      <header className="kiln-glass-bar flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line-faint px-4 py-3 @2xl:px-6">
        <Heading id={`${id}-title`} className="flex min-w-0 items-center gap-2 text-title-sm font-semibold leading-6 tracking-[-0.01em] text-ink">
          <CalendarDays aria-hidden size={18} strokeWidth={1.75} className="shrink-0 text-ink-muted" />
          <span className="truncate">{title}</span>
          {today ? <span className="hidden truncate text-label font-normal tracking-normal text-ink-muted @md:inline">· {today}</span> : null}
        </Heading>
        <div className="flex items-center gap-3">
          {status ? (
            <p className="hidden items-center gap-1.5 text-caption leading-4 text-ink-muted @2xl:flex">
              <Clock aria-hidden size={14} strokeWidth={1.75} />
              {status}
            </p>
          ) : null}
          {viewers?.length ? (
            <AvatarGroup
              size="xs"
              max={3}
              people={viewers}
              aria-label={fillLabel(t.alsoHere, { names: sameSpaces(new Intl.ListFormat(locale, { style: "short", type: "unit" }).format(viewers.map((v) => v.name))) })}
              labels={t.avatarGroup}
              className="hidden @md:flex"
            />
          ) : null}
          {live ? (
            <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-inset px-2.5 text-caption font-medium text-ink">
              <span aria-hidden className="relative flex size-2">
                <span className="absolute inset-0 animate-ping rounded-full bg-critical opacity-60 [animation-duration:2s] motion-reduce:hidden" />
                <span className="relative size-2 rounded-full bg-critical" />
              </span>
              {t.live}
            </span>
          ) : null}
          {action}
          {aside ? (
            <IconButton aria-label={t.showAside(asideLabel)} aria-haspopup="dialog" variant="ghost" size="sm" className="@5xl:hidden" onClick={() => setAsideOpen(true)}>
              <PanelRight strokeWidth={1.75} />
            </IconButton>
          ) : null}
        </div>
      </header>

      <div className={aside ? "grid @5xl:grid-cols-[minmax(0,1fr)_288px]" : ""}>
        <div className="min-w-0 px-4 pb-6 pt-3 @2xl:px-6">
          <Tabs items={items} value={tab} onValueChange={(v) => setTab(v as WeekDashboardTab)} label={t.sections} />
        </div>
        {aside ? (
          <aside aria-label={asideLabel} className="kiln-glass-rail hidden min-w-0 border-s border-line-faint p-5 @5xl:block">
            {aside}
          </aside>
        ) : null}
      </div>

      {aside ? (
        <Drawer title={asideLabel} open={asideOpen} onOpenChange={setAsideOpen} side="right" size="sm" labels={t.drawer}>
          {aside}
        </Drawer>
      ) : null}
    </section>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Sprint hours                                                                                   */
/* ---------------------------------------------------------------------------------------------- */

/**
 * The sprint day by day: one column per working day, a day's team hours tall. Spent fills from the bottom in the
 * accent, booked sits on it a step quieter, and what's left is hatched. Today is ringed; pointing at a day reads it out.
 */
function SprintHours({ cycles, now, Sub, words }: { cycles: WeekDashboardCycle[]; now: Date | null; Sub: "h3" | "h4" | "h5"; words: Words }) {
  const { t, num } = words;
  const hoursShort = (n: number) => fillLabel(t.hoursShort, { hours: num(n) });
  const id = useId();
  const reduce = useReduceMotion();
  const [cycleId, setCycleId] = useState(cycles[0].id);
  const [hot, setHot] = useState<number | null>(null);
  const cycle = cycles.find((c) => c.id === cycleId) ?? cycles[0];
  const dayHours = cycle.dayHours ?? 24;
  const total = cycle.days.length * dayHours;
  const spent = sum(cycle.days.map((d) => d.spent));
  const bookedHours = sum(cycle.days.map((d) => d.booked));
  const day = hot === null ? null : cycle.days[hot];
  const grow = reduce ? "" : "transition-[height] duration-500 ease-glide";

  return (
    <article aria-labelledby={`${id}-title`} className={card}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Sub id={`${id}-title`} className={cardTitle}>
            {t.sprintHours}
          </Sub>
          <p className={cardSub}>{[cycle.name, cycle.detail].filter(Boolean).join(" · ")}</p>
        </div>
        {cycles.length > 1 && (
          <DropdownMenu
            align="end"
            width={176}
            trigger={
              <Button variant="outline" size="xs" leadingIcon={<Clock />} aria-label={fillLabel(t.sprintButton, { sprint: cycle.label })}>
                {cycle.label}
              </Button>
            }
            items={[
              {
                type: "radio",
                id: "cycle",
                label: t.sprint,
                value: cycle.id,
                onValueChange: (v) => {
                  setCycleId(v);
                  setHot(null);
                },
                options: cycles.map((c) => ({ value: c.id, label: c.label, description: c.name })),
              },
            ]}
          />
        )}
      </div>

      <p className="mt-5 flex items-baseline gap-1.5">
        <span className="text-display font-semibold leading-10 tracking-[-0.03em] text-ink tabular-nums">{hoursShort(spent)}</span>
        <span className="text-label text-ink-muted tabular-nums">{fillLabel(t.spentOf, { total: hoursShort(total) })}</span>
      </p>
      {/* One line that reads the sprint, or the day you point at; it keeps its height so nothing jumps. */}
      <p className="mt-1 h-4 truncate text-caption leading-4 text-ink-muted tabular-nums">
        {day ? (
          <>
            <span className="font-medium text-ink">{formatDate(day.date, words.locale, { weekday: "short", month: "short", day: "numeric" })}</span> · {t.dayDetail(day.spent, day.booked, dayHours)}
          </>
        ) : (
          t.sprintSummary(bookedHours, Math.max(0, total - spent - bookedHours))
        )}
      </p>

      <div
        role="img"
        aria-label={fillLabel(t.chart, { name: cycle.name, days: cycle.days.map((d) => t.chartDay(d.label, d.spent, d.booked)).join("; ") })}
        className="mt-4 flex min-h-[132px] flex-1 items-stretch gap-1.5"
        onPointerLeave={() => setHot(null)}
      >
        {cycle.days.map((d, i) => {
          const isToday = now ? sameDay(d.date, now) : false;
          return (
            <div key={+d.date} onPointerEnter={() => setHot(i)} className={`flex min-w-0 flex-1 flex-col gap-2 transition-opacity duration-200 ${hot !== null && hot !== i ? "opacity-40" : ""}`}>
              <div className={`relative flex flex-1 flex-col justify-end overflow-hidden rounded-mini ${isToday ? "ring-1 ring-signal ring-offset-2 ring-offset-inset" : ""}`} style={hatch}>
                <span className={`rounded-t-micro ${grow}`} style={{ height: `${Math.min(100, (d.booked / dayHours) * 100)}%`, ...booked }} />
                <span className={`bg-viz-1 ${grow}`} style={{ height: `${Math.min(100, (d.spent / dayHours) * 100)}%` }} />
              </div>
              <span className={`truncate text-center text-caption leading-none tabular-nums ${isToday ? "font-semibold text-ink" : "text-ink-muted"}`}>{isToday ? t.today : d.label}</span>
            </div>
          );
        })}
      </div>

      <ul aria-label={t.legend} className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-caption text-ink-muted">
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="size-2 rounded-full bg-viz-1" />
          {t.spent}
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="size-2 rounded-full" style={booked} />
          {t.booked}
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="size-2 rounded-micro ring-1 ring-line" style={hatch} />
          {t.open}
        </li>
      </ul>
    </article>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Delivery                                                                                       */
/* ---------------------------------------------------------------------------------------------- */

/**
 * Who shipped what they committed: one row per person, best first, a bar to their share and a dashed goal line through
 * every row. At or over goal is the accent; under it is grey. The figure and the change on last sprint close each row.
 */
function Delivery({ groups, goal, Sub, words }: { groups: WeekDashboardDeliveryGroup[]; goal: number; Sub: "h3" | "h4" | "h5"; words: Words }) {
  const { t, num, percent } = words;
  const id = useId();
  const reduce = useReduceMotion();
  const [groupId, setGroupId] = useState(groups[0].id);
  const [hot, setHot] = useState<number | null>(null);
  const group = groups.find((g) => g.id === groupId) ?? groups[0];
  const rows = [...group.rows].sort((a, b) => b.value - a.value);
  const atGoal = rows.filter((r) => r.value >= goal).length;
  const grow = reduce ? "" : "transition-[width,background-color] duration-500 ease-glide";

  return (
    <article aria-labelledby={`${id}-title`} className={card}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Sub id={`${id}-title`} className={cardTitle}>
            {t.delivery}
          </Sub>
          <p className={cardSub}>
            {fillNodes(t.deliverySummary, {
              figure: <span className="text-ink tabular-nums">{fillLabel(t.deliveryFigure, { count: num(atGoal), total: num(rows.length) })}</span>,
            })}
          </p>
        </div>
        {groups.length > 1 && (
          <DropdownMenu
            align="end"
            width={184}
            trigger={
              <Button variant="secondary" size="xs" trailingIcon={<ChevronDown />} aria-label={fillLabel(t.projectButton, { project: group.label })}>
                {group.label}
              </Button>
            }
            items={[
              {
                type: "radio",
                id: "group",
                label: t.project,
                value: group.id,
                onValueChange: (v) => {
                  setGroupId(v);
                  setHot(null);
                },
                options: groups.map((g) => ({ value: g.id, label: g.label })),
              },
            ]}
          />
        )}
      </div>

      <ul className="mt-5 flex flex-1 flex-col justify-between gap-3" onPointerLeave={() => setHot(null)}>
        {rows.map((r, i) => {
          const change = r.change ?? 0;
          return (
            // Narrow: name, figure and change on one line with the bar under them. Wide: one line, the bar in the middle.
            <li
              key={r.person.id ?? r.person.name}
              onPointerEnter={() => setHot(i)}
              className={`grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 gap-y-1.5 transition-opacity duration-200 @lg:flex ${hot !== null && hot !== i ? "opacity-45" : ""}`}
            >
              <span className="sr-only">{t.deliveryRow(r.person.name, r.value, r.change)}</span>
              <span aria-hidden className="flex min-w-0 shrink-0 items-center gap-2 @lg:w-[6.5rem]">
                <Avatar name={r.person.name} src={r.person.src} size="xs" />
                <span className="truncate text-label text-ink">{firstName(r.person.name)}</span>
              </span>
              <span aria-hidden className="relative col-span-3 row-start-2 h-6 min-w-0 flex-1 @lg:row-start-auto @lg:h-7">
                <span className="absolute inset-0 overflow-hidden rounded-mini" style={hatch}>
                  <span className={`absolute inset-y-0 start-0 rounded-mini ${r.value >= goal ? "bg-viz-1" : "bg-rail-strong"} ${grow}`} style={{ width: `${Math.min(100, Math.max(r.value, 2))}%` }} />
                </span>
                {/* The goal line runs through every row: each row draws its piece, reaching into the gaps. */}
                <span className="pointer-events-none absolute -bottom-1.5 -top-1.5 border-s border-dashed border-ink-muted" style={{ insetInlineStart: `${goal}%` }} />
              </span>
              <span aria-hidden className="w-10 shrink-0 text-end text-label font-semibold leading-none text-ink tabular-nums">
                {percent(r.value)}
              </span>
              {r.change !== undefined && (
                <span aria-hidden className={`flex w-9 shrink-0 items-center justify-end gap-0.5 text-caption font-medium tabular-nums ${change > 0 ? "text-positive-ink" : "text-ink-muted"}`}>
                  {change > 0 ? <ArrowUp size={12} strokeWidth={2.6} /> : change < 0 ? <ArrowDown size={12} strokeWidth={2.6} /> : null}
                  {change === 0 ? t.noChange : num(Math.abs(change))}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      <div className="mt-4 flex items-center justify-between text-caption text-ink-muted">
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="h-3 border-s border-dashed border-ink-muted" />
          {fillLabel(t.goal, { goal: percent(goal) })}
        </span>
        <span>{t.versusLast}</span>
      </div>
    </article>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Activity                                                                                       */
/* ---------------------------------------------------------------------------------------------- */

function ActivityFeed({
  title,
  Sub,
  words,
  list,
  now,
  grouped = false,
  isUnread,
  onOpen,
  onRead,
  onMute,
  onViewAll,
}: {
  title: string;
  Sub: "h3" | "h4" | "h5";
  words: Words;
  list: WeekDashboardActivity[];
  now: Date | null;
  grouped?: boolean;
  isUnread: (entry: WeekDashboardActivity) => boolean;
  onOpen: (entry: WeekDashboardActivity) => void;
  onRead: (entry: WeekDashboardActivity) => void;
  onMute?: (entry: WeekDashboardActivity) => void;
  onViewAll?: () => void;
}) {
  const id = useId();
  const [filter, setFilter] = useState<Filter>("all");
  const f = FILTERS.find((x) => x.value === filter)!;
  const shown = list.filter(f.test);
  const DayHeading = `h${Math.min(Number(Sub.slice(1)) + 1, 6)}` as "h4" | "h5" | "h6";
  const { t } = words;
  const days = grouped && now ? [...new Set(shown.map((a) => dayLabel(a.at, now, words)))] : [null];

  return (
    <section aria-labelledby={`${id}-title`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Sub id={`${id}-title`} className="text-body-lg font-semibold leading-5 tracking-[-0.01em] text-ink">
          {title}
        </Sub>
        <div className="flex items-center gap-3">
          <SegmentedControl size="sm" aria-label={t.showIn(title)} options={FILTERS.map(({ value }) => ({ value, label: t[value] }))} value={filter} onValueChange={(v) => setFilter(v as Filter)} />
          {onViewAll ? (
            <Button variant="ghost" size="sm" onClick={onViewAll}>
              {t.seeAll}
            </Button>
          ) : null}
        </div>
      </div>
      {shown.length === 0 ? (
        <p className="mt-3 border-t border-line-faint py-10 text-center text-label text-ink-muted">{t[f.empty]}</p>
      ) : (
        days.map((day) => (
          <div key={day ?? "all"}>
            {day ? <DayHeading className="mb-1 mt-5 text-caption font-medium uppercase tracking-[0.06em] text-ink-muted">{day}</DayHeading> : null}
            <ul className={`${day ? "" : "mt-3"} border-t border-line-faint`}>
              {shown
                .filter((a) => !day || (now && dayLabel(a.at, now, words) === day))
                .map((a) => (
                  <ActivityRow key={a.id} entry={a} now={now} words={words} unread={isUnread(a)} onOpen={onOpen} onRead={onRead} onMute={onMute} />
                ))}
            </ul>
          </div>
        ))
      )}
    </section>
  );
}

function ActivityRow({
  entry,
  now,
  words,
  unread,
  onOpen,
  onRead,
  onMute,
}: {
  entry: WeekDashboardActivity;
  now: Date | null;
  words: Words;
  unread: boolean;
  onOpen: (entry: WeekDashboardActivity) => void;
  onRead: (entry: WeekDashboardActivity) => void;
  onMute?: (entry: WeekDashboardActivity) => void;
}) {
  const { t } = words;
  const when = now ? agoLabel(entry.at, now, words) : formatDate(entry.at, words.locale, { hour: "numeric", minute: "2-digit" });
  return (
    <li className="group/row relative grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 border-b border-line-faint py-3 ps-3 @xl:grid-cols-[auto_minmax(0,1fr)_7.5rem_auto]">
      {/* Unread: a dot in the gutter that fades once it has been read. */}
      <span aria-hidden className={`absolute start-0 top-1/2 size-1.5 -translate-y-1/2 rounded-full bg-signal transition-[opacity,scale] duration-300 motion-reduce:transition-none ${unread ? "opacity-100" : "scale-50 opacity-0"}`} />
      <Avatar name={entry.actor.name} src={entry.actor.src} size="sm" aria-hidden className="row-span-2 self-center @xl:row-span-1" />
      <button type="button" onClick={() => onOpen(entry)} className={`min-w-0 cursor-pointer rounded-micro text-start ${focusRing}`}>
        <span className={`block text-body leading-5 [overflow-wrap:anywhere] [&_strong]:font-medium [&_strong]:text-ink group-hover/row:[&_strong]:underline group-hover/row:[&_strong]:decoration-line group-hover/row:[&_strong]:underline-offset-4 ${unread ? "text-ink" : "text-ink-muted"}`}>
          {unread ? <span className="sr-only">{t.unread}</span> : null}
          {entry.summary}
        </span>
        <span className="mt-0.5 block truncate text-caption leading-4 text-ink-muted">{[when, entry.project].filter(Boolean).join(" · ")}</span>
      </button>
      <div className="col-start-2 row-start-2 @xl:col-start-auto @xl:row-start-auto @xl:flex @xl:justify-center">
        <Badge tone={KIND_TONES[entry.kind]} size="sm" dot>
          {t.kinds[entry.kind]}
        </Badge>
      </div>
      <div className="col-start-3 row-span-2 row-start-1 self-center @xl:col-start-auto @xl:row-span-1 @xl:row-start-auto">
        <DropdownMenu
          align="end"
          width={200}
          aria-label={t.updateActions}
          trigger={
            <IconButton aria-label={t.moreForUpdate} variant="ghost" size="sm">
              <MoreHorizontal strokeWidth={1.75} />
            </IconButton>
          }
          items={[
            ...(entry.issue ? [{ id: "open", label: fillLabel(t.openIssue, { issue: entry.issue }), onSelect: () => onOpen(entry) }] : []),
            { id: "read", label: t.markRead, disabled: !unread, onSelect: () => onRead(entry) },
            ...(onMute ? [{ type: "separator" as const }, { id: "mute", label: t.mute, onSelect: () => onMute(entry) }] : []),
          ]}
        />
      </div>
    </li>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Work lists                                                                                     */
/* ---------------------------------------------------------------------------------------------- */

/** Your issues in one relation, grouped by status in workflow order, with a status filter. */
function WorkList({
  title,
  Sub,
  words,
  list,
  empty,
  status,
  onStatus,
  flash,
  now,
  onOpen,
  onNewIssue,
}: {
  title: string;
  Sub: "h3" | "h4" | "h5";
  words: Words;
  list: WeekDashboardIssue[];
  empty: string;
  status: WorkflowStatus | null;
  onStatus: (status: WorkflowStatus | null) => void;
  flash: string | null;
  now: Date | null;
  onOpen?: (issue: WeekDashboardIssue) => void;
  onNewIssue?: () => void;
}) {
  const id = useId();
  const reduce = useReduceMotion();
  const { t, locale, num, percent } = words;
  const GroupHeading = `h${Math.min(Number(Sub.slice(1)) + 1, 6)}` as "h4" | "h5" | "h6";
  const present = WORKFLOW_STATUSES.filter((s) => list.some((i) => i.status === s));
  const shown = status ? list.filter((i) => i.status === status) : list;

  return (
    <section aria-labelledby={`${id}-title`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Sub id={`${id}-title`} className="text-body-lg font-semibold leading-5 tracking-[-0.01em] text-ink">
          {title} <span className="font-normal text-ink-muted tabular-nums">{num(shown.length)}</span>
        </Sub>
        {present.length > 1 && (
          <FilterChips
            size="sm"
            aria-label={t.filterByStatus}
            multiple={false}
            all={t.all}
            locale={locale}
            allCount={list.length}
            clearLabel={false}
            options={present.map((s) => ({ value: s, label: t.statuses[s], count: list.filter((i) => i.status === s).length }))}
            value={status ? [status] : []}
            onValueChange={(v) => onStatus((v[0] as WorkflowStatus | undefined) ?? null)}
          />
        )}
      </div>

      {shown.length === 0 ? (
        <EmptyState
          size="sm"
          variant={status ? "no-results" : "first-use"}
          headingAs="h4"
          title={status ? t.nothingInStatus(t.statuses[status]) : empty}
          description={status ? t.clearFilterHint : t.newIssuesHint}
          primaryAction={status ? { label: t.showAll, onClick: () => onStatus(null) } : onNewIssue ? { label: t.newIssue, icon: <Plus />, onClick: onNewIssue } : undefined}
          className="mt-4 rounded-nested bg-inset"
        />
      ) : (
        <div className="mt-4 overflow-hidden rounded-nested ring-1 ring-inset ring-line-soft">
          {WORKFLOW_STATUSES.filter((s) => shown.some((i) => i.status === s)).map((s) => {
            const group = shown.filter((i) => i.status === s);
            return (
              <div key={s}>
                <GroupHeading className="flex h-9 items-center gap-2 border-b border-line-faint bg-inset px-4 text-label font-medium text-ink">
                  <StatusIcon status={s} size={14} label={null} />
                  {t.statuses[s]}
                  <span className="font-normal text-ink-muted tabular-nums">{num(group.length)}</span>
                </GroupHeading>
                <ul>
                  {group.map((issue) => {
                    const on = flash === issue.id;
                    const rowClass = `flex min-h-12 w-full cursor-pointer items-center gap-3 px-4 py-2 text-start hover:bg-tint ${
                      reduce ? "" : "transition-[background-color] duration-1000 ease-out hover:duration-150 data-[flash=true]:duration-200"
                    } data-[flash=true]:bg-signal-wash outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal`;
                    const body = (
                      <>
                        <ProgressRing value={issue.progress} status={issue.status} />
                        <span className="w-[4.5rem] shrink-0 truncate font-mono text-caption text-ink-muted">{issue.id}</span>
                        <span className="min-w-0 flex-1 truncate text-body font-medium text-ink">
                          {issue.title}
                          {issue.progress !== undefined ? <span className="sr-only">{fillLabel(t.progress, { percent: percent(Math.round(issue.progress * 100)) })}</span> : null}
                        </span>
                        {issue.project ? <span className="hidden shrink-0 text-caption text-ink-muted @2xl:block">{issue.project}</span> : null}
                        {issue.due ? <DateChip date={issue.due} now={now ?? undefined} variant="plain" size="sm" label={t.due} locale={locale} labels={t.dateChip} className="hidden shrink-0 @md:inline-flex" /> : null}
                        {issue.assignee ? (
                          <>
                            <Avatar name={issue.assignee.name} src={issue.assignee.src} size="xs" aria-hidden className="shrink-0" />
                            <span className="sr-only">{fillLabel(t.assignee, { name: issue.assignee.name })}</span>
                          </>
                        ) : null}
                      </>
                    );
                    return (
                      <li key={issue.id} className="border-b border-line-faint last:border-b-0">
                        {issue.href ? (
                          <a href={issue.href} data-issue={issue.id} data-flash={on} onClick={() => onOpen?.(issue)} className={rowClass}>
                            {body}
                          </a>
                        ) : onOpen ? (
                          <button type="button" data-issue={issue.id} data-flash={on} onClick={() => onOpen(issue)} className={rowClass}>
                            {body}
                          </button>
                        ) : (
                          // Nothing to open: a plain row, focusable only so a jump from Activity can land on it.
                          <div data-issue={issue.id} data-flash={on} tabIndex={-1} className={rowClass.replace("cursor-pointer ", "").replace("hover:bg-tint ", "")}>
                            {body}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

/** Eight dashes around a circle, lit up to the issue's progress. */
function ProgressRing({ value, status }: { value?: number; status: WorkflowStatus }) {
  if (value === undefined) return <span aria-hidden className="size-6 shrink-0" />;
  const r = 9.5;
  const c = 2 * Math.PI * r;
  const dash = c / 8;
  const lit = Math.round(Math.min(1, Math.max(0, value)) * 8);
  const on = status === "done" ? "stroke-positive" : status === "in-progress" || status === "in-review" ? "stroke-signal" : "stroke-ink-muted";
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-6 shrink-0 -rotate-90">
      {Array.from({ length: 8 }, (_, i) => (
        <circle
          key={i}
          cx="12"
          cy="12"
          r={r}
          fill="none"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeDasharray={`${dash - 3.4} ${c}`}
          strokeDashoffset={-i * dash - 1.7}
          className={i < lit ? on : "stroke-rail-strong"}
        />
      ))}
    </svg>
  );
}
