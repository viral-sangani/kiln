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
} from "@kilnui/react/porcelain/blocks";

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
