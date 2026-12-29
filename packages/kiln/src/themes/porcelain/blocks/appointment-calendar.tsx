/*!
 * Kiln · Porcelain · Appointment calendar
 * Ported from Panelo UI (https://github.com/raycanvas-ai/paneloui), components/panelo/blocks/calendars/two
 * (scheduler.tsx, appointment-card.tsx and lib.ts) @ e619cf0.
 * Copyright (c) 2026 Raycanvas. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: rebuilt on Kiln's Segmented control, Dropdown menu, Popover, Dialog, Select, Date picker, Time
 * picker, Checkbox, Textarea, Avatar, Badge and Button with Porcelain tokens; staff, customers, services and stats are
 * props, appointments and the waitlist work controlled or uncontrolled, and so do the view and the day; staff take the
 * data colours; the details card is a Floating UI dialog with no menus inside it (a status menu in a non-modal card
 * would close it), so status moves through buttons; booking and editing happen in a modal Dialog; the month is a
 * grid with arrow keys; the next free slot and the clash check come from core/work-pages.ts; times and labels are at
 * least 12 px; every word is in `labels`, and dates, times and prices follow `locale`. Left out: the signed-in menu
 * and the shift timer, which belong to the app around the calendar.
 */
"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ComponentProps, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type SubmitEvent } from "react";
import { motion } from "motion/react";
import { FloatingFocusManager, FloatingPortal, autoUpdate, flip, offset, shift, useFloating, useInteractions, useRole } from "@floating-ui/react";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleCheck,
  CircleUser,
  Clock,
  Info,
  NotebookPen,
  Phone,
  Plus,
  Receipt,
  Search,
  Sparkles,
  SquarePen,
  StickyNote,
  Trash2,
  TriangleAlert,
  Undo2,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { springs } from "../../../core/motion.js";
import { claimEscape, useLayerHost } from "../../../core/layer.js";
import { useLayerDismiss } from "../../../core/layer-dismiss.js";
import { useControllableState } from "../../../core/state.js";
import { addDays, dayKey, eventLanes, minutesOf, sameDay, startOfDay, useNow } from "../../../core/panelo-blocks.js";
import { workClash, workNextFree } from "../../../core/work-pages.js";
import { fillLabel, fillNodes, isRtl, logicalKey } from "../../../core/controls.js";
import { formatDate, formatNumber, localeHourCycle, sameSpaces, weekStartOf, type Weekday } from "../../../core/dates.js";
import { formatBareClock, formatClock, formatClockRange, formatHourMark, formatShortClock, startOfWeekOn, type ClockCycle } from "../../../core/calendar-times.js";
import { Button } from "../components/actions/button.js";
import { IconButton } from "../components/actions/icon-button.js";
import { Checkbox } from "../components/choice/checkbox.js";
import { Select, type SelectLabels } from "../components/choice/select.js";
import { SegmentedControl } from "../components/choice/segmented-control.js";
import { Avatar } from "../components/data-display/avatar.js";
import { DatePicker, type DatePickerLabels } from "../components/date-time/date-picker.js";
import type { CalendarLabels } from "../components/date-time/calendar.js";
import { TimePicker, type TimePickerLabels } from "../components/date-time/time-picker.js";
import { Badge, type BadgeTone } from "../components/feedback/badge.js";
import { Dialog } from "../components/overlays/dialog.js";
import { DropdownMenu, type DropdownMenuEntry } from "../components/overlays/dropdown-menu.js";
import { Popover } from "../components/overlays/popover.js";
import { Tooltip } from "../components/overlays/tooltip.js";
import { Input } from "../components/text-entry/input.js";
import { Textarea } from "../components/text-entry/textarea.js";
import { useFloatingPanel, type HeadingLevel } from "./parts.js";
import { useMergedRefs } from "../../../core/refs.js";

export type AppointmentCalendarView = "day" | "week" | "month" | "staff";
/** Booked, then confirmed, then completed; or a no-show, or cancelled. */
export type AppointmentCalendarStatus = "booked" | "confirmed" | "completed" | "no-show" | "cancelled";

export interface AppointmentCalendarStaff {
  id: string;
  /** e.g. "Juno Achterberg". */
  name: string;
  /** A photo URL. Without one the avatar shows an initial. */
  src?: string;
}

export interface AppointmentCalendarCustomer {
  id: string;
  /** e.g. "Callum Ashby". */
  name: string;
  /** Shown as a call link on the card, e.g. "+1 555 0142". */
  phone?: string;
  src?: string;
}

export interface AppointmentCalendarService {
  id: string;
  /** e.g. "Deep tissue massage". */
  name: string;
  /** Its usual length; picking it sets the booking's end, e.g. 60. */
  minutes: number;
  /** For the revenue chip and the card, in `currency`, e.g. 85. */
  price?: number;
}

export interface AppointmentCalendarAppointment {
  id: string;
  /** A customer id. */
  customer: string;
  /** A service id. */
  service: string;
  /** A staff id. */
  staff: string;
  start: Date;
  /** After `start`, on the same day. */
  end: Date;
  status: AppointmentCalendarStatus;
  /** e.g. "Prefers a firmer pressure". */
  notes?: string;
  /** A class with several people: the booking shows a group mark. */
  group?: boolean;
}

/** Someone waiting for a slot: who, for what, with whom if they asked, and since when. */
export interface AppointmentCalendarWaitlistEntry {
  id: string;
  /** A customer id. */
  customer: string;
  /** A service id. */
  service: string;
  /** A staff id, when they asked for someone. */
  staff?: string;
  since: Date;
}

/** A figure for the stat cards above the calendar. */
export interface AppointmentCalendarStat {
  /** e.g. "No-shows". */
  title: string;
  /** e.g. 42 or "4.5". */
  value: ReactNode;
  /** After the value, e.g. "%" or "hrs". */
  unit?: string;
  /** The period under the title (default "Last 7 days"). */
  period?: string;
  /** Explains the figure in a tooltip, e.g. "Share of held appointments nobody turned up for". */
  hint?: string;
  /** Change on the previous period in percent, e.g. -12. */
  change?: number;
  /** Whether a rise is good news (default true): a falling no-show rate is good. */
  goodWhenUp?: boolean;
}

/** Every word the appointment calendar writes itself, for translation. Dates, times and prices follow `locale`. */
export interface AppointmentCalendarLabels {
  // Statuses
  /** "Booked". */
  booked: string;
  /** "Confirmed". */
  confirmed: string;
  /** "Completed". */
  completed: string;
  /** "No-show". */
  noShow: string;
  /** "Cancelled". */
  cancelled: string;

  // Toolbar
  /** Names the view switch: "View". */
  view: string;
  /** "Day". */
  viewDay: string;
  /** "Week". */
  viewWeek: string;
  /** "Month". */
  viewMonth: string;
  /** "Staff": a column per person for one day. */
  viewStaff: string;
  /** "Today". */
  today: string;
  /** "Previous day". */
  previousDay: string;
  /** "Previous week". */
  previousWeek: string;
  /** "Previous month". */
  previousMonth: string;
  /** "Next day". */
  nextDay: string;
  /** "Next week". */
  nextWeek: string;
  /** "Next month". */
  nextMonth: string;
  /** Announced as the week view's period: "Week of {date}", e.g. "Week of December 7, 2026". */
  weekOf: string;
  /** Names the status menu: "Filter by status". */
  statusMenu: string;
  /** The status filter's name: "Status filter: {value}". */
  statusFilter: string;
  /** "All statuses". */
  allStatuses: string;
  /** The status filter with several picked: "3 statuses". */
  someStatuses: (count: number) => string;
  /** "Show all statuses". */
  showAllStatuses: string;
  /** Names the staff menu: "Filter by staff". */
  staffMenu: string;
  /** The staff filter's name: "Staff filter: {value}". */
  staffFilter: string;
  /** "All staff". */
  allStaff: string;
  /** The staff filter with several picked: "2 staff". */
  someStaff: (count: number) => string;
  /** "Show all staff". */
  showAllStaff: string;
  /** The waitlist's button and heading: "Waitlist". */
  waitlist: string;
  /** The add button, and the booking dialog's title for a new booking: "New appointment". */
  newAppointment: string;
  /** "Hide stats". */
  hideStats: string;
  /** "Show stats". */
  showStats: string;

  // Takings and search
  /** The takings chip's heading: "Booked today". */
  bookedToday: string;
  /** The takings chip's name: "Booked today: {total}". */
  bookedTodayTotal: string;
  /** "Nothing booked today." */
  nothingBookedToday: string;
  /** The search button and panel: "Find an appointment". */
  find: string;
  /** The search box's name and placeholder: "Customer, service or staff". */
  searchField: string;
  /** Names the list of results: "Matches". */
  matches: string;
  /** "No appointments match “{query}”." */
  noMatches: string;
  /** "Type a name to find a booking, past or upcoming." */
  searchHint: string;

  // Stats
  /** A stat's help button: "About {title}". */
  about: string;
  /** A stat's period when it has none: "Last 7 days". */
  lastSevenDays: string;
  /** After a stat's change: "vs last period". */
  versusLastPeriod: string;

  // Grid
  /** The time zone over the hours: "GMT{offset}", e.g. "GMT+1". A long offset goes on a line of its own. */
  timeZone: string;
  /** A closed day: "Closed". */
  closed: string;
  /** Under a column's heading: "1 appointment", "3 appointments". */
  appointments: (count: number) => string;
  /** Names a closed day's column: "{day}, closed". */
  closedDay: string;
  /** Names a person's column: "{name}, {day}". */
  staffColumn: string;
  /** Names a booking: "{customer}, {service}, {weekday} {time}, {status}". */
  bookingName: string;
  /** Names a booking whose service is unknown: "{customer}, {weekday} {time}, {status}". */
  bookingNameNoService: string;
  /** A full time range: "{start} – {end}", e.g. "10:00 AM – 10:45 AM". */
  timeRange: string;
  /** A booking's times in the grid: "{start}–{end}", e.g. "10:00–10:45". */
  shortTimeRange: string;
  /** "Unknown customer". */
  unknownCustomer: string;
  /** A booking's short name when the customer is unknown: "Unknown". */
  unknown: string;
  /** A day of the month grid, read by screen readers: "Thursday, December 10, today, 2 appointments". */
  monthDay: (day: string, count: number, today: boolean, closed: boolean) => string;
  /** Under a full day of the month grid: "+{count} more". */
  more: string;

  // The booking's card
  /** "Confirm". */
  confirm: string;
  /** "Check out". */
  checkOut: string;
  /** "Restore". */
  restore: string;
  /** "Mark no-show". */
  markNoShow: string;
  /** The card's heading when the service is unknown: "Appointment". */
  appointment: string;
  /** The edit button, and the booking dialog's title for an edit: "Edit appointment". */
  editAppointment: string;
  /** "Cancel appointment". */
  cancelAppointment: string;
  /** The card's and the dialog's close buttons: "Close". */
  close: string;
  /** Read before the customer's name: "Customer: ". */
  customerPrefix: string;
  /** Read before the notes: "Notes: ". */
  notesPrefix: string;
  /** Between the start and end times: "to". */
  to: string;
  /** Who it is with: "with {name}". */
  withStaff: string;
  /** A length of time: "45 min", "1 hr", "1 hr 30 min". */
  duration: (hours: number, minutes: number) => string;

  // The booking dialog
  /** "Book a customer in with someone on the team." */
  newDescription: string;
  /** The description when editing: "{customer} · {date}". */
  editDescription: string;
  /** The customer in `editDescription` when unknown: "Booking". */
  unnamedBooking: string;
  /** Closes a new booking: "Discard". */
  discard: string;
  /** Closes an edit: "Cancel". */
  cancel: string;
  /** "Book appointment". */
  bookAppointment: string;
  /** "Save changes". */
  saveChanges: string;
  /** "Customer". */
  customerField: string;
  /** "Choose a customer". */
  customerPlaceholder: string;
  /** "Choose a customer." */
  customerError: string;
  /** "Service". */
  serviceField: string;
  /** "Choose a service". */
  servicePlaceholder: string;
  /** "Choose a service." */
  serviceError: string;
  /** A service's length in its option: "{minutes} min". */
  serviceMinutes: string;
  /** The staff field: "With". */
  withField: string;
  /** "Day". */
  dayField: string;
  /** "Pick a day." */
  dayError: string;
  /** "Starts". */
  startsField: string;
  /** "Ends". */
  endsField: string;
  /** "End after the start." */
  endError: string;
  /** The double-booking warning: "{staff} already has {customer} at {time}. You can still book it." */
  clash: string;
  /** `staff` in the warning when unknown: "They". */
  they: string;
  /** `customer` in the warning when unknown: "someone". */
  someone: string;
  /** "Repeat weekly". */
  repeat: string;
  /** "Books the same time for the next four weeks." */
  repeatHint: string;
  /** "Notes". */
  notesField: string;
  /** "e.g. Prefers a quiet room". */
  notesPlaceholder: string;

  // Waitlist
  /** "Auto-fill". */
  autoFill: string;
  /** "Close waitlist". */
  closeWaitlist: string;
  /** How long someone has waited: "Waiting 25 min", "Waiting 3 h", "Waiting 2 d". */
  waited: (minutes: number) => string;
  /** The book button: "Book". */
  book: string;
  /** The book button's name: "Book {name}". */
  bookName: string;
  /** The remove button's name: "Remove {name} from the waitlist". */
  remove: string;
  /** `name` in the waitlist's words when the customer is unknown: "them". */
  them: string;
  /** "Nobody's waiting." */
  nobodyWaiting: string;

  // Announcements, in the bar at the bottom
  /** "Booked 4 weekly sessions". */
  bookedWeekly: (count: number) => string;
  /** "Appointment cancelled". */
  appointmentCancelled: string;
  /** "No free slot in the next two weeks". */
  noFreeSlot: string;
  /** "Nothing to fill: the waitlist is empty or the next two weeks are full". */
  nothingToFill: string;
  /** "Booked 2 from the waitlist". */
  bookedFromWaitlist: (count: number) => string;
  /** "Removed {name} from the waitlist". */
  removed: string;
  /** "Undo". */
  undo: string;
  /** "Dismiss". */
  dismiss: string;

  // The fields inside the booking dialog, which have words of their own
  /** Passed to each Select, e.g. its search box's words. */
  select?: Partial<SelectLabels>;
  /** Passed to the Day field and its calendar. */
  datePicker?: Partial<DatePickerLabels & CalendarLabels>;
  /** Passed to the Starts and Ends fields. */
  timePicker?: Partial<TimePickerLabels>;
}

const DEFAULT_LABELS: AppointmentCalendarLabels = {
  booked: "Booked",
  confirmed: "Confirmed",
  completed: "Completed",
  noShow: "No-show",
  cancelled: "Cancelled",
  view: "View",
  viewDay: "Day",
  viewWeek: "Week",
  viewMonth: "Month",
  viewStaff: "Staff",
  today: "Today",
  previousDay: "Previous day",
  previousWeek: "Previous week",
  previousMonth: "Previous month",
  nextDay: "Next day",
  nextWeek: "Next week",
  nextMonth: "Next month",
  weekOf: "Week of {date}",
  statusMenu: "Filter by status",
  statusFilter: "Status filter: {value}",
  allStatuses: "All statuses",
  someStatuses: (count) => `${count} statuses`,
  showAllStatuses: "Show all statuses",
  staffMenu: "Filter by staff",
  staffFilter: "Staff filter: {value}",
  allStaff: "All staff",
  someStaff: (count) => `${count} staff`,
  showAllStaff: "Show all staff",
  waitlist: "Waitlist",
  newAppointment: "New appointment",
  hideStats: "Hide stats",
  showStats: "Show stats",
  bookedToday: "Booked today",
  bookedTodayTotal: "Booked today: {total}",
  nothingBookedToday: "Nothing booked today.",
  find: "Find an appointment",
  searchField: "Customer, service or staff",
  matches: "Matches",
  noMatches: "No appointments match “{query}”.",
  searchHint: "Type a name to find a booking, past or upcoming.",
  about: "About {title}",
  lastSevenDays: "Last 7 days",
  versusLastPeriod: "vs last period",
  timeZone: "GMT{offset}",
  closed: "Closed",
  appointments: (count) => `${count} appointment${count === 1 ? "" : "s"}`,
  closedDay: "{day}, closed",
  staffColumn: "{name}, {day}",
  bookingName: "{customer}, {service}, {weekday} {time}, {status}",
  bookingNameNoService: "{customer}, {weekday} {time}, {status}",
  timeRange: "{start} – {end}",
  shortTimeRange: "{start}–{end}",
  unknownCustomer: "Unknown customer",
  unknown: "Unknown",
  monthDay: (day, count, today, closed) =>
    `${day}${today ? ", today" : ""}${closed ? ", closed" : count ? `, ${count} appointment${count === 1 ? "" : "s"}` : ", no appointments"}`,
  more: "+{count} more",
  confirm: "Confirm",
  checkOut: "Check out",
  restore: "Restore",
  markNoShow: "Mark no-show",
  appointment: "Appointment",
  editAppointment: "Edit appointment",
  cancelAppointment: "Cancel appointment",
  close: "Close",
  customerPrefix: "Customer: ",
  notesPrefix: "Notes: ",
  to: "to",
  withStaff: "with {name}",
  duration: (hours, minutes) => [hours ? `${hours} hr` : "", minutes ? `${minutes} min` : ""].filter(Boolean).join(" ") || "0 min",
  newDescription: "Book a customer in with someone on the team.",
  editDescription: "{customer} · {date}",
  unnamedBooking: "Booking",
  discard: "Discard",
  cancel: "Cancel",
  bookAppointment: "Book appointment",
  saveChanges: "Save changes",
  customerField: "Customer",
  customerPlaceholder: "Choose a customer",
  customerError: "Choose a customer.",
  serviceField: "Service",
  servicePlaceholder: "Choose a service",
  serviceError: "Choose a service.",
  serviceMinutes: "{minutes} min",
  withField: "With",
  dayField: "Day",
  dayError: "Pick a day.",
  startsField: "Starts",
  endsField: "Ends",
  endError: "End after the start.",
  clash: "{staff} already has {customer} at {time}. You can still book it.",
  they: "They",
  someone: "someone",
  repeat: "Repeat weekly",
  repeatHint: "Books the same time for the next four weeks.",
  notesField: "Notes",
  notesPlaceholder: "e.g. Prefers a quiet room",
  autoFill: "Auto-fill",
  closeWaitlist: "Close waitlist",
  waited: (m) => `Waiting ${m < 60 ? `${m} min` : m < 1440 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} d`}`,
  book: "Book",
  bookName: "Book {name}",
  remove: "Remove {name} from the waitlist",
  them: "them",
  nobodyWaiting: "Nobody's waiting.",
  bookedWeekly: (count) => `Booked ${count} weekly sessions`,
  appointmentCancelled: "Appointment cancelled",
  noFreeSlot: "No free slot in the next two weeks",
  nothingToFill: "Nothing to fill: the waitlist is empty or the next two weeks are full",
  bookedFromWaitlist: (count) => `Booked ${count} from the waitlist`,
  removed: "Removed {name} from the waitlist",
  undo: "Undo",
  dismiss: "Dismiss",
};

export interface AppointmentCalendarProps extends Omit<ComponentProps<"section">, "title" | "children" | "defaultValue"> {
  /** The people taking bookings, in column order. Each takes a data colour in turn. */
  staff: AppointmentCalendarStaff[];
  customers: AppointmentCalendarCustomer[];
  services: AppointmentCalendarService[];
  /** The bookings, when you control them. */
  appointments?: AppointmentCalendarAppointment[];
  /** The bookings to start with, when the calendar keeps them. */
  defaultAppointments?: AppointmentCalendarAppointment[];
  /** Called with the whole new list after a booking, an edit, a status change or a cancellation. */
  onAppointmentsChange?: (appointments: AppointmentCalendarAppointment[]) => void;
  /** Who is waiting, when you control it. Without a waitlist (controlled or default) the panel is left out. */
  waitlist?: AppointmentCalendarWaitlistEntry[];
  defaultWaitlist?: AppointmentCalendarWaitlistEntry[];
  onWaitlistChange?: (waitlist: AppointmentCalendarWaitlistEntry[]) => void;
  /** Day, week, month, or staff (a column per person for one day), when you control it. */
  view?: AppointmentCalendarView;
  /** The view to start in (default "week"). */
  defaultView?: AppointmentCalendarView;
  onViewChange?: (view: AppointmentCalendarView) => void;
  /** The day in focus, when you control it: the week and month views show the week and month around it. */
  date?: Date;
  /** The day to start on (default today). */
  defaultDate?: Date;
  onDateChange?: (date: Date) => void;
  /** Stat cards above the calendar, which can be folded away. */
  stats?: AppointmentCalendarStat[];
  /** Weekdays with no bookings, 0 for Sunday (default [0]). */
  closedDays?: number[];
  /** Opening hours for new bookings and the next free slot (default 8 and 20). */
  openHour?: number;
  closeHour?: number;
  /** The hour the time grid scrolls to (default 8). */
  startHour?: number;
  /** Pixels per hour in the time grid (default 64). */
  hourHeight?: number;
  /** ISO 4217 code for prices, e.g. "EUR" (default "USD"). */
  currency?: string;
  /** BCP 47 locale for weekdays, months, times and prices, e.g. "de-DE" (default "en-US"). Times use its clock. */
  locale?: string;
  /** The first day of the week, 0 for Sunday. Default: the given `locale`'s first day, or Monday without one. */
  weekStartsOn?: Weekday;
  /** The words it writes itself, e.g. `{ today: "Heute" }`. */
  labels?: Partial<AppointmentCalendarLabels>;
  /** Keys outside text fields: N new, T today, ← → page, / search, W waitlist. */
  shortcuts?: boolean;
  /** Pin "now", e.g. for tests and screenshots. Otherwise the real clock, read after mount and every 30 seconds. */
  now?: Date;
  /** The heading, e.g. "Appointments" (default). */
  title?: ReactNode;
  /** A muted line under the heading, e.g. "Northside studio". */
  description?: ReactNode;
  /** One control at the end of the header, e.g. an Export button. */
  action?: ReactNode;
  /** Heading level for the title; the stat cards, waitlist and cards are one level below (default 2). */
  headingLevel?: HeadingLevel;
  className?: string;
}

const STATUS: Record<AppointmentCalendarStatus, { label: "booked" | "confirmed" | "completed" | "noShow" | "cancelled"; tone: BadgeTone }> = {
  booked: { label: "booked", tone: "neutral" },
  confirmed: { label: "confirmed", tone: "accent" },
  completed: { label: "completed", tone: "success" },
  "no-show": { label: "noShow", tone: "danger" },
  cancelled: { label: "cancelled", tone: "neutral" },
};
const STATUS_ORDER: AppointmentCalendarStatus[] = ["booked", "confirmed", "completed", "no-show", "cancelled"];
const GUTTER = 56;
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel";
/** What the parts below need to write dates and words: the labels, the locale and its clock. */
interface Words {
  t: AppointmentCalendarLabels;
  locale: string;
  cycle: ClockCycle;
}
const fmt = (w: Words, d: Date, options: Intl.DateTimeFormatOptions) => formatDate(d, w.locale, options);
const clock = (w: Words, d: Date) => formatClock(d, w.locale, w.cycle);
const longDay = (w: Words, d: Date) => fmt(w, d, { weekday: "long", month: "long", day: "numeric" });
/** "10:00 AM – 10:45 AM". */
const timeRange = (w: Words, start: Date, end: Date) => fillLabel(w.t.timeRange, { start: clock(w, start), end: clock(w, end) });
const statusText = (w: Words, status: AppointmentCalendarStatus) => w.t[STATUS[status].label];
const duration = (w: Words, start: Date, end: Date) => {
  const m = Math.max(0, Math.round((+end - +start) / 60_000));
  return w.t.duration(Math.floor(m / 60), m % 60);
};
const hhmm = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
const fromHHMM = (value: string) => {
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
};
const at = (day: Date, minutes: number) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minutes);
const firstName = (name: string) => name.trim().split(/\s+/)[0];
/** A staff member's colour: the data colours in turn, as a solid and a wash mixed toward the panel. */
const swatch = (index: number) => {
  const n = (Math.max(0, index) % 5) + 1;
  return { "--staff": `var(--kiln-viz-${n})`, "--staff-wash": `color-mix(in oklab, var(--kiln-viz-${n}) 18%, var(--kiln-panel))` } as CSSProperties;
};
const live = (a: AppointmentCalendarAppointment) => a.status !== "cancelled";
let created = 0;
const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(created++).toString(36)}`;

interface Selected {
  id: string;
  anchor: HTMLElement;
}
/** What the booking dialog edits: a new booking (from a slot, the button or the waitlist) or an existing one. */
interface Form {
  key: number;
  open: boolean;
  id?: string;
  customer: string;
  service: string;
  staff: string;
  start: Date;
  end: Date;
  notes: string;
  fromWaitlist?: string;
}
interface Undo {
  key: number;
  message: string;
  undo?: () => void;
}

export function AppointmentCalendar({
  staff,
  customers,
  services,
  appointments: appointmentsProp,
  defaultAppointments,
  onAppointmentsChange,
  waitlist: waitlistProp,
  defaultWaitlist,
  onWaitlistChange,
  view: viewProp,
  defaultView = "week",
  onViewChange,
  date: dateProp,
  defaultDate,
  onDateChange,
  stats,
  closedDays = [0],
  openHour = 8,
  closeHour = 20,
  startHour = 8,
  hourHeight = 64,
  currency = "USD",
  locale: localeProp,
  weekStartsOn: weekStartsOnProp,
  labels: labelsProp,
  shortcuts = false,
  now: nowProp,
  title = "Appointments",
  description,
  action,
  headingLevel = 2,
  className = "",
  ref,
  ...rest
}: AppointmentCalendarProps) {
  const Heading = `h${headingLevel}` as const;
  const Sub = `h${Math.min(headingLevel + 1, 6)}` as "h3" | "h4" | "h5";
  const id = useId();
  const t = { ...DEFAULT_LABELS, ...labelsProp };
  const locale = localeProp ?? "en-US";
  const cycle = localeHourCycle(locale);
  const w: Words = { t, locale, cycle };
  // Weeks start on Monday, as they always have here, unless a locale is given: then on its own first day.
  const weekStartsOn: Weekday = weekStartsOnProp ?? (localeProp ? weekStartOf(localeProp) : 1);
  const now = useNow(nowProp);
  const [appointments, setAppointments] = useControllableState(appointmentsProp, () => defaultAppointments ?? [], onAppointmentsChange);
  const hasWaitlist = waitlistProp !== undefined || defaultWaitlist !== undefined;
  const [waitlist, setWaitlist] = useControllableState(waitlistProp, () => defaultWaitlist ?? [], onWaitlistChange);
  const [view, setViewState] = useControllableState(viewProp, defaultView, onViewChange);
  // Until the clock is read after mount the first render uses defaultDate or a fixed day, so server and client match.
  const [date, setDateState] = useControllableState(dateProp, () => startOfDay(defaultDate ?? nowProp ?? new Date(2026, 0, 5)), onDateChange);
  const followsClock = useRef(!dateProp && !defaultDate && !nowProp);
  useEffect(() => {
    if (followsClock.current && now) {
      followsClock.current = false;
      setDateState(startOfDay(now));
    }
  }, [now, setDateState]);

  const [statuses, setStatuses] = useState<AppointmentCalendarStatus[]>([]);
  const [people, setPeople] = useState<string[]>([]);
  const [statsOpen, setStatsOpen] = useState(true);
  const [selected, setSelected] = useState<Selected | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [panel, setPanel] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [undo, setUndo] = useState<Undo | null>(null);
  const pendingOpen = useRef<string | null>(null);
  const root = useRef<HTMLElement>(null);
  const rootRefs = useMergedRefs(root, ref);
  const scroller = useRef<HTMLDivElement>(null);
  const waitlistButton = useRef<HTMLButtonElement>(null);
  const formKey = useRef(0);
  const undoKey = useRef(0);

  const staffIndex = useMemo(() => new Map(staff.map((s, i) => [s.id, i])), [staff]);
  const staffById = useMemo(() => new Map(staff.map((s) => [s.id, s])), [staff]);
  const customerById = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);
  const serviceById = useMemo(() => new Map(services.map((s) => [s.id, s])), [services]);
  const money = (n: number) => sameSpaces(n.toLocaleString(locale, { style: "currency", currency, maximumFractionDigits: n % 1 ? 2 : 0 }));

  const setDate = (d: Date) => {
    followsClock.current = false;
    setDateState(startOfDay(d));
  };
  const setView = (v: AppointmentCalendarView) => {
    setSelected(null);
    setViewState(v);
  };
  const say = (message: string, undoFn?: () => void) => setUndo({ key: ++undoKey.current, message, undo: undoFn });
  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), 6000);
    return () => clearTimeout(timer);
  }, [undo]);

  const visible = appointments.filter((a) => (!statuses.length || statuses.includes(a.status)) && (!people.length || people.includes(a.staff)));
  const shownStaff = staff.filter((s) => !people.length || people.includes(s.id));
  const weekStart = startOfWeekOn(date, weekStartsOn);
  const days = view === "week" ? Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)) : [date];
  const isClosed = (d: Date) => closedDays.includes(d.getDay());
  const busyFor = (list: AppointmentCalendarAppointment[]) => (who: string) => list.filter((a) => a.staff === who && live(a));

  /* Actions --------------------------------------------------------------------------------------- */

  const page = (dir: -1 | 1) => {
    setSelected(null);
    if (view === "month") {
      const y = date.getFullYear();
      const m = date.getMonth() + dir;
      setDate(new Date(y, m, Math.min(date.getDate(), new Date(y, m + 1, 0).getDate())));
    } else setDate(addDays(date, view === "week" ? dir * 7 : dir));
  };
  const goToday = () => {
    if (!now) return;
    setSelected(null);
    setDate(now);
  };
  // Opens an appointment's card, moving the calendar to its day first when it is out of view.
  const openAppointment = (a: AppointmentCalendarAppointment) => {
    // A filter that hides the booking would leave the card nothing to point at, so it lets go.
    if (statuses.length && !statuses.includes(a.status)) setStatuses([]);
    if (people.length && !people.includes(a.staff)) setPeople([]);
    const inView = view === "month" ? a.start.getMonth() === date.getMonth() && a.start.getFullYear() === date.getFullYear() : days.some((d) => sameDay(d, a.start));
    if (!inView || view === "month") {
      if (view === "month") setView("day");
      setDate(a.start);
    }
    pendingOpen.current = a.id;
  };
  useEffect(() => {
    const target = pendingOpen.current;
    if (!target) return;
    const frame = requestAnimationFrame(() => {
      const el = root.current?.querySelector<HTMLElement>(`[data-appointment="${CSS.escape(target)}"]`);
      pendingOpen.current = null;
      if (!el) return;
      el.scrollIntoView({ block: "nearest", inline: "nearest" });
      setSelected({ id: target, anchor: el });
    });
    return () => cancelAnimationFrame(frame);
  });

  const openForm = (init: Omit<Form, "key" | "open">) => {
    setSelected(null);
    setForm({ ...init, key: ++formKey.current, open: true });
  };
  const draftAt = (start: Date, minutes = 60, prefill: Partial<Form> = {}) =>
    openForm({ customer: "", service: "", staff: prefill.staff ?? shownStaff[0]?.id ?? staff[0]?.id ?? "", notes: "", ...prefill, start, end: new Date(+start + minutes * 60_000) });
  const addAppointment = () => {
    const from = now && +date <= +now ? now : at(date, openHour * 60);
    const slot = workNextFree({ minutes: 60, from, resources: shownStaff.map((s) => s.id), busy: busyFor(appointments), openHour, closeHour, closedDays });
    if (slot) draftAt(slot.start, 60, { staff: slot.resource });
    else draftAt(at(date, openHour * 60));
  };
  const save = (f: Form, repeatWeeks: number) => {
    const patch = { customer: f.customer, service: f.service, staff: f.staff, start: f.start, end: f.end, notes: f.notes.trim() || undefined };
    let next: AppointmentCalendarAppointment[];
    let savedId: string;
    if (f.id) {
      savedId = f.id;
      next = appointments.map((a) => (a.id === f.id ? { ...a, ...patch } : a));
    } else {
      savedId = newId("apt");
      const first: AppointmentCalendarAppointment = { id: savedId, status: "booked", ...patch };
      const copies = Array.from({ length: Math.max(0, repeatWeeks - 1) }, (_, i) => ({
        ...first,
        id: `${savedId}-r${i + 1}`,
        start: addDays(first.start, 7 * (i + 1)),
        end: addDays(first.end, 7 * (i + 1)),
      })).map((c) => ({ ...c, start: at(c.start, minutesOf(first.start)), end: at(c.end, minutesOf(first.end)) }));
      next = [...appointments, first, ...copies];
      if (copies.length) say(t.bookedWeekly(copies.length + 1));
    }
    setAppointments(next);
    if (f.fromWaitlist) setWaitlist(waitlist.filter((w) => w.id !== f.fromWaitlist));
    setForm((was) => (was ? { ...was, open: false } : was));
    if (view === "month" || !days.some((d) => sameDay(d, f.start))) {
      if (view === "month") setView("day");
      setDate(f.start);
    }
    if (f.id) pendingOpen.current = savedId;
  };
  const setStatus = (apptId: string, status: AppointmentCalendarStatus) => setAppointments(appointments.map((a) => (a.id === apptId ? { ...a, status } : a)));
  const cancel = (apptId: string) => {
    const before = appointments;
    setAppointments(appointments.map((a) => (a.id === apptId ? { ...a, status: "cancelled" as const } : a)));
    setSelected(null);
    say(t.appointmentCancelled, () => setAppointments(before));
  };
  const bookFromWaitlist = (w: AppointmentCalendarWaitlistEntry) => {
    const minutes = serviceById.get(w.service)?.minutes ?? 60;
    const slot = workNextFree({ minutes, from: now ?? at(date, openHour * 60), resources: w.staff ? [w.staff] : staff.map((s) => s.id), busy: busyFor(appointments), openHour, closeHour, closedDays });
    if (!slot) return say(t.noFreeSlot);
    draftAt(slot.start, minutes, { customer: w.customer, service: w.service, staff: slot.resource, fromWaitlist: w.id });
  };
  // Books everyone it can into their first free slot, in the order they joined; one Undo puts it all back.
  const autoFill = () => {
    const before = { appointments, waitlist };
    let list = appointments;
    const booked: string[] = [];
    for (const w of [...waitlist].sort((a, b) => +a.since - +b.since)) {
      const minutes = serviceById.get(w.service)?.minutes ?? 60;
      const slot = workNextFree({ minutes, from: now ?? at(date, openHour * 60), resources: w.staff ? [w.staff] : staff.map((s) => s.id), busy: busyFor(list), openHour, closeHour, closedDays });
      if (!slot) continue;
      list = [...list, { id: newId("auto"), customer: w.customer, service: w.service, staff: slot.resource, start: slot.start, end: slot.end, status: "booked" }];
      booked.push(w.id);
    }
    if (!booked.length) return say(t.nothingToFill);
    setAppointments(list);
    setWaitlist(waitlist.filter((w) => !booked.includes(w.id)));
    say(t.bookedFromWaitlist(booked.length), () => {
      setAppointments(before.appointments);
      setWaitlist(before.waitlist);
    });
  };

  // Shortcuts, outside text fields, menus and dialogs: N new, T today, arrows page, / search, W waitlist.
  const latest = useRef({ addAppointment, goToday, page, panel, hasWaitlist });
  latest.current = { addAppointment, goToday, page, panel, hasWaitlist };
  useEffect(() => {
    if (!shortcuts) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || !el || el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) || el.closest('[role="dialog"],[role="menu"],[role="listbox"],[role="grid"],dialog')) return;
      const l = latest.current;
      const act: Record<string, () => void> = {
        n: l.addAppointment,
        t: l.goToday,
        ArrowLeft: () => l.page(-1),
        ArrowRight: () => l.page(1),
        "/": () => setSearchOpen(true),
        ...(l.hasWaitlist ? { w: () => setPanel(!l.panel) } : {}),
      };
      const key = logicalKey(e.key, isRtl(root.current));
      const run = act[key] ?? act[key.toLowerCase()];
      if (!run) return;
      e.preventDefault();
      run();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shortcuts]);

  // The time grid opens at the start of the working day, and sideways at today when the week is wider than the block.
  useLayoutEffect(() => {
    if (scroller.current) scroller.current.scrollTop = Math.max(0, startHour * hourHeight - 16);
  }, [view, startHour, hourHeight]);
  const todayKey = now ? dayKey(now) : "";
  useLayoutEffect(() => {
    const el = scroller.current;
    const today = el?.querySelector<HTMLElement>('[aria-current="date"]');
    if (!el || !today) return;
    if (today.offsetLeft + today.offsetWidth > el.scrollLeft + el.clientWidth || today.offsetLeft < el.scrollLeft + GUTTER) el.scrollLeft = Math.max(0, today.offsetLeft - GUTTER);
  }, [view, +date, todayKey]);

  /* Derived --------------------------------------------------------------------------------------- */

  const todays = now ? appointments.filter((a) => sameDay(a.start, now) && a.status !== "cancelled" && a.status !== "no-show") : [];
  const priced = services.some((s) => s.price !== undefined);
  const revenue = todays.reduce((n, a) => n + (serviceById.get(a.service)?.price ?? 0), 0);
  const labelDay = view === "week" ? weekStart : date;
  const periodName =
    view === "month"
      ? fmt(w, date, { month: "long", year: "numeric" })
      : view === "week"
        ? fillLabel(t.weekOf, { date: fmt(w, weekStart, { month: "long", day: "numeric", year: "numeric" }) })
        : longDay(w, date);
  const selectedAppt = selected ? appointments.find((a) => a.id === selected.id) : undefined;
  const statusLabel = statuses.length ? (statuses.length === 1 ? statusText(w, statuses[0]) : t.someStatuses(statuses.length)) : t.allStatuses;
  const staffLabel = people.length ? (people.length === 1 ? firstName(staffById.get(people[0])?.name ?? "") : t.someStaff(people.length)) : t.allStaff;
  const statusItems: DropdownMenuEntry[] = [
    ...STATUS_ORDER.map((s) => ({
      type: "checkbox" as const,
      id: s,
      label: statusText(w, s),
      checked: statuses.includes(s),
      onCheckedChange: (on: boolean) => setStatuses((was) => (on ? [...was, s] : was.filter((x) => x !== s))),
    })),
    ...(statuses.length ? [{ type: "separator" as const }, { id: "clear", label: t.showAllStatuses, onSelect: () => setStatuses([]) }] : []),
  ];
  const staffItems: DropdownMenuEntry[] = [
    ...staff.map((s, i) => ({
      type: "checkbox" as const,
      id: s.id,
      label: s.name,
      icon: <span aria-hidden style={swatch(i)} className="size-2.5 rounded-full bg-[var(--staff)]" />,
      checked: people.includes(s.id),
      onCheckedChange: (on: boolean) => setPeople((was) => (on ? [...was, s.id] : was.filter((x) => x !== s.id))),
    })),
    ...(people.length ? [{ type: "separator" as const }, { id: "clear", label: t.showAllStaff, onSelect: () => setPeople([]) }] : []),
  ];
  const ctx: GridCtx = {
    w,
    now,
    hourHeight,
    selected: selected?.id ?? null,
    staffById,
    staffIndex,
    customerById,
    serviceById,
    isClosed,
    onOpen: (a, anchor) => setSelected(selected?.id === a.id ? null : { id: a.id, anchor }),
    onSlot: (day, minutes, staffId) => draftAt(at(day, minutes), 60, staffId ? { staff: staffId } : {}),
  };

  return (
    <section ref={rootRefs} aria-labelledby={`${id}-title`} className={`@container relative flex h-full min-h-[600px] min-w-0 flex-col overflow-hidden rounded-panel bg-panel kiln-glass-panel text-ink shadow-resting ${className}`} {...rest}>
      {/* Header ------------------------------------------------------------------------------------ */}
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 pt-4 @2xl:px-6">
        <div className="min-w-0 flex-1">
          <Heading id={`${id}-title`} className="truncate text-heading font-semibold leading-8 tracking-[-0.02em] text-ink">
            {title}
          </Heading>
          {description ? <p className="truncate text-body leading-5 text-ink-muted">{description}</p> : null}
        </div>
        {priced && now ? <RevenueChip w={w} total={revenue} items={todays} serviceById={serviceById} money={money} /> : null}
        {action}
      </header>

      {/* Toolbar ----------------------------------------------------------------------------------- */}
      <div className="flex flex-wrap items-center gap-2 px-4 pb-1 pt-4 @2xl:px-6">
        <Button variant="secondary" size="sm" aria-disabled={!now || sameDay(date, now) || undefined} onClick={goToday}>
          {t.today}
        </Button>
        <span className="flex items-center gap-1">
          <IconButton aria-label={view === "month" ? t.previousMonth : view === "week" ? t.previousWeek : t.previousDay} variant="ghost" size="sm" onClick={() => page(-1)}>
            <ChevronLeft strokeWidth={1.75} className="rtl:-scale-x-100" />
          </IconButton>
          <IconButton aria-label={view === "month" ? t.nextMonth : view === "week" ? t.nextWeek : t.nextDay} variant="ghost" size="sm" onClick={() => page(1)}>
            <ChevronRight strokeWidth={1.75} className="rtl:-scale-x-100" />
          </IconButton>
        </span>
        <p className="me-1 text-body-lg leading-5 tabular-nums">
          <span className="font-semibold text-ink">{fmt(w, labelDay, view === "day" || view === "staff" ? { weekday: "short", month: "short", day: "numeric" } : { month: "short" })}</span>{" "}
          <span className="text-ink-muted">{fmt(w, labelDay, { year: "numeric" })}</span>
        </p>
        <p role="status" className="sr-only">
          {periodName}
        </p>
        <div className="order-last flex basis-full flex-wrap items-center gap-2 @4xl:order-none @4xl:basis-auto">
          <SegmentedControl
            size="sm"
            aria-label={t.view}
            options={[
              { value: "day", label: t.viewDay },
              { value: "week", label: t.viewWeek },
              { value: "month", label: t.viewMonth },
              { value: "staff", label: t.viewStaff },
            ]}
            value={view}
            onValueChange={(v) => setView(v as AppointmentCalendarView)}
          />
          <DropdownMenu
            width={220}
            items={statusItems}
            aria-label={t.statusMenu}
            trigger={
              <Button variant="outline" size="sm" leadingIcon={<CircleCheck />} aria-label={fillLabel(t.statusFilter, { value: statusLabel })}>
                {statusLabel}
              </Button>
            }
          />
          <DropdownMenu
            width={232}
            items={staffItems}
            aria-label={t.staffMenu}
            trigger={
              <Button variant="outline" size="sm" leadingIcon={<UserRound />} aria-label={fillLabel(t.staffFilter, { value: staffLabel })}>
                {staffLabel}
              </Button>
            }
          />
        </div>
        <div className="ms-auto flex items-center gap-2">
          <SearchPopover
            w={w}
            open={searchOpen}
            onOpenChange={setSearchOpen}
            appointments={appointments}
            customerById={customerById}
            serviceById={serviceById}
            staffById={staffById}
            now={now}
            onPick={(a) => {
              setSearchOpen(false);
              openAppointment(a);
            }}
          />
          {hasWaitlist ? (
            <Button
              ref={waitlistButton}
              variant={panel ? "secondary" : "outline"}
              size="sm"
              leadingIcon={<Users />}
              aria-expanded={panel}
              aria-controls={`${id}-waitlist`}
              onClick={() => setPanel(!panel)}
            >
              <span className="sr-only @md:not-sr-only">{t.waitlist}</span>{" "}
              <span className="tabular-nums">{formatNumber(waitlist.length, locale)}</span>
            </Button>
          ) : null}
          <Button size="sm" leadingIcon={<Plus />} aria-haspopup="dialog" shortcut={shortcuts ? ["N"] : undefined} onClick={addAppointment}>
            <span className="sr-only @md:not-sr-only">{t.newAppointment}</span>
          </Button>
          {stats?.length ? (
            <Tooltip content={statsOpen ? t.hideStats : t.showStats}>
              <IconButton aria-label={statsOpen ? t.hideStats : t.showStats} aria-expanded={statsOpen} aria-controls={`${id}-stats`} variant="soft" size="sm" onClick={() => setStatsOpen(!statsOpen)}>
                <ChevronUp strokeWidth={1.75} className={`transition-transform duration-200 motion-reduce:transition-none ${statsOpen ? "" : "rotate-180"}`} />
              </IconButton>
            </Tooltip>
          ) : null}
        </div>
      </div>

      {/* Stats ------------------------------------------------------------------------------------- */}
      {stats?.length ? (
        <div id={`${id}-stats`} className={`grid shrink-0 transition-[grid-template-rows] duration-300 ease-glide motion-reduce:transition-none ${statsOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
          <div className="overflow-hidden" inert={!statsOpen}>
            <ul className="flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-4 pt-3 [scrollbar-width:none] @2xl:scroll-px-6 @2xl:px-6 @4xl:grid @4xl:grid-cols-4 @4xl:overflow-visible">
              {stats.map((s) => (
                <StatCard key={s.title} w={w} stat={s} Sub={Sub} />
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      {/* Calendar ---------------------------------------------------------------------------------- */}
      <div className="relative flex min-h-0 flex-1 border-t border-line-soft">
        {view === "month" ? (
          <MonthGrid
            date={date}
            weekStartsOn={weekStartsOn}
            ctx={ctx}
            appointments={visible.filter(live)}
            onMove={setDate}
            onOpenDay={(d) => {
              setDate(d);
              setView("day");
            }}
          />
        ) : (
          <div ref={scroller} className="relative min-h-0 min-w-0 flex-1 overflow-auto [scrollbar-width:thin]">
            <TimeGrid
              ctx={ctx}
              columns={
                view === "staff"
                  ? shownStaff.map((s) => ({ key: s.id, day: date, staffId: s.id, items: visible.filter((a) => a.staff === s.id && sameDay(a.start, date)) }))
                  : days.map((d) => ({ key: dayKey(d), day: d, items: visible.filter((a) => sameDay(a.start, d)) }))
              }
              minColumn={view === "week" ? 152 : view === "staff" ? 168 : 280}
            />
          </div>
        )}

        {hasWaitlist && panel ? (
          <WaitlistPanel
            w={w}
            id={`${id}-waitlist`}
            Sub={Sub}
            entries={waitlist}
            now={now}
            customerById={customerById}
            serviceById={serviceById}
            staffById={staffById}
            onBook={bookFromWaitlist}
            onRemove={(w) => {
              const before = waitlist;
              setWaitlist(waitlist.filter((x) => x.id !== w.id));
              say(fillLabel(t.removed, { name: firstName(customerById.get(w.customer)?.name ?? t.them) }), () => setWaitlist(before));
            }}
            onFill={autoFill}
            onClose={() => {
              setPanel(false);
              waitlistButton.current?.focus();
            }}
          />
        ) : null}
      </div>

      {/* Undo bar ---------------------------------------------------------------------------------- */}
      <div className="pointer-events-none absolute inset-x-0 bottom-5 z-30 flex justify-center px-4">
        <div role="status" aria-live="polite" className={undo ? "pointer-events-auto flex max-w-full items-center gap-3 rounded-control bg-contrast px-3.5 py-2 text-label text-on-contrast shadow-floating" : "sr-only"}>
          {undo ? (
            <>
              <span className="min-w-0 truncate">{undo.message}</span>
              {undo.undo ? (
                <button
                  type="button"
                  onClick={() => {
                    undo.undo?.();
                    setUndo(null);
                  }}
                  className="flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-mini px-1.5 font-medium text-on-contrast underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-contrast"
                >
                  <Undo2 aria-hidden size={14} strokeWidth={2} />
                  {t.undo}
                </button>
              ) : null}
              <button
                type="button"
                aria-label={t.dismiss}
                onClick={() => setUndo(null)}
                className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-mini text-on-contrast outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-contrast"
              >
                <X aria-hidden size={14} strokeWidth={2} />
              </button>
            </>
          ) : null}
        </div>
      </div>

      {selected && selectedAppt ? (
        <AppointmentCard
          w={w}
          key={selected.id}
          appt={selectedAppt}
          anchor={selected.anchor}
          Sub={Sub}
          now={now}
          staffIndex={staffIndex}
          staffById={staffById}
          customerById={customerById}
          serviceById={serviceById}
          money={money}
          onClose={() => setSelected(null)}
          onEdit={() =>
            openForm({ id: selectedAppt.id, customer: selectedAppt.customer, service: selectedAppt.service, staff: selectedAppt.staff, start: selectedAppt.start, end: selectedAppt.end, notes: selectedAppt.notes ?? "" })
          }
          onCancel={() => cancel(selectedAppt.id)}
          onStatus={(s) => setStatus(selectedAppt.id, s)}
        />
      ) : null}

      {form ? (
        <BookingDialog
          w={w}
          weekStartsOn={weekStartsOn}
          key={form.key}
          form={form}
          onOpenChange={(open) => setForm((was) => (was ? { ...was, open } : was))}
          staff={staff}
          customers={customers}
          services={services}
          appointments={appointments}
          customerById={customerById}
          staffById={staffById}
          closedDays={closedDays}
          openHour={openHour}
          closeHour={closeHour}
          money={money}
          onSave={save}
        />
      ) : null}
    </section>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Header parts                                                                                   */
/* ---------------------------------------------------------------------------------------------- */

function RevenueChip({ w, total, items, serviceById, money }: { w: Words; total: number; items: AppointmentCalendarAppointment[]; serviceById: Map<string, AppointmentCalendarService>; money: (n: number) => string }) {
  const rows = new Map<string, { name: string; count: number; sum: number }>();
  for (const a of items) {
    const s = serviceById.get(a.service);
    if (!s) continue;
    const row = rows.get(s.id) ?? { name: s.name, count: 0, sum: 0 };
    row.count++;
    row.sum += s.price ?? 0;
    rows.set(s.id, row);
  }
  return (
    <Popover
      align="end"
      width={272}
      aria-label={w.t.bookedToday}
      trigger={
        <Button variant="secondary" size="sm" leadingIcon={<Receipt />} trailingIcon={<ChevronRight className="rtl:-scale-x-100" />} aria-label={fillLabel(w.t.bookedTodayTotal, { total: money(total) })} className="tabular-nums">
          {money(total)}
        </Button>
      }
    >
      <p className="text-caption font-medium text-ink-muted">{w.t.bookedToday}</p>
      <p className="mt-0.5 text-title font-semibold tabular-nums text-ink">{money(total)}</p>
      <ul className="mt-2.5 flex flex-col gap-1.5 border-t border-line-soft pt-2.5">
        {[...rows.values()].map((r) => (
          <li key={r.name} className="flex items-center gap-2 text-label">
            <span className="flex-1 truncate text-ink">{r.name}</span>
            <span className="text-ink-muted tabular-nums">×{formatNumber(r.count, w.locale)}</span>
            <span className="w-16 text-end tabular-nums text-ink">{money(r.sum)}</span>
          </li>
        ))}
        {!rows.size ? <li className="text-label text-ink-muted">{w.t.nothingBookedToday}</li> : null}
      </ul>
    </Popover>
  );
}

function SearchPopover({
  w,
  open,
  onOpenChange,
  appointments,
  customerById,
  serviceById,
  staffById,
  now,
  onPick,
}: {
  w: Words;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appointments: AppointmentCalendarAppointment[];
  customerById: Map<string, AppointmentCalendarCustomer>;
  serviceById: Map<string, AppointmentCalendarService>;
  staffById: Map<string, AppointmentCalendarStaff>;
  now: Date | null;
  onPick: (a: AppointmentCalendarAppointment) => void;
}) {
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const q = query.trim().toLowerCase();
  const pivot = now ? +now : 0;
  const results = q
    ? appointments
        .filter((a) => `${customerById.get(a.customer)?.name ?? ""} ${serviceById.get(a.service)?.name ?? ""} ${staffById.get(a.staff)?.name ?? ""}`.toLowerCase().includes(q))
        .sort((a, b) => Math.abs(+a.start - pivot) - Math.abs(+b.start - pivot))
        .slice(0, 8)
    : [];
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (!next) setQuery("");
        onOpenChange(next);
      }}
      align="end"
      width={320}
      padding="sm"
      aria-label={w.t.find}
      initialFocus={input}
      trigger={
        <IconButton aria-label={w.t.find} variant="ghost" size="sm">
          <Search strokeWidth={1.75} />
        </IconButton>
      }
    >
      <div className="p-1.5">
        <Input ref={input} size="sm" type="search" aria-label={w.t.searchField} placeholder={w.t.searchField} leadingIcon={<Search />} value={query} onValueChange={setQuery} />
      </div>
      {q ? (
        results.length ? (
          <ul aria-label={w.t.matches} className="flex max-h-72 flex-col overflow-y-auto px-1 pb-1">
            {results.map((a) => (
              <li key={a.id}>
                <button type="button" onClick={() => onPick(a)} className={`flex w-full cursor-pointer flex-col rounded-control-sm px-2.5 py-1.5 text-start hover:bg-tint ${focusRing} focus-visible:ring-offset-float`}>
                  <span className="truncate text-label font-medium text-ink">
                    {customerById.get(a.customer)?.name ?? w.t.unknownCustomer}
                    {a.status === "cancelled" ? <span className="font-normal text-ink-muted"> · {w.t.cancelled}</span> : null}
                  </span>
                  <span className="truncate text-caption text-ink-muted">
                    {serviceById.get(a.service)?.name} · {fmt(w, a.start, { weekday: "short", month: "short", day: "numeric", hour: w.cycle === 12 ? "numeric" : "2-digit", minute: "2-digit", hourCycle: w.cycle === 12 ? "h12" : "h23" })}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-3 pb-3 pt-1 text-label text-ink-muted">{fillLabel(w.t.noMatches, { query: query.trim() })}</p>
        )
      ) : (
        <p className="px-3 pb-3 pt-1 text-caption text-ink-muted">{w.t.searchHint}</p>
      )}
    </Popover>
  );
}

function StatCard({ w, stat: s, Sub }: { w: Words; stat: AppointmentCalendarStat; Sub: "h3" | "h4" | "h5" }) {
  const change = s.change ?? 0;
  const good = change === 0 ? null : change > 0 === (s.goodWhenUp ?? true);
  return (
    <li className="w-[240px] shrink-0 snap-start rounded-nested bg-inset px-4 pb-3 pt-3 @4xl:w-auto">
      <div className="flex items-center gap-1">
        <Sub className="text-label font-semibold leading-4 text-ink">{s.title}</Sub>
        {s.hint ? (
          <Tooltip content={s.hint}>
            <button type="button" aria-label={fillLabel(w.t.about, { title: s.title })} className={`grid size-7 cursor-help place-items-center rounded-full text-ink-muted hover:text-ink ${focusRing} focus-visible:ring-offset-inset -my-1.5`}>
              <Info aria-hidden size={14} strokeWidth={1.75} />
            </button>
          </Tooltip>
        ) : null}
      </div>
      <p className="text-caption leading-4 text-ink-muted">{s.period ?? w.t.lastSevenDays}</p>
      <div className="mt-4 flex items-end gap-2">
        <p className="text-heading font-semibold leading-7 tracking-[-0.02em] text-ink tabular-nums">
          {s.value}
          {s.unit ? <span className={`text-title-sm font-semibold ${s.unit === "%" ? "" : "ms-1"}`}>{s.unit}</span> : null}
        </p>
        {s.change !== undefined ? (
          <span className="mb-1 ms-auto flex items-center gap-2 whitespace-nowrap text-caption text-ink-muted">
            <span dir="ltr" className={`rounded-mini px-1.5 py-0.5 font-semibold leading-4 tabular-nums ${good === false ? "bg-critical-wash text-critical-ink" : good ? "bg-positive-wash text-positive-ink" : "bg-panel text-ink-muted"}`}>
              {change > 0 ? "+" : change < 0 ? "−" : ""}
              {formatNumber(Math.abs(change), w.locale)}%
            </span>
            <span>{w.t.versusLastPeriod}</span>
          </span>
        ) : null}
      </div>
    </li>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Time grid                                                                                      */
/* ---------------------------------------------------------------------------------------------- */

interface GridCtx {
  w: Words;
  now: Date | null;
  hourHeight: number;
  selected: string | null;
  staffById: Map<string, AppointmentCalendarStaff>;
  staffIndex: Map<string, number>;
  customerById: Map<string, AppointmentCalendarCustomer>;
  serviceById: Map<string, AppointmentCalendarService>;
  isClosed: (d: Date) => boolean;
  onOpen: (a: AppointmentCalendarAppointment, anchor: HTMLElement) => void;
  onSlot: (day: Date, minutes: number, staffId?: string) => void;
}
interface Column {
  key: string;
  day: Date;
  staffId?: string;
  items: AppointmentCalendarAppointment[];
}

const noSubscribe = () => () => {};

/** The viewer's offset from GMT, e.g. "+1" or "+5:30". */
function zoneOffset(now: Date) {
  const m = -now.getTimezoneOffset();
  return `${m >= 0 ? "+" : "−"}${Math.floor(Math.abs(m) / 60)}${m % 60 ? `:${String(Math.abs(m) % 60).padStart(2, "0")}` : ""}`;
}

/** `zoneOffset`, or null on a server and in the first render in the browser: a server doesn't know the viewer's zone. */
function useZoneOffset(now: Date | null) {
  return useSyncExternalStore(noSubscribe, () => (now ? zoneOffset(now) : null), () => null);
}

function TimeGrid({ ctx, columns, minColumn }: { ctx: GridCtx; columns: Column[]; minColumn: number }) {
  const { hourHeight: H, now, w } = ctx;
  const showNow = now ? columns.some((c) => sameDay(c.day, now)) : false;
  const zone = useZoneOffset(now);
  // The words around the offset ("GMT" before it in English).
  return (
    <div style={{ minWidth: GUTTER + columns.length * minColumn }}>
      <div className="kiln-glass-bar sticky top-0 z-20 flex h-[52px] border-b border-line-soft bg-panel">
        <div className="sticky start-0 z-10 flex shrink-0 items-center justify-end bg-sheet pe-2 text-caption leading-4 text-ink-muted tabular-nums" style={{ width: GUTTER }}>
          {/* Long offsets ("+5:30") go on a second line so they fit the gutter. */}
          {zone && zone.length > 2 ? (
            <span className="text-end leading-4">
              {fillNodes(w.t.timeZone, {
                offset: (
                  <>
                    <br />
                    <bdi dir="ltr">{zone}</bdi>
                  </>
                ),
              })}
            </span>
          ) : (
            zone && fillLabel(w.t.timeZone, { offset: zone })
          )}
        </div>
        {columns.map((c) => {
          const closed = !c.staffId && ctx.isClosed(c.day);
          const isToday = now ? sameDay(c.day, now) : false;
          const count = c.items.filter(live).length;
          const countText = w.t.appointments(count);
          if (c.staffId) {
            const s = ctx.staffById.get(c.staffId);
            return (
              <div key={c.key} className="flex min-w-0 flex-1 items-center gap-2.5 border-s border-line-faint ps-3">
                <span style={swatch(ctx.staffIndex.get(c.staffId) ?? 0)} className="rounded-full ring-2 ring-[var(--staff)] ring-offset-1 ring-offset-panel">
                  <Avatar name={s?.name ?? ""} src={s?.src} size="xs" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-label font-semibold leading-4 text-ink">{s?.name}</span>
                  <span className="block text-caption leading-4 text-ink-muted">{countText}</span>
                </span>
              </div>
            );
          }
          return (
            <div key={c.key} className="flex min-w-0 flex-1 items-center gap-1.5 border-s border-line-faint ps-3" aria-current={isToday ? "date" : undefined}>
              <span className={`grid h-7 min-w-7 place-items-center rounded-mini px-1 text-lead font-semibold leading-none tabular-nums ${isToday ? "bg-signal-ink text-on-contrast" : "text-ink"}`}>{fmt(w, c.day, { day: "numeric" })}</span>
              <span className="min-w-0">
                <span className="block text-caption font-bold uppercase leading-4 tracking-[0.02em] text-ink">{fmt(w, c.day, { weekday: "short" })}</span>
                <span className="block truncate text-caption leading-4 text-ink-muted">{closed ? w.t.closed : countText}</span>
              </span>
            </div>
          );
        })}
      </div>
      <div className="relative flex" style={{ height: 24 * H }}>
        <div aria-hidden className="sticky start-0 z-10 shrink-0 bg-sheet" style={{ width: GUTTER }}>
          {Array.from({ length: 23 }, (_, i) => i + 1).map((h) => {
            // The current time takes the place of the hour label it falls near.
            if (showNow && now && Math.abs(minutesOf(now) - h * 60) < 20) return null;
            return (
              <span key={h} className="absolute end-2 -translate-y-1/2 text-end text-caption leading-4 text-ink-muted tabular-nums" style={{ top: h * H }}>
                {formatHourMark(h, w.locale, w.cycle)}
              </span>
            );
          })}
          {showNow && now ? (
            <span className="absolute end-1.5 -translate-y-1/2 rounded-mini bg-signal-ink px-1 text-caption font-semibold leading-4 text-on-contrast tabular-nums" style={{ top: (minutesOf(now) / 60) * H }}>
              {formatBareClock(now, w.locale, w.cycle)}
            </span>
          ) : null}
        </div>
        {columns.map((c, i) => (
          <GridColumn key={c.key} column={c} ctx={ctx} first={i === 0} />
        ))}
      </div>
    </div>
  );
}

function GridColumn({ column: c, ctx, first }: { column: Column; ctx: GridCtx; first: boolean }) {
  const H = ctx.hourHeight;
  const closed = !c.staffId && ctx.isClosed(c.day);
  const placed = eventLanes(c.items);
  const isToday = ctx.now ? sameDay(c.day, ctx.now) : false;
  const staffName = c.staffId ? ctx.staffById.get(c.staffId)?.name : undefined;
  return (
    <div
      role="group"
      aria-label={staffName ? fillLabel(ctx.w.t.staffColumn, { name: staffName, day: longDay(ctx.w, c.day) }) : closed ? fillLabel(ctx.w.t.closedDay, { day: longDay(ctx.w, c.day) }) : longDay(ctx.w, c.day)}
      onClick={(e) => {
        if (e.target !== e.currentTarget || closed) return;
        const minutes = Math.floor(((e.nativeEvent.offsetY / H) * 60) / 30) * 30;
        ctx.onSlot(c.day, Math.min(minutes, 24 * 60 - 30), c.staffId);
      }}
      className={`relative min-w-0 flex-1 border-s border-line-faint ${closed ? "cursor-not-allowed bg-inset" : "cursor-cell"}`}
      style={{ backgroundImage: "linear-gradient(to bottom, var(--kiln-line-faint) 1px, transparent 1px)", backgroundSize: `100% ${H}px` }}
    >
      {c.items.map((a) => {
        const lane = placed.get(a.id) ?? { lane: 0, of: 1 };
        return (
          <Booking
            key={a.id}
            appt={a}
            ctx={ctx}
            style={{
              top: (minutesOf(a.start) / 60) * H + 2,
              height: Math.max(26, ((+a.end - +a.start) / 3_600_000) * H - 4),
              insetInlineStart: `calc(${(lane.lane / lane.of) * 100}% + 4px)`,
              width: `calc(${100 / lane.of}% - 6px)`,
            }}
          />
        );
      })}
      {isToday && ctx.now ? (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 z-[5] h-0.5 bg-signal" style={{ top: (minutesOf(ctx.now) / 60) * H - 1 }}>
          {/* Staff columns all share today: one dot, on the first. */}
          {!c.staffId || first ? <span className="absolute -start-1 -top-[3px] size-2 rounded-full bg-signal" /> : null}
        </div>
      ) : null}
    </div>
  );
}

function Booking({ appt: a, ctx, style }: { appt: AppointmentCalendarAppointment; ctx: GridCtx; style: CSSProperties }) {
  const { w } = ctx;
  const customer = ctx.customerById.get(a.customer);
  const service = ctx.serviceById.get(a.service);
  const minutes = (+a.end - +a.start) / 60_000;
  const cancelled = a.status === "cancelled";
  const name = customer ? firstName(customer.name) : w.t.unknown;
  const initials = customer ? customer.name.trim().split(/\s+/).slice(0, 2).map((part) => Array.from(part)[0]).join("") : name;
  const open = ctx.selected === a.id;
  return (
    <button
      type="button"
      data-appointment={a.id}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-label={fillLabel(service ? w.t.bookingName : w.t.bookingNameNoService, {
        customer: customer?.name ?? w.t.unknownCustomer,
        service: service?.name ?? "",
        weekday: fmt(w, a.start, { weekday: "long" }),
        time: timeRange(w, a.start, a.end),
        status: statusText(w, a.status),
      })}
      onClick={(e) => ctx.onOpen(a, e.currentTarget)}
      className={`@container/booking absolute z-[1] flex cursor-pointer flex-col overflow-hidden rounded-mini ps-2.5 pe-1 text-start transition-shadow duration-150 motion-reduce:transition-none ${minutes >= 40 ? "pt-1.5" : "justify-center"} ${
        cancelled ? "border border-dashed border-line bg-inset" : "bg-[var(--staff-wash)]"
      } ${open ? "z-[2] shadow-floating ring-[1.5px] ring-inset ring-[var(--staff)]" : "hover:shadow-control"} ${focusRing}`}
      style={{ ...style, ...swatch(ctx.staffIndex.get(a.staff) ?? 0) }}
    >
      {/* The colour bar, inset with round ends. */}
      <span aria-hidden className={`absolute inset-y-1 start-1 w-[3px] rounded-full ${cancelled ? "bg-line" : "bg-[var(--staff)]"}`} />
      {/* Overlapping bookings share the day. Their actual lane width determines how much detail fits. */}
      <span className={`text-caption font-semibold leading-4 ${cancelled ? "text-ink-muted line-through" : "text-ink"}`}>
        <span className="@[3.5rem]/booking:hidden">{initials}</span>
        <span className="hidden truncate @[3.5rem]/booking:block">{name}</span>
      </span>
      {minutes >= 40 ? (
        <span className="text-caption leading-4 text-ink-muted tabular-nums">
          <span className="@[5.5rem]/booking:hidden">{formatBareClock(a.start, w.locale, w.cycle)}</span>
          <span className="hidden @[5.5rem]/booking:inline">
            {fillLabel(w.t.shortTimeRange, { start: formatBareClock(a.start, w.locale, w.cycle), end: formatBareClock(a.end, w.locale, w.cycle) })}
          </span>
        </span>
      ) : null}
      {minutes >= 75 ? (
        <span className="hidden text-caption leading-4 text-ink-muted [overflow-wrap:anywhere] @[5rem]/booking:line-clamp-2">
          {service?.name}
          {a.status === "no-show" ? ` · ${w.t.noShow}` : ""}
        </span>
      ) : null}
      {(a.notes || a.group) && minutes >= 60 ? (
        <span aria-hidden className="absolute bottom-1.5 end-1.5 flex items-center gap-1 text-ink-muted">
          {a.group ? <Users size={12} /> : null}
          {a.notes ? <StickyNote size={12} /> : null}
        </span>
      ) : null}
    </button>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Month                                                                                          */
/* ---------------------------------------------------------------------------------------------- */

function MonthGrid({
  date,
  weekStartsOn,
  ctx,
  appointments,
  onMove,
  onOpenDay,
}: {
  date: Date;
  weekStartsOn: Weekday;
  ctx: GridCtx;
  appointments: AppointmentCalendarAppointment[];
  onMove: (d: Date) => void;
  onOpenDay: (d: Date) => void;
}) {
  const grid = useRef<HTMLTableElement>(null);
  const moved = useRef(false);
  const { w } = ctx;
  const start = startOfWeekOn(new Date(date.getFullYear(), date.getMonth(), 1), weekStartsOn);
  const weeks = Array.from({ length: 6 }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)));

  // After an arrow key moves the day, focus follows it.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    grid.current?.querySelector<HTMLElement>(`[data-day="${dayKey(date)}"]`)?.focus();
  }, [date]);

  const onKeyDown = (event: ReactKeyboardEvent, d: Date) => {
    const keys: Record<string, () => Date> = {
      ArrowLeft: () => addDays(d, -1),
      ArrowRight: () => addDays(d, 1),
      ArrowUp: () => addDays(d, -7),
      ArrowDown: () => addDays(d, 7),
      Home: () => startOfWeekOn(d, weekStartsOn),
      End: () => addDays(startOfWeekOn(d, weekStartsOn), 6),
      PageUp: () => new Date(d.getFullYear(), d.getMonth() - 1, Math.min(d.getDate(), new Date(d.getFullYear(), d.getMonth(), 0).getDate())),
      PageDown: () => new Date(d.getFullYear(), d.getMonth() + 1, Math.min(d.getDate(), new Date(d.getFullYear(), d.getMonth() + 2, 0).getDate())),
    };
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onOpenDay(d);
      return;
    }
    const to = keys[logicalKey(event.key, isRtl(event.currentTarget))]?.();
    if (!to) return;
    event.preventDefault();
    moved.current = true;
    onMove(to);
  };

  return (
    <div className="min-h-0 min-w-0 flex-1 overflow-auto p-2 [scrollbar-width:thin]">
      <table ref={grid} role="grid" aria-label={fmt(w, date, { month: "long", year: "numeric" })} className="h-full min-h-[480px] w-full min-w-[560px] table-fixed border-separate border-spacing-0">
        <thead>
          <tr>
            {weeks[0].map((d) => (
              <th key={dayKey(d)} scope="col" abbr={fmt(w, d, { weekday: "long" })} className="pb-2 ps-2 pt-1 text-start text-caption font-bold uppercase leading-4 tracking-[0.02em] text-ink-muted">
                {fmt(w, d, { weekday: "short" })}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={dayKey(week[0])}>
              {week.map((d) => {
                const list = appointments.filter((a) => sameDay(a.start, d)).sort((a, b) => +a.start - +b.start);
                const outside = d.getMonth() !== date.getMonth();
                const closed = ctx.isClosed(d);
                const isToday = ctx.now ? sameDay(d, ctx.now) : false;
                const focused = sameDay(d, date);
                return (
                  <td
                    key={dayKey(d)}
                    role="gridcell"
                    data-day={dayKey(d)}
                    tabIndex={focused ? 0 : -1}
                    aria-selected={focused}
                    onKeyDown={(event) => onKeyDown(event, d)}
                    onClick={() => onOpenDay(d)}
                    className={`h-24 cursor-pointer border-b border-e border-line-faint p-1.5 align-top transition-colors first:border-s [tr:first-child>&]:border-t ${
                      outside || closed ? "bg-inset" : "hover:bg-inset"
                    } ${focused ? "bg-signal-wash" : ""} outline-none focus-visible:relative focus-visible:z-[1] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal`}
                  >
                    <span className="sr-only">{w.t.monthDay(longDay(w, d), list.length, isToday, closed)}</span>
                    <span aria-hidden className="flex flex-col gap-1">
                      <span className="flex items-center justify-between">
                        <span className={`grid h-6 min-w-6 place-items-center rounded-mini px-1 text-label font-semibold leading-none tabular-nums ${isToday ? "bg-signal-ink text-on-contrast" : outside ? "text-ink-faint" : "text-ink"}`}>{fmt(w, d, { day: "numeric" })}</span>
                        {closed ? <span className="pe-1 text-caption text-ink-muted">{w.t.closed}</span> : list.length ? <span className="pe-1 text-caption text-ink-muted tabular-nums">{formatNumber(list.length, w.locale)}</span> : null}
                      </span>
                      {list.slice(0, 3).map((a) => (
                        <span
                          key={a.id}
                          data-appointment={a.id}
                          style={swatch(ctx.staffIndex.get(a.staff) ?? 0)}
                          onClick={(event) => {
                            event.stopPropagation();
                            ctx.onOpen(a, event.currentTarget);
                          }}
                          className={`flex min-w-0 items-center gap-1.5 truncate rounded-e-mini border-s-2 border-[var(--staff)] bg-[var(--staff-wash)] px-1.5 py-0.5 text-caption leading-4 text-ink ${ctx.selected === a.id ? "ring-1 ring-[var(--staff)]" : "hover:shadow-control"}`}
                        >
                          <span className="tabular-nums">{formatShortClock(a.start, w.locale, w.cycle)}</span>
                          <span className="truncate font-semibold">{firstName(ctx.customerById.get(a.customer)?.name ?? w.t.unknown)}</span>
                        </span>
                      ))}
                      {list.length > 3 ? <span className="px-1.5 text-caption leading-4 text-ink-muted">{fillLabel(w.t.more, { count: formatNumber(list.length - 3, w.locale) })}</span> : null}
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* The appointment card                                                                           */
/* ---------------------------------------------------------------------------------------------- */

function AppointmentCard({
  w,
  appt: a,
  anchor,
  Sub,
  now,
  staffIndex,
  staffById,
  customerById,
  serviceById,
  money,
  onClose,
  onEdit,
  onCancel,
  onStatus,
}: {
  w: Words;
  appt: AppointmentCalendarAppointment;
  anchor: HTMLElement;
  Sub: "h3" | "h4" | "h5";
  now: Date | null;
  staffIndex: Map<string, number>;
  staffById: Map<string, AppointmentCalendarStaff>;
  customerById: Map<string, AppointmentCalendarCustomer>;
  serviceById: Map<string, AppointmentCalendarService>;
  money: (n: number) => string;
  onClose: () => void;
  onEdit: () => void;
  onCancel: () => void;
  onStatus: (status: AppointmentCalendarStatus) => void;
}) {
  const id = useId();
  const reduce = useReduceMotion();
  const { refs, floatingStyles, context } = useFloating({
    open: true,
    onOpenChange: (open, event, reason) => {
      claimEscape(event, reason);
      if (!open) onClose();
    },
    elements: { reference: anchor },
    placement: "right-start",
    whileElementsMounted: autoUpdate,
    middleware: [offset(10), flip({ padding: 12, fallbackPlacements: ["left-start", "bottom", "top"] }), shift({ padding: 12 })],
  });
  const { getFloatingProps } = useInteractions([
    // A press on the booking that opened it toggles it shut through that booking's own click.
    useLayerDismiss(context, { outsidePress: (event) => !anchor.contains(event.target as Node) }),
    useRole(context, { role: "dialog" }),
  ]);
  const surface = useFloatingPanel("popover", floatingStyles);
  const host = useLayerHost(anchor, true);
  if (!host.root) return null;

  const customer = customerById.get(a.customer);
  const service = serviceById.get(a.service);
  const who = staffById.get(a.staff);
  const { t } = w;
  const status = STATUS[a.status];
  const started = now ? +a.start <= +now : false;
  const next: { status: AppointmentCalendarStatus; label: string } | null =
    a.status === "booked" ? { status: "confirmed", label: t.confirm } : a.status === "confirmed" ? { status: "completed", label: t.checkOut } : a.status === "cancelled" || a.status === "no-show" ? { status: "booked", label: t.restore } : null;
  const canNoShow = started && (a.status === "booked" || a.status === "confirmed");
  const row = "flex gap-3 px-4 py-3 border-t border-line-faint";
  const rowIcon = "mt-0.5 shrink-0 text-ink-muted";

  return (
    <FloatingPortal root={host.root}>
      <FloatingFocusManager context={context} modal={false}>
        <div ref={refs.setFloating} style={floatingStyles} aria-labelledby={`${id}-title`} {...getFloatingProps()} className={`z-50 w-[360px] max-w-[calc(100vw-24px)] outline-none ${host.dark ? "dark" : ""}`}>
          <motion.div
            {...surface.props}
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97, x: -4 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            transition={reduce ? { duration: 0.1 } : springs.snap}
            className="overflow-hidden rounded-menu bg-float text-ink shadow-floating"
          >
            {surface.layer}
            <div style={swatch(staffIndex.get(a.staff) ?? 0)} className="flex items-start gap-2.5 bg-[var(--staff-wash)] py-3 ps-4 pe-2">
              <span aria-hidden className="mt-0.5 h-9 w-1 shrink-0 rounded-full bg-[var(--staff)]" />
              <div className="min-w-0 flex-1">
                <Sub id={`${id}-title`} className="truncate text-body-lg font-semibold leading-5 text-ink">
                  {service?.name ?? t.appointment}
                </Sub>
                <div className="mt-1">
                  <Badge tone={status.tone} variant={a.status === "cancelled" ? "outline" : "soft"} size="sm" dot>
                    {statusText(w, a.status)}
                  </Badge>
                </div>
              </div>
              <span className="flex shrink-0 items-center">
                <IconButton aria-label={t.editAppointment} aria-haspopup="dialog" variant="ghost" size="sm" onClick={onEdit}>
                  <SquarePen strokeWidth={1.75} />
                </IconButton>
                {a.status !== "cancelled" ? (
                  <IconButton aria-label={t.cancelAppointment} variant="ghost" size="sm" onClick={onCancel}>
                    <Trash2 strokeWidth={1.75} />
                  </IconButton>
                ) : null}
                <IconButton aria-label={t.close} variant="ghost" size="sm" onClick={onClose}>
                  <X strokeWidth={1.75} />
                </IconButton>
              </span>
            </div>

            <div className={row}>
              <CircleUser aria-hidden size={16} strokeWidth={1.75} className={rowIcon} />
              <div className="flex min-w-0 items-center gap-2.5">
                <Avatar name={customer?.name ?? "?"} src={customer?.src} size="sm" aria-hidden />
                <div className="min-w-0">
                  <p className="truncate text-body leading-5 text-ink">
                    <span className="sr-only">{t.customerPrefix}</span>
                    {customer?.name ?? t.unknownCustomer}
                  </p>
                  {customer?.phone ? (
                    <a href={`tel:${customer.phone.replace(/\s/g, "")}`} className={`flex w-fit items-center gap-1 rounded-micro text-caption leading-4 text-ink-muted hover:text-ink ${focusRing} focus-visible:ring-offset-float`}>
                      <Phone aria-hidden size={12} strokeWidth={1.75} />
                      <bdi dir="ltr">{customer.phone}</bdi>
                    </a>
                  ) : null}
                </div>
              </div>
            </div>
            <div className={row}>
              <Clock aria-hidden size={16} strokeWidth={1.75} className={rowIcon} />
              <div className="min-w-0">
                <p className="text-body font-semibold leading-5 text-ink">{fmt(w, a.start, { weekday: "long", month: "short", day: "numeric" })}</p>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 text-body leading-5 text-ink tabular-nums">
                  {clock(w, a.start)}
                  <ArrowRight aria-label={t.to} size={14} strokeWidth={1.75} className="text-ink-muted rtl:-scale-x-100" />
                  {clock(w, a.end)}
                  <span className="text-ink-muted">· {duration(w, a.start, a.end)}</span>
                </p>
              </div>
            </div>
            <div className={row}>
              <Sparkles aria-hidden size={16} strokeWidth={1.75} className={rowIcon} />
              <div className="min-w-0">
                <p className="text-body leading-5 text-ink">
                  {service?.name}
                  {service?.price !== undefined ? <span className="ms-1.5 text-ink-muted tabular-nums">· {money(service.price)}</span> : null}
                </p>
                {who ? (
                  <p className="mt-1.5 flex items-center gap-2 text-label leading-5 text-ink-muted">
                    <span style={swatch(staffIndex.get(a.staff) ?? 0)} className="rounded-full ring-2 ring-[var(--staff)] ring-offset-1 ring-offset-float">
                      <Avatar name={who.name} src={who.src} size="xs" aria-hidden />
                    </span>
                    {fillLabel(t.withStaff, { name: who.name })}
                  </p>
                ) : null}
              </div>
            </div>
            {a.notes ? (
              <div className={row}>
                <NotebookPen aria-hidden size={16} strokeWidth={1.75} className={rowIcon} />
                <p className="min-w-0 text-pretty text-body leading-5 text-ink">
                  <span className="sr-only">{t.notesPrefix}</span>
                  {a.notes}
                </p>
              </div>
            ) : null}
            {next || canNoShow ? (
              <div className="flex items-center justify-end gap-2 border-t border-line-faint px-4 py-3">
                {canNoShow ? (
                  <Button variant="ghost" size="sm" onClick={() => onStatus("no-show")}>
                    {t.markNoShow}
                  </Button>
                ) : null}
                {next ? (
                  <Button variant={next.status === "booked" ? "secondary" : "primary"} size="sm" leadingIcon={next.status === "booked" ? <Undo2 /> : <Check />} onClick={() => onStatus(next.status)}>
                    {next.label}
                  </Button>
                ) : null}
              </div>
            ) : null}
          </motion.div>
        </div>
      </FloatingFocusManager>
    </FloatingPortal>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Booking form                                                                                   */
/* ---------------------------------------------------------------------------------------------- */

function BookingDialog({
  w,
  weekStartsOn,
  form,
  onOpenChange,
  staff,
  customers,
  services,
  appointments,
  customerById,
  staffById,
  closedDays,
  openHour,
  closeHour,
  money,
  onSave,
}: {
  w: Words;
  weekStartsOn: Weekday;
  form: Form;
  onOpenChange: (open: boolean) => void;
  staff: AppointmentCalendarStaff[];
  customers: AppointmentCalendarCustomer[];
  services: AppointmentCalendarService[];
  appointments: AppointmentCalendarAppointment[];
  customerById: Map<string, AppointmentCalendarCustomer>;
  staffById: Map<string, AppointmentCalendarStaff>;
  closedDays: number[];
  openHour: number;
  closeHour: number;
  money: (n: number) => string;
  onSave: (form: Form, repeatWeeks: number) => void;
}) {
  const formId = useId();
  const { t } = w;
  const isNew = !form.id;
  const [customer, setCustomer] = useState(form.customer);
  const [service, setService] = useState(form.service);
  const [who, setWho] = useState(form.staff);
  const [day, setDay] = useState<Date | null>(startOfDay(form.start));
  const [from, setFrom] = useState(minutesOf(form.start));
  const [to, setTo] = useState(sameDay(form.start, form.end) ? minutesOf(form.end) : 24 * 60);
  const [repeat, setRepeat] = useState(false);
  const [notes, setNotes] = useState(form.notes);
  const [tried, setTried] = useState(false);

  const start = day ? at(day, from) : null;
  const end = day ? at(day, to) : null;
  // Warn when the staff member already has someone then; double-booking stays the desk's call.
  const clash = start && end ? workClash(appointments.filter((x) => x.staff === who && live(x)), start, end, form.id) : undefined;
  const errors = {
    customer: !customer ? t.customerError : undefined,
    service: !service ? t.serviceError : undefined,
    day: !day ? t.dayError : undefined,
    end: to <= from ? t.endError : undefined,
  };
  const valid = !errors.customer && !errors.service && !errors.day && !errors.end;
  const pickService = (value: string) => {
    setService(value);
    const s = services.find((x) => x.id === value);
    // The service sets the length; the end can still be moved by hand afterwards.
    if (s) setTo(Math.min(24 * 60, from + s.minutes));
  };
  const submit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTried(true);
    if (!valid || !start || !end) return;
    onSave({ ...form, customer, service, staff: who, start, end, notes }, isNew && repeat ? 4 : 1);
  };

  return (
    <Dialog
      open={form.open}
      onOpenChange={onOpenChange}
      title={isNew ? t.newAppointment : t.editAppointment}
      description={
        isNew ? t.newDescription : fillLabel(t.editDescription, { customer: customerById.get(form.customer)?.name ?? t.unnamedBooking, date: fmt(w, form.start, { weekday: "short", month: "short", day: "numeric" }) })
      }
      labels={{ close: t.close }}
      footer={({ close }) => (
        <>
          <Button variant="secondary" onClick={close}>
            {isNew ? t.discard : t.cancel}
          </Button>
          <Button type="submit" form={formId}>
            {isNew ? t.bookAppointment : t.saveChanges}
          </Button>
        </>
      )}
    >
      <form id={formId} noValidate onSubmit={submit} className="grid gap-4 pb-1">
        <Select
          label={t.customerField}
          placeholder={t.customerPlaceholder}
          labels={t.select}
          listMaxHeight={288}
          options={customers.map((c) => ({ value: c.id, label: c.name, description: c.phone }))}
          value={customer}
          onValueChange={setCustomer}
          error={tried ? errors.customer : undefined}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <Select
            label={t.serviceField}
            placeholder={t.servicePlaceholder}
            labels={t.select}
            options={services.map((s) => ({
              value: s.id,
              label: s.name,
              description: [fillLabel(t.serviceMinutes, { minutes: formatNumber(s.minutes, w.locale) }), s.price !== undefined ? money(s.price) : ""].filter(Boolean).join(" · "),
            }))}
            value={service}
            onValueChange={pickService}
            error={tried ? errors.service : undefined}
          />
          <Select label={t.withField} labels={t.select} options={staff.map((s) => ({ value: s.id, label: s.name }))} value={who} onValueChange={setWho} />
        </div>
        <DatePicker
          label={t.dayField}
          labels={t.datePicker}
          locale={w.locale}
          value={day}
          onValueChange={setDay}
          isDateDisabled={(d) => closedDays.includes(d.getDay())}
          weekStartsOn={weekStartsOn}
          error={tried ? errors.day : undefined}
        />
        <div className="grid grid-cols-2 gap-3">
          <TimePicker
            label={t.startsField}
            labels={t.timePicker}
            locale={w.locale}
            step={15}
            hourCycle={w.cycle}
            clearable={false}
            min={hhmm(openHour * 60)}
            max={hhmm(closeHour * 60 - 15)}
            value={hhmm(from)}
            onValueChange={(v) => {
              if (!v) return;
              const next = fromHHMM(v);
              setTo(Math.min(24 * 60, next + (to - from)));
              setFrom(next);
            }}
          />
          <TimePicker
            label={t.endsField}
            labels={t.timePicker}
            locale={w.locale}
            step={15}
            hourCycle={w.cycle}
            clearable={false}
            min={hhmm(Math.min(from + 15, 24 * 60 - 15))}
            max={hhmm(Math.min(closeHour * 60, 24 * 60 - 15))}
            value={hhmm(Math.min(to, 24 * 60 - 15))}
            onValueChange={(v) => v && setTo(fromHHMM(v))}
            error={tried ? errors.end : undefined}
            hint={!tried || !errors.end ? (start && end && to > from ? duration(w, start, end) : undefined) : undefined}
          />
        </div>
        {clash ? (
          <p role="status" className="flex items-start gap-2 rounded-control bg-caution-wash px-3 py-2 text-label leading-5 text-caution-ink">
            <TriangleAlert aria-hidden size={16} strokeWidth={1.75} className="mt-0.5 shrink-0" />
            <span>
              {fillLabel(t.clash, {
                staff: firstName(staffById.get(who)?.name ?? t.they),
                customer: customerById.get(clash.customer)?.name ?? t.someone,
                time: formatClockRange(clash.start, clash.end, w.locale, w.cycle),
              })}
            </span>
          </p>
        ) : (
          <p role="status" className="sr-only" />
        )}
        {isNew ? <Checkbox label={t.repeat} description={t.repeatHint} checked={repeat} onCheckedChange={setRepeat} /> : null}
        <Textarea label={t.notesField} placeholder={t.notesPlaceholder} minRows={2} maxRows={5} value={notes} onValueChange={setNotes} />
      </form>
    </Dialog>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Waitlist                                                                                       */
/* ---------------------------------------------------------------------------------------------- */

function WaitlistPanel({
  w,
  id,
  Sub,
  entries,
  now,
  customerById,
  serviceById,
  staffById,
  onBook,
  onRemove,
  onFill,
  onClose,
}: {
  w: Words;
  id: string;
  Sub: "h3" | "h4" | "h5";
  entries: AppointmentCalendarWaitlistEntry[];
  now: Date | null;
  customerById: Map<string, AppointmentCalendarCustomer>;
  serviceById: Map<string, AppointmentCalendarService>;
  staffById: Map<string, AppointmentCalendarStaff>;
  onBook: (w: AppointmentCalendarWaitlistEntry) => void;
  onRemove: (w: AppointmentCalendarWaitlistEntry) => void;
  onFill: () => void;
  onClose: () => void;
}) {
  const headingId = useId();
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => closeButton.current?.focus(), []);
  const { t } = w;
  const waited = (d: Date) => (now ? t.waited(Math.max(1, Math.round((+now - +d) / 60_000))) : "");
  return (
    <aside
      id={id}
      aria-labelledby={headingId}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !e.defaultPrevented) {
          e.preventDefault();
          onClose();
        }
      }}
      className="absolute inset-y-0 end-0 z-30 flex w-[320px] max-w-full flex-col border-s border-line-soft bg-panel kiln-glass-rail shadow-floating @4xl:static @4xl:shadow-none"
    >
      <div className="flex h-[52px] shrink-0 items-center gap-1 border-b border-line-soft ps-4 pe-2">
        <Sub id={headingId} className="flex-1 text-body-lg font-semibold text-ink">
          {t.waitlist} <span className="ms-1 font-normal text-ink-muted tabular-nums">{formatNumber(entries.length, w.locale)}</span>
        </Sub>
        {entries.length ? (
          <Button variant="ghost" size="xs" leadingIcon={<Sparkles />} onClick={onFill}>
            {t.autoFill}
          </Button>
        ) : null}
        <IconButton ref={closeButton} aria-label={t.closeWaitlist} variant="ghost" size="sm" onClick={onClose}>
          <X strokeWidth={1.75} />
        </IconButton>
      </div>
      <ul className="min-h-0 flex-1 overflow-y-auto p-2 [scrollbar-width:thin]">
        {entries.length ? (
          [...entries]
            .sort((a, b) => +a.since - +b.since)
            .map((entry) => {
              const c = customerById.get(entry.customer);
              const s = serviceById.get(entry.service);
              const asked = entry.staff ? staffById.get(entry.staff) : undefined;
              return (
                <li key={entry.id} className="flex items-center gap-3 rounded-control px-2 py-2.5 hover:bg-inset">
                  <Avatar name={c?.name ?? "?"} src={c?.src} size="sm" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-body font-medium text-ink">{c?.name ?? t.unknownCustomer}</p>
                    <p className="truncate text-caption text-ink-muted">
                      {s?.name}
                      {asked ? ` · ${firstName(asked.name)}` : ""}
                    </p>
                    {now ? <p className="text-caption text-ink-muted">{waited(entry.since)}</p> : null}
                  </div>
                  <Button size="xs" aria-label={fillLabel(t.bookName, { name: c?.name ?? t.them })} aria-haspopup="dialog" onClick={() => onBook(entry)}>
                    {t.book}
                  </Button>
                  <IconButton aria-label={fillLabel(t.remove, { name: c?.name ?? t.them })} variant="ghost" size="xs" onClick={() => onRemove(entry)}>
                    <X strokeWidth={1.75} />
                  </IconButton>
                </li>
              );
            })
        ) : (
          <li className="flex flex-col items-center gap-2 px-6 py-16 text-center">
            <Check aria-hidden size={20} className="text-ink-muted" />
            <p className="text-body text-ink-muted">{t.nobodyWaiting}</p>
          </li>
        )}
      </ul>
    </aside>
  );
}
