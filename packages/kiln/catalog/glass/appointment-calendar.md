# Appointment calendar

Liquid Glass theme · Blocks · block · ported from Panelo UI (MIT)

A booking calendar with day, week, month and staff views, stat cards, a details card, a booking form that warns about clashes and a waitlist that books the next free slot.

```tsx
import { AppointmentCalendar } from "@kilnui/react/glass/blocks";
```

Search words: booking calendar, salon scheduler, staff schedule, appointments, reservation calendar, calendly, waitlist, resource calendar.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { useState } from "react";
import {
  AppointmentCalendar,
  type AppointmentCalendarAppointment,
  type AppointmentCalendarCustomer,
  type AppointmentCalendarService,
  type AppointmentCalendarStaff,
  type AppointmentCalendarStat,
  type AppointmentCalendarStatus,
  type AppointmentCalendarWaitlistEntry,
} from "@kilnui/react/glass/blocks";

const BOOKING_STAFF: AppointmentCalendarStaff[] = [
  { id: "juno", name: "Juno Achterberg" },
  { id: "rafe", name: "Rafe Castillo" },
  { id: "wren", name: "Wren Adair" },
  { id: "ilse", name: "Ilse Varga" },
  { id: "teo", name: "Teo Marchand" },
];

const BOOKING_SERVICES: AppointmentCalendarService[] = [
  { id: "cut", name: "Haircut", minutes: 45, price: 55 },
  { id: "colour", name: "Colour and gloss", minutes: 120, price: 160 },
  { id: "blow", name: "Blow-dry", minutes: 30, price: 38 },
  { id: "beard", name: "Beard trim", minutes: 30, price: 25 },
  { id: "nails", name: "Manicure", minutes: 45, price: 40 },
  { id: "facial", name: "Facial", minutes: 60, price: 85 },
];

const BOOKING_CUSTOMERS: AppointmentCalendarCustomer[] = [
  "Callum Ashby",
  "Delphine Roux",
  "Ezra Whitlock",
  "Farah Siddiqui",
  "Gideon Park",
  "Hattie Molloy",
  "Ivo Petrov",
  "Jasmine Clarke",
  "Kofi Asante",
  "Lucia Ferraro",
  "Magnus Holt",
  "Niamh Byrne",
  "Otto Kessler",
  "Paloma Ruiz",
].map((name, i) => ({ id: name.split(" ")[0].toLowerCase(), name, phone: `+1 555 01${String(20 + i * 3).padStart(2, "0")}` }));

// The sample is a Thursday at noon. Leave `now` out in an app: the calendar then follows the clock.
const BOOKING_NOW = new Date(2027, 2, 11, 12, 10);

// Two weeks either side of this one, Tuesday to Sunday (the salon closes on Mondays). Each stylist starts at their own
// hour and sees two or three people back to back, so a day has a dozen bookings without a wall of overlaps.
const BOOKING_APPOINTMENTS: AppointmentCalendarAppointment[] = (() => {
  const monday = new Date(2027, 2, 8);
  const firstStart = [540, 630, 720, 810, 900];
  const list: AppointmentCalendarAppointment[] = [];
  for (let day = -14; day < 21; day++) {
    const date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + day);
    if (date.getDay() === 1) continue;
    BOOKING_STAFF.forEach((member, s) => {
      if ((s + day + 21) % 6 === 0) return;
      let from = firstStart[s] + ((day + s + 21) % 3) * 30;
      for (let i = 0; i < 2 + ((day + s + 21) % 2); i++) {
        const seed = Math.abs(day * 31 + s * 7 + i * 3);
        const service = BOOKING_SERVICES[seed % BOOKING_SERVICES.length];
        if (from + service.minutes > 19 * 60 + 30) break;
        const start = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, from);
        const end = new Date(+start + service.minutes * 60_000);
        const status: AppointmentCalendarStatus =
          seed % 17 === 0 ? "cancelled" : +end < +BOOKING_NOW ? (seed % 13 === 0 ? "no-show" : "completed") : seed % 3 === 0 ? "booked" : "confirmed";
        list.push({
          id: `b-${day}-${member.id}-${i}`,
          customer: BOOKING_CUSTOMERS[seed % BOOKING_CUSTOMERS.length].id,
          service: service.id,
          staff: member.id,
          start,
          end,
          status,
          notes: seed % 11 === 0 ? "Sensitive scalp: patch test done last visit" : undefined,
        });
        from += service.minutes + 15;
      }
    });
  }
  return list;
})();

const BOOKING_WAITLIST: AppointmentCalendarWaitlistEntry[] = [
  { id: "w1", customer: "niamh", service: "colour", staff: "ilse", since: new Date(+BOOKING_NOW - 3 * 3_600_000) },
  { id: "w2", customer: "otto", service: "cut", since: new Date(+BOOKING_NOW - 26 * 3_600_000) },
  { id: "w3", customer: "paloma", service: "facial", staff: "teo", since: new Date(+BOOKING_NOW - 50 * 3_600_000) },
];

const BOOKING_STATS: AppointmentCalendarStat[] = [
  { title: "Total appointments", value: 128, change: 8, hint: "Booked in the last 7 days, cancellations left out." },
  { title: "Completed", value: 91, unit: "%", change: 2, hint: "Share of held appointments that were completed." },
  { title: "No-shows", value: 4, unit: "%", change: -1, goodWhenUp: false, hint: "Share of held appointments nobody turned up for." },
  { title: "Avg. waitlist time", value: "5.2", unit: "hrs", change: -12, goodWhenUp: false, hint: "How long people waited for a slot, on average." },
];

export default function AppointmentCalendarDemo() {
  const [appointments, setAppointments] = useState(BOOKING_APPOINTMENTS);
  const [waitlist, setWaitlist] = useState(BOOKING_WAITLIST);
  return (
    <div className="h-[860px]">
      <AppointmentCalendar
        description="Northside salon"
        now={BOOKING_NOW}
        headingLevel={3}
        staff={BOOKING_STAFF}
        customers={BOOKING_CUSTOMERS}
        services={BOOKING_SERVICES}
        appointments={appointments}
        onAppointmentsChange={setAppointments}
        waitlist={waitlist}
        onWaitlistChange={setWaitlist}
        stats={BOOKING_STATS}
        closedDays={[1]}
      />
    </div>
  );
}
```

## API

### AppointmentCalendar

`AppointmentCalendar(props: AppointmentCalendarProps)`. Defaults: `defaultView = "week"`, `closedDays = [0]`, `openHour = 8`, `closeHour = 20`, `startHour = 8`, `hourHeight = 64`, `currency = "USD"`, `shortcuts = false`, `title = "Appointments"`, `headingLevel = 2`, `className = ""`.

```ts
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
```

### Types

```ts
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
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/appointment-calendar. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/appointment-calendar.tsx`.
