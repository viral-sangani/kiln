/*!
 * Kiln · Porcelain · Dispatch board
 * Ported from Panelo UI (https://github.com/raycanvas-ai/paneloui), components/panelo/blocks/dashboard-pages/thirteen/board.tsx
 * @ e619cf0, with its page (index.tsx) and new visit dialog (new-visit.tsx).
 * Copyright (c) 2026 Raycanvas. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: rebuilt on Kiln's Segmented control, Select, Input, Avatar, Badge, Button, Dialog and Time picker
 * with Porcelain tokens; people, visits, absences and every handler are props, and the block keeps only view state;
 * the day, view and grouping work controlled or uncontrolled; the visit card is a Floating UI dialog that mounts where
 * useLayerHost says and gives focus back; the new visit form disables start times that clash and suggests the next
 * free slot; a new visit flashes once it arrives in `visits`; the hour axis and banners use 12 px text. Left out: the
 * app's sidebar, alerts bell and inbox, which belong to the app around the board.
 */
"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type SubmitEvent, type ReactNode } from "react";
import { motion } from "motion/react";
import { FloatingFocusManager, FloatingPortal, autoUpdate, flip, offset, shift, useFloating, useInteractions, useRole } from "@floating-ui/react";
import { CalendarDays, Check, ChevronLeft, ChevronRight, CircleCheck, Info, MapPin, MessageCircle, Plus, Search, Send, TriangleAlert, X } from "lucide-react";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { springs } from "../../../core/motion.js";
import { claimEscape, useLayerHost } from "../../../core/layer.js";
import { useLayerDismiss } from "../../../core/layer-dismiss.js";
import { useControllableState } from "../../../core/state.js";
import { fillLabel } from "../../../core/controls.js";
import { dateFormat, formatDate, formatNumber, sameSpaces } from "../../../core/dates.js";
import { addDays, minutesOf, sameDay, startOfDay, startOfWeek, useNow } from "../../../core/panelo-blocks.js";
import { workClash, workNextFree } from "../../../core/work-pages.js";
import { Button } from "../components/actions/button.js";
import { IconButton } from "../components/actions/icon-button.js";
import { Select, type SelectLabels } from "../components/choice/select.js";
import { SegmentedControl } from "../components/choice/segmented-control.js";
import { Avatar } from "../components/data-display/avatar.js";
import { TimePicker, type TimePickerLabels } from "../components/date-time/time-picker.js";
import { Badge, type BadgeTone } from "../components/feedback/badge.js";
import { Dialog, type DialogLabels } from "../components/overlays/dialog.js";
import { Input, type InputLabels } from "../components/text-entry/input.js";
import { Textarea, type TextareaLabels } from "../components/text-entry/textarea.js";
import { useFloatingPanel, type HeadingLevel } from "./parts.js";

/** Where a visit stands: booked, under way, done, not done, or late enough to need a call. */
export type DispatchBoardStatus = "confirmed" | "in-progress" | "completed" | "missed" | "at-risk";
export type DispatchBoardView = "day" | "week";
/** Rows by the people doing the visits, or by the clients receiving them. */
export type DispatchBoardGroupBy = "people" | "clients";

export interface DispatchBoardPerson {
  id: string;
  /** e.g. "Odalys Brennan". */
  name: string;
  /** A role or skill under the name, e.g. "CNA". */
  role?: string;
  /** A photo URL. Without one the avatar shows an initial. */
  src?: string;
  /** Their service area, e.g. "Riverside". New visits take it. */
  area?: string;
}

export interface DispatchBoardVisit {
  id: string;
  /** The id of the person doing it. */
  person: string;
  /** Who it is for, e.g. "Walter Pruitt". */
  client: string;
  /** e.g. "Personal care". */
  service?: string;
  /** The service area, for the area filter, e.g. "Old Town". */
  area?: string;
  start: Date;
  /** After `start`, on the same day. */
  end: Date;
  status: DispatchBoardStatus;
  /** Travel time from the person's previous visit in minutes, drawn as a dotted link, e.g. 12. */
  travel?: number;
  /** The check-in line, e.g. "Checked in 9:04 AM by phone". */
  checkIn?: string;
  /** The check-in is verified (GPS or EVV): the card shows a check mark. */
  verified?: boolean;
  /** A note for the coordinator, e.g. "Asked to move Thursday's visit to the afternoon". */
  note?: string;
}

/** Someone who is off on a day: their row greys out and shows why. */
export interface DispatchBoardAbsence {
  /** The person's id. */
  person: string;
  /** The day they are off. */
  date: Date;
  /** e.g. "On leave today · 2 visits moved to other caregivers". */
  reason: string;
}

/** The coverage row at the top of the day: a headline, a count and one line of context. */
export interface DispatchBoardSummary {
  /** e.g. "All covered". */
  title: string;
  /** e.g. "46 of 46 visits". */
  detail?: string;
  /** e.g. "Two visits moved to cover a call-out this morning". */
  message?: ReactNode;
  /** Green when all is well, amber when something needs a look, red when visits are uncovered. */
  tone?: "positive" | "caution" | "critical";
}

/** What the new visit form hands to `onVisitCreate`. */
export interface DispatchBoardDraft {
  person: string;
  client: string;
  service?: string;
  area?: string;
  start: Date;
  end: Date;
}

export interface DispatchBoardProps extends Omit<ComponentProps<"section">, "title" | "children" | "defaultValue"> {
  /** Everyone who can take visits, in the order their rows show. */
  people: DispatchBoardPerson[];
  /** The visits to place. The board shows the ones on its day (or week). */
  visits: DispatchBoardVisit[];
  /** People who are off, by day. */
  absences?: DispatchBoardAbsence[];
  /** Day or week, when you control it. */
  view?: DispatchBoardView;
  /** The view to start in (default "day"). */
  defaultView?: DispatchBoardView;
  onViewChange?: (view: DispatchBoardView) => void;
  /** The day shown, when you control it; the week view shows its week. */
  date?: Date;
  /** The day to start on (default today). */
  defaultDate?: Date;
  /** Called when the day changes: paging, Today, or opening a day from the week. */
  onDateChange?: (date: Date) => void;
  /** Rows by people or by clients, when you control it. */
  groupBy?: DispatchBoardGroupBy;
  /** The grouping to start with (default "people"). */
  defaultGroupBy?: DispatchBoardGroupBy;
  onGroupByChange?: (groupBy: DispatchBoardGroupBy) => void;
  /** Service areas for the area filter, e.g. ["Riverside", "Old Town"]. Without them there is no filter. */
  areas?: string[];
  /** Services for the new visit form, e.g. ["Personal care", "Companionship"]. */
  services?: string[];
  /** Pin "now", e.g. for tests and screenshots. Otherwise the real clock, read after mount and every 30 seconds. */
  now?: Date;
  /** The first and last hour on the timeline (default 7 and 19, 7 AM to 7 PM). */
  dayStart?: number;
  dayEnd?: number;
  /** Rows shown before "Show all" (default 10). People who are off always show. */
  pinnedRows?: number;
  /** The coverage row. Without it the board counts visits that are missed or at risk. */
  summary?: DispatchBoardSummary;
  /** What to call the people, e.g. `{ one: "technician", other: "technicians" }` (default caregiver). */
  personLabel?: { one: string; other: string };
  /** Adds "Open visit" to the visit card. */
  onVisitOpen?: (visit: DispatchBoardVisit) => void;
  /** Adds "Message" to the visit card, which sends a note to the person on the visit. */
  onMessage?: (visit: DispatchBoardVisit, text: string) => void;
  /** Adds a New visit button and form. Add the visit to `visits` and the board flashes it. */
  onVisitCreate?: (draft: DispatchBoardDraft) => void;
  /** The heading, e.g. "Schedule" (default). */
  title?: ReactNode;
  /** A muted line under the heading. Default: the day, its visits and who is on shift. */
  description?: ReactNode;
  /** One control at the end of the toolbar, e.g. an Export button. */
  action?: ReactNode;
  /** Heading level for the title; the board and the visit card are one level below (default 2). */
  headingLevel?: HeadingLevel;
  /** BCP 47 locale for the dates, times and numbers it writes, e.g. "de-DE" (default "en-US"). */
  locale?: string;
  /** The words it writes itself, e.g. `{ today: "Heute", newVisit: "Neuer Besuch" }`. Pass `statuses` whole. */
  labels?: Partial<DispatchBoardLabels>;
  className?: string;
}

/** Every word Dispatch board writes itself, for translation. Dates, times and numbers come in already formatted. */
export interface DispatchBoardLabels {
  /** The status names, e.g. `{ confirmed: "Confirmed", "in-progress": "In progress", completed: "Completed", missed: "Missed", "at-risk": "At risk" }`. */
  statuses: Record<DispatchBoardStatus, string>;
  /** A count of visits, e.g. (count) => count === 1 ? "1 visit" : `${count} visits`. */
  visits: (count: number) => string;

  // The header
  /** The line under the heading in the day view, e.g. "Monday, January 5 · 12 visits · 4 on shift". */
  daySummary: (date: string, visits: number, onShift: number) => string;
  /** The line under the heading in the week view; `noun` is `personLabel`'s, e.g. "Week of Jan 5 · 30 visits · 4 caregivers". */
  weekSummary: (date: string, visits: number, people: number, noun: string) => string;
  /** Announced when the week changes, e.g. "Week of {date}". */
  weekOf: string;
  /** Names the arrow back in the day view, "Previous day". */
  previousDay: string;
  /** Names the arrow back in the week view, "Previous week". */
  previousWeek: string;
  /** Names the arrow forward in the day view, "Next day". */
  nextDay: string;
  /** Names the arrow forward in the week view, "Next week". */
  nextWeek: string;
  /** The button back to today, "Today". */
  today: string;
  /** Names the day and week switch, "Range". */
  range: string;
  /** The switch's first option, "Day". */
  day: string;
  /** The switch's second option, "Week". */
  week: string;
  /** Names the people and clients switch, "Group by". */
  groupBy: string;
  /** The grouping by clients, "Clients". */
  clients: string;
  /** Names the area filter, "Service area". */
  serviceArea: string;
  /** The area filter's first option, "All service areas". */
  allAreas: string;
  /** Names the search box, e.g. (people) => `Search ${people} and clients`, with `personLabel.other`. */
  search: (people: string) => string;
  /** The search box's placeholder, "Search". */
  searchPlaceholder: string;
  /** The button that opens the form, and the form's title, "New visit". */
  newVisit: string;

  // The board
  /** The board's heading in the day view, e.g. (date, noun) => `${date} · by ${noun}`. */
  dayCaption: (date: string, noun: string) => string;
  /** The board's heading in the week view, e.g. (date, noun) => `Week of ${date} · by ${noun}`. */
  weekCaption: (date: string, noun: string) => string;
  /** One client, as the board's heading groups by it: "client". */
  clientNoun: string;
  /** Several clients, as in "No clients match": "clients". */
  clientsNoun: string;
  /** Names the list of statuses, "Legend". */
  legend: string;
  /** Names the day table, "{caption}: visits by time". */
  dayTable: string;
  /** Names the week table, "{caption}: hours and visits per day". */
  weekTable: string;
  /** The first column's heading when grouped by people, e.g. (person) => `${person} · hours`, with `personLabel.one`. */
  personColumn: (person: string) => string;
  /** The first column's heading in the day view when grouped by clients, "Client · service". */
  clientServiceColumn: string;
  /** The first column's heading in the week view when grouped by clients, "Client · hours". */
  clientHoursColumn: string;
  /** Names the hour axis, "Time of day". */
  timeOfDay: string;
  /** The now marker, "Now, {time}": the time shows, the words around it are for screen readers. */
  now: string;
  /** Under the name of someone who is off, "Off today". */
  offToday: string;
  /** Hours worked, "{hours} h". */
  hours: string;
  /** Hours worked in the week, under a name, "{hours} h this week". */
  hoursThisWeek: string;
  /** The coverage row when some visits are missed or at risk, e.g. (count) => `${count} needs a look`. */
  needsLook: (count: number) => string;
  /** The coverage row when none are, "All covered". */
  allCovered: string;
  /** The coverage row's banner when some visits need a look, "Missed and at-risk visits are marked in red and amber". */
  needsLookMessage: string;
  /** The coverage row's banner when none do, "Every visit has someone on it". */
  coveredMessage: string;
  /** When no row is left, e.g. (noun, query, area) => `No ${noun} match “${query}” in ${area}.`; query and area may be empty. */
  noRowsMatch: (noun: string, query: string, area: string) => string;
  /** Names a day in the week view, e.g. "Ada Brennan, Monday, January 5: 6.5 hours, 4 visits. Open the day." */
  openDay: (name: string, date: string, hours: string, visits: number) => string;
  /** A day in the week view without visits, "Off". */
  off: string;
  /** The week view without rows, "No visits this week." */
  noVisitsWeek: string;
  /** The week view without rows while a search or filter is on, "No visits this week match the filters." */
  noVisitsWeekFiltered: string;
  /** Under the day view, e.g. (shown, total, noun) => `Showing ${shown} of ${total} ${noun}`. */
  showing: (shown: number, total: number, noun: string) => string;
  /** Shows every row, "Show all". */
  showAll: string;
  /** Shows the first rows again, "Show fewer". */
  showFewer: string;
  /** Under the week view, e.g. (count, noun) => `${count} ${noun} this week`. */
  rowsThisWeek: (count: number, noun: string) => string;
  /** The hint under the day view, "Dotted links are travel time between visits". */
  travelHint: string;
  /** The hint under the week view, "Select a day to open it". */
  weekHint: string;
  /** Travel time between two visits, "{minutes}m". */
  travel: string;
  /** Names a visit, "{client}, {start} to {end}, {status}". */
  visit: string;

  // The visit card
  /** The time's term, "Time". */
  time: string;
  /** A visit's times, in the card and the form's hint, "{start} to {end}". */
  timeSpan: string;
  /** For a visit without a person, "Unassigned". */
  unassigned: string;
  /** The check-in's term, "Check-in". */
  checkIn: string;
  /** For a visit without a check-in, "Not yet due". */
  notYetDue: string;
  /** The note's term, "Note". */
  note: string;
  /** Names the card's close button, "Close". */
  close: string;
  /** Names the message box, "Message to {name}". */
  messageTo: string;
  /** Names the message box for a visit without a person, "Message to the {person}", with `personLabel.one`. */
  messageToRole: string;
  /** The message box's placeholder, "Message {name} about {client}", with the first name and a short client name. */
  messagePlaceholder: string;
  /** Stands for a person without a name in the placeholder and the sent line, "them". */
  them: string;
  /** The hint beside the message's buttons, "⌘ Enter to send". */
  sendHint: string;
  /** Closes the message box and the form, "Cancel". */
  cancel: string;
  /** Sends the message, "Send". */
  send: string;
  /** Opens the visit, "Open visit". */
  openVisit: string;
  /** Opens the message box, "Message". */
  message: string;
  /** Shown and announced once a message is sent, "Sent to {name} · “{message}”". */
  sent: string;

  // The new visit form
  /** The form's description, "Adds a confirmed visit on {date}." */
  newVisitDescription: string;
  /** Adds the visit, "Add visit". */
  addVisit: string;
  /** The client field's label, "Client". */
  client: string;
  /** The client field's placeholder, "e.g. Walter Pruitt". */
  clientPlaceholder: string;
  /** The service field's label, "Service". */
  service: string;
  /** The start time's label, "Starts". */
  starts: string;
  /** The length field's label, "Length". */
  length: string;
  /** A length option, e.g. (minutes) => minutes === 60 ? "1 hour" : `${minutes / 60} hours`. */
  lengthOption: (minutes: number) => string;
  /** The error for an empty client, "Enter the client's name." */
  clientRequired: string;
  /** The error for no start time, "Pick a start time." */
  startRequired: string;
  /** The error for a clash, "Overlaps {client} ({start} – {end}). Pick another time or {person}.", with `personLabel.one`. */
  overlaps: string;
  /** The error for a visit past the day's end, "Ends after {time}. Pick an earlier time." */
  endsLate: string;
  /** The hint for a time that clashes, "{start} to {end} · overlaps a visit". */
  overlapsHint: string;
  /** The hint before a time is picked, "Booked times are greyed out". */
  bookedHint: string;

  // The Kiln components inside
  /** The new visit form's Dialog, e.g. `{ close: "Schließen" }`. */
  dialog: Partial<DialogLabels>;
  /** The form's Time picker. */
  timePicker: Partial<TimePickerLabels>;
  /** The area filter's and the form's Selects. */
  select: Partial<SelectLabels>;
  /** The search box's and the client field's Input. */
  input: Partial<InputLabels>;
  /** The message box's Textarea. */
  textarea: Partial<TextareaLabels>;
}

const STATUS: Record<DispatchBoardStatus, { block: string; time: string; swatch: string; tone: BadgeTone }> = {
  confirmed: { block: "bg-panel text-ink ring-1 ring-inset ring-line", time: "text-ink-muted", swatch: "bg-panel ring-1 ring-inset ring-line", tone: "neutral" },
  "in-progress": { block: "bg-contrast text-on-contrast", time: "text-on-contrast", swatch: "bg-contrast", tone: "accent" },
  completed: { block: "bg-tint text-ink", time: "text-ink-muted", swatch: "bg-tint ring-1 ring-inset ring-line-soft", tone: "success" },
  missed: { block: "border border-dashed border-critical bg-critical-wash text-critical-ink", time: "text-critical-ink", swatch: "border border-dashed border-critical bg-critical-wash", tone: "danger" },
  "at-risk": { block: "bg-caution-wash text-caution-ink ring-1 ring-inset ring-caution", time: "text-caution-ink", swatch: "bg-caution-wash ring-1 ring-inset ring-caution", tone: "warning" },
};
const STATUS_ORDER: DispatchBoardStatus[] = ["confirmed", "in-progress", "completed", "missed", "at-risk"];
const SUMMARY_TONE = {
  positive: { tile: "bg-positive-wash text-positive-ink", text: "text-positive-ink", icon: CircleCheck },
  caution: { tile: "bg-caution-wash text-caution-ink", text: "text-caution-ink", icon: TriangleAlert },
  critical: { tile: "bg-critical-wash text-critical-ink", text: "text-critical-ink", icon: TriangleAlert },
};
const LENGTHS = [60, 90, 120, 180];
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel";

/** "7:30": the board's compact clock, without AM or PM, which the axis already says. */
const clockIn = (locale: string) => (d: Date) =>
  sameSpaces(
    dateFormat(locale, { hour: "numeric", minute: "2-digit" })
      .formatToParts(d)
      .filter((part) => part.type !== "dayPeriod")
      .map((part) => part.value)
      .join(""),
  ).trim();
/** "10:00 AM". */
const clockFullIn = (locale: string) => (d: Date) => formatDate(d, locale, { hour: "numeric", minute: "2-digit" });
/** "7 AM": an hour on the axis. */
const hourLabelIn = (locale: string) => (h: number) => formatDate(new Date(2000, 0, 1, h), locale, { hour: "numeric" });
/** "Walter Pruitt" → "Walter P.". */
const short = (name: string) => {
  const parts = name.trim().split(/\s+/);
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : name;
};
const hours = (list: DispatchBoardVisit[]) => list.reduce((n, v) => n + (+v.end - +v.start), 0) / 3_600_000;
const noun = (n: number, label: { one: string; other: string }) => (n === 1 ? label.one : label.other);
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
const atTime = (day: Date, value: string) => {
  const [h, m] = value.split(":").map(Number);
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m);
};

const DEFAULT_LABELS: DispatchBoardLabels = {
  statuses: { confirmed: "Confirmed", "in-progress": "In progress", completed: "Completed", missed: "Missed", "at-risk": "At risk" },
  visits: (count) => (count === 1 ? "1 visit" : `${count} visits`),
  daySummary: (date, visits, onShift) => `${date} · ${visits === 1 ? "1 visit" : `${visits} visits`} · ${onShift} on shift`,
  weekSummary: (date, visits, people, noun) => `Week of ${date} · ${visits === 1 ? "1 visit" : `${visits} visits`} · ${people} ${noun}`,
  weekOf: "Week of {date}",
  previousDay: "Previous day",
  previousWeek: "Previous week",
  nextDay: "Next day",
  nextWeek: "Next week",
  today: "Today",
  range: "Range",
  day: "Day",
  week: "Week",
  groupBy: "Group by",
  clients: "Clients",
  serviceArea: "Service area",
  allAreas: "All service areas",
  search: (people) => `Search ${people} and clients`,
  searchPlaceholder: "Search",
  newVisit: "New visit",
  dayCaption: (date, noun) => `${date} · by ${noun}`,
  weekCaption: (date, noun) => `Week of ${date} · by ${noun}`,
  clientNoun: "client",
  clientsNoun: "clients",
  legend: "Legend",
  dayTable: "{caption}: visits by time",
  weekTable: "{caption}: hours and visits per day",
  personColumn: (person) => `${capital(person)} · hours`,
  clientServiceColumn: "Client · service",
  clientHoursColumn: "Client · hours",
  timeOfDay: "Time of day",
  now: "Now, {time}",
  offToday: "Off today",
  hours: "{hours} h",
  hoursThisWeek: "{hours} h this week",
  needsLook: (count) => `${count} need${count === 1 ? "s" : ""} a look`,
  allCovered: "All covered",
  needsLookMessage: "Missed and at-risk visits are marked in red and amber",
  coveredMessage: "Every visit has someone on it",
  noRowsMatch: (noun, query, area) => `No ${noun} match${query ? ` “${query}”` : ""}${area ? ` in ${area}` : ""}.`,
  openDay: (name, date, hours, visits) => `${name}, ${date}: ${hours} hours, ${visits === 1 ? "1 visit" : `${visits} visits`}. Open the day.`,
  off: "Off",
  noVisitsWeek: "No visits this week.",
  noVisitsWeekFiltered: "No visits this week match the filters.",
  showing: (shown, total, noun) => `Showing ${shown} of ${total} ${noun}`,
  showAll: "Show all",
  showFewer: "Show fewer",
  rowsThisWeek: (count, noun) => `${count} ${noun} this week`,
  travelHint: "Dotted links are travel time between visits",
  weekHint: "Select a day to open it",
  travel: "{minutes}m",
  visit: "{client}, {start} to {end}, {status}",
  time: "Time",
  timeSpan: "{start} to {end}",
  unassigned: "Unassigned",
  checkIn: "Check-in",
  notYetDue: "Not yet due",
  note: "Note",
  close: "Close",
  messageTo: "Message to {name}",
  messageToRole: "Message to the {person}",
  messagePlaceholder: "Message {name} about {client}",
  them: "them",
  sendHint: "⌘ Enter to send",
  cancel: "Cancel",
  send: "Send",
  openVisit: "Open visit",
  message: "Message",
  sent: "Sent to {name} · “{message}”",
  newVisitDescription: "Adds a confirmed visit on {date}.",
  addVisit: "Add visit",
  client: "Client",
  clientPlaceholder: "e.g. Walter Pruitt",
  service: "Service",
  starts: "Starts",
  length: "Length",
  lengthOption: (minutes) => (minutes === 60 ? "1 hour" : `${minutes / 60} hours`),
  clientRequired: "Enter the client's name.",
  startRequired: "Pick a start time.",
  overlaps: "Overlaps {client} ({start} – {end}). Pick another time or {person}.",
  endsLate: "Ends after {time}. Pick an earlier time.",
  overlapsHint: "{start} to {end} · overlaps a visit",
  bookedHint: "Booked times are greyed out",
  dialog: {},
  timePicker: {},
  select: {},
  input: {},
  textarea: {},
};

/** The formatters and words one board shares with its parts. */
interface Words {
  t: DispatchBoardLabels;
  locale: string;
  clock: (d: Date) => string;
  clockFull: (d: Date) => string;
  hourLabel: (h: number) => string;
}

interface Row {
  key: string;
  title: string;
  subtitle: string;
  src?: string;
  /** Off today: the reason. */
  absence?: string;
  visits: DispatchBoardVisit[];
}

interface Selected {
  id: string;
  anchor: HTMLElement;
}

export function DispatchBoard({
  people,
  visits,
  absences = [],
  view: viewProp,
  defaultView = "day",
  onViewChange,
  date: dateProp,
  defaultDate,
  onDateChange,
  groupBy: groupByProp,
  defaultGroupBy = "people",
  onGroupByChange,
  areas,
  services,
  now: nowProp,
  dayStart = 7,
  dayEnd = 19,
  pinnedRows = 10,
  summary,
  personLabel = { one: "caregiver", other: "caregivers" },
  onVisitOpen,
  onMessage,
  onVisitCreate,
  title = "Schedule",
  description,
  action,
  headingLevel = 2,
  locale = "en-US",
  labels,
  className = "",
  ...rest
}: DispatchBoardProps) {
  const t = { ...DEFAULT_LABELS, ...labels, statuses: { ...DEFAULT_LABELS.statuses, ...labels?.statuses } };
  const words: Words = { t, locale, clock: clockIn(locale), clockFull: clockFullIn(locale), hourLabel: hourLabelIn(locale) };
  const { clock, hourLabel } = words;
  const fmt = (d: Date, options: Intl.DateTimeFormatOptions) => formatDate(d, locale, options);
  const num = (n: number) => formatNumber(n, locale);
  const tenths = (n: number) => sameSpaces(new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n));
  const Heading = `h${headingLevel}` as const;
  const SubHeading = `h${Math.min(headingLevel + 1, 6)}` as "h3" | "h4" | "h5";
  const id = useId();
  const now = useNow(nowProp);
  const [view, setView] = useControllableState(viewProp, defaultView, onViewChange);
  const [groupBy, setGroupBy] = useControllableState(groupByProp, defaultGroupBy, onGroupByChange);
  // Until the clock is read after mount the first render uses defaultDate or a fixed day, so server and client match.
  const [date, setDateState] = useControllableState(dateProp, () => startOfDay(defaultDate ?? nowProp ?? new Date(2026, 0, 5)), onDateChange);
  const followsClock = useRef(!dateProp && !defaultDate && !nowProp);
  useEffect(() => {
    if (followsClock.current && now) {
      followsClock.current = false;
      setDateState(startOfDay(now));
    }
  }, [now, setDateState]);
  const setDate = (d: Date) => {
    followsClock.current = false;
    setDateState(startOfDay(d));
  };

  const [area, setArea] = useState("");
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [selected, setSelected] = useState<Selected | null>(null);
  const [creating, setCreating] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  const awaitingNew = useRef<Set<string> | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  // A visit created from the form flashes once it shows up in `visits`, scrolled into view inside the board.
  useEffect(() => {
    const before = awaitingNew.current;
    if (!before) return;
    const added = visits.find((v) => !before.has(v.id));
    if (!added) return;
    awaitingNew.current = null;
    setFlash(added.id);
    if (!sameDay(added.start, date)) setDate(added.start);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visits]);
  useEffect(() => {
    if (!flash) return;
    scroller.current?.querySelector<HTMLElement>(`[data-visit="${CSS.escape(flash)}"]`)?.scrollIntoView({ block: "nearest", inline: "center" });
    const timer = setTimeout(() => setFlash(null), 1800);
    return () => clearTimeout(timer);
  }, [flash]);

  const personById = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);
  const isToday = now ? sameDay(date, now) : false;
  const dayVisits = useMemo(() => visits.filter((v) => sameDay(v.start, date)), [visits, date]);
  const q = query.trim().toLowerCase();
  const inScope = (v: DispatchBoardVisit) => (!area || v.area === area) && (!q || `${v.client} ${personById.get(v.person)?.name ?? ""}`.toLowerCase().includes(q));
  const scoped = dayVisits.filter(inScope);
  const offToday = new Map(absences.filter((a) => sameDay(a.date, date)).map((a) => [a.person, a.reason]));
  const onShift = new Set(dayVisits.map((v) => v.person)).size;
  const areaCounts = new Map((areas ?? []).map((a) => [a, dayVisits.filter((v) => v.area === a).length]));

  /* Day rows ------------------------------------------------------------------------------------ */
  const byStart = (a: DispatchBoardVisit, b: DispatchBoardVisit) => +a.start - +b.start;
  const dayRows: Row[] =
    groupBy === "people"
      ? people.flatMap((p): Row[] => {
          const mine = scoped.filter((v) => v.person === p.id).sort(byStart);
          const off = offToday.get(p.id);
          const shows = off !== undefined && (!area || p.area === area) && (!q || p.name.toLowerCase().includes(q));
          if (!mine.length && !shows) return [];
          const total = hours(dayVisits.filter((v) => v.person === p.id));
          return [
            {
              key: p.id,
              title: p.name,
              src: p.src,
              absence: shows ? off : undefined,
              subtitle: shows ? [p.role, t.offToday].filter(Boolean).join(" · ") : [p.role, fillLabel(t.hours, { hours: tenths(total) })].filter(Boolean).join(" · "),
              visits: shows ? [] : mine,
            },
          ];
        })
      : Object.values(
          scoped.reduce<Record<string, DispatchBoardVisit[]>>((groups, v) => {
            (groups[v.client] ??= []).push(v);
            return groups;
          }, {}),
        )
          .map((list) => list.sort(byStart))
          .sort((a, b) => +a[0].start - +b[0].start)
          .map((list) => ({ key: `client:${list[0].client}`, title: list[0].client, subtitle: [list[0].area, list[0].service].filter(Boolean).join(" · "), visits: list }));
  // People who are off sit last; "Show all" reveals the rest of the shift.
  const working = dayRows.filter((r) => !r.absence);
  const away = dayRows.filter((r) => r.absence);
  const ordered = [...working, ...away];
  const rows = showAll || q || area ? ordered : [...working.slice(0, Math.max(0, pinnedRows - away.length)), ...away];
  const rowNoun = groupBy === "people" ? personLabel : { one: t.clientNoun, other: t.clientsNoun };

  const needsLook = dayVisits.filter((v) => v.status === "missed" || v.status === "at-risk").length;
  const coverage: DispatchBoardSummary = summary ?? {
    title: needsLook ? t.needsLook(needsLook) : t.allCovered,
    detail: t.visits(dayVisits.length),
    message: needsLook ? t.needsLookMessage : t.coveredMessage,
    tone: needsLook ? "caution" : "positive",
  };

  /* Week ---------------------------------------------------------------------------------------- */
  const weekStart = startOfWeek(date, 1);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const weekVisits = visits.filter((v) => +v.start >= +weekStart && +v.start < +addDays(weekStart, 7) && inScope(v));
  const weekKeys = groupBy === "people" ? people.map((p) => p.id) : [...new Set(weekVisits.map((v) => v.client))];
  const weekRows = weekKeys
    .map((key) => {
      const p = groupBy === "people" ? personById.get(key) : undefined;
      const days = weekDays.map((d) => {
        const mine = weekVisits.filter((v) => sameDay(v.start, d) && (groupBy === "people" ? v.person === key : v.client === key));
        return { hours: hours(mine), visits: mine.length };
      });
      const total = days.reduce((n, d) => n + d.hours, 0);
      return { key, title: p?.name ?? key, src: p?.src, subtitle: [p?.role, fillLabel(t.hoursThisWeek, { hours: tenths(total) })].filter(Boolean).join(" · "), days };
    })
    .filter((r) => r.days.some((d) => d.visits));
  const busiest = Math.max(8, ...weekRows.flatMap((r) => r.days.map((d) => d.hours)));

  const step = (dir: -1 | 1) => {
    setSelected(null);
    setDate(addDays(date, dir * (view === "week" ? 7 : 1)));
  };
  const longDay = fmt(date, { weekday: "long", month: "long", day: "numeric" });
  const weekPeople = new Set(weekVisits.map((v) => v.person)).size;
  const line =
    description ??
    (view === "week" ? t.weekSummary(fmt(weekStart, { month: "short", day: "numeric" }), weekVisits.length, weekPeople, noun(weekPeople, personLabel)) : t.daySummary(longDay, dayVisits.length, onShift));
  const byNoun = groupBy === "people" ? personLabel.one : t.clientNoun;
  const caption = view === "week" ? t.weekCaption(fmt(weekStart, { month: "short", day: "numeric" }), byNoun) : t.dayCaption(fmt(date, { weekday: "short", month: "short", day: "numeric" }), byNoun);

  // When the day opens, the timeline scrolls sideways to now (today) or to the first visit, so a narrow board starts
  // where the work is. Once per day and view, not on every tick of the clock.
  const scrolledFor = useRef("");
  const firstStart = dayVisits.length ? Math.min(...dayVisits.map((v) => minutesOf(v.start))) : null;
  useLayoutEffect(() => {
    const el = scroller.current;
    const key = `${+date}-${view}-${groupBy}-${now ? "live" : "wait"}`;
    if (!el || view !== "day" || scrolledFor.current === key) return;
    scrolledFor.current = key;
    const nameColumn = el.querySelector<HTMLElement>('[role="columnheader"]')?.offsetWidth ?? 0;
    const track = el.scrollWidth - nameColumn;
    const shown = el.clientWidth - nameColumn;
    const x = (minutes: number) => ((minutes - dayStart * 60) / ((dayEnd - dayStart) * 60)) * track;
    // On narrow boards, start at the hour boundary so the sticky name column leaves active visits readable.
    const nowAt = now && sameDay(now, date) ? minutesOf(now) : null;
    const target = nowAt !== null && nowAt >= dayStart * 60 && nowAt <= dayEnd * 60
      ? shown < 240 ? Math.max(x(Math.floor(nowAt / 60) * 60), x(nowAt) - shown * 0.75) : x(nowAt) - shown / 3
      : x(firstStart !== null ? firstStart - 30 : dayStart * 60);
    el.scrollLeft = Math.max(0, target);
  });
  const selectedVisit = selected ? visits.find((v) => v.id === selected.id) : undefined;
  const span = (dayEnd - dayStart) * 60;
  const pct = (minutes: number) => `${((Math.min(Math.max(minutes, dayStart * 60), dayEnd * 60) - dayStart * 60) / span) * 100}%`;
  const hourMarks = Array.from({ length: dayEnd - dayStart }, (_, i) => dayStart + i);
  const nowMinutes = isToday && now ? minutesOf(now) : null;
  const showNow = nowMinutes !== null && nowMinutes >= dayStart * 60 && nowMinutes <= dayEnd * 60;
  // The time shows; the words around it are for screen readers.
  const [nowBefore, nowAfter = ""] = t.now.split("{time}");
  const tone = SUMMARY_TONE[coverage.tone ?? "positive"];
  const SummaryIcon = tone.icon;

  return (
    <section aria-labelledby={`${id}-title`} className={`@container min-w-0 rounded-panel bg-panel kiln-glass-panel text-ink shadow-resting ${className}`} {...rest}>
      <header className="flex flex-col gap-4 px-4 pt-5 @2xl:px-6 @5xl:flex-row @5xl:items-end @5xl:justify-between">
        <div className="min-w-0">
          <Heading id={`${id}-title`} className="text-heading font-semibold leading-8 tracking-[-0.02em] text-ink">
            {title}
          </Heading>
          <p className="mt-0.5 text-body leading-5 text-ink-muted tabular-nums">{line}</p>
          <p role="status" className="sr-only">
            {view === "week" ? fillLabel(t.weekOf, { date: fmt(weekStart, { month: "long", day: "numeric" }) }) : longDay}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            <IconButton aria-label={view === "week" ? t.previousWeek : t.previousDay} variant="outline" size="sm" onClick={() => step(-1)}>
              <ChevronLeft strokeWidth={1.75} />
            </IconButton>
            <Button
              variant="secondary"
              size="sm"
              aria-disabled={isToday || undefined}
              onClick={() => {
                if (!now || isToday) return;
                setSelected(null);
                setDate(now);
              }}
            >
              {t.today}
            </Button>
            <IconButton aria-label={view === "week" ? t.nextWeek : t.nextDay} variant="outline" size="sm" onClick={() => step(1)}>
              <ChevronRight strokeWidth={1.75} />
            </IconButton>
          </div>
          <SegmentedControl
            size="sm"
            aria-label={t.range}
            options={[
              { value: "day", label: t.day },
              { value: "week", label: t.week },
            ]}
            value={view}
            onValueChange={(v) => {
              setSelected(null);
              setView(v as DispatchBoardView);
            }}
          />
          <SegmentedControl
            size="sm"
            aria-label={t.groupBy}
            options={[
              { value: "people", label: capital(personLabel.other) },
              { value: "clients", label: t.clients },
            ]}
            value={groupBy}
            onValueChange={(v) => {
              setSelected(null);
              setShowAll(false);
              setGroupBy(v as DispatchBoardGroupBy);
            }}
          />
          {areas && areas.length > 0 && (
            <div className="w-full @md:w-48">
              <Select
                size="sm"
                aria-label={t.serviceArea}
                options={[{ value: "", label: t.allAreas, icon: <MapPin /> }, ...areas.map((a) => ({ value: a, label: a, description: t.visits(areaCounts.get(a) ?? 0), icon: <MapPin /> }))]}
                value={area}
                onValueChange={(v) => {
                  setSelected(null);
                  setArea(v);
                }}
                labels={t.select}
              />
            </div>
          )}
          <div className="w-full @md:w-44">
            <Input
              size="sm"
              type="search"
              aria-label={t.search(personLabel.other)}
              placeholder={t.searchPlaceholder}
              leadingIcon={<Search />}
              value={query}
              onValueChange={(v) => {
                setSelected(null);
                setQuery(v);
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape" && query) {
                  e.preventDefault();
                  setQuery("");
                }
              }}
              labels={t.input}
            />
          </div>
          {action}
          {onVisitCreate && (
            <Button size="sm" leadingIcon={<Plus />} aria-haspopup="dialog" onClick={() => setCreating(true)}>
              {t.newVisit}
            </Button>
          )}
        </div>
      </header>

      <div className="m-3 mt-5 rounded-nested bg-inset p-1 @2xl:m-5 @2xl:mt-5">
        <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-6 gap-y-2 px-2.5 py-2">
          <SubHeading className="flex items-center gap-2 text-label font-medium leading-5 text-ink-muted">
            <CalendarDays aria-hidden size={16} strokeWidth={1.5} />
            {caption}
          </SubHeading>
          {view === "day" && (
            <ul aria-label={t.legend} className="flex flex-wrap items-center gap-x-4 gap-y-1 text-caption leading-4 text-ink-muted">
              {STATUS_ORDER.map((s) => (
                <li key={s} className="flex items-center gap-1.5">
                  <span aria-hidden className={`size-2.5 rounded-micro ${STATUS[s].swatch}`} />
                  {t.statuses[s]}
                </li>
              ))}
            </ul>
          )}
        </div>

        {view === "day" ? (
          <div ref={scroller} className="overflow-x-auto rounded-control bg-panel shadow-hairline [scrollbar-width:thin]">
            <div role="table" aria-label={fillLabel(t.dayTable, { caption })} className="min-w-[1000px] @3xl:min-w-[1080px]">
              <div role="row" className="grid h-8 grid-cols-[136px_minmax(0,1fr)] @md:grid-cols-[168px_minmax(0,1fr)] border-b border-line-faint @3xl:grid-cols-[208px_minmax(0,1fr)]">
                <div role="columnheader" className="sticky start-0 z-30 flex min-w-0 items-center border-e border-line-faint bg-sheet px-3.5 text-caption leading-4 text-ink-muted">
                  <span className="truncate">{groupBy === "people" ? t.personColumn(personLabel.one) : t.clientServiceColumn}</span>
                </div>
                <div role="columnheader" className="relative text-caption leading-4 text-ink-muted">
                  <span className="sr-only">{t.timeOfDay}</span>
                  {/* The now pill takes the place of the hour label it would cover. */}
                  {hourMarks.filter((h) => !showNow || nowMinutes === null || nowMinutes < h * 60 - 25 || nowMinutes > h * 60 + 50).map((h) => (
                    <span key={h} aria-hidden className="absolute top-1/2 -translate-y-1/2 whitespace-nowrap ps-1.5 tabular-nums" style={{ left: pct(h * 60) }}>
                      {hourLabel(h)}
                    </span>
                  ))}
                  {showNow && now && (
                    <span className="absolute top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 rounded-mini bg-contrast px-1.5 py-0.5 font-semibold text-on-contrast tabular-nums" style={{ left: pct(nowMinutes!) }}>
                      {nowBefore ? <span className="sr-only">{nowBefore}</span> : null}
                      {clock(now)}
                      {nowAfter ? <span className="sr-only">{nowAfter}</span> : null}
                    </span>
                  )}
                </div>
              </div>

              <div role="row" className="grid h-16 grid-cols-[136px_minmax(0,1fr)] @md:grid-cols-[168px_minmax(0,1fr)] border-b border-line-faint @3xl:grid-cols-[208px_minmax(0,1fr)]">
                <div role="rowheader" className="sticky start-0 z-30 flex min-w-0 items-center gap-2.5 border-e border-line-faint bg-sheet px-2 @md:px-3.5">
                  <span className={`hidden size-8 shrink-0 place-items-center rounded-chip @md:grid ${tone.tile}`}>
                    <SummaryIcon aria-hidden size={16} strokeWidth={1.75} />
                  </span>
                  <span className="min-w-0">
                    <span className={`block truncate text-body font-medium leading-5 ${tone.text}`}>{coverage.title}</span>
                    {coverage.detail && <span className="block truncate text-caption leading-4 text-ink-muted tabular-nums">{coverage.detail}</span>}
                  </span>
                </div>
                <div role="cell" className="relative">
                  <Track marks={hourMarks} pct={pct} now={showNow ? nowMinutes : null} />
                  {coverage.message && <Banner icon={(coverage.tone ?? "positive") === "positive" ? <Check aria-hidden size={14} strokeWidth={2} className="shrink-0" /> : <Info aria-hidden size={14} strokeWidth={1.75} className="shrink-0" />}>{coverage.message}</Banner>}
                </div>
              </div>

              {rows.map((row) => (
                <div key={row.key} role="row" className="grid h-14 grid-cols-[136px_minmax(0,1fr)] @md:grid-cols-[168px_minmax(0,1fr)] border-b border-line-faint last:border-b-0 @3xl:grid-cols-[208px_minmax(0,1fr)]">
                  <div role="rowheader" className="sticky start-0 z-30 flex min-w-0 items-center gap-2.5 border-e border-line-faint bg-sheet px-2 @md:px-3.5">
                    {/* On a phone the name needs the room more than the face does. */}
                    <span className="hidden shrink-0 @md:block">
                      {groupBy === "people" ? (
                        <Avatar name={row.title} src={row.src} size="sm" className={row.absence ? "opacity-60 grayscale" : ""} aria-hidden />
                      ) : (
                        <Avatar name={row.title} size="sm" shape="square" aria-hidden />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className={`block truncate text-body font-medium leading-5 ${row.absence ? "text-ink-muted" : "text-ink"}`}>{row.title}</span>
                      <span className={`block truncate text-caption leading-4 tabular-nums ${row.absence ? "text-critical-ink" : "text-ink-muted"}`}>{row.subtitle}</span>
                    </span>
                  </div>
                  <div role="cell" className="relative">
                    <Track marks={hourMarks} pct={pct} now={showNow ? nowMinutes : null} />
                    {row.absence ? (
                      <Banner icon={<Info aria-hidden size={14} strokeWidth={1.75} className="shrink-0" />}>{row.absence}</Banner>
                    ) : (
                      row.visits.map((visit, i) => {
                        const previous = row.visits[i - 1];
                        const minutes = (+visit.end - +visit.start) / 60_000;
                        const label = groupBy === "people" ? short(visit.client) : short(personById.get(visit.person)?.name ?? "");
                        const open = selected?.id === visit.id;
                        return (
                          <VisitBlock
                            key={visit.id}
                            visit={visit}
                            previous={groupBy === "people" ? previous : undefined}
                            label={label}
                            time={minutes < 75 ? clock(visit.start) : `${clock(visit.start)} – ${clock(visit.end)}`}
                            words={words}
                            pct={pct}
                            open={open}
                            flash={flash === visit.id}
                            onToggle={(anchor) => setSelected(open ? null : { id: visit.id, anchor })}
                          />
                        );
                      })
                    )}
                  </div>
                </div>
              ))}
            </div>
            {!rows.length && (
              <p className="px-4 py-8 text-center text-body text-ink-muted">{t.noRowsMatch(rowNoun.other, q ? query.trim() : "", area)}</p>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-control bg-panel shadow-hairline [scrollbar-width:thin]">
            <table className="w-full min-w-[860px] border-collapse text-label">
              <caption className="sr-only">{fillLabel(t.weekTable, { caption })}</caption>
              <thead>
                <tr className="h-8 border-b border-line-faint text-caption leading-4 text-ink-muted">
                  <th scope="col" className="sticky start-0 z-10 w-[208px] border-e border-line-faint bg-sheet px-3.5 text-start font-normal">
                    {groupBy === "people" ? t.personColumn(personLabel.one) : t.clientHoursColumn}
                  </th>
                  {weekDays.map((d) => {
                    const today = now ? sameDay(d, now) : false;
                    return (
                      <th key={+d} scope="col" className={`px-2 text-start font-normal tabular-nums ${today ? "font-medium text-ink" : ""}`} aria-current={today ? "date" : undefined}>
                        {fmt(d, { weekday: "short" })} {num(d.getDate())}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {weekRows.map((row) => (
                  <tr key={row.key} className="h-14 border-b border-line-faint last:border-b-0">
                    <th scope="row" className="sticky start-0 z-10 border-e border-line-faint bg-sheet px-3.5 text-start font-normal">
                      <span className="flex items-center gap-2.5">
                        <Avatar name={row.title} src={row.src} size="sm" shape={groupBy === "people" ? "circle" : "square"} className="shrink-0" aria-hidden />
                        <span className="min-w-0">
                          <span className="block truncate text-body font-medium leading-5 text-ink">{row.title}</span>
                          <span className="block truncate text-caption leading-4 text-ink-muted tabular-nums">{row.subtitle}</span>
                        </span>
                      </span>
                    </th>
                    {row.days.map((day, i) => {
                      const d = weekDays[i];
                      const today = now ? sameDay(d, now) : false;
                      return (
                        <td key={i} className={`px-1.5 ${today ? "bg-inset" : ""}`}>
                          {day.visits ? (
                            <button
                              type="button"
                              onClick={() => {
                                setDate(d);
                                setView("day");
                              }}
                              aria-label={t.openDay(row.title, fmt(d, { weekday: "long", month: "long", day: "numeric" }), tenths(day.hours), day.visits)}
                              className={`flex h-11 w-full cursor-pointer flex-col justify-center gap-1.5 rounded-control-xs px-2 text-start transition-colors hover:bg-tint ${focusRing}`}
                            >
                              <span className="flex items-baseline justify-between gap-2">
                                <span className="text-label font-medium leading-4 text-ink tabular-nums">{fillLabel(t.hours, { hours: tenths(day.hours) })}</span>
                                <span className="text-caption leading-4 text-ink-muted tabular-nums">{num(day.visits)}</span>
                              </span>
                              <span aria-hidden className="h-1 overflow-hidden rounded-full bg-rail">
                                <span className="block h-full rounded-full bg-ink-faint" style={{ width: `${Math.min(100, (day.hours / busiest) * 100)}%` }} />
                              </span>
                            </button>
                          ) : (
                            <span className="block px-2 text-caption text-ink-faint">{t.off}</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            {!weekRows.length && <p className="px-4 py-8 text-center text-body text-ink-muted">{q || area ? t.noVisitsWeekFiltered : t.noVisitsWeek}</p>}
          </div>
        )}

        <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-6 gap-y-1 px-2.5 py-1.5 text-caption leading-4 text-ink-muted">
          {view === "day" ? (
            <span className="flex items-center gap-2 tabular-nums">
              {rows.length ? t.showing(rows.length, ordered.length, noun(ordered.length, rowNoun)) : null}
              {(ordered.length > rows.length || showAll) && !q && !area && (
                <Button variant="ghost" size="xs" onClick={() => setShowAll((v) => !v)}>
                  {showAll ? t.showFewer : t.showAll}
                </Button>
              )}
            </span>
          ) : (
            <span className="tabular-nums">{t.rowsThisWeek(weekRows.length, noun(weekRows.length, rowNoun))}</span>
          )}
          <span>{view === "day" ? t.travelHint : t.weekHint}</span>
        </div>
      </div>

      {selected && selectedVisit && (
        <VisitCard
          key={selected.id}
          visit={selectedVisit}
          person={personById.get(selectedVisit.person)}
          anchor={selected.anchor}
          headingLevel={headingLevel}
          personLabel={personLabel}
          words={words}
          onClose={() => setSelected(null)}
          onOpen={onVisitOpen}
          onMessage={onMessage}
        />
      )}

      {onVisitCreate && (
        <NewVisitDialog
          open={creating}
          onOpenChange={setCreating}
          date={date}
          now={now}
          dayStart={dayStart}
          dayEnd={dayEnd}
          people={people.filter((p) => !offToday.has(p.id))}
          personLabel={personLabel}
          words={words}
          visits={dayVisits}
          services={services}
          onCreate={(draft) => {
            awaitingNew.current = new Set(visits.map((v) => v.id));
            setShowAll(true);
            setSelected(null);
            if (view !== "day") setView("day");
            onVisitCreate(draft);
          }}
        />
      )}
    </section>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Parts of a row                                                                                 */
/* ---------------------------------------------------------------------------------------------- */

/** Hour lines and the now line, behind a row's visits. */
function Track({ marks, pct, now }: { marks: number[]; pct: (minutes: number) => string; now: number | null }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {marks.slice(1).map((h) => (
        <span key={h} className="absolute inset-y-0 border-s border-dashed border-line-soft" style={{ left: pct(h * 60) }} />
      ))}
      {now !== null && <span className="absolute inset-y-0 z-20 w-px -translate-x-1/2 bg-ink" style={{ left: pct(now) }} />}
    </div>
  );
}

function Banner({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <p className="absolute inset-x-2 inset-y-2.5 z-10 flex items-center gap-2 rounded-chip border border-dashed border-line bg-panel px-3 text-label leading-5 text-ink-muted">
      {icon}
      <span className="truncate">{children}</span>
    </p>
  );
}

function VisitBlock({
  visit,
  previous,
  label,
  time,
  pct,
  open,
  flash,
  onToggle,
  words,
}: {
  visit: DispatchBoardVisit;
  previous?: DispatchBoardVisit;
  label: string;
  time: string;
  pct: (minutes: number) => string;
  open: boolean;
  flash: boolean;
  onToggle: (anchor: HTMLElement) => void;
  words: Words;
}) {
  const { t, clockFull } = words;
  const s = STATUS[visit.status];
  return (
    <>
      {visit.travel && previous && +visit.start > +previous.end ? (
        <span
          aria-hidden
          className="absolute top-1/2 flex -translate-y-1/2 items-center justify-center px-1"
          style={{ left: pct(minutesOf(previous.end)), width: `calc(${pct(minutesOf(visit.start))} - ${pct(minutesOf(previous.end))})` }}
        >
          <span className="absolute inset-x-1.5 top-1/2 border-t-[1.5px] border-dotted border-line" />
          <span className="relative bg-panel px-1 text-caption leading-4 text-ink-muted tabular-nums">{fillLabel(t.travel, { minutes: formatNumber(visit.travel, words.locale) })}</span>
        </span>
      ) : null}
      <button
        type="button"
        data-visit={visit.id}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={fillLabel(t.visit, { client: visit.client, start: clockFull(visit.start), end: clockFull(visit.end), status: t.statuses[visit.status] })}
        onClick={(e) => onToggle(e.currentTarget)}
        className={`@container/visit absolute inset-y-2 z-10 flex min-w-0 cursor-pointer flex-col justify-center overflow-hidden rounded-chip px-2 text-start transition-[box-shadow,translate] duration-150 hover:-translate-y-px hover:shadow-resting motion-reduce:transition-none ${s.block} ${
          open ? "z-20 shadow-floating outline-2 outline-offset-1 outline-signal" : ""
        } ${flash ? "outline-2 outline-offset-1 outline-positive" : ""} ${focusRing}`}
        style={{ left: `calc(${pct(minutesOf(visit.start))} + 2px)`, width: `calc(${pct(minutesOf(visit.end))} - ${pct(minutesOf(visit.start))} - 4px)` }}
      >
        <span className="flex min-w-0 items-center gap-1 text-label font-medium leading-4">
          {visit.status === "completed" ? <Check aria-hidden size={12} strokeWidth={2.5} className="shrink-0 text-ink-muted" /> : null}
          <span className="@[4.75rem]/visit:hidden">{label.split(" ")[0]}</span>
          <span className="hidden truncate @[4.75rem]/visit:block">{label}</span>
        </span>
        <span className={`truncate text-caption leading-4 tabular-nums ${s.time}`}>{time}</span>
      </button>
    </>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* The visit card                                                                                 */
/* ---------------------------------------------------------------------------------------------- */

function VisitCard({
  visit,
  person,
  anchor,
  headingLevel,
  personLabel,
  words,
  onClose,
  onOpen,
  onMessage,
}: {
  visit: DispatchBoardVisit;
  person?: DispatchBoardPerson;
  anchor: HTMLElement;
  headingLevel: HeadingLevel;
  personLabel: { one: string; other: string };
  words: Words;
  onClose: () => void;
  onOpen?: (visit: DispatchBoardVisit) => void;
  onMessage?: (visit: DispatchBoardVisit, text: string) => void;
}) {
  const CardHeading = `h${Math.min(headingLevel + 1, 6)}` as "h3" | "h4" | "h5";
  const id = useId();
  const reduce = useReduceMotion();
  const [composing, setComposing] = useState(false);
  const [draft, setDraft] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  const { t, clockFull } = words;
  const first = person?.name.split(" ")[0] ?? t.them;
  const { refs, floatingStyles, context } = useFloating({
    open: true,
    onOpenChange: (open, event, reason) => {
      claimEscape(event, reason);
      if (!open) onClose();
    },
    elements: { reference: anchor },
    placement: "bottom",
    whileElementsMounted: autoUpdate,
    middleware: [offset(8), flip({ padding: 8, fallbackPlacements: ["top", "right-start", "left-start"] }), shift({ padding: 8 })],
  });
  const { getFloatingProps } = useInteractions([
    // A press on the visit that opened it toggles it shut through that visit's own click.
    useLayerDismiss(context, { outsidePress: (event) => !anchor.contains(event.target as Node) }),
    useRole(context, { role: "dialog" }),
  ]);
  const surface = useFloatingPanel("popover", floatingStyles);
  const host = useLayerHost(anchor, true);
  if (!host.root) return null;

  const s = STATUS[visit.status];
  const send = (e?: SubmitEvent<HTMLFormElement>) => {
    e?.preventDefault();
    const text = draft.trim();
    if (!text || !onMessage) return;
    onMessage(visit, text);
    setSent(text);
    setDraft("");
    setComposing(false);
  };
  const facts: [string, ReactNode][] = [
    [t.time, fillLabel(t.timeSpan, { start: clockFull(visit.start), end: clockFull(visit.end) })],
    [
      capital(personLabel.one),
      <span key="p" className="flex items-center justify-end gap-1.5">
        {person && <Avatar name={person.name} src={person.src} size="xs" aria-hidden />}
        {person?.name ?? t.unassigned}
      </span>,
    ],
    [
      t.checkIn,
      <span key="c" className="flex items-center justify-end gap-1.5">
        {visit.verified && <Check aria-hidden size={14} strokeWidth={2.25} className="text-positive-ink" />}
        {visit.checkIn ?? t.notYetDue}
      </span>,
    ],
  ];
  if (visit.note)
    facts.push([
      t.note,
      <span key="n" className="flex items-center justify-end gap-1.5">
        <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-caution" />
        {visit.note}
      </span>,
    ]);

  return (
    <FloatingPortal root={host.root}>
      <FloatingFocusManager context={context} modal={false}>
        <div ref={refs.setFloating} style={floatingStyles} aria-labelledby={`${id}-title`} {...getFloatingProps()} className={`z-50 w-[340px] max-w-[calc(100vw-16px)] outline-none ${host.dark ? "dark" : ""}`}>
          <motion.div
            {...surface.props}
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={reduce ? { duration: 0.1 } : springs.snap}
            className="rounded-menu bg-float p-3.5 text-ink shadow-floating"
          >
            {surface.layer}
            <div className="flex items-start gap-2.5">
              <Avatar name={visit.client} size="md" shape="square" aria-hidden className="shrink-0" />
              <div className="min-w-0 flex-1">
                <CardHeading id={`${id}-title`} className="truncate text-body-lg font-semibold leading-5 text-ink">
                  {visit.client}
                </CardHeading>
                <p className="truncate text-label leading-5 text-ink-muted">{[visit.service, visit.area].filter(Boolean).join(" · ")}</p>
              </div>
              <IconButton aria-label={t.close} variant="ghost" size="xs" onClick={onClose}>
                <X strokeWidth={1.5} />
              </IconButton>
            </div>
            <div className="mt-2">
              <Badge tone={s.tone} dot>
                {t.statuses[visit.status]}
              </Badge>
            </div>

            <dl className="mt-3 rounded-control bg-inset px-3">
              {facts.map(([term, value]) => (
                <div key={term} className="flex min-h-9 items-center justify-between gap-3 border-b border-line-faint py-1.5 text-label leading-5 last:border-b-0">
                  <dt className="shrink-0 text-ink-muted">{term}</dt>
                  <dd className="min-w-0 text-end font-medium text-ink">{value}</dd>
                </div>
              ))}
            </dl>

            {composing && onMessage ? (
              <form className="mt-3 flex flex-col gap-2" onSubmit={send}>
                <Textarea
                  aria-label={person ? fillLabel(t.messageTo, { name: person.name }) : fillLabel(t.messageToRole, { person: personLabel.one })}
                  autoFocus
                  minRows={2}
                  maxRows={5}
                  value={draft}
                  onValueChange={setDraft}
                  placeholder={fillLabel(t.messagePlaceholder, { name: first, client: short(visit.client) })}
                  labels={t.textarea}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send();
                    if (e.key === "Escape") {
                      e.preventDefault();
                      setComposing(false);
                    }
                  }}
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-caption text-ink-muted">{t.sendHint}</span>
                  <span className="flex gap-2">
                    <Button variant="ghost" size="sm" onClick={() => setComposing(false)}>
                      {t.cancel}
                    </Button>
                    <Button type="submit" size="sm" leadingIcon={<Send />} disabled={!draft.trim()}>
                      {t.send}
                    </Button>
                  </span>
                </div>
              </form>
            ) : (
              (onOpen || onMessage) && (
                <div className="mt-3 flex gap-2">
                  {onOpen && (
                    <Button size="sm" className="flex-1" trailingIcon={<ChevronRight />} onClick={() => onOpen(visit)}>
                      {t.openVisit}
                    </Button>
                  )}
                  {onMessage && (
                    <Button variant="secondary" size="sm" className={onOpen ? "" : "flex-1"} leadingIcon={<MessageCircle />} onClick={() => setComposing(true)}>
                      {t.message}
                    </Button>
                  )}
                </div>
              )
            )}
            <p role="status" className={sent ? "mt-2 truncate text-caption leading-4 text-ink-muted" : "sr-only"}>
              {sent ? fillLabel(t.sent, { name: first, message: sent }) : ""}
            </p>
          </motion.div>
        </div>
      </FloatingFocusManager>
    </FloatingPortal>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* New visit                                                                                      */
/* ---------------------------------------------------------------------------------------------- */

function NewVisitDialog({
  open,
  onOpenChange,
  date,
  now,
  dayStart,
  dayEnd,
  people,
  personLabel,
  words,
  visits,
  services,
  onCreate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  date: Date;
  now: Date | null;
  dayStart: number;
  dayEnd: number;
  people: DispatchBoardPerson[];
  personLabel: { one: string; other: string };
  words: Words;
  visits: DispatchBoardVisit[];
  services?: string[];
  onCreate: (draft: DispatchBoardDraft) => void;
}) {
  const { t, locale, clock, clockFull, hourLabel } = words;
  const formId = useId();
  const [client, setClient] = useState("");
  const [service, setService] = useState(services?.[0] ?? "");
  const [person, setPerson] = useState(people[0]?.id ?? "");
  const [length, setLength] = useState("90");
  const [start, setStart] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const minutes = Number(length);

  // Each time it opens: the first person, and their next free slot that day (from now, when it is today).
  const suggest = (who: string, mins: number) => {
    const from = now && sameDay(now, date) && minutesOf(now) > dayStart * 60 ? now : new Date(date.getFullYear(), date.getMonth(), date.getDate(), dayStart);
    const slot = workNextFree({ minutes: mins, from, resources: [who], busy: (r) => visits.filter((v) => v.person === r), openHour: dayStart, closeHour: dayEnd, days: 1 });
    return slot && sameDay(slot.start, date) ? hhmm(slot.start) : null;
  };
  useEffect(() => {
    if (!open) return;
    const who = people[0]?.id ?? "";
    setClient("");
    setTried(false);
    setPerson(who);
    setService(services?.[0] ?? "");
    setStart(who ? suggest(who, minutes) : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const from = start ? atTime(date, start) : null;
  const to = from ? new Date(+from + minutes * 60_000) : null;
  const theirs = visits.filter((v) => v.person === person);
  const clash = from && to ? workClash(theirs, from, to) : undefined;
  const late = to ? minutesOf(to) > dayEnd * 60 || !sameDay(to, date) : false;
  const name = client.trim();
  const errors = {
    client: !name ? t.clientRequired : undefined,
    start: !from
      ? t.startRequired
      : clash
        ? fillLabel(t.overlaps, { client: short(clash.client), start: clock(clash.start), end: clock(clash.end), person: personLabel.one })
        : late
          ? fillLabel(t.endsLate, { time: hourLabel(dayEnd) })
          : undefined,
  };
  const valid = !errors.client && !errors.start;

  const submit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTried(true);
    if (!valid || !from || !to) return;
    onCreate({ person, client: name, service: service || undefined, area: people.find((p) => p.id === person)?.area, start: from, end: to });
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={t.newVisit}
      description={fillLabel(t.newVisitDescription, { date: formatDate(date, locale, { weekday: "long", month: "long", day: "numeric" }) })}
      labels={t.dialog}
      footer={({ close }) => (
        <>
          <Button variant="secondary" onClick={close}>
            {t.cancel}
          </Button>
          <Button type="submit" form={formId}>
            {t.addVisit}
          </Button>
        </>
      )}
    >
      <form id={formId} noValidate onSubmit={submit} className="grid gap-4 pb-1">
        <Input label={t.client} placeholder={t.clientPlaceholder} value={client} onValueChange={setClient} error={tried ? errors.client : undefined} required labels={t.input} />
        <div className="grid gap-3 sm:grid-cols-2">
          {services && services.length > 0 && <Select label={t.service} options={services.map((s) => ({ value: s, label: s }))} value={service} onValueChange={setService} labels={t.select} />}
          <Select
            label={capital(personLabel.one)}
            labels={t.select}
            options={people.map((p) => ({ value: p.id, label: p.name, description: [p.role, p.area].filter(Boolean).join(" · ") || undefined }))}
            value={person}
            onValueChange={(v) => {
              setPerson(v);
              if (!start || (start && workClash(visits.filter((x) => x.person === v), atTime(date, start), new Date(+atTime(date, start) + minutes * 60_000)))) setStart(suggest(v, minutes));
            }}
          />
          <TimePicker
            label={t.starts}
            step={30}
            locale={locale}
            labels={t.timePicker}
            min={`${String(dayStart).padStart(2, "0")}:00`}
            max={hhmm(new Date(2000, 0, 1, dayEnd, -minutes))}
            isTimeDisabled={(t) => !!workClash(theirs, atTime(date, t), new Date(+atTime(date, t) + minutes * 60_000))}
            value={start}
            onValueChange={setStart}
            error={tried ? errors.start : undefined}
            hint={!tried || !errors.start ? (from && to ? fillLabel(clash ? t.overlapsHint : t.timeSpan, { start: clockFull(from), end: clockFull(to) }) : t.bookedHint) : undefined}
          />
          <Select label={t.length} options={LENGTHS.map((m) => ({ value: String(m), label: t.lengthOption(m) }))} value={length} onValueChange={setLength} labels={t.select} />
        </div>
      </form>
    </Dialog>
  );
}
