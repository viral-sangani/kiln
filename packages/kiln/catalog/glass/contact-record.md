# Contact record

Liquid Glass theme · Blocks · block · ported from Panelo UI (MIT)

A CRM contact page: the person with quick actions, contact, about and company panels you can rearrange, and a tabbed history of activity, tasks, calls, deals and email.

```tsx
import { ContactRecord } from "@kilnui/react/glass/blocks";
```

Search words: CRM, contact page, person record, lead profile, customer profile, people page, hubspot contact, salesforce contact, attio person.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Badge } from "@kilnui/react/glass";
import {
  ContactRecord,
  type ContactRecordActivity,
  type ContactRecordCall,
  type ContactRecordCompany,
  type ContactRecordContact,
  type ContactRecordDeal,
  type ContactRecordEmail,
  type ContactRecordFact,
  type ContactRecordLayout,
  type ContactRecordTask,
} from "@kilnui/react/glass/blocks";
import { Users } from "lucide-react";
import { useRef, useState } from "react";

const INES: ContactRecordContact = {
  name: "Inés Moreau",
  role: "Head of finance",
  company: "Halden Freight",
  city: "Lyon",
  email: "ines@halden.example",
  phones: [
    { number: "+33 4 65 71 18 40", label: "Work" },
    { number: "+33 6 39 98 47 91", label: "Mobile" },
  ],
  address: "14 Quai Perrache, 69002 Lyon",
  timeZone: "Europe/Paris",
  bio: "Inés runs finance at Halden Freight and owns the budget for the carrier portal. She came over from operations, so she reads every line of a quote and expects it to match the contract. She signs off anything over €50K and wants a phased rollout with a fixed integration quote before the Q1 board meeting.",
  href: "#contacts/ines-moreau",
};

const HALDEN: ContactRecordCompany = {
  name: "Halden Freight",
  tagline: "Freight booking for mid-size shippers",
  about: "Halden Freight runs a booking and tracking platform for mid-size shippers across France and Benelux. Founded in Lyon in 2016, it moves about 9,000 loads a month for 1,400 shippers and is rolling out a carrier portal next year.",
  href: "#companies/halden-freight",
  facts: [
    { label: "Founded", value: "2016" },
    { label: "Employees", value: "320" },
    { label: "Headquarters", value: "Lyon, France" },
  ],
  industries: ["Logistics", "Freight", "Software"],
  keywords: ["Freight booking", "Tracking", "Carriers", "Invoicing", "Customs", "Pallets", "Cross-dock", "APIs", "Benelux", "Road freight"],
  links: [
    { label: "Website", href: "#halden/website", kind: "website" },
    { label: "LinkedIn", href: "#halden/linkedin" },
  ],
};

const INES_ABOUT: ContactRecordFact[] = [
  { label: "Lifecycle stage", value: "Customer" },
  {
    label: "Status",
    value: (
      <Badge tone="success" size="md" dot>
        Active
      </Badge>
    ),
  },
  { label: "Preferred contact", value: "Email" },
  { label: "Languages", value: "French, English" },
];

const INES_ACTIVITY: ContactRecordActivity[] = [
  { id: "a1", kind: "call", when: "Dec 11, 2026 at 14:00", dateTime: "2026-12-11T14:00", text: "Went through pricing and the timeline for the carrier portal integration." },
  { id: "a2", kind: "meeting", when: "Dec 8, 2026 at 10:30", dateTime: "2026-12-08T10:30", text: "Renewal review with Inés and her controller. Happy to renew if invoicing moves to monthly." },
  { id: "a3", kind: "note", when: "Nov 27, 2026 at 16:10", dateTime: "2026-11-27T16:10", text: "The board meets on Jan 21. Anything over €50K needs a fixed quote by then." },
  { id: "a4", kind: "follow-up", when: "Nov 20, 2026 at 09:15", dateTime: "2026-11-20T09:15", text: "Sent the phased rollout plan and the security questionnaire." },
];

const INES_TASKS: ContactRecordTask[] = [
  {
    id: "t1",
    kind: "follow-up",
    title: "Send the fixed integration quote",
    when: "Due Dec 16, 2026",
    dateTime: "2026-12-16T12:00",
    text: "Two phases, portal first. She wants it before her controller’s review.",
    status: "in-progress",
    priority: "high",
  },
  { id: "t2", kind: "note", title: "Prepare the SOC 2 report", when: "Due Dec 18, 2026", dateTime: "2026-12-18T12:00", text: "Her IT lead asked for the latest Type II report.", status: "todo", priority: "medium" },
  { id: "t3", kind: "meeting", title: "Book the Q1 business review", when: "Due Jan 8, 2027", dateTime: "2027-01-08T09:00", status: "todo", priority: "low" },
  { id: "t4", kind: "call", title: "Confirm monthly invoicing", when: "Done Dec 9, 2026", dateTime: "2026-12-09T15:00", status: "done", priority: "medium" },
];

const INES_CALLS: ContactRecordCall[] = [
  { id: "c1", direction: "outgoing", when: "Dec 11, 2026 at 14:00", dateTime: "2026-12-11T14:00", minutes: 26, text: "Pricing and timeline. Wants a fixed quote by Wednesday." },
  { id: "c2", direction: "incoming", when: "Dec 2, 2026 at 11:20", dateTime: "2026-12-02T11:20", minutes: 9, text: "Asked whether the portal can launch before the API work." },
  { id: "c3", direction: "missed", when: "Nov 30, 2026 at 17:45", dateTime: "2026-11-30T17:45", minutes: 0, text: "No voicemail. Called back the next morning." },
];

const INES_DEALS: ContactRecordDeal[] = [
  { id: "d1", name: "Carrier portal integration", value: 96000, stage: "Proposal", closes: "Jan 30, 2027", owner: "Sam Okafor", href: "#deals/carrier-portal" },
  { id: "d2", name: "Platform renewal", value: 42000, stage: "Negotiation", closes: "Dec 31, 2026", owner: "You", href: "#deals/renewal" },
];

const INES_EMAILS: ContactRecordEmail[] = [
  { id: "m1", subject: "Re: Integration quote", snippet: "Two phases works for us. Could the portal go live before the API work?", when: "Dec 12, 2026", dateTime: "2026-12-12", from: "them", unread: true, href: "#mail/m1" },
  { id: "m2", subject: "Phased rollout plan", snippet: "Attached is the plan with the portal first and a fixed quote for the integration.", when: "Dec 9, 2026", dateTime: "2026-12-09", from: "you", href: "#mail/m2" },
  { id: "m3", subject: "SOC 2 report", snippet: "Our IT lead would like the latest Type II report before the review.", when: "Dec 3, 2026", dateTime: "2026-12-03", from: "them", href: "#mail/m3" },
];

const CONTACT_LISTS = ["Renewals in Q1", "Finance leads", "Event invites", "Champions"];

/** "Dec 13, 2026 at 15:00", the format the logged rows use. */
const stamp = (d: Date) => `${d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} at ${d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;

export default function ContactRecordDemo() {
  const [contact, setContact] = useState(INES);
  const [activity, setActivity] = useState(INES_ACTIVITY);
  const [tasks, setTasks] = useState(INES_TASKS);
  const [layout, setLayout] = useState<ContactRecordLayout>({ start: ["contact", "about"], end: ["company"] });
  const seq = useRef(0);
  const nextId = (prefix: string) => `${prefix}-new-${++seq.current}`;
  return (
    <ContactRecord
      headingLevel={3}
      contact={contact}
      company={HALDEN}
      about={INES_ABOUT}
      activity={activity}
      tasks={tasks}
      calls={INES_CALLS}
      deals={INES_DEALS}
      emails={INES_EMAILS}
      currency="EUR"
      breadcrumbs={[{ label: "Contacts", href: "#contacts", icon: <Users aria-hidden /> }]}
      availableLists={CONTACT_LISTS}
      defaultLists={["Finance leads"]}
      layout={layout}
      onLayoutChange={setLayout}
      onTaskCreate={(draft) =>
        setTasks((list) => [
          { id: nextId("t"), kind: draft.kind, title: draft.title, text: draft.text, priority: draft.priority, status: "todo", when: `Due ${stamp(draft.due)}`, dateTime: draft.due.toISOString() },
          ...list,
        ])
      }
      onActivityLog={(draft) => setActivity((list) => [{ id: nextId("a"), kind: draft.kind, text: draft.text, when: stamp(draft.at), dateTime: draft.at.toISOString() }, ...list])}
      onTaskStatusChange={(id, status) => setTasks((list) => list.map((t) => (t.id === id ? { ...t, status } : t)))}
      onContactSave={(edit) => setContact((c) => ({ ...c, ...edit }))}
    />
  );
}
```

## API

### ContactRecord

One person in a CRM: a top bar with the trail and Create, the person with their actions (email, call, schedule,
task, lists, edit, more), then their contact, about and company panels around a tabbed history of activity,
tasks, calls, deals and email. The side panels move by drag or arrow keys. Three columns from a 1024 px block,
two from 768 px, one below.

`ContactRecord(props: ContactRecordProps)`. Defaults: `about = []`, `activity = []`, `tasks = []`, `calls = []`, `deals = []`, `emails = []`, `stages = DEFAULT_STAGES`, `currency = "USD"`, `locale = "en-US"`, `availableLists = NO_LISTS`, `defaultLists = NO_LISTS`, `defaultArchived = false`, `defaultTab = "activity"`, `defaultLayout = DEFAULT_LAYOUT`, `headingLevel = 2`, `className = ""`.

```ts
export interface ContactRecordProps extends Omit<ComponentProps<"section">, "title" | "children" | "about"> {
  /** The person, e.g. `{ name: "Ana Ruiz", role: "Head of finance", company: "Lumen Labs", email: "ana@lumen.example" }`. */
  contact: ContactRecordContact;
  /** Their company, for the Company information panel. Leave it out to drop the panel. */
  company?: ContactRecordCompany;
  /** Rows for the About panel above local time and the bio, e.g. `[{ label: "Lifecycle stage", value: "Customer" }]`. */
  about?: ContactRecordFact[];
  /** Logged touchpoints, newest first. */
  activity?: ContactRecordActivity[];
  /** Tasks, newest first. */
  tasks?: ContactRecordTask[];
  /** Calls, newest first. */
  calls?: ContactRecordCall[];
  /** Open and closed deals. */
  deals?: ContactRecordDeal[];
  /** Email threads, newest first. */
  emails?: ContactRecordEmail[];
  /** Pipeline stages in order; the last one counts as closed, e.g. `["Qualified", "Proposal", "Closed"]`. */
  stages?: string[];
  /** ISO 4217 code for deal values, e.g. "EUR". */
  currency?: string;
  /** Locale for numbers, dates and local time, e.g. "en-GB". */
  locale?: string;
  /** The trail above the record, e.g. `[{ label: "Contacts", href: "#contacts" }]`. The contact's name is added as the current page. */
  breadcrumbs?: BreadcrumbItem[];
  /** Lists the person can be added to, e.g. `["Renewals", "Founders"]`. Leave it empty to drop Add to list. */
  availableLists?: string[];
  /** The lists they are on, controlled. */
  lists?: string[];
  /** The lists they start on, uncontrolled. */
  defaultLists?: string[];
  /** Called with every list they are on after a change, e.g. setLists. */
  onListsChange?: (lists: string[]) => void;
  /** Archived, controlled. Shows a badge and swaps Archive for Restore. */
  archived?: boolean;
  /** Archived at first, uncontrolled. */
  defaultArchived?: boolean;
  /** Called when Archive or Restore is picked, e.g. setArchived. */
  onArchivedChange?: (archived: boolean) => void;
  /** The open history tab, controlled. */
  tab?: ContactRecordTab;
  /** The tab it opens on, uncontrolled. */
  defaultTab?: ContactRecordTab;
  /** Called with the tab that was picked, e.g. setTab. */
  onTabChange?: (tab: ContactRecordTab) => void;
  /** Where the side panels sit, controlled. */
  layout?: ContactRecordLayout;
  /** Where they start, uncontrolled. Panels it leaves out go to the end of the last column. */
  defaultLayout?: ContactRecordLayout;
  /** Called with the new layout after a drag or an arrow key moves a panel, e.g. to save it per user. */
  onLayoutChange?: (layout: ContactRecordLayout) => void;
  /** Called by Create task and Schedule meeting, e.g. (draft) => setTasks((t) => [toTask(draft), ...t]). */
  onTaskCreate?: (draft: ContactRecordTaskDraft) => void;
  /** Called by Log a call, meeting or note, e.g. (draft) => setActivity((a) => [toActivity(draft), ...a]). */
  onActivityLog?: (draft: ContactRecordLogDraft) => void;
  /** Called when a task's status menu picks a new status. */
  onTaskStatusChange?: (id: string, status: ContactRecordTaskStatus) => void;
  /** Called by Edit contact's Save with the changed fields, e.g. (edit) => setContact((c) => ({ ...c, ...edit })). Leave it out to drop Edit. */
  onContactSave?: (edit: ContactRecordEdit) => void;
  /** Pins the local-time clock, e.g. for tests and screenshots. */
  now?: Date;
  /** Replaces the contact's name as the heading, e.g. "Ana Ruiz (former)". */
  title?: ReactNode;
  /** More controls beside Create in the top bar, e.g. a share button. */
  action?: ReactNode;
  /** The heading level of the name, 2 to 4; panel and card titles go one lower. */
  headingLevel?: HeadingLevel;
  /** Replaces the words the record writes itself, e.g. `{ create: "New" }`. */
  labels?: Partial<ContactRecordLabels>;
  className?: string;
}
```

### Types

```ts
/** What a logged touchpoint or a task is about. */
export type ContactRecordKind = "call" | "meeting" | "note" | "follow-up";

/** Where a task stands. */
export type ContactRecordTaskStatus = "todo" | "in-progress" | "done";

/** How soon a task matters. */
export type ContactRecordPriority = "high" | "medium" | "low";

/** The history's tabs. */
export type ContactRecordTab = "activity" | "tasks" | "calls" | "deals" | "email";

/** The side panels that can be moved. */
export type ContactRecordPanel = "contact" | "about" | "company";

/** Which side panels sit in the first and the last column, in order, e.g. `{ start: ["contact", "about"], end: ["company"] }`. */
export interface ContactRecordLayout {
  start: ContactRecordPanel[];
  end: ContactRecordPanel[];
}

/** A phone number with what kind it is, e.g. `{ number: "+1 (555) 014-2290", label: "Work" }`. */
export interface ContactRecordPhone {
  number: string;
  label?: string;
}

/** One labelled value, e.g. `{ label: "Lifecycle stage", value: "Customer" }`. */
export interface ContactRecordFact {
  label: string;
  value: ReactNode;
}

/** The person the record is about. */
export interface ContactRecordContact {
  name: string;
  /** Their photo. Without one the avatar shows initials. */
  src?: string;
  role?: string;
  /** The company's name, shown as "role at company". */
  company?: string;
  city?: string;
  email?: string;
  phones?: ContactRecordPhone[];
  address?: string;
  /** An IANA zone, e.g. "Europe/Lisbon", for their local time. */
  timeZone?: string;
  /** A paragraph about them. Long text folds behind Show more. */
  bio?: string;
  /** This record's address, which Copy link puts on the clipboard, e.g. "/contacts/ana-ruiz". */
  href?: string;
}

/** A link on the company panel, e.g. `{ label: "Website", href: "https://…", kind: "website" }`. */
export interface ContactRecordLink {
  label: string;
  href: string;
  /** "website" shows a globe; anything else a link glyph. */
  kind?: "website" | "other";
}

/** The company the person works at. */
export interface ContactRecordCompany {
  name: string;
  /** A mark for the avatar, e.g. an <svg>. Without one it shows initials. */
  logo?: ReactNode;
  tagline?: string;
  about?: string;
  /** The company's own record, opened from the panel's corner and put on the clipboard by Copy link. */
  href?: string;
  /** Rows such as Founded or Employees. */
  facts?: ContactRecordFact[];
  industries?: string[];
  /** Shown six at a time, with a toggle for the rest. */
  keywords?: string[];
  links?: ContactRecordLink[];
}

/** A logged touchpoint on the Activity tab. */
export interface ContactRecordActivity {
  id: string;
  kind: ContactRecordKind;
  /** How it reads, e.g. "Dec 4, 2026 at 14:30". */
  when: string;
  /** A machine-readable date for `<time>`, e.g. "2026-12-04T14:30". */
  dateTime?: string;
  text: string;
}

/** A task on the Tasks tab. */
export interface ContactRecordTask {
  id: string;
  kind: ContactRecordKind;
  title: string;
  when: string;
  dateTime?: string;
  text?: string;
  status: ContactRecordTaskStatus;
  priority: ContactRecordPriority;
}

/** A call on the Calls tab. */
export interface ContactRecordCall {
  id: string;
  direction: "outgoing" | "incoming" | "missed";
  when: string;
  dateTime?: string;
  /** Minutes talked; 0 for a missed call. */
  minutes: number;
  text?: string;
}

/** A deal on the Deals tab. Its stage lights a meter of `stages`. */
export interface ContactRecordDeal {
  id: string;
  name: string;
  value: number;
  /** One of the block's `stages`. */
  stage: string;
  closes?: string;
  owner?: string;
  href?: string;
}

/** An email thread on the Email tab. */
export interface ContactRecordEmail {
  id: string;
  subject: string;
  snippet: string;
  when: string;
  dateTime?: string;
  /** Who sent the latest message. */
  from: "them" | "you";
  unread?: boolean;
  href?: string;
}

/** What Create task hands to `onTaskCreate`. */
export interface ContactRecordTaskDraft {
  kind: ContactRecordKind;
  title: string;
  text: string;
  priority: ContactRecordPriority;
  due: Date;
}

/** What a log form hands to `onActivityLog`. */
export interface ContactRecordLogDraft {
  kind: ContactRecordKind;
  text: string;
  at: Date;
}

/** The fields Edit contact can change, trimmed. */
export interface ContactRecordEdit {
  name: string;
  role: string;
  company: string;
  city: string;
  email: string;
}

/** Every word the record writes itself, for translation. `{name}` slots are filled in. */
export interface ContactRecordLabels {
  // Kinds, statuses, priorities and calls
  /** "Call". */
  call: string;
  /** "Meeting". */
  meeting: string;
  /** "Note". */
  note: string;
  /** "Follow-up". */
  followUp: string;
  /** "To do". */
  todo: string;
  /** "In progress". */
  inProgress: string;
  /** "Done". */
  done: string;
  /** "High". */
  high: string;
  /** "Medium". */
  medium: string;
  /** "Low". */
  low: string;
  /** "Outgoing call". */
  outgoingCall: string;
  /** "Incoming call". */
  incomingCall: string;
  /** "Missed call". */
  missedCall: string;
  // Side panels
  /** "Contact information". */
  contactInformation: string;
  /** "About". */
  about: string;
  /** "Company information". */
  companyInformation: string;
  /** A panel's grip, "Move {panel}". */
  movePanel: string;
  /** Read after the grip's name, "Drag to move, or use the arrow keys: up and down reorder, left and right switch column." */
  moveHint: string;
  /** An empty column, "Drop a section here". */
  dropHere: string;
  /** Announced after a move to the first column, "{panel} moved to the first column, position {position} of {total}." */
  movedFirst: string;
  /** Announced after a move to the last column, "{panel} moved to the last column, position {position} of {total}." */
  movedLast: string;
  /** The contact's email row, and the Edit contact field, "Email". */
  emailField: string;
  /** "Phone". */
  phone: string;
  /** "Address". */
  address: string;
  /** "Local time". */
  localTime: string;
  /** When the zone is not one the browser knows, "Unknown time zone". */
  unknownTimeZone: string;
  /** The bio's and the company's description, "Description". */
  description: string;
  /** "Industry". */
  industry: string;
  /** "Keywords". */
  keywords: string;
  /** "Links". */
  links: string;
  /** Unfolds long text, "Show more". */
  showMore: string;
  /** Folds it again, "Show less". */
  showLess: string;
  /** Shows the hidden keywords, "{count} more". */
  moreKeywords: string;
  /** Folds them again, "Show fewer". */
  showFewer: string;
  /** "Copy link". */
  copyLink: string;
  /** "Copied". */
  copied: string;
  /** The company panel's corner link, "Open {name}". */
  openCompany: string;
  /** Announced after Copy link, "Link to {name} copied". */
  linkToCopied: string;
  /** Announced when Copy link fails, "Couldn’t copy the link." */
  copyLinkFailed: string;
  // History
  /** Names the tabs, "{name}’s history" with the first name. */
  history: string;
  /** "Activity". */
  activity: string;
  /** "Tasks". */
  tasks: string;
  /** "Calls". */
  calls: string;
  /** "Deals". */
  deals: string;
  /** The Email tab and card, "Email". */
  email: string;
  /** The Activity card's total; `n` is `count` formatted, e.g. "3 entries". */
  entries: (count: number, n: string) => string;
  /** "Nothing logged yet." */
  nothingLogged: string;
  /** A count of tasks, e.g. "4 tasks". */
  taskCount: (count: number, n: string) => string;
  /** The Tasks card's total, "{tasks} · {open} open"; `{tasks}` is `taskCount`. */
  tasksTotal: string;
  /** "No tasks on this contact yet." */
  noTasks: string;
  /** Read before a task's status, "Status: {status}". */
  statusIs: string;
  /** Names the status menu, "Status of {task}". */
  statusOf: string;
  /** The status menu's button, "Status: {status}. Change the status of {task}". */
  changeStatus: string;
  /** The status menu's group, "Status". */
  status: string;
  /** Read before a task's priority, "Priority: {priority}". */
  priorityIs: string;
  /** The Calls card's total, "{count} min talked". */
  minutesTalked: string;
  /** A call's length, "{count} min". */
  minutes: string;
  /** "No calls yet." */
  noCalls: string;
  /** The Deals card's total, "{value} open". */
  openValue: string;
  /** A deal's close date, "closes {date}". */
  closes: string;
  /** Names a deal's stage meter, "{deal} stage". */
  dealStage: string;
  /** The meter's value, "{stage}, stage {position} of {total}". */
  stageOf: string;
  /** "No deals yet." */
  noDeals: string;
  /** The Email card's total with unread threads, "{count} unread". */
  unread: string;
  /** A count of threads, e.g. "6 threads". */
  threads: (count: number, n: string) => string;
  /** An unread thread's subject as read aloud, "{subject}, unread". */
  unreadSubject: string;
  /** When you sent the latest message, "You · {when}". */
  fromYou: string;
  /** "No email yet." */
  noEmail: string;
  // Top bar and actions
  /** Read after the way back up in a narrow block, "Back to {page}". */
  backTo: string;
  /** The Create menu's button, "Create". */
  create: string;
  /** The Create menu's group, "Add to this contact". */
  addToContact: string;
  /** "Task". */
  composeTask: string;
  /** "Call log". */
  composeCall: string;
  /** The badge beside an archived contact's name, "Archived". */
  archivedBadge: string;
  /** The subline's role and company, "{role} at {company}". */
  roleAt: string;
  /** "Email {name}" with the first name. */
  emailPerson: string;
  /** The call button's name and tooltip, "Call {name}" with the first name or the number. */
  callPerson: string;
  /** "Schedule a meeting". */
  scheduleMeeting: string;
  /** The meeting task's title, "Meeting with {name}". */
  meetingWith: string;
  /** The button, the dialog's title and its submit button, "Create task". */
  createTask: string;
  /** "Add to list". */
  addToList: string;
  /** Read after Add to list, e.g. "on 2 lists". */
  onLists: (count: number, n: string) => string;
  /** The lists menu's group, "Lists". */
  lists: string;
  /** "Added to {list}". */
  addedTo: string;
  /** "Removed from {list}". */
  removedFrom: string;
  /** "Edit". */
  edit: string;
  /** "More actions". */
  moreActions: string;
  /** "Copy email". */
  copyEmail: string;
  /** "Email copied". */
  emailCopied: string;
  /** "Copy link to contact". */
  copyContactLink: string;
  /** "Link copied". */
  linkCopied: string;
  /** "Couldn’t copy. Select the text and copy it instead." */
  copyFailed: string;
  /** "Restore contact". */
  restoreContact: string;
  /** "Archive contact". */
  archiveContact: string;
  /** "{name} restored". */
  restored: string;
  /** "{name} archived". */
  archived: string;
  /** "Task added for {name}". */
  taskAdded: string;
  /** Announced after logging, "{kind} logged". */
  logged: string;
  /** "Contact saved". */
  contactSaved: string;
  // Dialogs
  /** A log dialog's title, given the kind's label, e.g. "Log a call". */
  logTitle: (label: string, kind: ContactRecordKind) => string;
  /** "It lands on {name}’s tasks as to do." */
  taskHint: string;
  /** "It is added to {name}’s activity, dated now." */
  logHint: string;
  /** "Log it". */
  logIt: string;
  /** "Cancel". */
  cancel: string;
  /** "Save". */
  save: string;
  /** "Type of work". */
  typeOfWork: string;
  /** "What happened". */
  whatHappened: string;
  /** "Title". */
  titleField: string;
  /** "What needs doing?" */
  titlePlaceholder: string;
  /** "Details". */
  details: string;
  /** "Summary". */
  summary: string;
  /** "Optional." */
  optional: string;
  /** "Ctrl or Cmd+Enter logs it." */
  logShortcut: string;
  /** "What was said or decided?" */
  summaryPlaceholder: string;
  /** "Priority". */
  priority: string;
  /** "Due". */
  due: string;
  /** "Give the task a title." */
  titleError: string;
  /** "Pick when it is due." */
  dueError: string;
  /** "Say what happened." */
  textError: string;
  /** "Edit contact". */
  editContact: string;
  /** "Changes show on the record straight away." */
  editHint: string;
  /** "Name". */
  name: string;
  /** "Role". */
  role: string;
  /** "Company". */
  company: string;
  /** "City". */
  city: string;
  /** "Enter a name." */
  nameError: string;
  /** "Enter an email like name@company.com." */
  emailError: string;
  /** The dialogs' close button, "Close". */
  close: string;
  /** The breadcrumbs' button for the folded middle, e.g. "Show 2 more". */
  moreCrumbs: (count: number) => string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/contact-record. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/contact-record.tsx`.
