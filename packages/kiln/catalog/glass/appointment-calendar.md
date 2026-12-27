# Appointment calendar

Liquid Glass theme · Blocks · block · ported from Panelo UI (MIT)

A booking calendar with day, week, month and staff views, stat cards, a details card, a booking form that warns about clashes and a waitlist that books the next free slot.

```tsx
import { AppointmentCalendar } from "@kiln/ui/glass/blocks";
```

Search words: booking calendar, salon scheduler, staff schedule, appointments, reservation calendar, calendly, waitlist, resource calendar.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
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
} from "@kiln/ui/glass/blocks";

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
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/appointment-calendar. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/appointment-calendar.tsx`.
