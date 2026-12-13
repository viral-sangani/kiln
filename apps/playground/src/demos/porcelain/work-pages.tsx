import { useState } from "react";
import { Avatar, Badge, Button } from "@kiln/ui/porcelain";
import {
  AppointmentCalendar,
  DispatchBoard,
  WeekDashboard,
  type AppointmentCalendarAppointment,
  type AppointmentCalendarCustomer,
  type AppointmentCalendarService,
  type AppointmentCalendarStaff,
  type AppointmentCalendarStat,
  type AppointmentCalendarStatus,
  type AppointmentCalendarWaitlistEntry,
  type DispatchBoardAbsence,
  type DispatchBoardPerson,
  type DispatchBoardStatus,
  type DispatchBoardVisit,
  type WeekDashboardActivity,
  type WeekDashboardCycle,
  type WeekDashboardDeliveryGroup,
  type WeekDashboardIssue,
} from "@kiln/ui/porcelain/blocks";
import { MessageCircle } from "lucide-react";
import type { Demo } from "../types";

/* Week dashboard ---------------------------------------------------------------------------------- */

// The sample sprint is the current week, so "Today" and the due dates have something to show.
const WEEK_TODAY = (() => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
})();
const weekDay = (offset: number) => new Date(WEEK_TODAY.getFullYear(), WEEK_TODAY.getMonth(), WEEK_TODAY.getDate() + offset);
const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000);

const WEEK_PEOPLE = {
  ines: { id: "ines", name: "Ines Albrecht" },
  kwame: { id: "kwame", name: "Kwame Mensah" },
  sofia: { id: "sofia", name: "Sofia Marchetti" },
  rafael: { id: "rafael", name: "Rafael Ortiz" },
  mei: { id: "mei", name: "Mei Tanaka" },
  arjun: { id: "arjun", name: "Arjun Patel" },
};

const WEEK_ISSUES: WeekDashboardIssue[] = [
  { id: "APP-231", title: "Crash when rotating during checkout", status: "in-progress", project: "Mobile app", due: weekDay(1), assignee: WEEK_PEOPLE.ines, relations: ["assigned", "watching"], progress: 0.6 },
  { id: "APP-219", title: "Haptics on pull to refresh", status: "in-review", project: "Mobile app", due: weekDay(0), assignee: WEEK_PEOPLE.ines, relations: ["assigned"], progress: 0.9 },
  { id: "APP-228", title: "Save draft replies offline", status: "todo", project: "Mobile app", due: weekDay(3), assignee: WEEK_PEOPLE.ines, relations: ["assigned"], progress: 0.1 },
  { id: "BIL-104", title: "Proration preview on plan change", status: "in-progress", project: "Billing", due: weekDay(4), assignee: WEEK_PEOPLE.ines, relations: ["assigned", "created"], progress: 0.4 },
  { id: "BIL-099", title: "Invoice PDF shows the wrong tax label", status: "done", project: "Billing", due: weekDay(-1), assignee: WEEK_PEOPLE.ines, relations: ["assigned"], progress: 1 },
  { id: "BIL-110", title: "Dunning email schedule", status: "backlog", project: "Billing", assignee: WEEK_PEOPLE.kwame, relations: ["created"] },
  { id: "BIL-112", title: "Refunds for annual plans", status: "todo", project: "Billing", due: weekDay(8), assignee: WEEK_PEOPLE.arjun, relations: ["created"], progress: 0 },
  { id: "WEB-077", title: "Pricing page FAQ accordion", status: "todo", project: "Website", due: weekDay(6), assignee: WEEK_PEOPLE.sofia, relations: ["created", "watching"], progress: 0.2 },
  { id: "WEB-085", title: "Cookie banner focus order", status: "done", project: "Website", assignee: WEEK_PEOPLE.sofia, relations: ["created"], progress: 1 },
  { id: "WEB-081", title: "Docs pages load slowly on 3G", status: "blocked", project: "Website", due: weekDay(2), assignee: WEEK_PEOPLE.rafael, relations: ["watching"], progress: 0.3 },
  { id: "APP-240", title: "Widget shows a stale balance", status: "in-review", project: "Mobile app", due: weekDay(1), assignee: WEEK_PEOPLE.mei, relations: ["watching"], progress: 0.8 },
  { id: "APP-236", title: "Deep links open the wrong tab", status: "backlog", project: "Mobile app", assignee: WEEK_PEOPLE.kwame, relations: ["watching"] },
];

// Five days of 24 team hours: days gone are spent, today is half and half, the rest is booked.
const weekSprint = (first: Date, spent: number[], booked: number[]) =>
  [0, 1, 2, 3, 4].map((i) => {
    const date = new Date(first.getFullYear(), first.getMonth(), first.getDate() + i);
    const past = +date < +WEEK_TODAY;
    const today = +date === +WEEK_TODAY;
    return {
      label: date.toLocaleDateString("en-US", { weekday: "short" }),
      date,
      spent: past ? spent[i] : today ? Math.round(spent[i] / 2) : 0,
      booked: past ? 0 : today ? Math.round(booked[i] / 2) : booked[i],
    };
  });

const WEEK_CYCLES: WeekDashboardCycle[] = [
  { id: "current", label: "This cycle", name: "Cycle 14", detail: "2 days left", days: weekSprint(weekDay(-2), [19, 21, 17, 20, 18], [16, 18, 15, 17, 12]) },
  { id: "last", label: "Last cycle", name: "Cycle 13", detail: "Closed", days: weekSprint(weekDay(-9), [20, 22, 18, 21, 15], [0, 0, 0, 0, 0]) },
];

const WEEK_DELIVERY: WeekDashboardDeliveryGroup[] = [
  {
    id: "mobile",
    label: "Mobile app",
    rows: [
      { person: WEEK_PEOPLE.ines, value: 92, change: 6 },
      { person: WEEK_PEOPLE.rafael, value: 88, change: 0 },
      { person: WEEK_PEOPLE.kwame, value: 84, change: 3 },
      { person: WEEK_PEOPLE.mei, value: 71, change: -5 },
      { person: WEEK_PEOPLE.arjun, value: 22, change: -9 },
    ],
  },
  {
    id: "billing",
    label: "Billing",
    rows: [
      { person: WEEK_PEOPLE.arjun, value: 90, change: 8 },
      { person: WEEK_PEOPLE.sofia, value: 83, change: 5 },
      { person: WEEK_PEOPLE.ines, value: 78, change: -4 },
      { person: WEEK_PEOPLE.kwame, value: 69, change: -2 },
    ],
  },
];

const WEEK_ACTIVITY: WeekDashboardActivity[] = [
  {
    id: "a1",
    actor: WEEK_PEOPLE.kwame,
    kind: "handoff",
    at: minutesAgo(12),
    issue: "APP-231",
    project: "Mobile app",
    unread: true,
    summary: (
      <>
        <strong>Kwame</strong> handed you <strong>APP-231</strong>
      </>
    ),
  },
  {
    id: "a2",
    actor: WEEK_PEOPLE.mei,
    kind: "reply",
    at: minutesAgo(48),
    issue: "APP-219",
    project: "Mobile app",
    unread: true,
    mention: true,
    summary: (
      <>
        <strong>Mei</strong> on <strong>APP-219</strong>: “@Ines does the tick feel late to you?”
      </>
    ),
  },
  {
    id: "a3",
    actor: WEEK_PEOPLE.arjun,
    kind: "shipped",
    at: minutesAgo(190),
    issue: "BIL-099",
    project: "Billing",
    summary: (
      <>
        <strong>Arjun</strong> shipped <strong>BIL-099</strong>
      </>
    ),
  },
  {
    id: "a4",
    actor: WEEK_PEOPLE.rafael,
    kind: "risk",
    at: minutesAgo(320),
    issue: "WEB-081",
    project: "Website",
    unread: true,
    summary: (
      <>
        <strong>Rafael</strong> flagged <strong>WEB-081</strong> as at risk
      </>
    ),
  },
  {
    id: "a5",
    actor: WEEK_PEOPLE.sofia,
    kind: "reply",
    at: minutesAgo(26 * 60),
    issue: "WEB-077",
    project: "Website",
    summary: (
      <>
        <strong>Sofia</strong> on <strong>WEB-077</strong>: “Copy is in, ready for a look.”
      </>
    ),
  },
  {
    id: "a6",
    actor: WEEK_PEOPLE.kwame,
    kind: "shipped",
    at: minutesAgo(29 * 60),
    issue: "BIL-104",
    project: "Billing",
    summary: (
      <>
        <strong>Kwame</strong> shipped the API half of <strong>BIL-104</strong>
      </>
    ),
  },
  {
    id: "a7",
    actor: WEEK_PEOPLE.mei,
    kind: "handoff",
    at: minutesAgo(52 * 60),
    issue: "APP-228",
    project: "Mobile app",
    summary: (
      <>
        <strong>Mei</strong> handed you <strong>APP-228</strong>
      </>
    ),
  },
  {
    id: "a8",
    actor: WEEK_PEOPLE.sofia,
    kind: "reply",
    at: minutesAgo(76 * 60),
    issue: "WEB-085",
    project: "Website",
    mention: true,
    summary: (
      <>
        <strong>Sofia</strong> on <strong>WEB-085</strong>: “@Ines thanks, the order reads right now.”
      </>
    ),
  },
];

function WeekDashboardTeammate() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <Avatar name="Kwame Mensah" size="lg" status="online" />
        <div className="min-w-0">
          <p className="truncate text-body font-semibold text-ink">Kwame Mensah</p>
          <p className="truncate text-caption text-ink-muted">Mobile lead · Accra</p>
        </div>
      </div>
      <Badge tone="accent" dot>
        Pairing with you on APP-231
      </Badge>
      <dl className="grid gap-2 text-label">
        <div className="flex justify-between gap-3">
          <dt className="text-ink-muted">Local time</dt>
          <dd className="text-ink">2:40 PM</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-ink-muted">This cycle</dt>
          <dd className="text-ink tabular-nums">6 of 8 shipped</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-ink-muted">Out of office</dt>
          <dd className="text-ink">Next Friday</dd>
        </div>
      </dl>
      <Button variant="secondary" size="sm" leadingIcon={<MessageCircle />}>
        Message Kwame
      </Button>
    </div>
  );
}

function WeekDashboardDemo() {
  const [activity, setActivity] = useState(WEEK_ACTIVITY);
  return (
    <WeekDashboard
      headingLevel={3}
      issues={WEEK_ISSUES}
      cycles={WEEK_CYCLES}
      delivery={WEEK_DELIVERY}
      activity={activity}
      viewers={[WEEK_PEOPLE.kwame, WEEK_PEOPLE.mei, WEEK_PEOPLE.sofia]}
      status="Synced just now"
      live
      onActivityRead={(entry) => setActivity((list) => list.map((a) => (a.id === entry.id ? { ...a, unread: false } : a)))}
      onActivityMute={(entry) => setActivity((list) => list.filter((a) => a.issue !== entry.issue))}
      aside={<WeekDashboardTeammate />}
      asideLabel="Teammate"
    />
  );
}

/* Dispatch board ---------------------------------------------------------------------------------- */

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
const DISPATCH_TODAY = (() => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
})();
const DISPATCH_OFF = "dov";

const DISPATCH_VISITS: DispatchBoardVisit[] = (() => {
  const now = Date.now();
  const monday = new Date(DISPATCH_TODAY.getFullYear(), DISPATCH_TODAY.getMonth(), DISPATCH_TODAY.getDate() - ((DISPATCH_TODAY.getDay() + 6) % 7));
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

function DispatchBoardDemo() {
  const [visits, setVisits] = useState(DISPATCH_VISITS);
  return (
    <DispatchBoard
      headingLevel={3}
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

/* Appointment calendar ---------------------------------------------------------------------------- */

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

// Two weeks either side of this one, Tuesday to Sunday (the salon closes on Mondays). Each stylist starts at their own
// hour and sees two or three people back to back, so a day has a dozen bookings without a wall of overlaps.
const BOOKING_APPOINTMENTS: AppointmentCalendarAppointment[] = (() => {
  const now = Date.now();
  const today = new Date();
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ((today.getDay() + 6) % 7));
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
          seed % 17 === 0 ? "cancelled" : +end < now ? (seed % 13 === 0 ? "no-show" : "completed") : seed % 3 === 0 ? "booked" : "confirmed";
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
  { id: "w1", customer: "niamh", service: "colour", staff: "ilse", since: new Date(Date.now() - 3 * 3_600_000) },
  { id: "w2", customer: "otto", service: "cut", since: new Date(Date.now() - 26 * 3_600_000) },
  { id: "w3", customer: "paloma", service: "facial", staff: "teo", since: new Date(Date.now() - 50 * 3_600_000) },
];

const BOOKING_STATS: AppointmentCalendarStat[] = [
  { title: "Total appointments", value: 128, change: 8, hint: "Booked in the last 7 days, cancellations left out." },
  { title: "Completed", value: 91, unit: "%", change: 2, hint: "Share of held appointments that were completed." },
  { title: "No-shows", value: 4, unit: "%", change: -1, goodWhenUp: false, hint: "Share of held appointments nobody turned up for." },
  { title: "Avg. waitlist time", value: "5.2", unit: "hrs", change: -12, goodWhenUp: false, hint: "How long people waited for a slot, on average." },
];

function AppointmentCalendarDemo() {
  const [appointments, setAppointments] = useState(BOOKING_APPOINTMENTS);
  const [waitlist, setWaitlist] = useState(BOOKING_WAITLIST);
  return (
    <div className="h-[860px]">
      <AppointmentCalendar
        description="Northside salon"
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

/* The demos ---------------------------------------------------------------------------------------- */

export const workPagesDemos: Demo[] = [
  {
    slug: "week-dashboard",
    name: "Week dashboard",
    category: "blocks",
    origin: "ported",
    summary: "A personal work page with sprint hours, delivery against a goal, the latest activity and tabs for issues on you, opened by you and watched.",
    keywords: ["my work", "personal dashboard", "issues assigned to me", "my issues", "sprint hours", "activity feed", "home dashboard", "linear my issues"],
    span: "full",
    render: () => <WeekDashboardDemo />,
  },
  {
    slug: "dispatch-board",
    name: "Dispatch board",
    category: "blocks",
    origin: "ported",
    summary: "A day timeline of visits by person or by client, with travel links, a coverage row, a week summary, a visit card and a new visit form that avoids clashes.",
    keywords: ["dispatch board", "field service schedule", "caregiver schedule", "gantt", "timeline", "shift scheduler", "resource scheduler", "home care"],
    span: "full",
    render: () => <DispatchBoardDemo />,
  },
  {
    slug: "appointment-calendar",
    name: "Appointment calendar",
    category: "blocks",
    origin: "ported",
    summary: "A booking calendar with day, week, month and staff views, stat cards, a details card, a booking form that warns about clashes and a waitlist that books the next free slot.",
    keywords: ["booking calendar", "salon scheduler", "staff schedule", "appointments", "reservation calendar", "calendly", "waitlist", "resource calendar"],
    span: "full",
    render: () => <AppointmentCalendarDemo />,
  },
];
