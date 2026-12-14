# Dispatch board

Liquid Glass theme · Blocks · block · ported from Panelo UI (MIT)

A day timeline of visits by person or by client, with travel links, a coverage row, a week summary, a visit card and a new visit form that avoids clashes.

```tsx
import { DispatchBoard } from "@kiln/ui/glass/blocks";
```

Search words: dispatch board, field service schedule, caregiver schedule, gantt, timeline, shift scheduler, resource scheduler, home care.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { useState } from "react";
import {
  DispatchBoard,
  type DispatchBoardAbsence,
  type DispatchBoardPerson,
  type DispatchBoardStatus,
  type DispatchBoardVisit,
} from "@kiln/ui/glass/blocks";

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

export default function DispatchBoardDemo() {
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
```

## API

### DispatchBoard

`DispatchBoard(props: DispatchBoardProps)`. Defaults: `absences = []`, `defaultView = "day"`, `defaultGroupBy = "people"`, `dayStart = 7`, `dayEnd = 19`, `pinnedRows = 10`, `personLabel = { one: "caregiver", other: "caregivers" }`, `title = "Schedule"`, `headingLevel = 2`, `className = ""`.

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
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/dispatch-board.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/blocks/dispatch-board` in the playground.
