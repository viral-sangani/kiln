# Company record

Liquid Glass theme · Blocks · block · ported from Panelo UI (MIT)

A CRM company page: the company with how close you are, tabs over a filterable activity timeline with meeting guests, the team, and its facts, deal and lists.

```tsx
import { CompanyRecord } from "@kilnui/react/glass/blocks";
```

Search words: CRM, company page, account page, record page, activity feed, account timeline, attio, hubspot company, salesforce account.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Badge, DropdownMenu, IconButton } from "@kilnui/react/glass";
import {
  CompanyRecord,
  type CompanyRecordFact,
  type CompanyRecordGroup,
  type CompanyRecordTeamMember,
} from "@kilnui/react/glass/blocks";
import {
  Building2,
  CalendarDays,
  CircleDollarSign,
  Ellipsis,
  Globe,
  MapPin,
  Tag,
  User,
  Users,
} from "lucide-react";
import { useState } from "react";

// Sample data is invented for the playground. Blocks take everything through props.
const LENA = { name: "Lena Park", role: "Account executive", email: "lena@fieldwork.example" };

const OMAR = { name: "Omar Haddad", role: "Solutions engineer", email: "omar@fieldwork.example" };

const RUTH = { name: "Ruth Achebe", role: "Customer success", email: "ruth@fieldwork.example" };

const MAYA = { name: "Maya Ortiz", role: "Co-founder and CEO", email: "maya@kestrel.example" };

const JONAS = { name: "Jonas Weber", role: "Head of design systems", email: "jonas@kestrel.example" };

const PRIYA = { name: "Priya Nair", role: "Head of IT", email: "priya@kestrel.example" };

const TOMAS = { name: "Tomás Silva", role: "VP finance", email: "tomas@kestrel.example" };

const KESTREL_ACTIVITY: CompanyRecordGroup[] = [
  {
    id: "upcoming",
    label: "Upcoming",
    upcoming: true,
    items: [
      {
        id: "e1",
        kind: "meeting",
        dateTime: "2026-12-14T15:00",
        when: "Tomorrow",
        title: "Rollout planning",
        time: "3:00 PM – 3:45 PM",
        status: "scheduled",
        guests: [
          { person: MAYA, rsvp: "yes" },
          { person: JONAS, rsvp: "yes" },
          { person: LENA, rsvp: "yes" },
          { person: RUTH, rsvp: "yes" },
          { person: OMAR, rsvp: "maybe" },
          { person: PRIYA, rsvp: "pending" },
        ],
      },
      { id: "t1", kind: "task", dateTime: "2026-12-16T12:00", when: "Due Wed", actor: OMAR, title: "Send the SSO setup guide to Priya", done: false },
      { id: "t2", kind: "task", dateTime: "2027-01-12T12:00", when: "Due Jan 12", actor: RUTH, title: "Run the 30-day health check", done: false },
    ],
  },
  {
    id: "this-week",
    label: "This week",
    year: 2026,
    items: [
      { id: "f1", kind: "file", dateTime: "2026-12-12T12:04", when: "2 hours ago", actor: RUTH, name: "kestrel-msa-signed.pdf", href: "#files/msa" },
      { id: "c1", kind: "comment", dateTime: "2026-12-11T17:20", when: "1 day ago", actor: OMAR, text: "Contract is signed. Ruth owns onboarding from here: SSO goes live first, then the design team joins in week two." },
      { id: "s1", kind: "stage", dateTime: "2026-12-11T16:55", when: "1 day ago", actor: LENA, deal: "Team plan", from: "Negotiation", to: "Won" },
      {
        id: "m1",
        kind: "email",
        dateTime: "2026-12-10T09:12",
        when: "3 days ago",
        actor: MAYA,
        subject: "Re: Signed agreement",
        snippet: "Signed copy attached. The team is keen to start. Could admin training land before our holiday freeze on the 19th?",
        messages: 4,
      },
    ],
  },
  {
    id: "last-week",
    label: "Last week",
    year: 2026,
    items: [
      { id: "n1", kind: "note", dateTime: "2026-12-04T11:05", when: "Dec 4", actor: OMAR, title: "Security review", text: "Priya needs SAML SSO and audit-log export on day one. SCIM can follow in Q1." },
      { id: "l1", kind: "list", dateTime: "2026-12-03T09:30", when: "Dec 3", actor: LENA, list: "Enterprise customers", href: "#lists/enterprise" },
    ],
  },
  {
    id: "dec-2025",
    label: "December",
    year: 2025,
    items: [{ id: "m2", kind: "email", dateTime: "2025-12-09T08:45", when: "Dec 9, 2025", actor: MAYA, subject: "Intro: who owns the rollout", snippet: "Looping in Tomás for budget and Priya for IT." }],
  },
];

const KESTREL_TEAM: CompanyRecordTeamMember[] = [
  { ...MAYA, strength: "very-strong" },
  { ...JONAS, strength: "strong" },
  { ...PRIYA, strength: "strong" },
  { ...TOMAS, strength: "good" },
];

const KESTREL_FACTS: CompanyRecordFact[] = [
  {
    label: "Domain",
    icon: <Globe />,
    value: (
      <a href="#kestrel" className="rounded-mini text-ink underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal">
        kestrel.example
      </a>
    ),
  },
  {
    label: "Categories",
    icon: <Tag />,
    value: ["Developer tools", "B2B"].map((c) => (
      <Badge key={c} size="lg">
        {c}
      </Badge>
    )),
  },
  { label: "Location", icon: <MapPin />, value: "Lisbon, Portugal" },
  { label: "Employees", icon: <Users />, value: <span className="tabular-nums">201–500</span> },
  { label: "Est. ARR", icon: <CircleDollarSign />, value: <span className="tabular-nums">$10M–$50M</span> },
  { label: "Founded", icon: <CalendarDays />, value: <span className="tabular-nums">2019</span> },
  { label: "Owner", icon: <User />, value: LENA.name },
];

export default function CompanyRecordDemo() {
  const [starred, setStarred] = useState(false);
  return (
    <CompanyRecord
      headingLevel={3}
      company={{
        name: "Kestrel",
        subtitle: "Developer tools · Lisbon, Portugal",
        about: "Kestrel makes design-to-code tooling for product teams. On the Team plan since December.",
        href: "#companies/kestrel",
      }}
      breadcrumbs={[
        { label: "Companies", href: "#companies", icon: <Building2 aria-hidden /> },
        { label: "Customers", href: "#companies/customers" },
      ]}
      activity={KESTREL_ACTIVITY}
      team={KESTREL_TEAM}
      facts={KESTREL_FACTS}
      connection={{ strength: "very-strong", with: LENA.name, basis: "52 emails and 7 meetings in 90 days" }}
      lastEmail={{ from: MAYA.name, when: "3 days ago" }}
      deal={{ name: "Team plan", value: "$86,000", detail: "120 seats", stage: "Won", note: "Closed Dec 11", href: "#deals/team-plan" }}
      lists={[
        { name: "Onboarding", status: "Kickoff", href: "#lists/onboarding" },
        { name: "Enterprise customers", status: "Active", href: "#lists/enterprise" },
      ]}
      stageTones={{ Negotiation: "warning", Won: "success" }}
      starred={starred}
      onStarredChange={setStarred}
      action={
        <DropdownMenu
          align="end"
          items={[
            { id: "edit", label: "Edit record" },
            { id: "merge", label: "Merge with…" },
            { type: "separator" },
            { id: "archive", label: "Archive", tone: "danger" },
          ]}
          trigger={
            <IconButton aria-label="More actions" variant="ghost" shape="square" size="sm">
              <Ellipsis strokeWidth={1.75} />
            </IconButton>
          }
        />
      }
    />
  );
}
```

## API

### CompanyRecord

One company's record in a CRM: a top bar with the trail, a star and the details toggle; the company with how close
you are and who last wrote; tabs over a timeline that folds by group, filters by kind and opens each meeting's guest
list; the team; and the record's facts, deal and lists beside it (in a drawer when the block is narrow).

`CompanyRecord(props: CompanyRecordProps)`. Defaults: `defaultTab = "activity"`, `defaultFilters = ALL_FILTERS`, `defaultStarred = false`, `headingLevel = 2`, `locale = "en-US"`, `className = ""`.

```ts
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
```

### Types

```ts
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
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/company-record. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/company-record.tsx`.
