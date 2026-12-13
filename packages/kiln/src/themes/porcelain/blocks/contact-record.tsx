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
import { crmCopy, crmMovePanel, crmPlural, crmTruncate } from "../../../core/crm-pages.js";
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
  className?: string;
}

/* ---------------------------------------------------------------------------------------------- */
/* Constants                                                                                      */
/* ---------------------------------------------------------------------------------------------- */

const KINDS: ContactRecordKind[] = ["call", "meeting", "note", "follow-up"];
const KIND: Record<ContactRecordKind, { label: string; icon: LucideIcon }> = {
  call: { label: "Call", icon: Phone },
  meeting: { label: "Meeting", icon: Video },
  note: { label: "Note", icon: StickyNote },
  "follow-up": { label: "Follow-up", icon: Reply },
};

const STATUSES: ContactRecordTaskStatus[] = ["todo", "in-progress", "done"];
const STATUS: Record<ContactRecordTaskStatus, { label: string; tone: BadgeTone }> = {
  todo: { label: "To do", tone: "neutral" },
  "in-progress": { label: "In progress", tone: "accent" },
  done: { label: "Done", tone: "success" },
};

const PRIORITIES: ContactRecordPriority[] = ["high", "medium", "low"];
const PRIORITY: Record<ContactRecordPriority, { label: string; tone: BadgeTone }> = {
  high: { label: "High", tone: "danger" },
  medium: { label: "Medium", tone: "neutral" },
  low: { label: "Low", tone: "neutral" },
};

const CALL: Record<ContactRecordCall["direction"], { label: string; icon: LucideIcon }> = {
  outgoing: { label: "Outgoing call", icon: PhoneOutgoing },
  incoming: { label: "Incoming call", icon: PhoneIncoming },
  missed: { label: "Missed call", icon: PhoneMissed },
};

const PANELS: ContactRecordPanel[] = ["contact", "about", "company"];
const PANEL_TITLE: Record<ContactRecordPanel, string> = { contact: "Contact information", about: "About", company: "Company information" };

const DEFAULT_STAGES = ["Qualified", "Discovery", "Proposal", "Negotiation", "Closed"];
const DEFAULT_LAYOUT: ContactRecordLayout = { start: ["contact", "about"], end: ["company"] };
const NO_LISTS: string[] = [];

type Compose = { mode: "task" | "log"; kind: ContactRecordKind; title?: string };
const COMPOSE: { id: string; label: string; compose: Compose }[] = [
  { id: "task", label: "Task", compose: { mode: "task", kind: "follow-up" } },
  { id: "call", label: "Call log", compose: { mode: "log", kind: "call" } },
  { id: "meeting", label: "Meeting", compose: { mode: "log", kind: "meeting" } },
  { id: "note", label: "Note", compose: { mode: "log", kind: "note" } },
];

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel";
const tray = "rounded-panel bg-inset p-1.5";
const card = "rounded-nested bg-panel shadow-resting";
const textLink = `inline-flex min-h-7 items-center rounded-micro underline decoration-line underline-offset-2 transition-colors hover:decoration-ink ${focusRing}`;
const token = `inline-flex h-7 items-center gap-1.5 rounded-control-xs px-2 text-label leading-5 text-ink shadow-[inset_0_0_0_1px_var(--kiln-line-soft)] transition-colors hover:bg-inset [&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:text-ink-muted ${focusRing}`;
// Matches an outline Icon button at SM, for actions that are links.
const iconLink = `relative inline-grid size-8 shrink-0 place-items-center rounded-control-sm bg-panel text-ink shadow-[0_0_0_1px_var(--kiln-line-soft)] transition-colors hover:bg-inset dark:bg-transparent dark:shadow-[0_0_0_1px_var(--kiln-line)] [&_svg]:size-5 ${focusRing}`;

type SubHeading = "h3" | "h4" | "h5";

/** "+1 (555) 014-2290" → "+15550142290", for tel: links. */
const dialable = (number: string) => number.replace(/[^\d+]/g, "");
/** A link that may be relative, made absolute for the clipboard. */
const absolute = (href: string) => {
  try {
    return new URL(href, typeof location === "undefined" ? "https://example.com" : location.href).href;
  } catch {
    return href;
  }
};

/* ---------------------------------------------------------------------------------------------- */
/* Hooks                                                                                          */
/* ---------------------------------------------------------------------------------------------- */

type Notice = { text: string; ok: boolean; n: number };

/**
 * One message for the live region and the chip in the top bar. Repeating a message still announces it: a
 * no-break space alternates at its end. The chip hides after a moment; the live region keeps the last text.
 */
function useNotice() {
  const [notice, setNotice] = useState<Notice | null>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!notice) return;
    setShown(true);
    const t = setTimeout(() => setShown(false), 2400);
    return () => clearTimeout(t);
  }, [notice]);
  const say = (text: string, ok = true) => setNotice((prev) => ({ text, ok, n: (prev?.n ?? 0) + 1 }));
  return { notice, shown, say };
}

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
function MoreText({ text, limit }: { text: string; limit: number }) {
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
        className={`-ml-1.5 mt-0.5 inline-flex h-7 items-center rounded-control-xs px-1.5 text-label font-medium text-ink-muted transition-colors hover:bg-inset hover:text-ink ${focusRing}`}
      >
        {open ? "Show less" : "Show more"}
      </button>
    </>
  );
}

/** Their clock: the time and zone, the date under it. It ticks every 15 seconds unless `fixed` pins it. */
function LocalTime({ zone, fixed, locale }: { zone: string; fixed?: Date; locale: string }) {
  const now = useNow(fixed, 15_000);
  if (!now) return <span className="text-ink-muted">…</span>;
  let time: string;
  let date: string;
  let abbr: string | undefined;
  try {
    time = now.toLocaleTimeString(locale, { timeZone: zone, hour: "numeric", minute: "2-digit" });
    date = now.toLocaleDateString(locale, { timeZone: zone, month: "long", day: "numeric", year: "numeric" });
    abbr = new Intl.DateTimeFormat(locale, { timeZone: zone, timeZoneName: "short" }).formatToParts(now).find((p) => p.type === "timeZoneName")?.value;
  } catch {
    return <span className="text-ink-muted">Unknown time zone</span>;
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
function Keywords({ list, max = 6 }: { list: string[]; max?: number }) {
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
          {all ? "Show fewer" : `${hidden} more`}
        </button>
      )}
    </span>
  );
}

/** Copies a link and shows a check for a moment. */
function CopyLink({ href, onDone }: { href: string; onDone: (ok: boolean) => void }) {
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
        const ok = await crmCopy(absolute(href));
        setDone(ok);
        onDone(ok);
      }}
      className={token}
    >
      {done ? <Check aria-hidden strokeWidth={2} className="!text-positive" /> : <Link2 aria-hidden strokeWidth={1.75} />}
      {done ? "Copied" : "Copy link"}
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

function ActivityCard({ items, fresh, as, locale }: { items: ContactRecordActivity[]; fresh: ReadonlySet<string>; as: SubHeading; locale: string }) {
  return (
    <Card title="Activity" total={crmPlural(items.length, "entry", "entries", locale)} as={as}>
      {items.map((a) => (
        <Row key={a.id} fresh={fresh.has(a.id)} tile={<Tile icon={KIND[a.kind].icon} />} title={KIND[a.kind].label} when={a.when} dateTime={a.dateTime}>
          <p className="mt-1 text-body leading-6 text-ink-muted">{a.text}</p>
        </Row>
      ))}
      {items.length === 0 && <Empty>Nothing logged yet.</Empty>}
    </Card>
  );
}

function StatusMenu({ task, onChange }: { task: ContactRecordTask; onChange?: (id: string, status: ContactRecordTaskStatus) => void }) {
  const s = STATUS[task.status];
  if (!onChange) {
    return (
      <Badge tone={s.tone} size="md" dot>
        <span className="sr-only">{`Status: ${s.label}`}</span>
        <span aria-hidden>{s.label}</span>
      </Badge>
    );
  }
  return (
    <DropdownMenu
      align="start"
      aria-label={`Status of ${task.title}`}
      trigger={
        <button
          type="button"
          aria-label={`Status: ${s.label}. Change the status of ${task.title}`}
          className={`-ml-1 inline-flex h-7 items-center gap-0.5 rounded-full pl-1 pr-1.5 text-ink-muted transition-colors hover:bg-inset hover:text-ink ${focusRing}`}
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
          label: "Status",
          value: task.status,
          onValueChange: (v) => onChange(task.id, v as ContactRecordTaskStatus),
          options: STATUSES.map((value) => ({ value, label: STATUS[value].label })),
        },
      ]}
    />
  );
}

function TasksCard({ items, fresh, as, locale, onStatus }: { items: ContactRecordTask[]; fresh: ReadonlySet<string>; as: SubHeading; locale: string; onStatus?: (id: string, status: ContactRecordTaskStatus) => void }) {
  const reduce = useReduceMotion();
  const open = items.filter((t) => t.status !== "done").length;
  return (
    <Card title="Tasks" total={`${crmPlural(items.length, "task", "tasks", locale)} · ${open.toLocaleString(locale)} open`} as={as}>
      {items.map((t) => {
        const done = t.status === "done";
        return (
          <li key={t.id} className={`flex gap-3 rounded-control px-2 py-3.5 @md:gap-4 ${reduce ? "" : "transition-colors duration-700"} ${fresh.has(t.id) ? "bg-signal-wash" : ""}`}>
            <Tile icon={KIND[t.kind].icon} />
            <div className="min-w-0 flex-1">
              <p className={`text-body font-medium leading-6 ${done ? "text-ink-muted line-through decoration-line" : "text-ink"}`}>{t.title}</p>
              <When when={t.when} dateTime={t.dateTime} />
              {t.text && <p className="mt-1.5 text-body leading-6 text-ink-muted">{t.text}</p>}
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <StatusMenu task={t} onChange={onStatus} />
                <Badge tone={PRIORITY[t.priority].tone} variant="outline" size="md" dot>
                  <span className="sr-only">{`Priority: ${PRIORITY[t.priority].label}`}</span>
                  <span aria-hidden>{PRIORITY[t.priority].label}</span>
                </Badge>
              </div>
            </div>
          </li>
        );
      })}
      {items.length === 0 && <Empty>No tasks on this contact yet.</Empty>}
    </Card>
  );
}

function CallsCard({ items, as, locale }: { items: ContactRecordCall[]; as: SubHeading; locale: string }) {
  const talked = items.reduce((n, c) => n + c.minutes, 0);
  return (
    <Card title="Calls" total={`${talked.toLocaleString(locale)} min talked`} as={as}>
      {items.map((c) => (
        <Row key={c.id} tile={<Tile icon={CALL[c.direction].icon} critical={c.direction === "missed"} />} title={CALL[c.direction].label} when={c.when} dateTime={c.dateTime}>
          {(c.minutes > 0 || c.text) && (
            <p className="mt-1 text-body leading-6 text-ink-muted">
              {c.minutes > 0 && <span className="mr-2 font-medium tabular-nums text-ink">{c.minutes.toLocaleString(locale)} min</span>}
              {c.text}
            </p>
          )}
        </Row>
      ))}
      {items.length === 0 && <Empty>No calls yet.</Empty>}
    </Card>
  );
}

function DealsCard({ items, stages, as, currency, locale }: { items: ContactRecordDeal[]; stages: string[]; as: SubHeading; currency: string; locale: string }) {
  const closed = stages[stages.length - 1];
  const open = items.filter((d) => d.stage !== closed).reduce((n, d) => n + d.value, 0);
  const columns = { gridTemplateColumns: `repeat(${stages.length}, minmax(0, 1fr))` };
  return (
    <Card title="Deals" total={`${money(open, currency, locale)} open`} as={as}>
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
            <p className="mt-0.5 text-label leading-5 text-ink-muted">{[d.stage, d.closes && `closes ${d.closes}`, d.owner].filter(Boolean).join(" · ")}</p>
            {reached >= 0 && (
              <>
                <div
                  role="meter"
                  aria-label={`${d.name} stage`}
                  aria-valuemin={1}
                  aria-valuemax={stages.length}
                  aria-valuenow={reached + 1}
                  aria-valuetext={`${d.stage}, stage ${reached + 1} of ${stages.length}`}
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
      {items.length === 0 && <Empty>No deals yet.</Empty>}
    </Card>
  );
}

function EmailCard({ items, as, locale }: { items: ContactRecordEmail[]; as: SubHeading; locale: string }) {
  const unread = items.filter((e) => e.unread).length;
  return (
    <Card title="Email" total={unread ? `${unread.toLocaleString(locale)} unread` : crmPlural(items.length, "thread", "threads", locale)} as={as}>
      {items.map((e) => {
        const subject = (
          <>
            <span className="sr-only">{e.unread ? `${e.subject}, unread` : e.subject}</span>
            <span aria-hidden>
              {e.unread && <span className="mr-2 inline-block size-2 -translate-y-px rounded-full bg-signal" />}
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
            when={e.from === "you" ? `You · ${e.when}` : e.when}
            dateTime={e.dateTime}
          >
            <p className="mt-1 text-body leading-6 text-ink-muted">{e.snippet}</p>
          </Row>
        );
      })}
      {items.length === 0 && <Empty>No email yet.</Empty>}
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
  children: ReactNode;
}) {
  const reduce = useReduceMotion();
  // Only a press on the grip makes the panel draggable, so its text stays selectable.
  const [armed, setArmed] = useState(false);
  const titleId = useId();
  const hint = useId();
  const title = PANEL_TITLE[panel];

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
          aria-label={`Move ${title}`}
          aria-describedby={hint}
          onPointerDown={() => setArmed(true)}
          onPointerUp={() => setArmed(false)}
          onKeyDown={keys}
          className={`-ml-2 grid size-7 shrink-0 cursor-grab place-items-center rounded-control-xs text-ink-muted transition-colors hover:bg-inset hover:text-ink active:cursor-grabbing ${focusRing}`}
        >
          <GripVertical aria-hidden size={16} strokeWidth={1.75} />
        </button>
        <span id={hint} className="sr-only">
          Drag to move, or use the arrow keys: up and down reorder, left and right switch column.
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
        >
          {render[panel].body}
        </Panel>
      ))}
      {ids.length === 0 && (
        <div className={`grid min-h-28 flex-1 place-items-center rounded-nested border border-dashed px-4 text-center text-label ${drop !== null ? "border-signal text-ink" : "border-line text-ink-muted"}`}>
          Drop a section here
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
}: {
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
  const titleError = task && !title.trim() ? "Give the task a title." : undefined;
  const dueError = task && Number.isNaN(new Date(due).getTime()) ? "Pick when it is due." : undefined;
  const textError = !task && !text.trim() ? "Say what happened." : undefined;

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
      title={task ? "Create task" : `Log a ${KIND[kind].label.toLowerCase()}`}
      description={task ? `It lands on ${first}’s tasks as to do.` : `It is added to ${first}’s activity, dated now.`}
      initialFocus={task ? titleRef : textRef}
      footer={({ close }) => (
        <>
          <Button variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" form={`${id}-form`}>
            {task ? "Create task" : "Log it"}
          </Button>
        </>
      )}
    >
      <form id={`${id}-form`} noValidate onSubmit={submit} className="flex flex-col gap-4 pb-1">
        <RadioGroup
          label={task ? "Type of work" : "What happened"}
          name={`${id}-kind`}
          orientation="horizontal"
          size="sm"
          value={kind}
          onValueChange={(v) => setKind(v as ContactRecordKind)}
          options={KINDS.map((k) => ({ value: k, label: KIND[k].label }))}
        />
        {task && <Input ref={titleRef} label="Title" value={title} onValueChange={setTitle} placeholder="What needs doing?" autoComplete="off" required error={tried ? titleError : undefined} />}
        <Textarea
          ref={textRef}
          label={task ? "Details" : "Summary"}
          hint={task ? "Optional." : "Ctrl or Cmd+Enter logs it."}
          value={text}
          onValueChange={setText}
          // Auto-grow measures on mount, while the dialog is still hidden, and would collapse the box to one line.
          autoGrow={false}
          minRows={3}
          placeholder={task ? undefined : "What was said or decided?"}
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
              label="Priority"
              name={`${id}-priority`}
              orientation="horizontal"
              size="sm"
              value={priority}
              onValueChange={(v) => setPriority(v as ContactRecordPriority)}
              options={PRIORITIES.map((p) => ({ value: p, label: PRIORITY[p].label }))}
            />
            <Input ref={dueRef} type="datetime-local" label="Due" value={due} onValueChange={setDue} required error={tried ? dueError : undefined} />
          </>
        )}
      </form>
    </Dialog>
  );
}

const EDIT_FIELDS: { key: keyof ContactRecordEdit; label: string; type?: string; wide?: boolean }[] = [
  { key: "name", label: "Name", wide: true },
  { key: "role", label: "Role" },
  { key: "company", label: "Company" },
  { key: "city", label: "City" },
  { key: "email", label: "Email", type: "email", wide: true },
];

const editable = (c: ContactRecordContact): ContactRecordEdit => ({ name: c.name, role: c.role ?? "", company: c.company ?? "", city: c.city ?? "", email: c.email ?? "" });

/** Edits the contact's name, role, company, city and email. Save sends only a changed contact. */
function EditDialog({ open, contact, onOpenChange, onSave }: { open: boolean; contact: ContactRecordContact; onOpenChange: (open: boolean) => void; onSave: (edit: ContactRecordEdit) => void }) {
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

  const nameError = !draft.name.trim() ? "Enter a name." : undefined;
  const emailError = draft.email.trim() && !looksLikeEmail(draft.email) ? "Enter an email like name@company.com." : undefined;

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
      title="Edit contact"
      description="Changes show on the record straight away."
      initialFocus={nameRef}
      footer={({ close }) => (
        <>
          <Button variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" form={`${id}-form`}>
            Save
          </Button>
        </>
      )}
    >
      <form id={`${id}-form`} noValidate onSubmit={submit} className="grid gap-4 pb-1 sm:grid-cols-2">
        {EDIT_FIELDS.map((f) => (
          <Input
            key={f.key}
            ref={f.key === "name" ? nameRef : f.key === "email" ? emailRef : undefined}
            label={f.label}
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
  className = "",
  ...rest
}: ContactRecordProps) {
  const id = useId();
  const rootRef = useRef<HTMLElement>(null);
  const reduce = useReduceMotion();
  const [tab, setTab] = useControllableState(tabProp, defaultTab, onTabChange);
  const [layout, setLayout] = useControllableState(layoutProp, defaultLayout, onLayoutChange);
  const [lists, setLists] = useControllableState(listsProp, defaultLists, onListsChange);
  const [archived, setArchived] = useControllableState(archivedProp, defaultArchived, onArchivedChange);
  const [compose, setCompose] = useState<Compose | null>(null);
  const [editing, setEditing] = useState(false);
  const [drag, setDrag] = useState<ContactRecordPanel | null>(null);
  const [landed, setLanded] = useState<{ panel: ContactRecordPanel; n: number } | null>(null);
  const { notice, shown, say } = useNotice();
  const freshActivity = useFresh(activity.map((a) => a.id));
  const freshTasks = useFresh(tasks.map((t) => t.id));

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
    const t = setTimeout(() => setLanded(null), 900);
    return () => clearTimeout(t);
  }, [landed]);

  const move: PanelMove = (panel, column, index) => {
    const next = crmMovePanel(visible, panel, column, index);
    setLayout(next);
    setLanded((l) => ({ panel, n: (l?.n ?? 0) + 1 }));
    say(`${PANEL_TITLE[panel]} moved to the ${column === "start" ? "first" : "last"} column, position ${next[column].indexOf(panel) + 1} of ${next[column].length}.`);
    // Moving to the other column mounts the panel there: give its grip focus back.
    requestAnimationFrame(() => rootRef.current?.querySelector<HTMLElement>(`[data-grip="${panel}"]`)?.focus());
  };

  const copy = async (text: string, done: string) => {
    const ok = await crmCopy(text);
    say(ok ? done : "Couldn’t copy. Select the text and copy it instead.", ok);
  };

  /* Panels ----------------------------------------------------------------------------------- */

  const phones = contact.phones ?? [];
  const render: Record<ContactRecordPanel, { body: ReactNode; action?: ReactNode }> = {
    contact: {
      body: (
        <dl className="flex flex-col gap-4">
          {contact.email && (
            <Field label="Email">
              <a href={`mailto:${contact.email}`} className={`${textLink} break-all`}>
                {contact.email}
              </a>
            </Field>
          )}
          {phones.length > 0 && (
            <Field label="Phone">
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
          {contact.address && <Field label="Address">{contact.address}</Field>}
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
            <Field label="Local time">
              <LocalTime zone={contact.timeZone} fixed={now} locale={locale} />
            </Field>
          )}
          {contact.bio && (
            <Field label="Description">
              <MoreText text={contact.bio} limit={200} />
            </Field>
          )}
        </dl>
      ),
    },
    company: {
      action: company?.href ? (
        <a href={company.href} aria-label={`Open ${company.name}`} className={`-mr-1.5 grid size-7 shrink-0 place-items-center rounded-control-xs text-ink-muted transition-colors hover:bg-inset hover:text-ink ${focusRing}`}>
          <ArrowUpRight aria-hidden size={16} strokeWidth={1.75} />
        </a>
      ) : undefined,
      body: company ? (
        <>
          <div className="flex items-center gap-3">
            <Avatar name={company.name} logo={company.logo} shape="square" size="md" aria-hidden />
            <div className="min-w-0">
              <p className="truncate text-body-lg font-medium leading-6 text-ink">{company.name}</p>
              {company.tagline && <p className="truncate text-label leading-5 text-ink-muted">{company.tagline}</p>}
            </div>
          </div>
          <dl className="mt-5 flex flex-col gap-4">
            {company.about && (
              <Field label="Description">
                <MoreText text={company.about} limit={150} />
              </Field>
            )}
            {(company.facts ?? []).map((f) => (
              <Field key={f.label} label={f.label}>
                {f.value}
              </Field>
            ))}
            {company.industries && company.industries.length > 0 && (
              <Field label="Industry">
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
              <Field label="Keywords">
                <Keywords list={company.keywords} />
              </Field>
            )}
            {((company.links && company.links.length > 0) || company.href) && (
              <Field label="Links">
                <span className="flex flex-wrap gap-1.5">
                  {(company.links ?? []).map((l) => (
                    <a key={l.href} href={l.href} className={token}>
                      {l.kind === "website" ? <Globe aria-hidden strokeWidth={1.75} /> : <Link2 aria-hidden strokeWidth={1.75} />}
                      {l.label}
                    </a>
                  ))}
                  {company.href && <CopyLink href={company.href} onDone={(ok) => say(ok ? `Link to ${company.name} copied` : "Couldn’t copy the link.", ok)} />}
                </span>
              </Field>
            )}
          </dl>
        </>
      ) : null,
    },
  };

  /* History ---------------------------------------------------------------------------------- */

  const openTasks = tasks.filter((t) => t.status !== "done").length;
  const tasksCard = <TasksCard items={tasks} fresh={freshTasks} as={sub} locale={locale} onStatus={onTaskStatusChange} />;
  const tabs: TabItem[] = [
    {
      value: "activity",
      label: "Activity",
      count: activity.length || undefined,
      content: (
        <div className="flex flex-col gap-1.5">
          <ActivityCard items={activity} fresh={freshActivity} as={sub} locale={locale} />
          {tasksCard}
        </div>
      ),
    },
    { value: "tasks", label: "Tasks", count: openTasks || undefined, content: tasksCard },
    { value: "calls", label: "Calls", count: calls.length || undefined, content: <CallsCard items={calls} as={sub} locale={locale} /> },
    { value: "deals", label: "Deals", count: deals.length || undefined, content: <DealsCard items={deals} stages={stages} as={sub} currency={currency} locale={locale} /> },
    { value: "email", label: "Email", count: emails.length || undefined, content: <EmailCard items={emails} as={sub} locale={locale} /> },
  ];

  /* Header actions --------------------------------------------------------------------------- */

  const canTask = Boolean(onTaskCreate);
  const createItems: DropdownMenuEntry[] = [
    {
      type: "group",
      id: "create",
      label: "Add to this contact",
      items: COMPOSE.filter((c) => (c.compose.mode === "task" ? onTaskCreate : onActivityLog)).map((c) => {
        const Glyph = c.compose.mode === "task" ? ListTodo : KIND[c.compose.kind].icon;
        return { id: c.id, label: c.label, icon: <Glyph strokeWidth={1.75} />, onSelect: () => setCompose(c.compose) };
      }),
    },
  ];
  const listItems: DropdownMenuEntry[] = [
    {
      type: "group",
      id: "lists",
      label: "Lists",
      items: availableLists.map((name) => ({
        type: "checkbox" as const,
        id: `list-${name}`,
        label: name,
        checked: lists.includes(name),
        onCheckedChange: (on: boolean) => {
          setLists(on ? [...lists.filter((l) => l !== name), name] : lists.filter((l) => l !== name));
          say(on ? `Added to ${name}` : `Removed from ${name}`);
        },
      })),
    },
  ];
  const moreItems: DropdownMenuEntry[] = [
    ...(contact.email ? [{ id: "copy-email", label: "Copy email", icon: <Copy strokeWidth={1.75} />, onSelect: () => void copy(contact.email!, "Email copied") }] : []),
    ...(contact.href ? [{ id: "copy-link", label: "Copy link to contact", icon: <Link2 strokeWidth={1.75} />, onSelect: () => void copy(absolute(contact.href!), "Link copied") }] : []),
    ...(contact.email || contact.href ? [{ type: "separator" as const, id: "sep" }] : []),
    archived
      ? {
          id: "restore",
          label: "Restore contact",
          icon: <ArchiveRestore strokeWidth={1.75} />,
          onSelect: () => {
            setArchived(false);
            say(`${first} restored`);
          },
        }
      : {
          id: "archive",
          label: "Archive contact",
          tone: "danger" as const,
          icon: <Archive strokeWidth={1.75} />,
          onSelect: () => {
            setArchived(true);
            say(`${first} archived`);
          },
        },
  ];

  const phone = phones[0];
  const actionCount = [contact.email, phone, canTask, canTask, availableLists.length > 0, onContactSave, true].filter(Boolean).length;
  const cell = "@max-md:w-full";
  const label = "@max-md:sr-only";

  const subline = [contact.role && contact.company ? `${contact.role} at ${contact.company}` : contact.role || contact.company, contact.city].filter(Boolean).join(" · ");

  return (
    <section {...rest} ref={rootRef} aria-labelledby={`${id}-name`} className={`@container min-w-0 rounded-panel bg-panel text-ink shadow-resting ${className}`}>
      <header className="flex min-h-13 items-center gap-2 border-b border-line-faint px-3 py-2 @md:px-4">
        <div className="min-w-0 flex-1">
          {breadcrumbs && breadcrumbs.length > 0 && (
            <>
              {/* A narrow block keeps only the way back up: the record's name is already its heading. */}
              {(() => {
                const up = breadcrumbs[breadcrumbs.length - 1]!;
                const inner = (
                  <>
                    <ChevronLeft aria-hidden size={16} strokeWidth={1.75} />
                    <span aria-hidden={up.href ? true : undefined} className="truncate">
                      {up.label}
                    </span>
                  </>
                );
                const cls = "inline-flex max-w-full items-center gap-1 rounded-control-xs py-1 pl-1 pr-2 text-label leading-5 text-ink-muted";
                return up.href ? (
                  <a href={up.href} className={`${cls} transition-colors hover:bg-inset hover:text-ink @md:hidden ${focusRing}`}>
                    {inner}
                    <span className="sr-only">{`Back to ${up.label}`}</span>
                  </a>
                ) : (
                  <span className={`${cls} @md:hidden`}>{inner}</span>
                );
              })()}
              <Breadcrumbs size="sm" items={[...breadcrumbs, { label: nameText }]} className="hidden @md:block" />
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
                  <span className={label}>Create</span>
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
                {archived && <Badge size="lg">Archived</Badge>}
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
              <Tooltip content={`Email ${first}`}>
                <a href={`mailto:${contact.email}`} aria-label={`Email ${first}`} className={`${iconLink} ${cell}`}>
                  <Mail aria-hidden strokeWidth={1.75} />
                </a>
              </Tooltip>
            )}
            {phone && (
              <Tooltip content={`Call ${phone.number}`}>
                <a href={`tel:${dialable(phone.number)}`} aria-label={`Call ${first}`} className={`${iconLink} ${cell}`}>
                  <Phone aria-hidden strokeWidth={1.75} />
                </a>
              </Tooltip>
            )}
            {canTask && (
              <Tooltip content="Schedule a meeting">
                <IconButton
                  aria-label="Schedule a meeting"
                  aria-haspopup="dialog"
                  variant="outline"
                  shape="square"
                  size="sm"
                  className={cell}
                  onClick={() => setCompose({ mode: "task", kind: "meeting", title: `Meeting with ${first}` })}
                >
                  <CalendarPlus strokeWidth={1.75} />
                </IconButton>
              </Tooltip>
            )}
            {canTask && (
              <Button variant="outline" size="sm" aria-haspopup="dialog" leadingIcon={<ListTodo strokeWidth={1.75} />} className={`${cell} @max-md:px-0`} onClick={() => setCompose({ mode: "task", kind: "follow-up" })}>
                <span className={label}>Create task</span>
              </Button>
            )}
            {availableLists.length > 0 && (
              <DropdownMenu
                align="end"
                items={listItems}
                trigger={
                  <Button variant="outline" size="sm" leadingIcon={<ListPlus strokeWidth={1.75} />} className={`${cell} @max-md:px-0`}>
                    <span className={label}>Add to list</span>
                    {lists.length > 0 && (
                      <span className="grid h-5 min-w-5 place-items-center rounded-chip bg-signal-wash px-1 text-caption font-medium tabular-nums text-signal-ink @max-md:hidden">
                        <span className="sr-only">{`, on ${crmPlural(lists.length, "list", "lists", locale)}`}</span>
                        <span aria-hidden>{lists.length}</span>
                      </span>
                    )}
                  </Button>
                }
              />
            )}
            {onContactSave && (
              <Button variant="outline" size="sm" aria-haspopup="dialog" leadingIcon={<Pencil strokeWidth={1.75} />} className={`${cell} @max-md:px-0`} onClick={() => setEditing(true)}>
                <span className={label}>Edit</span>
              </Button>
            )}
            <DropdownMenu
              align="end"
              items={moreItems}
              trigger={
                <IconButton aria-label="More actions" variant="outline" shape="square" size="sm" className={cell}>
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
            className="@3xl:col-start-1 @3xl:row-start-1"
          />
          <div className={`${tray} min-w-0 @3xl:col-start-2 @3xl:row-span-2 @3xl:row-start-1 @5xl:row-span-1`}>
            <Tabs label={`${first}’s history`} variant="pill" layout="stretch" value={tab} onValueChange={(v) => setTab(v as ContactRecordTab)} items={tabs} />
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
            className="@3xl:col-start-1 @3xl:row-start-2 @5xl:col-start-3 @5xl:row-start-1"
          />
        </div>
      </div>

      <p aria-live="polite" className="sr-only">
        {notice ? `${notice.text}${notice.n % 2 ? "" : " "}` : ""}
      </p>

      <ComposeDialog
        compose={compose}
        first={first}
        onOpenChange={(open) => {
          if (!open) setCompose(null);
        }}
        onTask={(draft) => {
          onTaskCreate?.(draft);
          if (tab !== "activity") setTab("tasks");
          say(`Task added for ${first}`);
        }}
        onLog={(draft) => {
          onActivityLog?.(draft);
          setTab("activity");
          say(`${KIND[draft.kind].label} logged`);
        }}
      />
      {onContactSave && (
        <EditDialog
          open={editing}
          contact={contact}
          onOpenChange={setEditing}
          onSave={(edit) => {
            onContactSave(edit);
            say("Contact saved");
          }}
        />
      )}
    </section>
  );
}
