# Dispatch board

Liquid Glass theme · Blocks · block · ported from Panelo UI (MIT)

A day timeline of visits by person or by client, with travel links, a coverage row, a week summary, a visit card and a new visit form that avoids clashes.

```tsx
import { DispatchBoard } from "@kilnui/react/glass/blocks";
```

Search words: dispatch board, field service schedule, caregiver schedule, gantt, timeline, shift scheduler, resource scheduler, home care.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { useState } from "react";
import {
  DispatchBoard,
  type DispatchBoardAbsence,
  type DispatchBoardPerson,
  type DispatchBoardStatus,
  type DispatchBoardVisit,
} from "@kilnui/react/glass/blocks";

const DISPATCH_AREAS = ["Riverside", "Old Town", "Hillcrest", "Lakeview"];

const DISPATCH_SERVICES = ["Personal care", "Companionship", "Medication check", "Respite care", "Meal prep"];

const DISPATCH_PEOPLE: DispatchBoardPerson[] = [
  { id: "odalys", name: "Odalys Brennan", role: "CNA", area: "Riverside" },
  { id: "tobias", name: "Tobias Wendt", role: "HHA", area: "Old Town" },
  { id: "amara", name: "Amara Nwosu", role: "LPN", area: "Hillcrest" },
  { id: "lucien", name: "Lucien Faure", role: "CNA", area: "Lakeview" },
  { id: "pilar", name: "Pilar Ibarra", role: "HHA", area: "Riverside" },
  { id: "quinn", name: "Quinn Halloran", role: "CNA", area: "Hillcrest" },
  { id: "sana", name: "Sana Qureshi", role: "LPN", area: "Old Town" },
  { id: "bjorn", name: "Bjørn Eriksen", role: "HHA", area: "Lakeview" },
  { id: "rosalind", name: "Rosalind Achebe", role: "CNA", area: "Riverside" },
  { id: "matteo", name: "Matteo Russo", role: "HHA", area: "Old Town" },
  { id: "yara", name: "Yara Sorensen", role: "CNA", area: "Hillcrest" },
  { id: "dov", name: "Dov Abramov", role: "HHA", area: "Lakeview" },
];

const DISPATCH_CLIENTS: Record<string, string[]> = {
  Riverside: ["Walter Pruitt", "Edith Okafor", "Mabel Corrigan", "Arthur Lindgren", "Irene Castellanos", "Frank Oduya", "Beatrice Novak"],
  "Old Town": ["Gordon Pryce", "Lillian Sato", "Vernon Ash", "Agnes Moreau", "Cyril Banks", "Doris Whitfield", "Eugene Park"],
  Hillcrest: ["Florence Mbeki", "Herbert Quist", "Ida Fontaine", "Leonard Hsu", "Marguerite Dube", "Norman Eckert", "Opal Reyes"],
  Lakeview: ["Percy Lam", "Ruth Gallagher", "Harold Vance", "June Takahashi", "Silas Moore", "Winifred Ames", "Clement Ruiz"],
};

// Each person works one of three day shapes: [start, end] in minutes, with gaps for travel between homes.
const DISPATCH_SHAPES = [
  [[450, 540], [555, 645], [675, 765], [840, 960]],
  [[480, 600], [630, 690], [720, 840], [900, 1020]],
  [[540, 690], [720, 810], [840, 900], [960, 1080]],
];

// The sample is a Wednesday, late in the morning. Leave `now` out in an app: the board then follows the clock.
const DISPATCH_NOW = new Date(2027, 2, 10, 11, 20);
const DISPATCH_TODAY = new Date(2027, 2, 10);

const DISPATCH_OFF = "dov";

const DISPATCH_VISITS: DispatchBoardVisit[] = (() => {
  const now = +DISPATCH_NOW;
  const monday = new Date(2027, 2, 8);
  const visits: DispatchBoardVisit[] = [];
  for (let day = 0; day < 7; day++) {
    const date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + day);
    const isToday = +date === +DISPATCH_TODAY;
    DISPATCH_PEOPLE.forEach((person, p) => {
      if (isToday && person.id === DISPATCH_OFF) return;
      const shape = DISPATCH_SHAPES[(p + day) % 3].slice(0, day >= 5 ? 3 : 4);
      shape.forEach(([from, to], i) => {
        const start = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, from);
        const end = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, to);
        const clients = DISPATCH_CLIENTS[person.area!];
        const missed = +end < now && (p * 7 + day * 3 + i) % 23 === 0;
        const atRisk = isToday && +start > now && +start - now < 45 * 60_000 && p % 4 === 1;
        const status: DispatchBoardStatus = +end < now ? (missed ? "missed" : "completed") : +start <= now ? "in-progress" : atRisk ? "at-risk" : "confirmed";
        const checkIn = new Date(+start + ((p + i) % 5) * 60_000);
        visits.push({
          id: `v-${day}-${person.id}-${i}`,
          person: person.id,
          client: clients[(p + day * 2 + i) % clients.length],
          service: DISPATCH_SERVICES[(p + i + day) % DISPATCH_SERVICES.length],
          area: person.area,
          start,
          end,
          status,
          travel: i ? Math.min(from - shape[i - 1][1], 10 + ((p * 3 + i * 5) % 14)) : undefined,
          checkIn: status === "completed" || status === "in-progress" ? `Checked in ${checkIn.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })} on site` : undefined,
          verified: status === "completed" || status === "in-progress",
          note: missed ? "No answer at the door; daughter called back to rebook" : atRisk ? "Running late from the last visit" : undefined,
        });
      });
    });
  }
  return visits;
})();

const DISPATCH_ABSENCES: DispatchBoardAbsence[] = [{ person: DISPATCH_OFF, date: DISPATCH_TODAY, reason: "On leave today · 4 visits moved to Bjørn and Lucien" }];

export default function DispatchBoardDemo() {
  const [visits, setVisits] = useState(DISPATCH_VISITS);
  return (
    <DispatchBoard
      headingLevel={3}
      now={DISPATCH_NOW}
      people={DISPATCH_PEOPLE}
      visits={visits}
      absences={DISPATCH_ABSENCES}
      areas={DISPATCH_AREAS}
      services={DISPATCH_SERVICES}
      onVisitCreate={(draft) => setVisits((list) => [...list, { id: `visit-${Date.now()}`, status: "confirmed", ...draft }])}
      onMessage={() => {
        // Send the note through your messaging service here; the card shows it as sent.
      }}
    />
  );
}
```

## API

### DispatchBoard

`DispatchBoard(props: DispatchBoardProps)`. Defaults: `absences = []`, `defaultView = "day"`, `defaultGroupBy = "people"`, `dayStart = 7`, `dayEnd = 19`, `pinnedRows = 10`, `personLabel = { one: "caregiver", other: "caregivers" }`, `title = "Schedule"`, `headingLevel = 2`, `locale = "en-US"`, `className = ""`.

```ts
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
```

### Types

```ts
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
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/dispatch-board. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/dispatch-board.tsx`.
