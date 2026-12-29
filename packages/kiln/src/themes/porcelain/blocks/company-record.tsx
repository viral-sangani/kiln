/*!
 * Kiln · Porcelain · Company record
 * Ported from Panelo UI (https://github.com/raycanvas-ai/paneloui), components/panelo/blocks/dashboard-pages/seventeen/index.tsx @ e619cf0
 * (with timeline.tsx, details.tsx and parts.tsx from the same folder).
 * Copyright (c) 2026 Raycanvas. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: rebuilt on Kiln's Tabs, Dropdown menu, Popover, Drawer, Breadcrumbs, Avatar, Badge, Button, Icon
 * button and Empty state with Porcelain tokens; the company, its activity, team, facts, deal and lists are props, and
 * the block keeps only UI state (tab, filters and star as controlled or uncontrolled pairs, the folds, the drawer);
 * kinds of activity read as calm neutral tiles instead of five tones; the group folds and the star animate with Motion
 * and honour reduced motion; the details sit beside the timeline in a wide container and open in a drawer in a narrow
 * one; the relationship's evidence shows in the details instead of a tooltip on a non-interactive chip. Left out: the
 * CRM's workspace sidebar (Kiln has the Workspace sidebar block) and Panelo's brand marks.
 */
"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  ArrowRight,
  CalendarCheck,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronsDownUp,
  ChevronsUpDown,
  CircleCheck,
  CircleDollarSign,
  CircleHelp,
  Clock,
  FileText,
  Flag,
  Folder,
  List,
  ListPlus,
  Mail,
  MessageSquare,
  PanelRight,
  SlidersHorizontal,
  Square,
  SquareCheck,
  Star,
  StickyNote,
  Users,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { springs } from "../../../core/motion.js";
import { useControllableState } from "../../../core/state.js";
import { useNarrowerThan } from "../../../core/panelo-blocks.js";
import { crmCountKinds, crmFilterGroups } from "../../../core/crm-pages.js";
import { fillLabel, fillNodes } from "../../../core/controls.js";
import { Button } from "../components/actions/button.js";
import { IconButton } from "../components/actions/icon-button.js";
import { Avatar, AvatarGroup } from "../components/data-display/avatar.js";
import { Badge, type BadgeTone } from "../components/feedback/badge.js";
import { EmptyState } from "../components/feedback/empty-state.js";
import { Breadcrumbs, type BreadcrumbItem } from "../components/navigation/breadcrumbs.js";
import { Tabs, type TabItem } from "../components/navigation/tabs.js";
import { Drawer } from "../components/overlays/drawer.js";
import { DropdownMenu, type DropdownMenuEntry } from "../components/overlays/dropdown-menu.js";
import { Popover } from "../components/overlays/popover.js";
import type { HeadingLevel } from "./parts.js";
import { useMergedRefs } from "../../../core/refs.js";

/* ---------------------------------------------------------------------------------------------- */
/* Types                                                                                          */
/* ---------------------------------------------------------------------------------------------- */

/** Someone on the record: a colleague or a person at the company. */
export interface CompanyRecordPerson {
  /** Full name, e.g. "Maya Ortiz". */
  name: string;
  /** Photo URL; the initial shows without one. */
  src?: string;
  /** Job title, e.g. "Head of IT". */
  role?: string;
  /** Email address, e.g. "maya@northwind.example". */
  email?: string;
}

/** How well your side knows someone, weakest to strongest. */
export type CompanyRecordStrength = "weak" | "good" | "strong" | "very-strong";

/** A guest's reply to a meeting invite. */
export type CompanyRecordRsvp = "yes" | "maybe" | "pending";

interface CompanyRecordActivityBase {
  /** Stable id, e.g. "e1". */
  id: string;
  /** When it happened or is due, machine-readable, e.g. "2026-12-04T15:00". */
  dateTime: string;
  /** How the row says it, e.g. "Tomorrow", "2 hours ago" or "Nov 26". */
  when: string;
}

/** One thing on the record's timeline. Its `kind` picks the icon, the sentence and which tab and filter show it. */
export type CompanyRecordActivity = CompanyRecordActivityBase &
  (
    | {
        kind: "meeting";
        title: string;
        /** e.g. "3:00 PM – 3:45 PM". */
        time: string;
        status: "scheduled" | "completed";
        guests: { person: CompanyRecordPerson; rsvp: CompanyRecordRsvp }[];
      }
    | { kind: "task"; actor: CompanyRecordPerson; title: string; done: boolean }
    | { kind: "file"; actor: CompanyRecordPerson; name: string; href?: string }
    | { kind: "list"; actor: CompanyRecordPerson; list: string; href?: string }
    | { kind: "comment"; actor: CompanyRecordPerson; text: string }
    | { kind: "note"; actor: CompanyRecordPerson; title: string; text: string }
    | { kind: "email"; actor: CompanyRecordPerson; subject: string; snippet: string; /** Messages in the thread, e.g. 4. */ messages?: number }
    | { kind: "stage"; actor: CompanyRecordPerson; deal: string; from: string; to: string }
  );

/** A run of activity under one label. Give them in order: upcoming (soonest first), then the past (newest first). */
export interface CompanyRecordGroup {
  id: string;
  /** e.g. "Upcoming", "This week", "Earlier in November". */
  label: string;
  /** Upcoming leads with its next item and folds the rest behind a button. */
  upcoming?: boolean;
  /** The year of a past group; it heads the first group of each year. */
  year?: number;
  items: CompanyRecordActivity[];
}

/** What the Filters menu narrows the Activity tab by. Notes covers comments; record changes cover lists and deal stages. */
export type CompanyRecordFilter = "meetings" | "emails" | "notes" | "files" | "tasks" | "changes";

/** The record's tabs. */
export type CompanyRecordTab = "activity" | "emails" | "files" | "notes" | "team" | "tasks";

/** One attribute row in the details, e.g. `{ label: "Employees", icon: <Users />, value: "201–500" }`. */
export interface CompanyRecordFact {
  /** Stable key; defaults to the label. */
  id?: string;
  label: string;
  /** A 16 px lucide icon before the label. */
  icon?: ReactNode;
  /** Text, chips, a link: anything that reads in a 13 px row. */
  value: ReactNode;
}

/** A person at the company, for the Team tab. */
export interface CompanyRecordTeamMember extends CompanyRecordPerson {
  /** How well your side knows them. */
  strength: CompanyRecordStrength;
}

/** The company the record is about. */
export interface CompanyRecordCompany {
  /** e.g. "Northwind". It is the record's heading. */
  name: string;
  /** The company's mark, e.g. an `<img>` or `<svg>`, on a white tile. The initial shows without one. */
  logo?: ReactNode;
  /** The line under the name, e.g. "Developer tools · Copenhagen, Denmark". */
  subtitle?: string;
  /** A paragraph for the About section. */
  about?: string;
  /** Link to the company itself, used where the timeline names it. */
  href?: string;
}

/** The company's deal, shown in the details. */
export interface CompanyRecordDeal {
  /** e.g. "Enterprise plan". */
  name: string;
  /** Already formatted, e.g. "$186,000". */
  value: string;
  /** A muted detail after the value, e.g. "180 seats". */
  detail?: string;
  /** e.g. "Won". Coloured by `stageTones`. */
  stage: string;
  /** Shown beside the heading, e.g. "Closed Dec 2". */
  note?: string;
  href?: string;
}

/** A list the company is on. */
export interface CompanyRecordList {
  /** e.g. "Onboarding". */
  name: string;
  /** The company's status on the list, e.g. "Kickoff". */
  status?: string;
  href?: string;
}

/** Every word the record writes itself, for translation. `{name}` slots are filled in; a sentence keeps its chips in its slots. */
export interface CompanyRecordLabels {
  // Tabs and the Filters menu
  /** The Activity tab and its heading, "Activity". */
  activity: string;
  /** The Emails tab and filter, "Emails". */
  emails: string;
  /** The Files tab and filter, and the chip in a file row that opens it, "Files". */
  files: string;
  /** The Notes tab, "Notes". */
  notes: string;
  /** The Notes filter, which covers comments too, "Notes and comments". */
  notesAndComments: string;
  /** The Team tab and its heading, "Team". */
  team: string;
  /** The Tasks tab and filter, "Tasks". */
  tasks: string;
  /** The Meetings filter, "Meetings". */
  meetings: string;
  /** The filter for list and deal-stage changes, "Record changes". */
  recordChanges: string;
  /** The Filters button, "Filters". */
  filters: string;
  /** The Filters button's name while some kinds are off, "Filters, {shown} of {total} kinds shown". */
  filtersNarrowed: string;
  /** Names the Filters menu, "Show these kinds of activity". */
  filterMenu: string;
  /** The menu entry and empty-state action that turn every kind back on, "Show everything". */
  showEverything: string;
  /** A count of items: under a filter, beside a tab's heading, and read after a group's name. `n` is `count` formatted, e.g. "3 items". */
  items: (count: number, n: string) => string;
  /** A count of people: a meeting's guests and the Team heading, e.g. "4 people". */
  people: (count: number, n: string) => string;
  // Empty states
  /** The Activity tab's heading when the filters hide everything, "Nothing matches these filters". */
  noMatches: string;
  /** "Turn a kind back on, or show everything on the record." */
  noMatchesHint: string;
  /** The Activity tab's heading with no activity at all, "No activity yet". */
  noActivity: string;
  /** "Meetings, emails, notes and tasks show here as they happen." */
  noActivityHint: string;
  /** An empty tab's heading, given the tab's label, e.g. "No emails yet". */
  emptyTab: (label: string, tab: CompanyRecordTab) => string;
  /** An empty tab's line, e.g. "Emails logged against Northwind show here." */
  emptyTabHint: (label: string, company: string, tab: CompanyRecordTab) => string;
  // Timeline
  /** A scheduled meeting; `{guests}` is the guest list's button, e.g. "{guests} are invited to a meeting". */
  invited: (count: number) => string;
  /** A meeting that happened, "{guests} met". */
  met: string;
  /** "{actor} completed a task {task}". */
  completedTask: string;
  /** "{actor} has a task {task}". */
  hasTask: string;
  /** Read after a done task's title, ", done". */
  done: string;
  /** "{actor} added {file} to {files}"; `{files}` opens the Files tab. */
  addedFile: string;
  /** "{actor} added {company} to {list}". */
  addedToList: string;
  /** "{actor} left a comment". */
  leftComment: string;
  /** "{actor} added a note". */
  addedNote: string;
  /** "{actor} sent an email". */
  sentEmail: string;
  /** "{actor} moved {deal} from {from} {to}"; `{to}` is an arrow and the new stage. */
  movedDeal: string;
  /** Read before the new stage, after the arrow, "to". */
  to: string;
  /** A meeting card's badge, "Scheduled". */
  scheduled: string;
  /** A meeting card's badge, "Completed". */
  completed: string;
  /** Under an email card, e.g. "4 messages in thread". */
  messagesInThread: (count: number, n: string) => string;
  /** The button that shows the rest of Upcoming, e.g. "Show 2 upcoming activities". */
  showUpcoming: (count: number, n: string) => string;
  /** The same button once open, e.g. "Hide 2 upcoming activities". */
  hideUpcoming: (count: number, n: string) => string;
  // Guests
  /** A guest's reply, "Going". */
  going: string;
  /** "Maybe". */
  maybe: string;
  /** "Awaiting". */
  awaiting: string;
  /** The guest list's tally, one reply each, joined with " · ": "{count} going". */
  goingCount: string;
  /** "{count} maybe". */
  maybeCount: string;
  /** "{count} awaiting". */
  awaitingCount: string;
  // Connection strength
  /** "Weak". */
  weak: string;
  /** "Good". */
  good: string;
  /** "Strong". */
  strong: string;
  /** "Very strong". */
  veryStrong: string;
  /** The chip under the name, "{strength} with {name}". */
  strengthWith: string;
  // Details
  /** The record details' heading, the button that opens them and the drawer's title, "Record details". */
  recordDetails: string;
  /** The connection's row, "Connection". */
  connection: string;
  /** The connection's line without evidence, "With {name}". */
  connectionWith: string;
  /** "About". */
  about: string;
  /** "Deal". */
  deal: string;
  /** "Lists". */
  lists: string;
  // Top bar
  /** The star's name, "Star {name}". */
  star: string;
  /** Read after the way back up in a narrow block, "Back to {page}". */
  backTo: string;
  /** Names the tabs, "{name} record". */
  record: string;
  /** The last-email chip's name, "Last email from {name}, {when}". */
  lastEmail: string;
  /** The drawer's and the guest list's close button, "Close". */
  close: string;
  /** The breadcrumbs' button for the folded middle, e.g. "Show 2 more". */
  moreCrumbs: (count: number) => string;
}

const plural = (one: string, other: string) => (count: number, n: string) => `${n} ${count === 1 ? one : other}`;

const DEFAULT_LABELS: CompanyRecordLabels = {
  activity: "Activity",
  emails: "Emails",
  files: "Files",
  notes: "Notes",
  notesAndComments: "Notes and comments",
  team: "Team",
  tasks: "Tasks",
  meetings: "Meetings",
  recordChanges: "Record changes",
  filters: "Filters",
  filtersNarrowed: "Filters, {shown} of {total} kinds shown",
  filterMenu: "Show these kinds of activity",
  showEverything: "Show everything",
  items: plural("item", "items"),
  people: plural("person", "people"),
  noMatches: "Nothing matches these filters",
  noMatchesHint: "Turn a kind back on, or show everything on the record.",
  noActivity: "No activity yet",
  noActivityHint: "Meetings, emails, notes and tasks show here as they happen.",
  emptyTab: (label) => `No ${label.toLowerCase()} yet`,
  emptyTabHint: (label, company) => `${label} logged against ${company} show here.`,
  invited: (count) => `{guests} ${count === 1 ? "is" : "are"} invited to a meeting`,
  met: "{guests} met",
  completedTask: "{actor} completed a task {task}",
  hasTask: "{actor} has a task {task}",
  done: ", done",
  addedFile: "{actor} added {file} to {files}",
  addedToList: "{actor} added {company} to {list}",
  leftComment: "{actor} left a comment",
  addedNote: "{actor} added a note",
  sentEmail: "{actor} sent an email",
  movedDeal: "{actor} moved {deal} from {from} {to}",
  to: "to",
  scheduled: "Scheduled",
  completed: "Completed",
  messagesInThread: (count, n) => `${n} ${count === 1 ? "message" : "messages"} in thread`,
  showUpcoming: (count, n) => `Show ${n} upcoming ${count === 1 ? "activity" : "activities"}`,
  hideUpcoming: (count, n) => `Hide ${n} upcoming ${count === 1 ? "activity" : "activities"}`,
  going: "Going",
  maybe: "Maybe",
  awaiting: "Awaiting",
  goingCount: "{count} going",
  maybeCount: "{count} maybe",
  awaitingCount: "{count} awaiting",
  weak: "Weak",
  good: "Good",
  strong: "Strong",
  veryStrong: "Very strong",
  strengthWith: "{strength} with {name}",
  recordDetails: "Record details",
  connection: "Connection",
  connectionWith: "With {name}",
  about: "About",
  deal: "Deal",
  lists: "Lists",
  star: "Star {name}",
  backTo: "Back to {page}",
  record: "{name} record",
  lastEmail: "Last email from {name}, {when}",
  close: "Close",
  moreCrumbs: (count) => `Show ${count} more`,
};

export interface CompanyRecordProps extends Omit<ComponentProps<"section">, "title" | "children"> {
  /** The company: its name (the heading), logo, subtitle, about text and link. */
  company: CompanyRecordCompany;
  /** Everything logged against the company, in groups, e.g. Upcoming, This week, Last week. */
  activity: CompanyRecordGroup[];
  /** People at the company, closest first. Adds the Team tab. */
  team?: CompanyRecordTeamMember[];
  /** Attribute rows for the details, e.g. domain, categories, location, employees, owner. */
  facts?: CompanyRecordFact[];
  /** Who on your side knows the company best, how well, and the evidence, e.g. `{ strength: "very-strong", with: "Lena Park", basis: "52 emails and 7 meetings in 90 days" }`. */
  connection?: { strength: CompanyRecordStrength; with: string; basis?: string };
  /** The last email from them; the chip opens the Emails tab, e.g. `{ from: "Maya Ortiz", when: "2 days ago" }`. */
  lastEmail?: { from: string; when: string };
  /** The company's deal, for the details. */
  deal?: CompanyRecordDeal;
  /** Lists the company is on, for the details. */
  lists?: CompanyRecordList[];
  /** Badge tone per deal stage, e.g. `{ Negotiation: "warning", Won: "success" }`. Stages not listed are neutral. */
  stageTones?: Record<string, BadgeTone>;
  /** The trail to the record, root first, e.g. Companies › Customers. The company's name is added as the current page. */
  breadcrumbs?: BreadcrumbItem[];
  /** The open tab. */
  tab?: CompanyRecordTab;
  /** The tab open at first, when uncontrolled. */
  defaultTab?: CompanyRecordTab;
  /** Called with the tab that was picked, e.g. setTab. */
  onTabChange?: (tab: CompanyRecordTab) => void;
  /** The kinds of activity the Activity tab shows. */
  filters?: CompanyRecordFilter[];
  /** The kinds shown at first, when uncontrolled (all of them). */
  defaultFilters?: CompanyRecordFilter[];
  /** Called with the kinds left on, e.g. setFilters. */
  onFiltersChange?: (filters: CompanyRecordFilter[]) => void;
  /** Whether you have starred the record. */
  starred?: boolean;
  /** Starred at first, when uncontrolled. */
  defaultStarred?: boolean;
  /** Called when the star is toggled, e.g. (on) => save(on). */
  onStarredChange?: (starred: boolean) => void;
  /** Replaces the company's name as the heading. */
  title?: ReactNode;
  /** One action in the top bar, e.g. an Edit button or a menu. */
  action?: ReactNode;
  /** Level of the record's heading; the tab and details headings sit one below it. */
  headingLevel?: HeadingLevel;
  /** BCP 47 locale for the counts it writes, e.g. "de-DE" (default "en-US"). */
  locale?: string;
  /** Replaces the words the record writes itself, e.g. `{ filters: "Filter" }`. */
  labels?: Partial<CompanyRecordLabels>;
  className?: string;
}

/* ---------------------------------------------------------------------------------------------- */
/* Constants                                                                                      */
/* ---------------------------------------------------------------------------------------------- */

type Kind = CompanyRecordActivity["kind"];

const KIND_ICON: Record<Kind, LucideIcon> = {
  meeting: CalendarDays,
  task: SquareCheck,
  email: Mail,
  note: StickyNote,
  comment: MessageSquare,
  file: Folder,
  list: ListPlus,
  stage: Flag,
};

const FILTERS: { id: CompanyRecordFilter; label: keyof CompanyRecordLabels; kinds: Kind[]; icon: LucideIcon }[] = [
  { id: "meetings", label: "meetings", kinds: ["meeting"], icon: CalendarDays },
  { id: "emails", label: "emails", kinds: ["email"], icon: Mail },
  { id: "notes", label: "notesAndComments", kinds: ["note", "comment"], icon: StickyNote },
  { id: "files", label: "files", kinds: ["file"], icon: Folder },
  { id: "tasks", label: "tasks", kinds: ["task"], icon: SquareCheck },
  { id: "changes", label: "recordChanges", kinds: ["list", "stage"], icon: Flag },
];
const ALL_FILTERS = FILTERS.map((f) => f.id);
const kindsOf = (ids: readonly CompanyRecordFilter[]) => FILTERS.filter((f) => ids.includes(f.id)).flatMap((f) => f.kinds);

/** The tabs that show one filter's rows, in the original's order around Team. */
const TABS: { id: CompanyRecordTab; icon: LucideIcon; filter?: CompanyRecordFilter }[] = [
  { id: "activity", icon: Activity },
  { id: "emails", icon: Mail, filter: "emails" },
  { id: "files", icon: Folder, filter: "files" },
  { id: "notes", icon: StickyNote, filter: "notes" },
  { id: "team", icon: Users },
  { id: "tasks", icon: SquareCheck, filter: "tasks" },
];

const STRENGTH: Record<CompanyRecordStrength, { label: "weak" | "good" | "strong" | "veryStrong"; level: number }> = {
  weak: { label: "weak", level: 1 },
  good: { label: "good", level: 2 },
  strong: { label: "strong", level: 3 },
  "very-strong": { label: "veryStrong", level: 4 },
};

const RSVP: Record<CompanyRecordRsvp, { label: "going" | "maybe" | "awaiting"; count: "goingCount" | "maybeCount" | "awaitingCount"; icon: LucideIcon; className: string }> = {
  yes: { label: "going", count: "goingCount", icon: CircleCheck, className: "text-positive" },
  maybe: { label: "maybe", count: "maybeCount", icon: CircleHelp, className: "text-caution" },
  pending: { label: "awaiting", count: "awaitingCount", icon: Clock, className: "text-ink-faint" },
};

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel";
/** A grey fact chip: a time, a connection, the last email. */
const chip = "inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-chip bg-inset px-1.5 text-label leading-5 text-ink-muted [&_svg]:size-3.5 [&_svg]:shrink-0";
/** A record named in a sentence (a file, a list, the company): white with a hairline, a link or a button. */
const token =
  "inline-flex h-6 min-w-0 max-w-full items-center gap-1.5 rounded-chip bg-panel px-1.5 text-label leading-5 text-ink shadow-[inset_0_0_0_1px_var(--kiln-line)] [&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:text-ink-muted";
const tokenLink = `${token} transition-colors hover:bg-inset ${focusRing}`;
/** A raised card in the timeline: a meeting, an email, a comment. */
const card = "mt-2 rounded-nested bg-panel shadow-resting";

type SubHeading = "h3" | "h4" | "h5";
const below = (level: HeadingLevel, by = 1) => `h${Math.min(level + by, 6)}` as SubHeading;

/* ---------------------------------------------------------------------------------------------- */
/* Parts                                                                                          */
/* ---------------------------------------------------------------------------------------------- */

/** Connection strength as four rising bars lit up to its level, with the word beside them. */
function Strength({ value, t }: { value: CompanyRecordStrength; t: CompanyRecordLabels }) {
  const { level } = STRENGTH[value];
  const label = t[STRENGTH[value].label];
  return (
    <span className={`${chip} gap-2`}>
      <span aria-hidden className="flex h-2.5 items-end gap-0.5">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`w-[3px] rounded-micro ${i < level ? "bg-positive" : "bg-rail-strong"}`} style={{ height: 4 + i * 2 }} />
        ))}
      </span>
      {label}
    </span>
  );
}

/** A row's kind as a 24 px tile on the rail. */
function Tile({ kind }: { kind: Kind }) {
  const Glyph = KIND_ICON[kind];
  return (
    <span aria-hidden className="relative z-[1] grid size-6 shrink-0 place-items-center rounded-chip bg-inset text-ink-muted shadow-[inset_0_0_0_1px_var(--kiln-line-faint)]">
      <Glyph size={14} strokeWidth={1.75} />
    </span>
  );
}

function Actor({ person }: { person: CompanyRecordPerson }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-ink">
      <Avatar name={person.name} src={person.src} size="xs" aria-hidden />
      {person.name}
    </span>
  );
}

function Stage({ stage, tones }: { stage: string; tones?: Record<string, BadgeTone> }) {
  return (
    <Badge tone={tones?.[stage] ?? "neutral"} variant="outline" size="lg" dot>
      {stage}
    </Badge>
  );
}

/** A record named in a sentence: a link when it has somewhere to go, plain otherwise. */
function Token({ href, icon, children }: { href?: string; icon?: ReactNode; children: ReactNode }) {
  const inner = (
    <>
      {icon}
      <span className="truncate">{children}</span>
    </>
  );
  return href ? (
    <a href={href} className={tokenLink}>
      {inner}
    </a>
  ) : (
    <span className={token}>{inner}</span>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Timeline                                                                                       */
/* ---------------------------------------------------------------------------------------------- */

interface TimelineContext {
  company: CompanyRecordCompany;
  stageTones?: Record<string, BadgeTone>;
  /** Opens a tab, e.g. Files from a file row. */
  onJump: (tab: CompanyRecordTab) => void;
  t: CompanyRecordLabels;
  /** A number in the block's locale. */
  num: (n: number) => string;
}

function Guests({ item, ctx }: { item: Extract<CompanyRecordActivity, { kind: "meeting" }>; ctx: TimelineContext }) {
  const { t, num } = ctx;
  const n = item.guests.length;
  const tally = (["yes", "maybe", "pending"] as const)
    .map((r) => [r, item.guests.filter((g) => g.rsvp === r).length] as const)
    .filter(([, c]) => c > 0)
    .map(([r, c]) => fillLabel(t[RSVP[r].count], { count: num(c) }))
    .join(" · ");
  return (
    <Popover
      portal
      side="bottom"
      align="start"
      width={288}
      padding="sm"
      labels={{ close: t.close }}
      title={item.title}
      description={tally}
      trigger={
        <button
          type="button"
          className={`-my-0.5 -ms-1 inline-flex items-center gap-2 rounded-chip py-0.5 ps-1 pe-1.5 font-medium text-ink transition-colors hover:bg-inset aria-expanded:bg-inset ${focusRing}`}
        >
          <span aria-hidden className="flex">
            <AvatarGroup people={item.guests.map((g) => g.person)} size="xs" max={4} />
          </span>
          {t.people(n, num(n))}
        </button>
      }
    >
      <ul className="flex flex-col">
        {item.guests.map((g, i) => {
          const r = RSVP[g.rsvp];
          return (
            <li key={`${g.person.name}-${i}`} className="flex items-center gap-2.5 rounded-control-sm px-2 py-1.5">
              <Avatar name={g.person.name} src={g.person.src} size="xs" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="truncate text-label font-medium leading-[18px] text-ink">{g.person.name}</p>
                {g.person.role && <p className="truncate text-caption leading-4 text-ink-muted">{g.person.role}</p>}
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 text-caption leading-4 text-ink-muted">
                <r.icon aria-hidden size={14} strokeWidth={2} className={r.className} />
                {t[r.label]}
              </span>
            </li>
          );
        })}
      </ul>
    </Popover>
  );
}

function Sentence({ item, ctx }: { item: CompanyRecordActivity; ctx: TimelineContext }) {
  const { t } = ctx;
  switch (item.kind) {
    case "meeting":
      return fillNodes(item.status === "scheduled" ? t.invited(item.guests.length) : t.met, { guests: <Guests item={item} ctx={ctx} /> });
    case "task":
      return fillNodes(item.done ? t.completedTask : t.hasTask, {
        actor: <Actor person={item.actor} />,
        task: (
          <span className={`${token} ${item.done ? "text-ink-muted line-through decoration-ink-faint" : ""}`}>
            {item.done ? <SquareCheck aria-hidden strokeWidth={1.75} className="!text-positive" /> : <Square aria-hidden strokeWidth={1.75} />}
            <span className="truncate">{item.title}</span>
            {item.done && <span className="sr-only">{t.done}</span>}
          </span>
        ),
      });
    case "file":
      return fillNodes(t.addedFile, {
        actor: <Actor person={item.actor} />,
        file: (
          <Token href={item.href} icon={<FileText aria-hidden strokeWidth={1.75} />}>
            {item.name}
          </Token>
        ),
        files: (
          <button type="button" onClick={() => ctx.onJump("files")} className={tokenLink}>
            <Folder aria-hidden strokeWidth={1.75} />
            {t.files}
          </button>
        ),
      });
    case "list":
      return fillNodes(t.addedToList, {
        actor: <Actor person={item.actor} />,
        company: <Token href={ctx.company.href}>{ctx.company.name}</Token>,
        list: (
          <Token href={item.href} icon={<List aria-hidden strokeWidth={1.75} />}>
            {item.list}
          </Token>
        ),
      });
    case "comment":
      return fillNodes(t.leftComment, { actor: <Actor person={item.actor} /> });
    case "note":
      return fillNodes(t.addedNote, { actor: <Actor person={item.actor} /> });
    case "email":
      return fillNodes(t.sentEmail, { actor: <Actor person={item.actor} /> });
    case "stage":
      return fillNodes(t.movedDeal, {
        actor: <Actor person={item.actor} />,
        deal: <span className="font-medium text-ink">{item.deal}</span>,
        from: <Stage stage={item.from} tones={ctx.stageTones} />,
        to: (
          <>
            <ArrowRight aria-hidden size={14} className="text-ink-muted rtl:-scale-x-100" />
            <span className="sr-only">{t.to}</span>
            <Stage stage={item.to} tones={ctx.stageTones} />
          </>
        ),
      });
  }
}

function Attachment({ item, ctx }: { item: CompanyRecordActivity; ctx: TimelineContext }) {
  const { t, num } = ctx;
  if (item.kind === "meeting")
    return (
      <div className={`${card} p-3`}>
        <div className="flex items-start gap-3 border-s-2 border-line ps-3">
          <div className="min-w-0 flex-1">
            <Badge tone={item.status === "scheduled" ? "accent" : "neutral"} size="lg" icon={<CalendarCheck strokeWidth={1.75} />}>
              {item.status === "scheduled" ? t.scheduled : t.completed}
            </Badge>
            <p className="mt-2 truncate text-body-lg font-medium leading-[22px] text-ink">{item.title}</p>
            <p className="text-label leading-5 tabular-nums text-ink-muted">{item.time}</p>
          </div>
          <span aria-hidden className="hidden @md:flex">
            <AvatarGroup people={item.guests.map((g) => g.person)} size="xs" max={4} />
          </span>
        </div>
      </div>
    );
  if (item.kind === "comment") return <p className={`${card} px-3.5 py-2.5 text-body leading-6 text-ink`}>{item.text}</p>;
  if (item.kind === "note" || item.kind === "email")
    return (
      <div className={`${card} px-3.5 py-3`}>
        <p className="truncate text-body font-medium leading-5 text-ink">{item.kind === "note" ? item.title : item.subject}</p>
        <p className="mt-1 line-clamp-2 text-label leading-5 text-ink-muted">{item.kind === "note" ? item.text : item.snippet}</p>
        {item.kind === "email" && item.messages ? (
          <p className="mt-2 text-caption leading-4 tabular-nums text-ink-muted">{t.messagesInThread(item.messages, num(item.messages))}</p>
        ) : null}
      </div>
    );
  return null;
}

/** One row: the kind's tile on the rail, the sentence with its time, then any card. */
function Row({ item, rail, ctx }: { item: CompanyRecordActivity; rail: boolean; ctx: TimelineContext }) {
  return (
    <li className="relative flex gap-3 pb-5">
      {rail && <span aria-hidden className="absolute bottom-1.5 start-[11.5px] top-[30px] w-px bg-line" />}
      <Tile kind={item.kind} />
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-3">
          {/* A div, not a p: the guest list's trigger and the tokens sit inside the sentence. */}
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-1 text-body leading-6 text-ink-muted">
            <Sentence item={item} ctx={ctx} />
          </div>
          <time dateTime={item.dateTime} className={`${chip} tabular-nums`}>
            {item.when}
          </time>
        </div>
        <Attachment item={item} ctx={ctx} />
      </div>
    </li>
  );
}

/** Opens and closes with a height spring, or at once with reduced motion. */
function Fold({ open, id, children }: { open: boolean; id: string; children: ReactNode }) {
  const reduce = useReduceMotion();
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          key="fold"
          id={id}
          initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
          animate={reduce ? { opacity: 1 } : { height: "auto", opacity: 1 }}
          exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { height: 0, opacity: 0 }}
          transition={reduce ? { duration: 0 } : springs.glide}
          // 4 px of slack keeps focus rings inside the clip.
          className="-mx-1 -mt-1 overflow-hidden px-1 pt-1"
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** The rest of Upcoming behind one button whose icon swaps as it opens. */
function ShowMore({ items, ctx }: { items: CompanyRecordActivity[]; ctx: TimelineContext }) {
  const [open, setOpen] = useState(false);
  const reduce = useReduceMotion();
  const id = useId();
  const { t, num } = ctx;
  const swap = reduce ? { duration: 0 } : { duration: 0.3, ease: [0.2, 0, 0, 1] as const };
  return (
    <div>
      <Fold open={open} id={id}>
        <ol>
          {items.map((item) => (
            <Row key={item.id} item={item} rail ctx={ctx} />
          ))}
        </ol>
      </Fold>
      <div className="flex gap-3 pb-5">
        <span aria-hidden className="w-6 shrink-0" />
        <button
          type="button"
          aria-expanded={open}
          aria-controls={open ? id : undefined}
          onClick={() => setOpen((o) => !o)}
          className={`-ms-1.5 inline-flex h-7 items-center gap-1.5 rounded-control-xs px-1.5 text-label font-medium text-ink-muted transition-colors hover:bg-inset hover:text-ink ${focusRing}`}
        >
          <span aria-hidden className="relative grid size-4 place-items-center">
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span
                key={open ? "up" : "down"}
                className="grid place-items-center"
                initial={reduce ? false : { opacity: 0, scale: 0.25, filter: "blur(4px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.25, filter: "blur(4px)" }}
                transition={swap}
              >
                {open ? <ChevronsDownUp size={16} strokeWidth={1.75} /> : <ChevronsUpDown size={16} strokeWidth={1.75} />}
              </motion.span>
            </AnimatePresence>
          </span>
          {/* Both labels share one cell, so the width never jumps. */}
          <span className="grid [&>*]:[grid-area:1/1]">
            <span aria-hidden={open} className={`transition-opacity duration-150 ${open ? "opacity-0" : ""}`}>
              {t.showUpcoming(items.length, num(items.length))}
            </span>
            <span aria-hidden={!open} className={`transition-opacity duration-150 ${open ? "" : "opacity-0"}`}>
              {t.hideUpcoming(items.length, num(items.length))}
            </span>
          </span>
        </button>
      </div>
    </div>
  );
}

/** A group folds under its pill; folded, the pill's count says what is tucked away. */
function GroupFold({ group, ctx }: { group: CompanyRecordGroup; ctx: TimelineContext }) {
  const [open, setOpen] = useState(true);
  const id = useId();
  const [lead, ...rest] = group.items;
  const head = group.upcoming && lead ? [lead] : group.items;
  const more = group.upcoming ? rest : [];
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen((o) => !o)}
        className={`group mb-3 flex w-full items-center gap-2 rounded-chip text-start ${focusRing}`}
      >
        <span
          className={`inline-flex h-6 shrink-0 items-center rounded-chip px-2 text-label font-medium leading-5 ${
            group.upcoming ? "bg-signal-wash text-signal-ink" : "bg-inset text-ink-muted"
          }`}
        >
          {group.label}
        </span>
        <span aria-hidden className={`text-caption tabular-nums text-ink-muted transition-opacity duration-150 ${open ? "opacity-0" : "opacity-100"}`}>
          {group.items.length}
        </span>
        <span className="sr-only">{`, ${ctx.t.items(group.items.length, ctx.num(group.items.length))}`}</span>
        <span aria-hidden className={`h-px flex-1 ${group.upcoming ? "bg-signal-wash" : "bg-line-soft"}`} />
        <ChevronDown aria-hidden size={16} className={`shrink-0 text-ink-muted transition-transform duration-200 group-hover:text-ink motion-reduce:transition-none ${open ? "" : "-rotate-90"}`} />
      </button>
      <Fold open={open} id={id}>
        <ol>
          {head.map((item, i) => (
            <Row key={item.id} item={item} rail={i < head.length - 1 || more.length > 0} ctx={ctx} />
          ))}
        </ol>
        {more.length > 0 && <ShowMore items={more} ctx={ctx} />}
      </Fold>
    </div>
  );
}

function Timeline({ groups, ctx }: { groups: CompanyRecordGroup[]; ctx: TimelineContext }) {
  return (
    <div>
      {groups.map((g, i) => {
        const year = g.year && g.year !== groups[i - 1]?.year ? g.year : null;
        return (
          <div key={g.id}>
            {year && <p className="pb-3 pt-1 text-label font-medium leading-5 tabular-nums text-ink-muted">{year}</p>}
            <GroupFold group={g} ctx={ctx} />
          </div>
        );
      })}
    </div>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Details                                                                                        */
/* ---------------------------------------------------------------------------------------------- */

function FactRow({ icon, label, children }: { icon?: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[7rem_minmax(0,1fr)] items-start gap-3 py-1.5">
      <dt className="flex min-h-6 items-center gap-2 text-label leading-5 text-ink-muted [&_svg]:size-3.5 [&_svg]:shrink-0">
        {icon && (
          <span aria-hidden className="flex">
            {icon}
          </span>
        )}
        {label}
      </dt>
      <dd className="flex min-h-6 min-w-0 flex-wrap items-center gap-1 text-label leading-5 text-ink">{children}</dd>
    </div>
  );
}

function Section({ title, as: Heading, aside, children }: { title: string; as: SubHeading; aside?: ReactNode; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="border-t border-line-faint px-5 py-4">
      <div className="mb-2 flex items-center justify-between gap-3">
        <Heading id={id} className="text-caption font-medium uppercase leading-4 tracking-[0.06em] text-ink-muted">
          {title}
        </Heading>
        {aside}
      </div>
      {children}
    </section>
  );
}

interface DetailsProps {
  company: CompanyRecordCompany;
  facts?: CompanyRecordFact[];
  connection?: CompanyRecordProps["connection"];
  deal?: CompanyRecordDeal;
  lists?: CompanyRecordList[];
  stageTones?: Record<string, BadgeTone>;
  level: SubHeading;
  t: CompanyRecordLabels;
}

function Details({ company, facts = [], connection, deal, lists = [], stageTones, level, t }: DetailsProps) {
  return (
    <div className="pb-4">
      {(facts.length > 0 || connection) && (
        <dl className="px-5 pb-3 pt-1">
          {facts.map((f) => (
            <FactRow key={f.id ?? f.label} icon={f.icon} label={f.label}>
              {f.value}
            </FactRow>
          ))}
          {connection && (
            <FactRow icon={<Zap strokeWidth={1.75} />} label={t.connection}>
              <span className="flex min-w-0 flex-col items-start gap-1">
                <Strength value={connection.strength} t={t} />
                <span className="text-caption leading-4 text-ink-muted">
                  {connection.basis ? `${connection.with} · ${connection.basis}` : fillLabel(t.connectionWith, { name: connection.with })}
                </span>
              </span>
            </FactRow>
          )}
        </dl>
      )}

      {company.about && (
        <Section title={t.about} as={level}>
          <p className="text-label leading-5 text-ink">{company.about}</p>
        </Section>
      )}

      {deal && (
        <Section title={t.deal} as={level} aside={deal.note && <span className="text-caption leading-4 tabular-nums text-ink-muted">{deal.note}</span>}>
          {(() => {
            const inner = (
              <>
                <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-control-sm bg-positive-wash text-positive-ink">
                  <CircleDollarSign size={16} strokeWidth={1.75} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-body font-medium leading-5 text-ink">{deal.name}</span>
                  <span className="block text-caption leading-4 tabular-nums text-ink-muted">{deal.detail ? `${deal.value} · ${deal.detail}` : deal.value}</span>
                </span>
                <Stage stage={deal.stage} tones={stageTones} />
              </>
            );
            const box = "-mx-2 flex items-center gap-3 rounded-control px-2 py-2";
            return deal.href ? (
              <a href={deal.href} className={`${box} transition-colors hover:bg-inset ${focusRing}`}>
                {inner}
              </a>
            ) : (
              <div className={box}>{inner}</div>
            );
          })()}
        </Section>
      )}

      {lists.length > 0 && (
        <Section title={t.lists} as={level}>
          <ul className="flex flex-col">
            {lists.map((l) => {
              const inner = (
                <>
                  <List aria-hidden size={16} strokeWidth={1.75} className="shrink-0 text-ink-muted" />
                  <span className="flex-1 truncate">{l.name}</span>
                  {l.status && <span className={chip}>{l.status}</span>}
                </>
              );
              const row = "-mx-2 flex h-9 items-center gap-2.5 rounded-control-sm px-2 text-label leading-5 text-ink";
              return (
                <li key={l.name}>
                  {l.href ? (
                    <a href={l.href} className={`${row} transition-colors hover:bg-inset ${focusRing}`}>
                      {inner}
                    </a>
                  ) : (
                    <div className={row}>{inner}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </Section>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Team                                                                                           */
/* ---------------------------------------------------------------------------------------------- */

function Team({ team, t }: { team: CompanyRecordTeamMember[]; t: CompanyRecordLabels }) {
  return (
    <ul className="divide-y divide-line-faint">
      {team.map((p, i) => (
        <li key={`${p.name}-${i}`} className="flex items-center gap-3 py-3">
          <Avatar name={p.name} src={p.src} size="sm" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="truncate text-body font-medium leading-5 text-ink">{p.name}</p>
            {p.role && <p className="truncate text-label leading-5 text-ink-muted">{p.role}</p>}
          </div>
          {p.email && (
            <a href={`mailto:${p.email}`} className={`hidden rounded-mini text-label leading-5 text-ink-muted underline-offset-2 transition-colors hover:text-ink hover:underline @xl:inline ${focusRing}`}>
              {p.email}
            </a>
          )}
          {/* A fixed column, so the emails end on one line and the meters start on one. */}
          <span className="flex w-28 shrink-0">
            <Strength value={p.strength} t={t} />
          </span>
        </li>
      ))}
    </ul>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Block                                                                                          */
/* ---------------------------------------------------------------------------------------------- */

/** Star the record: the outline and the filled star cross-fade with a little blur. */
function StarToggle({ on, onChange, label }: { on: boolean; onChange: (on: boolean) => void; label: string }) {
  const reduce = useReduceMotion();
  const swap = reduce ? { duration: 0 } : { duration: 0.3, ease: [0.2, 0, 0, 1] as const };
  return (
    <IconButton aria-label={label} aria-pressed={on} variant="ghost" shape="square" size="sm" onClick={() => onChange(!on)} className={on ? "text-ink" : ""}>
      <span className="relative grid size-[18px] place-items-center">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            key={on ? "on" : "off"}
            className="grid place-items-center"
            initial={reduce ? false : { opacity: 0, scale: 0.25, filter: "blur(4px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.25, filter: "blur(4px)" }}
            transition={swap}
          >
            <Star aria-hidden size={18} strokeWidth={1.75} className={on ? "fill-current" : ""} />
          </motion.span>
        </AnimatePresence>
      </span>
    </IconButton>
  );
}

/**
 * One company's record in a CRM: a top bar with the trail, a star and the details toggle; the company with how close
 * you are and who last wrote; tabs over a timeline that folds by group, filters by kind and opens each meeting's guest
 * list; the team; and the record's facts, deal and lists beside it (in a drawer when the block is narrow).
 */
export function CompanyRecord({
  company,
  activity,
  team,
  facts,
  connection,
  lastEmail,
  deal,
  lists,
  stageTones,
  breadcrumbs,
  tab: tabProp,
  defaultTab = "activity",
  onTabChange,
  filters: filtersProp,
  defaultFilters = ALL_FILTERS,
  onFiltersChange,
  starred,
  defaultStarred = false,
  onStarredChange,
  title,
  action,
  headingLevel = 2,
  locale = "en-US",
  labels,
  className = "",
  ref,
  ...rest
}: CompanyRecordProps) {
  const t = { ...DEFAULT_LABELS, ...labels };
  const num = (n: number) => n.toLocaleString(locale);
  const id = useId();
  const rootRef = useRef<HTMLElement>(null);
  const rootRefs = useMergedRefs(rootRef, ref);
  const narrow = useNarrowerThan(rootRef, 900);
  // The six tabs need about 660px with icons. Beside the details column that takes a 1100px block; stacked, 700px.
  const tightTabs = useNarrowerThan(rootRef, narrow ? 700 : 1100);
  const [tab, setTab] = useControllableState(tabProp, defaultTab, onTabChange);
  const [shown, setShown] = useControllableState(filtersProp, defaultFilters, onFiltersChange);
  const [star, setStar] = useControllableState(starred, defaultStarred, onStarredChange);
  const [details, setDetails] = useState(false);
  const Heading = `h${headingLevel}` as const;
  const sub = below(headingLevel);

  // The drawer closes once the block is wide enough to show the details beside the timeline again.
  useEffect(() => {
    if (!narrow) setDetails(false);
  }, [narrow]);

  const ctx: TimelineContext = { company, stageTones, onJump: setTab, t, num };
  const narrowed = shown.length < ALL_FILTERS.length;
  const visible = crmFilterGroups(activity, kindsOf(shown));
  const hasTeam = team !== undefined;
  const nameText = typeof title === "string" ? title : company.name;

  const panelHead = (label: string, side: ReactNode) => {
    const Sub = sub;
    return (
      <div className="mb-4 flex min-h-8 flex-wrap items-center justify-between gap-3">
        <Sub className="text-title-sm font-semibold leading-6 tracking-[-0.01em] text-ink">{label}</Sub>
        {side}
      </div>
    );
  };

  const filterMenu: DropdownMenuEntry[] = [
    ...FILTERS.map(
      (f): DropdownMenuEntry => ({
        type: "checkbox",
        id: f.id,
        label: t[f.label] as string,
        description: ((count) => t.items(count, num(count)))(crmCountKinds(activity, f.kinds)),
        icon: <f.icon strokeWidth={1.75} />,
        checked: shown.includes(f.id),
        onCheckedChange: (on) => setShown(on ? ALL_FILTERS.filter((x) => x === f.id || shown.includes(x)) : shown.filter((x) => x !== f.id)),
      }),
    ),
    { type: "separator" },
    { id: "all", label: t.showEverything, disabled: !narrowed, onSelect: () => setShown(ALL_FILTERS) },
  ];

  const tabs: TabItem[] = TABS.filter((tb) => tb.id !== "team" || hasTeam).map((tb) => {
    const label = t[tb.id];
    const count = tb.filter ? crmCountKinds(activity, kindsOf([tb.filter])) : tb.id === "team" ? (team?.length ?? 0) : undefined;
    let content: ReactNode;
    if (tb.id === "activity") {
      content = (
        <div>
          {panelHead(
            t.activity,
            <DropdownMenu
              align="end"
              width={260}
              aria-label={t.filterMenu}
              items={filterMenu}
              trigger={
                <Button
                  variant="outline"
                  size="sm"
                  shape="rounded"
                  leadingIcon={<SlidersHorizontal aria-hidden strokeWidth={1.75} />}
                  aria-label={narrowed ? fillLabel(t.filtersNarrowed, { shown: num(shown.length), total: num(ALL_FILTERS.length) }) : t.filters}
                >
                  {t.filters}
                  {narrowed && (
                    <span aria-hidden className="-me-1 grid h-[18px] min-w-[18px] place-items-center rounded-mini bg-signal-wash px-1 text-caption font-semibold leading-4 tabular-nums text-signal-ink">
                      {shown.length}
                    </span>
                  )}
                </Button>
              }
            />,
          )}
          {visible.length ? (
            <Timeline groups={visible} ctx={ctx} />
          ) : (
            <EmptyState
              variant="no-results"
              size="sm"
              headingAs={below(headingLevel, 2) === "h5" ? "h4" : (below(headingLevel, 2) as "h3" | "h4")}
              title={activity.length ? t.noMatches : t.noActivity}
              description={activity.length ? t.noMatchesHint : t.noActivityHint}
              primaryAction={activity.length ? { label: t.showEverything, onClick: () => setShown(ALL_FILTERS) } : undefined}
            />
          )}
        </div>
      );
    } else if (tb.id === "team") {
      content = (
        <div>
          {panelHead(t.team, <p className="text-label leading-5 tabular-nums text-ink-muted">{t.people(team?.length ?? 0, num(team?.length ?? 0))}</p>)}
          <Team team={team ?? []} t={t} />
        </div>
      );
    } else {
      const kinds = kindsOf([tb.filter!]);
      const groups = crmFilterGroups(activity, kinds);
      content = (
        <div>
          {panelHead(label, <p className="text-label leading-5 tabular-nums text-ink-muted">{t.items(count ?? 0, num(count ?? 0))}</p>)}
          {groups.length ? (
            <Timeline groups={groups} ctx={ctx} />
          ) : (
            <EmptyState
              size="sm"
              headingAs={below(headingLevel, 2) === "h5" ? "h4" : (below(headingLevel, 2) as "h3" | "h4")}
              title={t.emptyTab(label, tb.id)}
              description={t.emptyTabHint(label, company.name, tb.id)}
            />
          )}
        </div>
      );
    }
    return { value: tb.id, label, icon: tightTabs ? undefined : <tb.icon aria-hidden size={16} strokeWidth={1.75} />, count, content };
  });

  const detailsBody = <Details company={company} facts={facts} connection={connection} deal={deal} lists={lists} stageTones={stageTones} level={narrow ? "h3" : below(headingLevel, 2)} t={t} />;

  return (
    <section
      {...rest}
      ref={rootRefs}
      aria-labelledby={`${id}-name`}
      className={`@container min-w-0 rounded-panel bg-panel kiln-glass-panel text-ink shadow-resting ${className}`}
    >
      <header className="kiln-glass-bar flex min-h-13 items-center gap-2 border-b border-line-faint px-3 py-2 @md:px-4">
        <div className="min-w-0 flex-1">
          {breadcrumbs && breadcrumbs.length > 0 && (
            <>
              {/* A narrow block keeps only the way back up: the record's name is already its heading. */}
              {(() => {
                const up = breadcrumbs[breadcrumbs.length - 1]!;
                const inner = (
                  <>
                    <ChevronLeft aria-hidden size={16} strokeWidth={1.75} className="rtl:-scale-x-100" />
                    <span aria-hidden={up.href ? true : undefined} className="truncate">
                      {up.label}
                    </span>
                  </>
                );
                const cls = "inline-flex max-w-full items-center gap-1 rounded-control-xs py-1 ps-1 pe-2 text-label leading-5 text-ink-muted";
                return up.href ? (
                  <a href={up.href} className={`${cls} transition-colors hover:bg-inset hover:text-ink @md:hidden ${focusRing}`}>
                    {inner}
                    <span className="sr-only">{fillLabel(t.backTo, { page: up.label })}</span>
                  </a>
                ) : (
                  <span className={`${cls} @md:hidden`}>{inner}</span>
                );
              })()}
              <Breadcrumbs size="sm" items={[...breadcrumbs, { label: nameText }]} labels={{ more: t.moreCrumbs }} className="hidden @md:block" />
            </>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <StarToggle on={star} onChange={setStar} label={fillLabel(t.star, { name: nameText })} />
          {action}
          {narrow && (
            <IconButton aria-label={t.recordDetails} aria-haspopup="dialog" aria-expanded={details} variant="ghost" shape="square" size="sm" onClick={() => setDetails(true)}>
              <PanelRight strokeWidth={1.75} />
            </IconButton>
          )}
        </div>
      </header>

      <div className={narrow ? "" : "grid grid-cols-[minmax(0,1fr)_20rem]"}>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-3 px-4 pb-4 pt-5 @md:px-6 @md:pt-6">
            <div className="me-2 flex min-w-0 items-center gap-3">
              <Avatar name={company.name} logo={company.logo} shape="square" size="md" aria-hidden />
              <div className="min-w-0">
                <Heading id={`${id}-name`} className="truncate text-title font-semibold leading-7 tracking-[-0.015em] text-ink @md:text-heading">
                  {title ?? company.name}
                </Heading>
                {company.subtitle && <p className="truncate text-label leading-5 text-ink-muted">{company.subtitle}</p>}
              </div>
            </div>
            {(connection || lastEmail) && (
              <div className="flex flex-wrap items-center gap-2">
                {connection && (
                  <span className={chip}>
                    <Zap aria-hidden strokeWidth={1.75} className="text-positive" />
                    {fillLabel(t.strengthWith, { strength: t[STRENGTH[connection.strength].label], name: connection.with })}
                  </span>
                )}
                {lastEmail && (
                  <button type="button" onClick={() => setTab("emails")} className={`${chip} transition-colors hover:bg-tint hover:text-ink ${focusRing}`}>
                    <Mail aria-hidden strokeWidth={1.75} />
                    <span className="sr-only">{fillLabel(t.lastEmail, { name: lastEmail.from, when: lastEmail.when })}</span>
                    <span aria-hidden className="text-ink">
                      {lastEmail.from}
                    </span>
                    <span aria-hidden>{lastEmail.when}</span>
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="px-2 pb-10 @md:px-4">
            <Tabs
              label={fillLabel(t.record, { name: nameText })}
              size="sm"
              value={tab}
              onValueChange={(v) => setTab(v as CompanyRecordTab)}
              items={tabs}
            />
          </div>
        </div>

        {!narrow && (
          <aside aria-labelledby={`${id}-details`} className="kiln-glass-rail min-w-0 border-s border-line-faint">
            <div className="flex h-13 items-center px-5">
              {(() => {
                const Sub = sub;
                return (
                  <Sub id={`${id}-details`} className="text-body-lg font-semibold leading-5 tracking-[-0.01em] text-ink">
                    {t.recordDetails}
                  </Sub>
                );
              })()}
            </div>
            {detailsBody}
          </aside>
        )}
      </div>

      {narrow && (
        <Drawer title={t.recordDetails} description={company.name} labels={{ close: t.close }} side="right" size="sm" open={details} onOpenChange={setDetails}>
          <div className="-mx-5 sm:-mx-6">{detailsBody}</div>
        </Drawer>
      )}
    </section>
  );
}
