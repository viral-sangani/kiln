/*!
 * Kiln · Porcelain · Contact record
 * Ported from Panelo UI (https://github.com/raycanvas-ai/paneloui), components/panelo/blocks/profile-pages/three/index.tsx @ e619cf0
 * (with records.tsx, dialogs.tsx, parts.tsx and data.ts from the same folder).
 * Copyright (c) 2026 Raycanvas. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: rebuilt on Kiln's Tabs, Dropdown menu, Dialog, Radio group, Input, Textarea, Tooltip, Breadcrumbs,
 * Avatar, Badge, Button and Icon button with Porcelain tokens; the contact, their company and their history are props
 * and every change goes out through a callback, while the block keeps only UI state (tab, panel layout, lists and
 * archived as controlled or uncontrolled pairs, the dialogs); feedback shows in place and in a live region instead of
 * toasts with undo; the columns follow the block's own width with container queries; the forms check on submit
 * instead of disabling their primary button, and a long summary takes Ctrl or Cmd+Enter instead of Enter; kinds of
 * activity read as calm neutral tiles. Left out: Panelo's periwinkle accent, its tones per kind and its social marks
 * (links are named instead).
 */
"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type DragEvent, type SubmitEvent, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Archive,
  ArchiveRestore,
  ArrowUpRight,
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronLeft,
  CircleAlert,
  Copy,
  Ellipsis,
  Globe,
  GripVertical,
  Link2,
  ListPlus,
  ListTodo,
  Mail,
  MailOpen,
  Pencil,
  Phone,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
  Plus,
  Reply,
  Send,
  StickyNote,
  Video,
  type LucideIcon,
} from "lucide-react";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { durations, easings } from "../../../core/motion.js";
import { useControllableState } from "../../../core/state.js";
import { looksLikeEmail, useNow } from "../../../core/panelo-blocks.js";
import { crmAbsoluteUrl, crmCopy, crmMovePanel, crmTruncate, useCrmNotice } from "../../../core/crm-pages.js";
import { fillLabel } from "../../../core/controls.js";
import { formatDate } from "../../../core/dates.js";
import { Button } from "../components/actions/button.js";
import { IconButton } from "../components/actions/icon-button.js";
import { RadioGroup } from "../components/choice/radio-group.js";
import { Avatar } from "../components/data-display/avatar.js";
import { Badge, type BadgeTone } from "../components/feedback/badge.js";
import { Breadcrumbs, type BreadcrumbItem } from "../components/navigation/breadcrumbs.js";
import { Tabs, type TabItem } from "../components/navigation/tabs.js";
import { Dialog } from "../components/overlays/dialog.js";
import { DropdownMenu, type DropdownMenuEntry } from "../components/overlays/dropdown-menu.js";
import { Tooltip } from "../components/overlays/tooltip.js";
import { Input } from "../components/text-entry/input.js";
import { Textarea } from "../components/text-entry/textarea.js";
import { money, type HeadingLevel } from "./parts.js";
import { useMergedRefs } from "../../../core/refs.js";

/* ---------------------------------------------------------------------------------------------- */
/* Types                                                                                          */
/* ---------------------------------------------------------------------------------------------- */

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

const DEFAULT_LABELS: ContactRecordLabels = {
  call: "Call",
  meeting: "Meeting",
  note: "Note",
  followUp: "Follow-up",
  todo: "To do",
  inProgress: "In progress",
  done: "Done",
  high: "High",
  medium: "Medium",
  low: "Low",
  outgoingCall: "Outgoing call",
  incomingCall: "Incoming call",
  missedCall: "Missed call",
  contactInformation: "Contact information",
  about: "About",
  companyInformation: "Company information",
  movePanel: "Move {panel}",
  moveHint: "Drag to move, or use the arrow keys: up and down reorder, left and right switch column.",
  dropHere: "Drop a section here",
  movedFirst: "{panel} moved to the first column, position {position} of {total}.",
  movedLast: "{panel} moved to the last column, position {position} of {total}.",
  emailField: "Email",
  phone: "Phone",
  address: "Address",
  localTime: "Local time",
  unknownTimeZone: "Unknown time zone",
  description: "Description",
  industry: "Industry",
  keywords: "Keywords",
  links: "Links",
  showMore: "Show more",
  showLess: "Show less",
  moreKeywords: "{count} more",
  showFewer: "Show fewer",
  copyLink: "Copy link",
  copied: "Copied",
  openCompany: "Open {name}",
  linkToCopied: "Link to {name} copied",
  copyLinkFailed: "Couldn’t copy the link.",
  history: "{name}’s history",
  activity: "Activity",
  tasks: "Tasks",
  calls: "Calls",
  deals: "Deals",
  email: "Email",
  entries: (count, n) => `${n} ${count === 1 ? "entry" : "entries"}`,
  nothingLogged: "Nothing logged yet.",
  taskCount: (count, n) => `${n} ${count === 1 ? "task" : "tasks"}`,
  tasksTotal: "{tasks} · {open} open",
  noTasks: "No tasks on this contact yet.",
  statusIs: "Status: {status}",
  statusOf: "Status of {task}",
  changeStatus: "Status: {status}. Change the status of {task}",
  status: "Status",
  priorityIs: "Priority: {priority}",
  minutesTalked: "{count} min talked",
  minutes: "{count} min",
  noCalls: "No calls yet.",
  openValue: "{value} open",
  closes: "closes {date}",
  dealStage: "{deal} stage",
  stageOf: "{stage}, stage {position} of {total}",
  noDeals: "No deals yet.",
  unread: "{count} unread",
  threads: (count, n) => `${n} ${count === 1 ? "thread" : "threads"}`,
  unreadSubject: "{subject}, unread",
  fromYou: "You · {when}",
  noEmail: "No email yet.",
  backTo: "Back to {page}",
  create: "Create",
  addToContact: "Add to this contact",
  composeTask: "Task",
  composeCall: "Call log",
  archivedBadge: "Archived",
  roleAt: "{role} at {company}",
  emailPerson: "Email {name}",
  callPerson: "Call {name}",
  scheduleMeeting: "Schedule a meeting",
  meetingWith: "Meeting with {name}",
  createTask: "Create task",
  addToList: "Add to list",
  onLists: (count, n) => `on ${n} ${count === 1 ? "list" : "lists"}`,
  lists: "Lists",
  addedTo: "Added to {list}",
  removedFrom: "Removed from {list}",
  edit: "Edit",
  moreActions: "More actions",
  copyEmail: "Copy email",
  emailCopied: "Email copied",
  copyContactLink: "Copy link to contact",
  linkCopied: "Link copied",
  copyFailed: "Couldn’t copy. Select the text and copy it instead.",
  restoreContact: "Restore contact",
  archiveContact: "Archive contact",
  restored: "{name} restored",
  archived: "{name} archived",
  taskAdded: "Task added for {name}",
  logged: "{kind} logged",
  contactSaved: "Contact saved",
  logTitle: (label) => `Log a ${label.toLowerCase()}`,
  taskHint: "It lands on {name}’s tasks as to do.",
  logHint: "It is added to {name}’s activity, dated now.",
  logIt: "Log it",
  cancel: "Cancel",
  save: "Save",
  typeOfWork: "Type of work",
  whatHappened: "What happened",
  titleField: "Title",
  titlePlaceholder: "What needs doing?",
  details: "Details",
  summary: "Summary",
  optional: "Optional.",
  logShortcut: "Ctrl or Cmd+Enter logs it.",
  summaryPlaceholder: "What was said or decided?",
  priority: "Priority",
  due: "Due",
  titleError: "Give the task a title.",
  dueError: "Pick when it is due.",
  textError: "Say what happened.",
  editContact: "Edit contact",
  editHint: "Changes show on the record straight away.",
  name: "Name",
  role: "Role",
  company: "Company",
  city: "City",
  nameError: "Enter a name.",
  emailError: "Enter an email like name@company.com.",
  close: "Close",
  moreCrumbs: (count) => `Show ${count} more`,
};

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

/* ---------------------------------------------------------------------------------------------- */
/* Constants                                                                                      */
/* ---------------------------------------------------------------------------------------------- */

const KINDS: ContactRecordKind[] = ["call", "meeting", "note", "follow-up"];
type L = ContactRecordLabels;
type Words = { [K in keyof L]: L[K] extends string ? K : never }[keyof L];

const KIND: Record<ContactRecordKind, { label: Words; icon: LucideIcon }> = {
  call: { label: "call", icon: Phone },
  meeting: { label: "meeting", icon: Video },
  note: { label: "note", icon: StickyNote },
  "follow-up": { label: "followUp", icon: Reply },
};

const STATUSES: ContactRecordTaskStatus[] = ["todo", "in-progress", "done"];
const STATUS: Record<ContactRecordTaskStatus, { label: Words; tone: BadgeTone }> = {
  todo: { label: "todo", tone: "neutral" },
  "in-progress": { label: "inProgress", tone: "accent" },
  done: { label: "done", tone: "success" },
};

const PRIORITIES: ContactRecordPriority[] = ["high", "medium", "low"];
const PRIORITY: Record<ContactRecordPriority, { label: Words; tone: BadgeTone }> = {
  high: { label: "high", tone: "danger" },
  medium: { label: "medium", tone: "neutral" },
  low: { label: "low", tone: "neutral" },
};

const CALL: Record<ContactRecordCall["direction"], { label: Words; icon: LucideIcon }> = {
  outgoing: { label: "outgoingCall", icon: PhoneOutgoing },
  incoming: { label: "incomingCall", icon: PhoneIncoming },
  missed: { label: "missedCall", icon: PhoneMissed },
};

const PANELS: ContactRecordPanel[] = ["contact", "about", "company"];
const PANEL_TITLE: Record<ContactRecordPanel, Words> = { contact: "contactInformation", about: "about", company: "companyInformation" };

const DEFAULT_STAGES = ["Qualified", "Discovery", "Proposal", "Negotiation", "Closed"];
const DEFAULT_LAYOUT: ContactRecordLayout = { start: ["contact", "about"], end: ["company"] };
const NO_LISTS: string[] = [];

type Compose = { mode: "task" | "log"; kind: ContactRecordKind; title?: string };
const COMPOSE: { id: string; label: Words; compose: Compose }[] = [
  { id: "task", label: "composeTask", compose: { mode: "task", kind: "follow-up" } },
  { id: "call", label: "composeCall", compose: { mode: "log", kind: "call" } },
  { id: "meeting", label: "meeting", compose: { mode: "log", kind: "meeting" } },
  { id: "note", label: "note", compose: { mode: "log", kind: "note" } },
];

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel";
const tray = "rounded-panel bg-inset p-1.5";
const card = "rounded-[max(0px,calc(var(--kiln-radius-panel)-0.375rem))] bg-panel shadow-resting";
const textLink = `inline-flex min-h-7 items-center rounded-micro underline decoration-line underline-offset-2 transition-colors hover:decoration-ink ${focusRing}`;
const token = `inline-flex h-7 items-center gap-1.5 rounded-control-xs px-2 text-label leading-5 text-ink shadow-[inset_0_0_0_1px_var(--kiln-line-soft)] transition-colors hover:bg-inset [&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:text-ink-muted ${focusRing}`;
// Matches an outline Icon button at SM, for actions that are links.
const iconLink = `relative inline-grid size-8 shrink-0 place-items-center rounded-control-sm bg-panel text-ink shadow-[0_0_0_1px_var(--kiln-line-soft)] transition-colors hover:bg-inset dark:bg-transparent dark:shadow-[0_0_0_1px_var(--kiln-line)] [&_svg]:size-5 ${focusRing}`;

type SubHeading = "h3" | "h4" | "h5";

/** "+1 (555) 014-2290" → "+15550142290", for tel: links. */
const dialable = (number: string) => number.replace(/[^\d+]/g, "");

/* ---------------------------------------------------------------------------------------------- */
/* Hooks                                                                                          */
/* ---------------------------------------------------------------------------------------------- */

/** Ids that were not in the previous render's list, for a moment after they arrive (not on first render). */
function useFresh(ids: string[]) {
  const seen = useRef<Set<string> | null>(null);
  const [fresh, setFresh] = useState<ReadonlySet<string>>(() => new Set());
  const key = ids.join("\u0000");
  useEffect(() => {
    const prev = seen.current;
    const now = key ? key.split("\u0000") : [];
    seen.current = new Set(now);
    if (!prev) return;
    const added = now.filter((id) => !prev.has(id));
    if (added.length === 0) return;
    setFresh(new Set(added));
    const t = setTimeout(() => setFresh(new Set()), 1600);
    return () => clearTimeout(t);
  }, [key]);
  return fresh;
}

/* ---------------------------------------------------------------------------------------------- */
/* Small parts                                                                                    */
/* ---------------------------------------------------------------------------------------------- */

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-label leading-5 text-ink-muted">{label}</dt>
      <dd className="mt-1 break-words text-body leading-6 text-ink">{children}</dd>
    </div>
  );
}

/** Text cut at a word near `limit` with a Show more toggle, or the whole text when it is short. */
function MoreText({ text, limit, t }: { text: string; limit: number; t: L }) {
  const [open, setOpen] = useState(false);
  const short = crmTruncate(text, limit);
  if (!short) return <p>{text}</p>;
  return (
    <>
      <p>{open ? text : `${short}…`}</p>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`-ms-1.5 mt-0.5 inline-flex h-7 items-center rounded-control-xs px-1.5 text-label font-medium text-ink-muted transition-colors hover:bg-inset hover:text-ink ${focusRing}`}
      >
        {open ? t.showLess : t.showMore}
      </button>
    </>
  );
}

/** Their clock: the time and zone, the date under it. It ticks every 15 seconds unless `fixed` pins it. */
function LocalTime({ zone, fixed, locale, t }: { zone: string; fixed?: Date; locale: string; t: L }) {
  const now = useNow(fixed, 15_000);
  if (!now) return <span className="text-ink-muted">…</span>;
  let time: string;
  let date: string;
  let abbr: string | undefined;
  try {
    time = formatDate(now, locale, { timeZone: zone, hour: "numeric", minute: "2-digit" });
    date = formatDate(now, locale, { timeZone: zone, month: "long", day: "numeric", year: "numeric" });
    abbr = new Intl.DateTimeFormat(locale, { timeZone: zone, timeZoneName: "short" }).formatToParts(now).find((p) => p.type === "timeZoneName")?.value;
  } catch {
    return <span className="text-ink-muted">{t.unknownTimeZone}</span>;
  }
  return (
    <>
      <span className="flex items-center gap-2">
        <time dateTime={now.toISOString()} className="tabular-nums">
          {time}
        </time>
        {abbr && <Badge size="md">{abbr}</Badge>}
      </span>
      <span className="block text-label leading-5 text-ink-muted">{date}</span>
    </>
  );
}

/** Six keywords, then a toggle for the rest. */
function Keywords({ list, max = 6, t, locale }: { list: string[]; max?: number; t: L; locale: string }) {
  const [all, setAll] = useState(false);
  const hidden = list.length - max;
  const shown = all || hidden <= 0 ? list : list.slice(0, max);
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      {shown.map((k) => (
        <Badge key={k} size="md" variant="outline">
          {k}
        </Badge>
      ))}
      {hidden > 0 && (
        <button
          type="button"
          aria-expanded={all}
          onClick={() => setAll((a) => !a)}
          className={`inline-flex h-7 items-center rounded-full px-2 text-label font-medium text-ink-muted transition-colors hover:bg-inset hover:text-ink ${focusRing}`}
        >
          {all ? t.showFewer : fillLabel(t.moreKeywords, { count: hidden.toLocaleString(locale) })}
        </button>
      )}
    </span>
  );
}

/** Copies a link and shows a check for a moment. */
function CopyLink({ href, onDone, t }: { href: string; onDone: (ok: boolean) => void; t: L }) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(false), 1600);
    return () => clearTimeout(t);
  }, [done]);
  return (
    <button
      type="button"
      onClick={async () => {
        const ok = await crmCopy(crmAbsoluteUrl(href));
        setDone(ok);
        onDone(ok);
      }}
      className={token}
    >
      {done ? <Check aria-hidden strokeWidth={2} className="!text-positive" /> : <Link2 aria-hidden strokeWidth={1.75} />}
      {done ? t.copied : t.copyLink}
    </button>
  );
}

function When({ when, dateTime }: { when: string; dateTime?: string }) {
  const cls = "text-label leading-5 tabular-nums text-ink-muted";
  return dateTime ? (
    <time dateTime={dateTime} className={cls}>
      {when}
    </time>
  ) : (
    <span className={cls}>{when}</span>
  );
}

/** A row's kind as a 32 px tile. */
function Tile({ icon: Glyph, critical = false }: { icon: LucideIcon; critical?: boolean }) {
  return (
    <span aria-hidden className={`grid size-8 shrink-0 place-items-center rounded-control-sm bg-inset shadow-[inset_0_0_0_1px_var(--kiln-line-faint)] ${critical ? "text-critical" : "text-ink-muted"}`}>
      <Glyph size={16} strokeWidth={1.75} />
    </span>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* History                                                                                        */
/* ---------------------------------------------------------------------------------------------- */

function Card({ title, total, as: H, children }: { title: string; total: string; as: SubHeading; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={`${card} flex min-w-0 flex-col`}>
      <header className="flex items-baseline justify-between gap-3 px-4 pb-1 pt-4 @md:px-5">
        <H id={id} className="text-body-lg font-semibold leading-6 tracking-[-0.01em] text-ink">
          {title}
        </H>
        <p className="text-label tabular-nums text-ink-muted">{total}</p>
      </header>
      <ul className="mx-2 mb-2 divide-y divide-line-faint @md:mx-3">{children}</ul>
    </section>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <li className="px-2 py-8 text-center text-body text-ink-muted">{children}</li>;
}

function Row({ fresh, tile, title, when, dateTime, children }: { fresh?: boolean; tile: ReactNode; title: ReactNode; when: string; dateTime?: string; children?: ReactNode }) {
  const reduce = useReduceMotion();
  return (
    <li className={`flex gap-3 rounded-control px-2 py-3.5 @md:gap-4 ${reduce ? "" : "transition-colors duration-700"} ${fresh ? "bg-signal-wash" : ""}`}>
      {tile}
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
          <span className="text-body font-medium leading-6 text-ink">{title}</span>
          <When when={when} dateTime={dateTime} />
        </p>
        {children}
      </div>
    </li>
  );
}

function ActivityCard({ items, fresh, as, locale, t }: { items: ContactRecordActivity[]; fresh: ReadonlySet<string>; as: SubHeading; locale: string; t: L }) {
  return (
    <Card title={t.activity} total={t.entries(items.length, items.length.toLocaleString(locale))} as={as}>
      {items.map((a) => (
        <Row key={a.id} fresh={fresh.has(a.id)} tile={<Tile icon={KIND[a.kind].icon} />} title={t[KIND[a.kind].label]} when={a.when} dateTime={a.dateTime}>
          <p className="mt-1 text-body leading-6 text-ink-muted">{a.text}</p>
        </Row>
      ))}
      {items.length === 0 && <Empty>{t.nothingLogged}</Empty>}
    </Card>
  );
}

function StatusMenu({ task, onChange, t }: { task: ContactRecordTask; onChange?: (id: string, status: ContactRecordTaskStatus) => void; t: L }) {
  const s = { tone: STATUS[task.status].tone, label: t[STATUS[task.status].label] };
  if (!onChange) {
    return (
      <Badge tone={s.tone} size="md" dot>
        <span className="sr-only">{fillLabel(t.statusIs, { status: s.label })}</span>
        <span aria-hidden>{s.label}</span>
      </Badge>
    );
  }
  return (
    <DropdownMenu
      align="start"
      aria-label={fillLabel(t.statusOf, { task: task.title })}
      trigger={
        <button
          type="button"
          aria-label={fillLabel(t.changeStatus, { status: s.label, task: task.title })}
          className={`-ms-1 inline-flex h-7 items-center gap-0.5 rounded-full ps-1 pe-1.5 text-ink-muted transition-colors hover:bg-inset hover:text-ink ${focusRing}`}
        >
          <Badge tone={s.tone} size="md" dot>
            {s.label}
          </Badge>
          <ChevronDown aria-hidden size={14} strokeWidth={1.75} />
        </button>
      }
      items={[
        {
          type: "radio",
          id: "status",
          label: t.status,
          value: task.status,
          onValueChange: (v) => onChange(task.id, v as ContactRecordTaskStatus),
          options: STATUSES.map((value) => ({ value, label: t[STATUS[value].label] })),
        },
      ]}
    />
  );
}

function TasksCard({ items, fresh, as, locale, onStatus, t }: { items: ContactRecordTask[]; fresh: ReadonlySet<string>; as: SubHeading; locale: string; onStatus?: (id: string, status: ContactRecordTaskStatus) => void; t: L }) {
  const reduce = useReduceMotion();
  const open = items.filter((task) => task.status !== "done").length;
  return (
    <Card title={t.tasks} total={fillLabel(t.tasksTotal, { tasks: t.taskCount(items.length, items.length.toLocaleString(locale)), open: open.toLocaleString(locale) })} as={as}>
      {items.map((task) => {
        const done = task.status === "done";
        return (
          <li key={task.id} className={`flex gap-3 rounded-control px-2 py-3.5 @md:gap-4 ${reduce ? "" : "transition-colors duration-700"} ${fresh.has(task.id) ? "bg-signal-wash" : ""}`}>
            <Tile icon={KIND[task.kind].icon} />
            <div className="min-w-0 flex-1">
              <p className={`text-body font-medium leading-6 ${done ? "text-ink-muted line-through decoration-line" : "text-ink"}`}>{task.title}</p>
              <When when={task.when} dateTime={task.dateTime} />
              {task.text && <p className="mt-1.5 text-body leading-6 text-ink-muted">{task.text}</p>}
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <StatusMenu task={task} onChange={onStatus} t={t} />
                <Badge tone={PRIORITY[task.priority].tone} variant="outline" size="md" dot>
                  <span className="sr-only">{fillLabel(t.priorityIs, { priority: t[PRIORITY[task.priority].label] })}</span>
                  <span aria-hidden>{t[PRIORITY[task.priority].label]}</span>
                </Badge>
              </div>
            </div>
          </li>
        );
      })}
      {items.length === 0 && <Empty>{t.noTasks}</Empty>}
    </Card>
  );
}

function CallsCard({ items, as, locale, t }: { items: ContactRecordCall[]; as: SubHeading; locale: string; t: L }) {
  const talked = items.reduce((n, c) => n + c.minutes, 0);
  return (
    <Card title={t.calls} total={fillLabel(t.minutesTalked, { count: talked.toLocaleString(locale) })} as={as}>
      {items.map((c) => (
        <Row key={c.id} tile={<Tile icon={CALL[c.direction].icon} critical={c.direction === "missed"} />} title={t[CALL[c.direction].label]} when={c.when} dateTime={c.dateTime}>
          {(c.minutes > 0 || c.text) && (
            <p className="mt-1 text-body leading-6 text-ink-muted">
              {c.minutes > 0 && <span className="me-2 font-medium tabular-nums text-ink">{fillLabel(t.minutes, { count: c.minutes.toLocaleString(locale) })}</span>}
              {c.text}
            </p>
          )}
        </Row>
      ))}
      {items.length === 0 && <Empty>{t.noCalls}</Empty>}
    </Card>
  );
}

function DealsCard({ items, stages, as, currency, locale, t }: { items: ContactRecordDeal[]; stages: string[]; as: SubHeading; currency: string; locale: string; t: L }) {
  const closed = stages[stages.length - 1];
  const open = items.filter((d) => d.stage !== closed).reduce((n, d) => n + d.value, 0);
  const columns = { gridTemplateColumns: `repeat(${stages.length}, minmax(0, 1fr))` };
  return (
    <Card title={t.deals} total={fillLabel(t.openValue, { value: money(open, currency, locale) })} as={as}>
      {items.map((d) => {
        const reached = stages.indexOf(d.stage);
        return (
          <li key={d.id} className="px-2 py-3.5">
            <div className="flex items-baseline justify-between gap-3">
              <p className="min-w-0 text-body font-medium leading-6 text-ink">
                {d.href ? (
                  <a href={d.href} className={`rounded-micro hover:underline ${focusRing}`}>
                    {d.name}
                  </a>
                ) : (
                  d.name
                )}
              </p>
              <p className="shrink-0 text-body font-medium tabular-nums text-ink">{money(d.value, currency, locale)}</p>
            </div>
            <p className="mt-0.5 text-label leading-5 text-ink-muted">{[d.stage, d.closes && fillLabel(t.closes, { date: d.closes }), d.owner].filter(Boolean).join(" · ")}</p>
            {reached >= 0 && (
              <>
                <div
                  role="meter"
                  aria-label={fillLabel(t.dealStage, { deal: d.name })}
                  aria-valuemin={1}
                  aria-valuemax={stages.length}
                  aria-valuenow={reached + 1}
                  aria-valuetext={fillLabel(t.stageOf, { stage: d.stage, position: (reached + 1).toLocaleString(locale), total: stages.length.toLocaleString(locale) })}
                  className="mt-3 grid gap-1"
                  style={columns}
                >
                  {stages.map((stage, i) => (
                    <span key={stage} className={`h-1.5 rounded-full ${i <= reached ? "bg-signal" : "bg-rail-strong"}`} />
                  ))}
                </div>
                <div aria-hidden className="mt-1.5 hidden gap-1 text-caption text-ink-muted @md:grid" style={columns}>
                  {stages.map((stage, i) => (
                    <span key={stage} className={`truncate ${i === reached ? "font-medium text-ink" : ""}`}>
                      {stage}
                    </span>
                  ))}
                </div>
              </>
            )}
          </li>
        );
      })}
      {items.length === 0 && <Empty>{t.noDeals}</Empty>}
    </Card>
  );
}

function EmailCard({ items, as, locale, t }: { items: ContactRecordEmail[]; as: SubHeading; locale: string; t: L }) {
  const unread = items.filter((e) => e.unread).length;
  return (
    <Card title={t.email} total={unread ? fillLabel(t.unread, { count: unread.toLocaleString(locale) }) : t.threads(items.length, items.length.toLocaleString(locale))} as={as}>
      {items.map((e) => {
        const subject = (
          <>
            <span className="sr-only">{e.unread ? fillLabel(t.unreadSubject, { subject: e.subject }) : e.subject}</span>
            <span aria-hidden>
              {e.unread && <span className="me-2 inline-block size-2 -translate-y-px rounded-full bg-signal" />}
              <span className={e.unread ? "font-semibold" : undefined}>{e.subject}</span>
            </span>
          </>
        );
        return (
          <Row
            key={e.id}
            tile={<Tile icon={e.from === "them" ? (e.unread ? Mail : MailOpen) : Send} />}
            title={
              e.href ? (
                <a href={e.href} className={`rounded-micro hover:underline ${focusRing}`}>
                  {subject}
                </a>
              ) : (
                subject
              )
            }
            when={e.from === "you" ? fillLabel(t.fromYou, { when: e.when }) : e.when}
            dateTime={e.dateTime}
          >
            <p className="mt-1 text-body leading-6 text-ink-muted">{e.snippet}</p>
          </Row>
        );
      })}
      {items.length === 0 && <Empty>{t.noEmail}</Empty>}
    </Card>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Side panels                                                                                    */
/* ---------------------------------------------------------------------------------------------- */

interface PanelMove {
  (panel: ContactRecordPanel, column: keyof ContactRecordLayout, index: number): void;
}

/**
 * A side panel. Drag it by its grip to reorder it or move it to the other side column; a 2 px line shows where it
 * will land. The grip also takes ↑ ↓ (reorder) and ← → (switch column) from the keyboard.
 */
function Panel({
  panel,
  column,
  index,
  count,
  move,
  onDrag,
  dragging,
  drop,
  landed,
  action,
  as: H,
  t,
  children,
}: {
  panel: ContactRecordPanel;
  column: keyof ContactRecordLayout;
  index: number;
  count: number;
  move: PanelMove;
  onDrag: (panel: ContactRecordPanel | null) => void;
  dragging: boolean;
  drop?: "before" | "after";
  landed: boolean;
  action?: ReactNode;
  as: SubHeading;
  t: L;
  children: ReactNode;
}) {
  const reduce = useReduceMotion();
  // Only a press on the grip makes the panel draggable, so its text stays selectable.
  const [armed, setArmed] = useState(false);
  const titleId = useId();
  const hint = useId();
  const title = t[PANEL_TITLE[panel]];

  const keys = (e: KeyboardEvent<HTMLButtonElement>) => {
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const back = rtl ? "ArrowRight" : "ArrowLeft";
    const forth = rtl ? "ArrowLeft" : "ArrowRight";
    let target: [keyof ContactRecordLayout, number] | null = null;
    if (e.key === "ArrowUp") target = [column, index - 1];
    else if (e.key === "ArrowDown") target = [column, index + 1];
    else if (e.key === back) target = ["start", index];
    else if (e.key === forth) target = ["end", index];
    if (!target) return;
    e.preventDefault();
    const [to, at] = target;
    if (to === column && (at < 0 || at >= count)) return;
    move(panel, to, at);
  };

  return (
    <section
      aria-labelledby={titleId}
      data-panel={panel}
      draggable={armed}
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", title);
        e.dataTransfer.effectAllowed = "move";
        onDrag(panel);
      }}
      onDragEnd={() => {
        onDrag(null);
        setArmed(false);
      }}
      className={`${card} relative min-w-0 shrink-0 p-4 last:flex-1 @md:p-5 ${reduce ? "" : "transition-[opacity,box-shadow] duration-500"} ${dragging ? "opacity-40" : ""} ${landed ? "ring-2 ring-signal" : ""}`}
    >
      {drop && <span aria-hidden className={`pointer-events-none absolute inset-x-3 h-0.5 rounded-full bg-signal ${drop === "before" ? "-top-1" : "-bottom-1"}`} />}
      <header className="flex min-h-7 items-center gap-1.5">
        <button
          type="button"
          data-grip={panel}
          aria-label={fillLabel(t.movePanel, { panel: title })}
          aria-describedby={hint}
          onPointerDown={() => setArmed(true)}
          onPointerUp={() => setArmed(false)}
          onKeyDown={keys}
          className={`-ms-2 grid size-7 shrink-0 cursor-grab place-items-center rounded-control-xs text-ink-muted transition-colors hover:bg-inset hover:text-ink active:cursor-grabbing ${focusRing}`}
        >
          <GripVertical aria-hidden size={16} strokeWidth={1.75} />
        </button>
        <span id={hint} className="sr-only">
          {t.moveHint}
        </span>
        <H id={titleId} className="min-w-0 flex-1 truncate text-body-lg font-semibold leading-6 tracking-[-0.01em] text-ink">
          {title}
        </H>
        {action}
      </header>
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** A tray of panels that takes drops. Drop positions count the panels other than the one in flight. */
function PanelColumn({
  column,
  ids,
  drag,
  onDrag,
  move,
  landed,
  render,
  as,
  t,
  className,
}: {
  column: keyof ContactRecordLayout;
  ids: ContactRecordPanel[];
  drag: ContactRecordPanel | null;
  onDrag: (panel: ContactRecordPanel | null) => void;
  move: PanelMove;
  landed: ContactRecordPanel | null;
  render: Record<ContactRecordPanel, { body: ReactNode; action?: ReactNode }>;
  as: SubHeading;
  t: L;
  className: string;
}) {
  const [drop, setDrop] = useState<number | null>(null);
  const others = ids.filter((p) => p !== drag);

  const over = (e: DragEvent<HTMLDivElement>) => {
    if (!drag) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    const rects = [...e.currentTarget.querySelectorAll<HTMLElement>("[data-panel]")].filter((el) => el.dataset.panel !== drag).map((el) => el.getBoundingClientRect());
    setDrop(rects.filter((r) => e.clientY > r.top + r.height / 2).length);
  };
  const mark = (panel: ContactRecordPanel) => {
    if (drop === null || panel === drag) return undefined;
    if (others[drop] === panel) return "before";
    if (drop === others.length && others[others.length - 1] === panel) return "after";
    return undefined;
  };

  return (
    <div
      onDragOver={over}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDrop(null);
      }}
      onDrop={(e) => {
        e.preventDefault();
        if (drag && drop !== null) move(drag, column, drop);
        setDrop(null);
        onDrag(null);
      }}
      className={`${tray} flex min-w-0 flex-col gap-1.5 ${className}`}
    >
      {ids.map((panel, i) => (
        <Panel
          key={panel}
          panel={panel}
          column={column}
          index={i}
          count={ids.length}
          move={move}
          onDrag={onDrag}
          dragging={drag === panel}
          drop={mark(panel)}
          landed={landed === panel}
          action={render[panel].action}
          as={as}
          t={t}
        >
          {render[panel].body}
        </Panel>
      ))}
      {ids.length === 0 && (
        <div className={`grid min-h-28 flex-1 place-items-center rounded-nested border border-dashed px-4 text-center text-label ${drop !== null ? "border-signal text-ink" : "border-line text-ink-muted"}`}>
          {t.dropHere}
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Dialogs                                                                                        */
/* ---------------------------------------------------------------------------------------------- */

/** `datetime-local` wants local time without a zone: the next whole hour. */
function nextHour() {
  const d = new Date();
  d.setHours(d.getHours() + 1, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`;
}

/** Plans a task or logs what happened. It checks on submit and sends focus to the first field that needs work. */
function ComposeDialog({
  compose,
  first,
  onOpenChange,
  onTask,
  onLog,
  t,
}: {
  t: L;
  compose: Compose | null;
  first: string;
  onOpenChange: (open: boolean) => void;
  onTask: (draft: ContactRecordTaskDraft) => void;
  onLog: (draft: ContactRecordLogDraft) => void;
}) {
  const id = useId();
  const [last, setLast] = useState<Compose>(compose ?? COMPOSE[0]!.compose);
  const [kind, setKind] = useState<ContactRecordKind>("follow-up");
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [priority, setPriority] = useState<ContactRecordPriority>("medium");
  const [due, setDue] = useState("");
  const [tried, setTried] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const dueRef = useRef<HTMLInputElement>(null);

  // Each opening starts afresh. The last request stays while the dialog closes, so its title doesn't change mid-exit.
  if (compose && compose !== last) {
    setLast(compose);
    setKind(compose.kind);
    setTitle(compose.title ?? "");
    setText("");
    setPriority("medium");
    setDue(nextHour());
    setTried(false);
  }

  const task = last.mode === "task";
  const titleError = task && !title.trim() ? t.titleError : undefined;
  const dueError = task && Number.isNaN(new Date(due).getTime()) ? t.dueError : undefined;
  const textError = !task && !text.trim() ? t.textError : undefined;

  const submit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTried(true);
    if (titleError) return titleRef.current?.focus();
    if (textError) return textRef.current?.focus();
    if (dueError) return dueRef.current?.focus();
    if (task) onTask({ kind, title: title.trim(), text: text.trim(), priority, due: new Date(due) });
    else onLog({ kind, text: text.trim(), at: new Date() });
    onOpenChange(false);
  };

  return (
    <Dialog
      open={compose !== null}
      onOpenChange={onOpenChange}
      title={task ? t.createTask : t.logTitle(t[KIND[kind].label], kind)}
      description={fillLabel(task ? t.taskHint : t.logHint, { name: first })}
      labels={{ close: t.close }}
      initialFocus={task ? titleRef : textRef}
      footer={({ close }) => (
        <>
          <Button variant="outline" onClick={close}>
            {t.cancel}
          </Button>
          <Button type="submit" form={`${id}-form`}>
            {task ? t.createTask : t.logIt}
          </Button>
        </>
      )}
    >
      <form id={`${id}-form`} noValidate onSubmit={submit} className="flex flex-col gap-4 pb-1">
        <RadioGroup
          label={task ? t.typeOfWork : t.whatHappened}
          name={`${id}-kind`}
          orientation="horizontal"
          size="sm"
          value={kind}
          onValueChange={(v) => setKind(v as ContactRecordKind)}
          options={KINDS.map((k) => ({ value: k, label: t[KIND[k].label] }))}
        />
        {task && <Input ref={titleRef} label={t.titleField} value={title} onValueChange={setTitle} placeholder={t.titlePlaceholder} autoComplete="off" required error={tried ? titleError : undefined} />}
        <Textarea
          ref={textRef}
          label={task ? t.details : t.summary}
          hint={task ? t.optional : t.logShortcut}
          value={text}
          onValueChange={setText}
          // Auto-grow measures on mount, while the dialog is still hidden, and would collapse the box to one line.
          autoGrow={false}
          minRows={3}
          placeholder={task ? undefined : t.summaryPlaceholder}
          required={!task}
          error={tried ? textError : undefined}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
        />
        {task && (
          <>
            <RadioGroup
              label={t.priority}
              name={`${id}-priority`}
              orientation="horizontal"
              size="sm"
              value={priority}
              onValueChange={(v) => setPriority(v as ContactRecordPriority)}
              options={PRIORITIES.map((p) => ({ value: p, label: t[PRIORITY[p].label] }))}
            />
            <Input ref={dueRef} type="datetime-local" label={t.due} value={due} onValueChange={setDue} required error={tried ? dueError : undefined} />
          </>
        )}
      </form>
    </Dialog>
  );
}

const EDIT_FIELDS: { key: keyof ContactRecordEdit; label: Words; type?: string; wide?: boolean }[] = [
  { key: "name", label: "name", wide: true },
  { key: "role", label: "role" },
  { key: "company", label: "company" },
  { key: "city", label: "city" },
  { key: "email", label: "emailField", type: "email", wide: true },
];

const editable = (c: ContactRecordContact): ContactRecordEdit => ({ name: c.name, role: c.role ?? "", company: c.company ?? "", city: c.city ?? "", email: c.email ?? "" });

/** Edits the contact's name, role, company, city and email. Save sends only a changed contact. */
function EditDialog({ open, contact, onOpenChange, onSave, t }: { open: boolean; contact: ContactRecordContact; onOpenChange: (open: boolean) => void; onSave: (edit: ContactRecordEdit) => void; t: L }) {
  const id = useId();
  const [draft, setDraft] = useState<ContactRecordEdit>(() => editable(contact));
  const [tried, setTried] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setDraft(editable(contact));
      setTried(false);
    }
  }

  const nameError = !draft.name.trim() ? t.nameError : undefined;
  const emailError = draft.email.trim() && !looksLikeEmail(draft.email) ? t.emailError : undefined;

  const submit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTried(true);
    if (nameError) return nameRef.current?.focus();
    if (emailError) return emailRef.current?.focus();
    const next = Object.fromEntries(EDIT_FIELDS.map((f) => [f.key, draft[f.key].trim()])) as unknown as ContactRecordEdit;
    const before = editable(contact);
    if (EDIT_FIELDS.some((f) => next[f.key] !== before[f.key])) onSave(next);
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={t.editContact}
      description={t.editHint}
      labels={{ close: t.close }}
      initialFocus={nameRef}
      footer={({ close }) => (
        <>
          <Button variant="outline" onClick={close}>
            {t.cancel}
          </Button>
          <Button type="submit" form={`${id}-form`}>
            {t.save}
          </Button>
        </>
      )}
    >
      <form id={`${id}-form`} noValidate onSubmit={submit} className="grid gap-4 pb-1 sm:grid-cols-2">
        {EDIT_FIELDS.map((f) => (
          <Input
            key={f.key}
            ref={f.key === "name" ? nameRef : f.key === "email" ? emailRef : undefined}
            label={t[f.label]}
            type={f.type ?? "text"}
            value={draft[f.key]}
            onValueChange={(v) => setDraft((d) => ({ ...d, [f.key]: v }))}
            autoComplete="off"
            required={f.key === "name"}
            error={tried ? (f.key === "name" ? nameError : f.key === "email" ? emailError : undefined) : undefined}
            className={f.wide ? "sm:col-span-2" : ""}
          />
        ))}
      </form>
    </Dialog>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Contact record                                                                                 */
/* ---------------------------------------------------------------------------------------------- */

/**
 * One person in a CRM: a top bar with the trail and Create, the person with their actions (email, call, schedule,
 * task, lists, edit, more), then their contact, about and company panels around a tabbed history of activity,
 * tasks, calls, deals and email. The side panels move by drag or arrow keys. Three columns from a 1024 px block,
 * two from 768 px, one below.
 */
export function ContactRecord({
  contact,
  company,
  about = [],
  activity = [],
  tasks = [],
  calls = [],
  deals = [],
  emails = [],
  stages = DEFAULT_STAGES,
  currency = "USD",
  locale = "en-US",
  breadcrumbs,
  availableLists = NO_LISTS,
  lists: listsProp,
  defaultLists = NO_LISTS,
  onListsChange,
  archived: archivedProp,
  defaultArchived = false,
  onArchivedChange,
  tab: tabProp,
  defaultTab = "activity",
  onTabChange,
  layout: layoutProp,
  defaultLayout = DEFAULT_LAYOUT,
  onLayoutChange,
  onTaskCreate,
  onActivityLog,
  onTaskStatusChange,
  onContactSave,
  now,
  title,
  action,
  headingLevel = 2,
  labels,
  className = "",
  ref,
  ...rest
}: ContactRecordProps) {
  const t: L = { ...DEFAULT_LABELS, ...labels };
  const id = useId();
  const rootRef = useRef<HTMLElement>(null);
  const rootRefs = useMergedRefs(rootRef, ref);
  const reduce = useReduceMotion();
  const [tab, setTab] = useControllableState(tabProp, defaultTab, onTabChange);
  const [layout, setLayout] = useControllableState(layoutProp, defaultLayout, onLayoutChange);
  const [lists, setLists] = useControllableState(listsProp, defaultLists, onListsChange);
  const [archived, setArchived] = useControllableState(archivedProp, defaultArchived, onArchivedChange);
  const [compose, setCompose] = useState<Compose | null>(null);
  const [editing, setEditing] = useState(false);
  const [drag, setDrag] = useState<ContactRecordPanel | null>(null);
  const [landed, setLanded] = useState<{ panel: ContactRecordPanel; n: number } | null>(null);
  const { notice, shown, say, liveText } = useCrmNotice();
  const freshActivity = useFresh(activity.map((a) => a.id));
  const freshTasks = useFresh(tasks.map((task) => task.id));

  const first = contact.name.trim().split(/\s+/)[0] || contact.name;
  const Heading = `h${headingLevel}` as "h2" | "h3" | "h4";
  const sub = `h${headingLevel + 1}` as SubHeading;
  const nameText = typeof title === "string" ? title : contact.name;

  // A panel shows only when it has something to say. Panels the layout leaves out go to the end of the last column.
  const has: Record<ContactRecordPanel, boolean> = {
    contact: Boolean(contact.email || contact.phones?.length || contact.address),
    about: Boolean(about.length || contact.timeZone || contact.bio),
    company: Boolean(company),
  };
  const placed = new Set([...layout.start, ...layout.end]);
  const visible: ContactRecordLayout = {
    start: layout.start.filter((p) => has[p]),
    end: [...layout.end.filter((p) => has[p]), ...PANELS.filter((p) => has[p] && !placed.has(p))],
  };

  // The landing ring fades after a moment.
  useEffect(() => {
    if (!landed) return;
    const timer = setTimeout(() => setLanded(null), 900);
    return () => clearTimeout(timer);
  }, [landed]);

  const move: PanelMove = (panel, column, index) => {
    const next = crmMovePanel(visible, panel, column, index);
    setLayout(next);
    setLanded((l) => ({ panel, n: (l?.n ?? 0) + 1 }));
    say(
      fillLabel(column === "start" ? t.movedFirst : t.movedLast, {
        panel: t[PANEL_TITLE[panel]],
        position: (next[column].indexOf(panel) + 1).toLocaleString(locale),
        total: next[column].length.toLocaleString(locale),
      }),
    );
    // Moving to the other column mounts the panel there: give its grip focus back.
    requestAnimationFrame(() => rootRef.current?.querySelector<HTMLElement>(`[data-grip="${panel}"]`)?.focus());
  };

  const copy = async (text: string, done: string) => {
    const ok = await crmCopy(text);
    say(ok ? done : t.copyFailed, ok);
  };

  /* Panels ----------------------------------------------------------------------------------- */

  const phones = contact.phones ?? [];
  const render: Record<ContactRecordPanel, { body: ReactNode; action?: ReactNode }> = {
    contact: {
      body: (
        <dl className="flex flex-col gap-4">
          {contact.email && (
            <Field label={t.emailField}>
              <a href={`mailto:${contact.email}`} className={`${textLink} break-all`}>
                {contact.email}
              </a>
            </Field>
          )}
          {phones.length > 0 && (
            <Field label={t.phone}>
              <ul className="flex flex-col">
                {phones.map((p) => (
                  <li key={p.number} className="flex flex-wrap items-center gap-x-2">
                    <a href={`tel:${dialable(p.number)}`} dir="ltr" className={`${textLink} tabular-nums`}>
                      {p.number}
                    </a>
                    {p.label && <Badge size="md">{p.label}</Badge>}
                  </li>
                ))}
              </ul>
            </Field>
          )}
          {contact.address && <Field label={t.address}>{contact.address}</Field>}
        </dl>
      ),
    },
    about: {
      body: (
        <dl className="flex flex-col gap-4">
          {about.map((f) => (
            <Field key={f.label} label={f.label}>
              {f.value}
            </Field>
          ))}
          {contact.timeZone && (
            <Field label={t.localTime}>
              <LocalTime zone={contact.timeZone} fixed={now} locale={locale} t={t} />
            </Field>
          )}
          {contact.bio && (
            <Field label={t.description}>
              <MoreText text={contact.bio} limit={200} t={t} />
            </Field>
          )}
        </dl>
      ),
    },
    company: {
      action: company?.href ? (
        <a href={company.href} aria-label={fillLabel(t.openCompany, { name: company.name })} className={`-me-1.5 grid size-7 shrink-0 place-items-center rounded-control-xs text-ink-muted transition-colors hover:bg-inset hover:text-ink ${focusRing}`}>
          <ArrowUpRight aria-hidden size={16} strokeWidth={1.75} />
        </a>
      ) : undefined,
      body: company ? (
        <>
          <div className="flex items-center gap-3">
            <Avatar name={company.name} logo={company.logo} shape="square" size="md" aria-hidden />
            <div className="min-w-0">
              <p className="truncate text-body-lg font-medium leading-6 text-ink">{company.name}</p>
              {company.tagline && <p className="text-label leading-5 text-ink-muted [overflow-wrap:anywhere]">{company.tagline}</p>}
            </div>
          </div>
          <dl className="mt-5 flex flex-col gap-4">
            {company.about && (
              <Field label={t.description}>
                <MoreText text={company.about} limit={150} t={t} />
              </Field>
            )}
            {(company.facts ?? []).map((f) => (
              <Field key={f.label} label={f.label}>
                {f.value}
              </Field>
            ))}
            {company.industries && company.industries.length > 0 && (
              <Field label={t.industry}>
                <span className="flex flex-wrap gap-1.5">
                  {company.industries.map((i) => (
                    <Badge key={i} size="md">
                      {i}
                    </Badge>
                  ))}
                </span>
              </Field>
            )}
            {company.keywords && company.keywords.length > 0 && (
              <Field label={t.keywords}>
                <Keywords list={company.keywords} t={t} locale={locale} />
              </Field>
            )}
            {((company.links && company.links.length > 0) || company.href) && (
              <Field label={t.links}>
                <span className="flex flex-wrap gap-1.5">
                  {(company.links ?? []).map((l) => (
                    <a key={l.href} href={l.href} className={token}>
                      {l.kind === "website" ? <Globe aria-hidden strokeWidth={1.75} /> : <Link2 aria-hidden strokeWidth={1.75} />}
                      {l.label}
                    </a>
                  ))}
                  {company.href && <CopyLink href={company.href} t={t} onDone={(ok) => say(ok ? fillLabel(t.linkToCopied, { name: company.name }) : t.copyLinkFailed, ok)} />}
                </span>
              </Field>
            )}
          </dl>
        </>
      ) : null,
    },
  };

  /* History ---------------------------------------------------------------------------------- */

  const openTasks = tasks.filter((task) => task.status !== "done").length;
  const tasksCard = <TasksCard items={tasks} fresh={freshTasks} as={sub} locale={locale} onStatus={onTaskStatusChange} t={t} />;
  const tabs: TabItem[] = [
    {
      value: "activity",
      label: t.activity,
      count: activity.length || undefined,
      content: (
        <div className="flex flex-col gap-1.5">
          <ActivityCard items={activity} fresh={freshActivity} as={sub} locale={locale} t={t} />
          {tasksCard}
        </div>
      ),
    },
    { value: "tasks", label: t.tasks, count: openTasks || undefined, content: tasksCard },
    { value: "calls", label: t.calls, count: calls.length || undefined, content: <CallsCard items={calls} as={sub} locale={locale} t={t} /> },
    { value: "deals", label: t.deals, count: deals.length || undefined, content: <DealsCard items={deals} stages={stages} as={sub} currency={currency} locale={locale} t={t} /> },
    { value: "email", label: t.email, count: emails.length || undefined, content: <EmailCard items={emails} as={sub} locale={locale} t={t} /> },
  ];

  /* Header actions --------------------------------------------------------------------------- */

  const canTask = Boolean(onTaskCreate);
  const createItems: DropdownMenuEntry[] = [
    {
      type: "group",
      id: "create",
      label: t.addToContact,
      items: COMPOSE.filter((c) => (c.compose.mode === "task" ? onTaskCreate : onActivityLog)).map((c) => {
        const Glyph = c.compose.mode === "task" ? ListTodo : KIND[c.compose.kind].icon;
        return { id: c.id, label: t[c.label], icon: <Glyph strokeWidth={1.75} />, onSelect: () => setCompose(c.compose) };
      }),
    },
  ];
  const listItems: DropdownMenuEntry[] = [
    {
      type: "group",
      id: "lists",
      label: t.lists,
      items: availableLists.map((name) => ({
        type: "checkbox" as const,
        id: `list-${name}`,
        label: name,
        checked: lists.includes(name),
        onCheckedChange: (on: boolean) => {
          setLists(on ? [...lists.filter((l) => l !== name), name] : lists.filter((l) => l !== name));
          say(fillLabel(on ? t.addedTo : t.removedFrom, { list: name }));
        },
      })),
    },
  ];
  const moreItems: DropdownMenuEntry[] = [
    ...(contact.email ? [{ id: "copy-email", label: t.copyEmail, icon: <Copy strokeWidth={1.75} />, onSelect: () => void copy(contact.email!, t.emailCopied) }] : []),
    ...(contact.href ? [{ id: "copy-link", label: t.copyContactLink, icon: <Link2 strokeWidth={1.75} />, onSelect: () => void copy(crmAbsoluteUrl(contact.href!), t.linkCopied) }] : []),
    ...(contact.email || contact.href ? [{ type: "separator" as const, id: "sep" }] : []),
    archived
      ? {
          id: "restore",
          label: t.restoreContact,
          icon: <ArchiveRestore strokeWidth={1.75} />,
          onSelect: () => {
            setArchived(false);
            say(fillLabel(t.restored, { name: first }));
          },
        }
      : {
          id: "archive",
          label: t.archiveContact,
          tone: "danger" as const,
          icon: <Archive strokeWidth={1.75} />,
          onSelect: () => {
            setArchived(true);
            say(fillLabel(t.archived, { name: first }));
          },
        },
  ];

  const phone = phones[0];
  const actionCount = [contact.email, phone, canTask, canTask, availableLists.length > 0, onContactSave, true].filter(Boolean).length;
  const cell = "@max-md:w-full";
  const label = "@max-md:sr-only";

  const subline = [contact.role && contact.company ? fillLabel(t.roleAt, { role: contact.role, company: contact.company }) : contact.role || contact.company, contact.city].filter(Boolean).join(" · ");

  return (
    <section {...rest} ref={rootRefs} aria-labelledby={`${id}-name`} className={`@container min-w-0 rounded-panel bg-panel kiln-glass-panel text-ink shadow-resting ${className}`}>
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
        <AnimatePresence initial={false}>
          {notice && shown && (
            <motion.span
              key={notice.n}
              aria-hidden
              initial={{ opacity: 0, y: reduce ? 0 : 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: reduce ? 0 : durations.fast } }}
              transition={{ duration: reduce ? 0 : durations.base, ease: easings.out }}
              className="inline-flex h-7 min-w-0 max-w-[60%] items-center gap-1.5 rounded-full bg-inset px-2.5 text-label leading-5 text-ink"
            >
              {notice.ok ? <Check size={14} strokeWidth={2} className="shrink-0 text-positive" /> : <CircleAlert size={14} strokeWidth={2} className="shrink-0 text-critical" />}
              <span className="truncate">{notice.text}</span>
            </motion.span>
          )}
        </AnimatePresence>
        <div className="flex shrink-0 items-center gap-1.5">
          {action}
          {(onTaskCreate || onActivityLog) && (
            <DropdownMenu
              align="end"
              items={createItems}
              trigger={
                <Button size="sm" leadingIcon={<Plus strokeWidth={2} />}>
                  <span className={label}>{t.create}</span>
                </Button>
              }
            />
          )}
        </div>
      </header>

      <div className="flex flex-col gap-3 p-3 @md:p-4">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 rounded-panel bg-inset p-4 @md:p-5">
          <div className="flex min-w-0 flex-col items-start gap-3 @md:flex-row @md:items-center @md:gap-4">
            <Avatar name={contact.name} src={contact.src} size="xl" shape="square" aria-hidden />
            <div className="min-w-0">
              <Heading id={`${id}-name`} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-heading font-semibold leading-8 tracking-[-0.02em] text-ink @md:text-display-sm">
                <span className="min-w-0 break-words">{title ?? contact.name}</span>
                {archived && <Badge size="lg">{t.archivedBadge}</Badge>}
              </Heading>
              {subline && <p className="mt-0.5 text-body-lg leading-6 text-ink-muted">{subline}</p>}
            </div>
          </div>

          {/* A narrow block gives each action an equal square in one row. */}
          <div
            className="flex flex-wrap items-center gap-2 @max-md:grid @max-md:w-full @max-md:grid-cols-[repeat(var(--actions),minmax(0,1fr))] @max-md:gap-1.5"
            style={{ ["--actions" as string]: actionCount }}
          >
            {contact.email && (
              <Tooltip content={fillLabel(t.emailPerson, { name: first })}>
                <a href={`mailto:${contact.email}`} aria-label={fillLabel(t.emailPerson, { name: first })} className={`${iconLink} ${cell}`}>
                  <Mail aria-hidden strokeWidth={1.75} />
                </a>
              </Tooltip>
            )}
            {phone && (
              <Tooltip content={fillLabel(t.callPerson, { name: phone.number })}>
                <a href={`tel:${dialable(phone.number)}`} aria-label={fillLabel(t.callPerson, { name: first })} className={`${iconLink} ${cell}`}>
                  <Phone aria-hidden strokeWidth={1.75} />
                </a>
              </Tooltip>
            )}
            {canTask && (
              <Tooltip content={t.scheduleMeeting}>
                <IconButton
                  aria-label={t.scheduleMeeting}
                  aria-haspopup="dialog"
                  variant="outline"
                  shape="square"
                  size="sm"
                  className={cell}
                  onClick={() => setCompose({ mode: "task", kind: "meeting", title: fillLabel(t.meetingWith, { name: first }) })}
                >
                  <CalendarPlus strokeWidth={1.75} />
                </IconButton>
              </Tooltip>
            )}
            {canTask && (
              <Button variant="outline" size="sm" aria-haspopup="dialog" leadingIcon={<ListTodo strokeWidth={1.75} />} className={`${cell} @max-md:px-0`} onClick={() => setCompose({ mode: "task", kind: "follow-up" })}>
                <span className={label}>{t.createTask}</span>
              </Button>
            )}
            {availableLists.length > 0 && (
              <DropdownMenu
                align="end"
                items={listItems}
                trigger={
                  <Button variant="outline" size="sm" leadingIcon={<ListPlus strokeWidth={1.75} />} className={`${cell} @max-md:px-0`}>
                    <span className={label}>{t.addToList}</span>
                    {lists.length > 0 && (
                      <span className="grid h-5 min-w-5 place-items-center rounded-chip bg-signal-wash px-1 text-caption font-medium tabular-nums text-signal-ink @max-md:hidden">
                        <span className="sr-only">{`, ${t.onLists(lists.length, lists.length.toLocaleString(locale))}`}</span>
                        <span aria-hidden>{lists.length}</span>
                      </span>
                    )}
                  </Button>
                }
              />
            )}
            {onContactSave && (
              <Button variant="outline" size="sm" aria-haspopup="dialog" leadingIcon={<Pencil strokeWidth={1.75} />} className={`${cell} @max-md:px-0`} onClick={() => setEditing(true)}>
                <span className={label}>{t.edit}</span>
              </Button>
            )}
            <DropdownMenu
              align="end"
              items={moreItems}
              trigger={
                <IconButton aria-label={t.moreActions} variant="outline" shape="square" size="sm" className={cell}>
                  <Ellipsis strokeWidth={1.75} />
                </IconButton>
              }
            />
          </div>
        </div>

        <div className="grid gap-3 @3xl:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] @3xl:grid-rows-[auto_1fr] @5xl:grid-cols-[minmax(0,3fr)_minmax(0,5fr)_minmax(0,3fr)] @5xl:grid-rows-1">
          <PanelColumn
            column="start"
            ids={visible.start}
            drag={drag}
            onDrag={setDrag}
            move={move}
            landed={landed?.panel ?? null}
            render={render}
            as={sub}
            t={t}
            className="@3xl:col-start-1 @3xl:row-start-1"
          />
          <div className={`${tray} min-w-0 @3xl:col-start-2 @3xl:row-span-2 @3xl:row-start-1 @5xl:row-span-1`}>
            <Tabs label={fillLabel(t.history, { name: first })} variant="pill" layout="stretch" value={tab} onValueChange={(v) => setTab(v as ContactRecordTab)} items={tabs} />
          </div>
          <PanelColumn
            column="end"
            ids={visible.end}
            drag={drag}
            onDrag={setDrag}
            move={move}
            landed={landed?.panel ?? null}
            render={render}
            as={sub}
            t={t}
            className="@3xl:col-start-1 @3xl:row-start-2 @5xl:col-start-3 @5xl:row-start-1"
          />
        </div>
      </div>

      <p aria-live="polite" className="sr-only">
        {liveText}
      </p>

      <ComposeDialog
        compose={compose}
        first={first}
        t={t}
        onOpenChange={(open) => {
          if (!open) setCompose(null);
        }}
        onTask={(draft) => {
          onTaskCreate?.(draft);
          if (tab !== "activity") setTab("tasks");
          say(fillLabel(t.taskAdded, { name: first }));
        }}
        onLog={(draft) => {
          onActivityLog?.(draft);
          setTab("activity");
          say(fillLabel(t.logged, { kind: t[KIND[draft.kind].label] }));
        }}
      />
      {onContactSave && (
        <EditDialog
          open={editing}
          contact={contact}
          t={t}
          onOpenChange={setEditing}
          onSave={(edit) => {
            onContactSave(edit);
            say(t.contactSaved);
          }}
        />
      )}
    </section>
  );
}
